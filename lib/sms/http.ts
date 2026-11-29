import { SmsError } from './order-service'

export function fail(e: unknown) {
  if (e instanceof SmsError) return Response.json({ error: e.code, message: e.message }, { status: e.http })
  console.error('[sms]', e)
  return Response.json({ error: 'SERVER', message: 'Sunucu hatası' }, { status: 500 })
}
