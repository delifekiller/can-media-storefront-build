import { getSessionUser } from '@/lib/sms/session'
import { getCatalog, getServiceCountries } from '@/lib/sms/order-service'
import { fail } from '@/lib/sms/http'

export const dynamic = 'force-dynamic'

// /api/sms/catalog            -> tüm servisler (en düşük satış fiyatıyla)
// /api/sms/catalog?service=wa -> o servisin ülkeleri ve satış fiyatları
export async function GET(req: Request) {
  try {
    if (!(await getSessionUser())) return Response.json({ error: 'UNAUTHORIZED' }, { status: 401 })
    const service = new URL(req.url).searchParams.get('service')
    return Response.json(service ? await getServiceCountries(service) : await getCatalog())
  } catch (e) { return fail(e) }
}
