import { getSessionUser } from '@/lib/sms/session'
import { cancelOrder } from '@/lib/sms/order-service'
import { fail } from '@/lib/sms/http'

export const dynamic = 'force-dynamic'

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSessionUser()
    if (!user) return Response.json({ error: 'UNAUTHORIZED' }, { status: 401 })
    return Response.json(await cancelOrder(user.id, (await params).id))
  } catch (e) { return fail(e) }
}
