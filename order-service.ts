import { and, count, eq, inArray, isNull, lte, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { users, smsOrders, smsLedger } from '@/lib/db/schema'
import { smsConfig, calculatePriceTry, serviceLabel, HIDDEN_SERVICES } from './config'
import * as prov from './turonay'

export type SmsOrder = typeof smsOrders.$inferSelect

export class SmsError extends Error {
  constructor(public code: string, message: string, public http = 400) { super(message) }
}

const SERVICE_RE = /^[a-z0-9_]{1,24}$/i
const COUNTRY_RE = /^\d{1,4}$/

/* ---------- Katalog (tüm servisler; maliyet istemciye gitmez) ---------- */
let priceCache: { at: number; rows: prov.PriceRow[] } | null = null
async function allPrices() {
  if (priceCache && Date.now() - priceCache.at < smsConfig.catalogCacheMs) return priceCache.rows
  const rows = await prov.getPrices()
  priceCache = { at: Date.now(), rows }
  return rows
}
let countryCache: { at: number; map: Record<string, string> } | null = null
async function countryNames() {
  if (countryCache && Date.now() - countryCache.at < 3_600_000) return countryCache.map
  const map = await prov.getCountries()
  countryCache = { at: Date.now(), map }
  return map
}

export async function getCatalog() {
  const by = new Map<string, { from: number; countries: number }>()
  for (const r of await allPrices()) {
    if (r.count <= 0 || HIDDEN_SERVICES.includes(r.service)) continue
    const p = calculatePriceTry(r.service, r.cost)
    if (p == null) continue
    const cur = by.get(r.service) ?? { from: Infinity, countries: 0 }
    by.set(r.service, { from: Math.min(cur.from, p), countries: cur.countries + 1 })
  }
  return [...by].map(([service, v]) => ({ service, label: serviceLabel(service), fromPriceTry: v.from, countries: v.countries }))
    .sort((a, b) => a.label.localeCompare(b.label, 'tr'))
}

export async function getServiceCountries(service: string) {
  if (!SERVICE_RE.test(service)) throw new SmsError('INVALID', 'Geçersiz servis')
  const names = await countryNames().catch(() => ({} as Record<string, string>))
  const out: { country: string; name: string; priceTry: number }[] = []
  for (const r of await allPrices()) {
    if (r.service !== service || r.count <= 0) continue
    const p = calculatePriceTry(service, r.cost)
    if (p != null) out.push({ country: r.country, name: names[r.country] ?? `#${r.country}`, priceTry: p })
  }
  return { service, label: serviceLabel(service), countries: out.sort((a, b) => a.priceTry - b.priceTry || a.name.localeCompare(b.name)) }
}

async function quote(service: string, country: string) {
  if (!SERVICE_RE.test(service) || !COUNTRY_RE.test(country) || HIDDEN_SERVICES.includes(service)) throw new SmsError('INVALID', 'Geçersiz servis veya ülke')
  let row: prov.PriceRow | undefined
  try { row = (await prov.getPrices({ service, country })).find((r) => r.service === service && r.country === country) }
  catch { throw new SmsError('PROVIDER_ERROR', 'Servis şu an kullanılamıyor', 502) }
  if (!row || row.count <= 0) throw new SmsError('UNAVAILABLE', 'Bu servis/ülke için stok yok', 409)
  const priceTry = calculatePriceTry(service, row.cost)
  if (priceTry == null) throw new SmsError('UNAVAILABLE', 'Bu servis şu an satışta değil', 409)
  return { costTry: row.cost, priceTry }
}

/* ---------- İdempotent iade: yalnızca bir kez ---------- */
async function refundOnce(orderId: string, from: string[], to: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [o] = await tx
      .update(smsOrders)
      .set({ status: to, refundedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(smsOrders.id, orderId), isNull(smsOrders.refundedAt), isNull(smsOrders.codeReceivedAt), inArray(smsOrders.status, from)))
      .returning()
    if (!o) return false
    await tx.update(users).set({ balance: sql`COALESCE(${users.balance}, 0) + ${o.chargedAmountTry}` }).where(eq(users.id, o.userId))
    await tx.insert(smsLedger).values({ userId: o.userId, orderId, type: 'SMS_REFUND', amountTry: o.chargedAmountTry })
    return true
  })
}

async function markCode(o: SmsOrder, sms: { code?: string | null; text?: string | null }) {
  await db
    .update(smsOrders)
    .set({
      status: 'CODE_RECEIVED', codeReceivedAt: new Date(), updatedAt: new Date(),
      ...(sms.code ? { code: sms.code } : {}), ...(sms.text ? { smsText: sms.text } : {}),
    })
    .where(and(eq(smsOrders.id, o.id), inArray(smsOrders.status, ['ACTIVE', 'CANCELING', 'EXPIRING']), isNull(smsOrders.refundedAt)))
  if (o.providerOrderId) prov.finish(o.providerOrderId).catch(() => {})
}

const reload = async (id: string) => (await db.select().from(smsOrders).where(eq(smsOrders.id, id)))[0]
const pgCode = (e: any) => e?.code ?? e?.cause?.code

/* ---------- Satın alma ---------- */
export async function createOrder(userId: string, input: { service: string; country: string; clientRequestId: string }) {
  if (!input.clientRequestId || input.clientRequestId.length > 100) throw new SmsError('INVALID', 'clientRequestId gerekli')

  const findDup = async () =>
    (await db.select().from(smsOrders).where(and(eq(smsOrders.userId, userId), eq(smsOrders.clientRequestId, input.clientRequestId))))[0]
  const dup = await findDup()
  if (dup) return toView(dup)

  const [{ n }] = await db.select({ n: count() }).from(smsOrders).where(and(eq(smsOrders.userId, userId), inArray(smsOrders.status, ['PROVISIONING', 'ACTIVE'])))
  if (n >= smsConfig.maxActiveOrdersPerUser) throw new SmsError('TOO_MANY_ACTIVE', `Aynı anda en fazla ${smsConfig.maxActiveOrdersPerUser} aktif numara alabilirsiniz`, 429)

  const q = await quote(input.service, input.country) // fiyat sunucuda hesaplanır

  let order: SmsOrder
  try {
    order = await db.transaction(async (tx) => {
      const d = await tx
        .update(users)
        .set({ balance: sql`COALESCE(${users.balance}, 0) - ${q.priceTry}` })
        .where(and(eq(users.id, userId), sql`COALESCE(${users.balance}, 0) >= ${q.priceTry}`))
        .returning({ id: users.id })
      if (d.length !== 1) throw new SmsError('INSUFFICIENT_BALANCE', 'Bakiye yetersiz', 402)
      const [o] = await tx
        .insert(smsOrders)
        .values({
          userId, clientRequestId: input.clientRequestId, provider: 'turonay', service: input.service, country: input.country,
          chargedAmountTry: q.priceTry, providerCostTry: q.costTry, status: 'PROVISIONING',
        })
        .returning()
      await tx.insert(smsLedger).values({ userId, orderId: o.id, type: 'SMS_CHARGE', amountTry: q.priceTry })
      return o
    })
  } catch (e) {
    if (pgCode(e) === '23505') { const d = await findDup(); if (d) return toView(d) }
    throw e
  }

  try {
    const p = await prov.buy(input.service, input.country, q.costTry) // maxPrice = gördüğümüz maliyet
    const [u] = await db
      .update(smsOrders)
      .set({
        providerOrderId: p.id, phone: p.phone, status: 'ACTIVE', updatedAt: new Date(),
        expiresAt: new Date(Date.now() + smsConfig.verificationSeconds * 1000), // 300 sn, sunucuda
      })
      .where(eq(smsOrders.id, order.id))
      .returning()
    return toView(u)
  } catch (e) {
    await refundOnce(order.id, ['PROVISIONING'], 'FAILED')
    const code = e instanceof prov.ProviderError ? e.code : ''
    if (code === 'NO_NUMBERS') throw new SmsError('UNAVAILABLE', 'Stok tükendi, ücret iade edildi', 409)
    if (code === 'WRONG_MAX_PRICE') throw new SmsError('PRICE_CHANGED', 'Fiyat değişti, ücret iade edildi. Tekrar deneyin', 409)
    console.error('[sms] provider buy failed', e) // NO_BALANCE / BAD_KEY / API_ACCESS_DENIED burada görünür
    throw new SmsError('PROVIDER_ERROR', 'Numara alınamadı, ücret iade edildi', 502)
  }
}

/* ---------- Senkron (kod yakalama / süre dolumu) ---------- */
async function revert(id: string, from: string) {
  await db.update(smsOrders).set({ status: 'ACTIVE', updatedAt: new Date() }).where(and(eq(smsOrders.id, id), eq(smsOrders.status, from)))
}

/** Sağlayıcıya iptal gönder. 'CODE' => kod gelmiş (iptal reddedildi). null => belirsiz. */
async function providerCancel(o: SmsOrder): Promise<'CANCELED' | 'CODE' | null> {
  try { return await prov.cancel(o.providerOrderId!) }
  catch {
    try { const p = await prov.check(o.providerOrderId!); return p.state === 'CODE' ? 'CODE' : p.state === 'CANCELED' ? 'CANCELED' : null }
    catch { return null }
  }
}

async function expire(o: SmsOrder) {
  const c = await db
    .update(smsOrders).set({ status: 'EXPIRING', updatedAt: new Date() })
    .where(and(eq(smsOrders.id, o.id), eq(smsOrders.status, 'ACTIVE'), isNull(smsOrders.codeReceivedAt)))
    .returning({ id: smsOrders.id })
  if (c.length !== 1) return
  const r = await providerCancel(o)
  if (r === 'CODE') { const p = await prov.check(o.providerOrderId!).catch(() => null); return markCode(o, { code: p?.code }) }
  if (r === null) return revert(o.id, 'EXPIRING') // sağlayıcı belirsiz: iade etme, sweep tekrar dener
  await refundOnce(o.id, ['EXPIRING'], 'EXPIRED')
}

export async function syncOrder(o: SmsOrder, force = false): Promise<SmsOrder> {
  if (o.status === 'CODE_RECEIVED' && !o.code && o.providerOrderId) {
    const p = await prov.check(o.providerOrderId).catch(() => null)
    if (p?.code) await db.update(smsOrders).set({ code: p.code, updatedAt: new Date() }).where(eq(smsOrders.id, o.id))
  } else if (o.status === 'ACTIVE' && o.providerOrderId) {
    const expired = !!o.expiresAt && o.expiresAt.getTime() <= Date.now()
    const recent = !!o.lastCheckedAt && Date.now() - o.lastCheckedAt.getTime() < smsConfig.statusMinIntervalMs
    if (!force && recent && !expired) return o // sağlayıcı limitini koru
    let p: prov.CheckResult | null = null
    try { p = await prov.check(o.providerOrderId) } catch {}
    await db.update(smsOrders).set({ lastCheckedAt: new Date() }).where(eq(smsOrders.id, o.id))
    if (p?.state === 'CODE') await markCode(o, { code: p.code })
    else if (p?.state === 'CANCELED') await refundOnce(o.id, ['ACTIVE'], 'FAILED')
    else if (expired) await expire(o)
  }
  return (await reload(o.id))!
}

export async function getOrder(userId: string, id: string) {
  const [o] = await db.select().from(smsOrders).where(and(eq(smsOrders.id, id), eq(smsOrders.userId, userId)))
  if (!o) throw new SmsError('NOT_FOUND', 'Sipariş bulunamadı', 404)
  return toView(await syncOrder(o))
}

/* ---------- İptal: kod geldiyse KESİN RED, iade yok ---------- */
export async function cancelOrder(userId: string, id: string) {
  let [o] = await db.select().from(smsOrders).where(and(eq(smsOrders.id, id), eq(smsOrders.userId, userId)))
  if (!o) throw new SmsError('NOT_FOUND', 'Sipariş bulunamadı', 404)
  o = await syncOrder(o, true) // son anda düşen kodu yakala
  if (o.status === 'CODE_RECEIVED' || o.codeReceivedAt) throw new SmsError('CANCEL_LOCKED', 'Kod geldiği için iptal edilemez', 409)
  if (o.status === 'CANCELED') return toView(o)
  if (o.status !== 'ACTIVE') throw new SmsError('NOT_CANCELABLE', 'Sipariş iptal edilebilir durumda değil', 409)

  const claim = await db
    .update(smsOrders).set({ status: 'CANCELING', updatedAt: new Date() })
    .where(and(eq(smsOrders.id, id), eq(smsOrders.status, 'ACTIVE'), isNull(smsOrders.codeReceivedAt)))
    .returning({ id: smsOrders.id })
  if (claim.length !== 1) throw new SmsError('CANCEL_LOCKED', 'Sipariş durumu değişti', 409)

  const r = await providerCancel(o) // sağlayıcı: kod geldiyse EARLY_CANCEL_DENIED
  if (r === 'CODE') {
    const p = await prov.check(o.providerOrderId!).catch(() => null)
    await markCode(o, { code: p?.code })
    throw new SmsError('CANCEL_LOCKED', 'Kod geldiği için iptal edilemez', 409)
  }
  if (r === null) { await revert(id, 'CANCELING'); throw new SmsError('PROVIDER_ERROR', 'İptal şu an yapılamadı, tekrar deneyin', 502) }
  await refundOnce(id, ['CANCELING'], 'CANCELED')
  return toView((await reload(id))!)
}

/* ---------- Webhook (kod_received / cancelled) ---------- */
export async function handleWebhook(e: { event: string; activationId?: string; code?: string | null; text?: string | null }) {
  if (!e.activationId) return
  const [o] = await db.select().from(smsOrders).where(and(eq(smsOrders.provider, 'turonay'), eq(smsOrders.providerOrderId, String(e.activationId))))
  if (!o) return
  if (e.event === 'code_received') await markCode(o, { code: e.code, text: e.text })
  else if (e.event === 'cancelled') await refundOnce(o.id, ['ACTIVE'], 'FAILED') // kendi iptalimizde (CANCELING) etkisiz
}

/* ---------- Cron: takılan siparişleri temizle ---------- */
export async function sweep() {
  const stale = new Date(Date.now() - 2 * 60_000)
  const active = await db.select().from(smsOrders).where(and(eq(smsOrders.status, 'ACTIVE'), lte(smsOrders.expiresAt, new Date()))).limit(30)
  for (const o of active) await syncOrder(o, true)
  const prov2 = await db.select().from(smsOrders).where(and(eq(smsOrders.status, 'PROVISIONING'), lte(smsOrders.createdAt, stale))).limit(50)
  for (const o of prov2) await refundOnce(o.id, ['PROVISIONING'], 'FAILED')
  await db.update(smsOrders).set({ status: 'ACTIVE', updatedAt: new Date() }).where(and(eq(smsOrders.status, 'CANCELING'), lte(smsOrders.updatedAt, stale)))
  const exp = await db.select().from(smsOrders).where(and(eq(smsOrders.status, 'EXPIRING'), lte(smsOrders.updatedAt, stale))).limit(30)
  for (const o of exp) await revert(o.id, 'EXPIRING') // bir sonraki turda yeniden süre kontrolü
  return { active: active.length, provisioning: prov2.length, expiring: exp.length }
}

/* ---------- İstemciye giden görünüm (maliyet/provider id yok) ---------- */
export function toView(o: SmsOrder) {
  return {
    id: o.id, service: o.service, serviceLabel: serviceLabel(o.service), country: o.country, phone: o.phone, status: o.status,
    chargedAmountTry: o.chargedAmountTry, code: o.code,
    expiresAt: o.expiresAt?.toISOString() ?? null, serverNow: new Date().toISOString(),
    canCancel: o.status === 'ACTIVE' && !o.codeReceivedAt,
    refunded: !!o.refundedAt,
  }
}
