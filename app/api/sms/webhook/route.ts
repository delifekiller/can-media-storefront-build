import { createHmac, timingSafeEqual } from 'crypto'
import { handleWebhook } from '@/lib/sms/order-service'
import { smsConfig } from '@/lib/sms/config'

export const dynamic = 'force-dynamic'

// Turonay profil > Webhook alanına: https://SITENIZ/api/sms/webhook  (+ gizli anahtar = TURONAY_WEBHOOK_SECRET)
export async function POST(req: Request) {
  const secret = smsConfig.webhookSecret
  if (!secret) return new Response('webhook disabled', { status: 404 })
  const raw = await req.text() // HAM gövde
  const ts = req.headers.get('x-turonay-timestamp') ?? ''
  const sig = req.headers.get('x-turonay-signature') ?? ''
  if (!/^\d+$/.test(ts) || Math.abs(Date.now() / 1000 - Number(ts)) > 300) return new Response('stale', { status: 400 })
  const expected = 'sha256=' + createHmac('sha256', secret).update(`${ts}.${raw}`).digest('hex')
  const a = Buffer.from(expected), b = Buffer.from(sig)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return new Response('bad signature', { status: 401 })
  try { await handleWebhook(JSON.parse(raw)) } catch (e) { console.error('[sms webhook]', e); return new Response('error', { status: 500 }) }
  return new Response('ok', { status: 200 })
}
