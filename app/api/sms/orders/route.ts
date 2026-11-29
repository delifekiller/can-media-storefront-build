import { getSessionUser } from '@/lib/sms/session'
import { createOrder } from '@/lib/sms/order-service'
import { fail } from '@/lib/sms/http'

export const dynamic = 'force-dynamic'

// Body'de FİYAT YOK: sadece service, country, clientRequestId
export async function POST(req: Request) {
  try {
    const user = await getSessionUser()
    if (!user) return Response.json({ error: 'UNAUTHORIZED' }, { status: 401 })
    const { service, country, clientRequestId } = await req.json()
    return Response.json(await createOrder(user.id, { service, country, clientRequestId }))
  } catch (e) { return fail(e) }
}
