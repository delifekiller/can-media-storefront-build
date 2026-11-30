/** Sağlayıcı: Turonay resmi API (handler_api). Anahtar yalnızca sunucuda, Vercel env'den okunur. */
export const smsConfig = {
  get apiKey(): string {
    const k = process.env.TURONAY_API_KEY
    if (!k) throw new Error('TURONAY_API_KEY tanımlı değil')
    return k
  },
  baseUrl: process.env.TURONAY_BASE_URL ?? 'https://turonay.com/api/',
  webhookSecret: process.env.TURONAY_WEBHOOK_SECRET ?? '',
  verificationSeconds: 300,          // müşteri için 5 dk (sunucuda expiresAt)
  catalogCacheMs: 60_000,            // sağlayıcı limiti: dk'da 60 istek, cache şart
  statusMinIntervalMs: 4_000,        // aynı sipariş için sağlayıcıya en sık 4 sn'de bir sor
  maxActiveOrdersPerUser: 3,
}

/** Görünen ad. Listede olmayan servis kodu büyük harfle gösterilir; istediğini ekle. */
export const SERVICE_LABELS: Record<string, string> = {
  wa: 'WhatsApp', tg: 'Telegram', ig: 'Instagram', fb: 'Facebook', go: 'Google', tw: 'X (Twitter)',
  lf: 'TikTok', ds: 'Discord', nf: 'Netflix', vi: 'Viber', vk: 'VKontakte', am: 'Amazon',
  mm: 'Microsoft', ub: 'Uber', oi: 'Tinder', wb: 'WeChat', mt: 'Steam', dr: 'OpenAI / ChatGPT',
}
export const serviceLabel = (code: string) => SERVICE_LABELS[code] ?? code.toUpperCase()

/** Katalogda hiç gösterilmeyecek servis kodları */
export const HIDDEN_SERVICES: string[] = []

/** ====== FİYAT / KÂR AYARLARI (tek yer) — maliyet Turonay'dan TL gelir ====== */
export const PRICING = {
  highProfit: { services: ['wa', 'ig'], flatPriceTry: 300, minCostMultiplier: 3 },
  standard: { minPriceTry: 10, maxPriceTry: 20, costMultiplier: 1.8, minCostMultiplierGuard: 1.05 },
}

/** Sunucuda satış fiyatı (TL). null => zararına olacağı için satılmaz. */
export function calculatePriceTry(serviceCode: string, costTry: number): number | null {
  if (PRICING.highProfit.services.includes(serviceCode)) {
    return Math.max(PRICING.highProfit.flatPriceTry, Math.ceil(costTry * PRICING.highProfit.minCostMultiplier))
  }
  const s = PRICING.standard
  const p = Math.min(s.maxPriceTry, Math.max(s.minPriceTry, Math.ceil(costTry * s.costMultiplier)))
  return costTry * s.minCostMultiplierGuard > p ? null : p
}
