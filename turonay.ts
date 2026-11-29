import { smsConfig } from './config'

export class ProviderError extends Error {
  constructor(public code: string, public raw: string) { super(`Turonay: ${raw}`) }
}

// POST + form body: API anahtarı URL'de / loglarda görünmez
async function call(params: Record<string, string>): Promise<string> {
  const res = await fetch(smsConfig.baseUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ api_key: smsConfig.apiKey, ...params }),
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  })
  const text = (await res.text()).trim()
  if (res.status === 429) throw new ProviderError('RATE_LIMIT', text)
  return text
}
const asJson = <T>(t: string): T => {
  try { return JSON.parse(t) as T } catch { throw new ProviderError(t.split(':')[0] || 'BAD_RESPONSE', t) }
}

export type PriceRow = { country: string; service: string; cost: number; count: number }

/** {"62":{"wa":{"cost":12.5,"count":7}}} -> düz liste. Parametresiz çağrı = TÜM servisler/ülkeler. */
export async function getPrices(opts: { service?: string; country?: string } = {}): Promise<PriceRow[]> {
  const params: Record<string, string> = { action: 'getPrices' }
  if (opts.service) params.service = opts.service
  if (opts.country) params.country = opts.country
  const json = asJson<Record<string, Record<string, { cost: number; count: number }>>>(await call(params))
  const rows: PriceRow[] = []
  for (const [country, services] of Object.entries(json))
    for (const [service, v] of Object.entries(services ?? {}))
      if (v && typeof v.cost === 'number') rows.push({ country, service, cost: Number(v.cost), count: Number(v.count) })
  return rows
}

export async function getCountries(): Promise<Record<string, string>> {
  const json = asJson<Record<string, { id: number; eng: string }>>(await call({ action: 'getCountries' }))
  return Object.fromEntries(Object.entries(json).map(([id, v]) => [id, v.eng]))
}

/** maxPrice: bizim gördüğümüz maliyetin üstüne çıkılırsa satın alma yapılmaz */
export async function buy(service: string, country: string, maxPriceTry: number) {
  const max = (Math.ceil(maxPriceTry * 100) / 100).toFixed(2)
  const t = await call({ action: 'getNumberV2', service, country, maxPrice: max })
  if (!t.startsWith('{')) throw new ProviderError(t.split(':')[0], t)
  const j = JSON.parse(t) as { activationId: string; phoneNumber: string }
  return { id: String(j.activationId), phone: String(j.phoneNumber) }
}

export type CheckResult = { state: 'WAIT' | 'CODE' | 'CANCELED'; code?: string }
export async function check(id: string): Promise<CheckResult> {
  const t = await call({ action: 'getStatus', id })
  if (t.startsWith('STATUS_OK:') || t.startsWith('STATUS_WAIT_RETRY:')) return { state: 'CODE', code: t.split(':')[1] }
  if (t === 'STATUS_WAIT_CODE') return { state: 'WAIT' }
  if (t === 'STATUS_CANCEL') return { state: 'CANCELED' }
  throw new ProviderError(t.split(':')[0], t)
}

/** 'CODE' => kod zaten geldi, iptal REDDEDİLDİ (EARLY_CANCEL_DENIED) */
export async function cancel(id: string): Promise<'CANCELED' | 'CODE'> {
  const t = await call({ action: 'setStatus', id, status: '8' })
  if (t === 'ACCESS_CANCEL') return 'CANCELED'
  if (t.startsWith('EARLY_CANCEL_DENIED')) return 'CODE'
  throw new ProviderError(t.split(':')[0], t)
}
export const finish = (id: string) => call({ action: 'setStatus', id, status: '6' })
