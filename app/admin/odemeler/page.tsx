import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { desc, eq } from 'drizzle-orm'
import Link from 'next/link'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { AdminPayments } from '@/components/admin-payments'
import { auth } from '@/lib/auth'
import { isAdminUser } from '@/lib/admin-auth'
import { db } from '@/lib/db'
import { paymentTransactions } from '@/lib/db/schema'

export const metadata: Metadata = { title: 'Ödeme Yönetimi — CAN MEDIA' }

export default async function AdminPaymentsPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/sign-in?callbackURL=%2Fadmin%2Fodemeler')
  if (!isAdminUser(session.user)) notFound()

  const pendingPayments = await db
    .select({
      id: paymentTransactions.id,
      shopierOrderId: paymentTransactions.shopierOrderId,
      buyerEmail: paymentTransactions.buyerEmail,
      orderNote: paymentTransactions.orderNote,
      amount: paymentTransactions.amount,
      createdAt: paymentTransactions.createdAt,
    })
    .from(paymentTransactions)
    .where(eq(paymentTransactions.status, 'unmatched_pending'))
    .orderBy(desc(paymentTransactions.createdAt))
    .limit(100)

  return (
    <main className="account-page">
      <div className="account-orb" aria-hidden="true" />
      <div className="account-container">
        <header className="account-header">
          <Link href="/" className="account-brand"><span className="account-brand-mark">CM</span><span>CAN MEDIA</span></Link>
          <Link href="/bakiye-yukle" className="account-nav-link">Hesabıma dön</Link>
        </header>
        <Link href="/bakiye-yukle" className="account-back"><ArrowLeft size={15} /> Hesaba dön</Link>
        <section className="admin-page-heading">
          <span className="account-eyebrow"><ShieldCheck size={14} /> YÖNETİCİ ALANI</span>
          <h1>Eşleşmeyen ödemeler.</h1>
          <p>Ödeme aktarımını yalnızca Shopier siparişini ve doğrulanmış hedef hesabı kontrol ettikten sonra onayla.</p>
        </section>
        <AdminPayments payments={pendingPayments.map((payment) => ({ ...payment, createdAt: payment.createdAt.toISOString() }))} />
      </div>
    </main>
  )
}
