import { sweep } from '@/lib/sms/order-service'

export const dynamic = 'force-dynamic'

// Her dakika çağır: Authorization: Bearer $SMS_CRON_SECRET
export async function GET(req: Request) {
  const secret = process.env.SMS_CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return Response.json({ error: 'UNAUTHORIZED' }, { status: 401 })
  return Response.json(await sweep())
}
