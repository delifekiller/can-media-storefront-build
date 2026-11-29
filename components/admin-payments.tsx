'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, RefreshCw } from 'lucide-react'

type PendingPayment = {
  id: string
  shopierOrderId: string
  buyerEmail: string
  orderNote: string
  amount: number
  createdAt: string
}

export function AdminPayments({ payments }: { payments: PendingPayment[] }) {
  const router = useRouter()
  const [busyId, setBusyId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function approve(paymentId: string, formData: FormData) {
    setBusyId(paymentId)
    setMessage('')
    setError('')

    try {
      const response = await fetch('/api/admin/approve-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentId, email: String(formData.get(`email-${paymentId}`) ?? '') }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'İşlem tamamlanamadı.')
      setMessage('Ödeme onaylandı ve bakiye kullanıcı hesabına aktarıldı.')
      router.refresh()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'İşlem tamamlanamadı.')
    } finally {
      setBusyId(null)
    }
  }

  if (payments.length === 0) {
    return <div className="account-empty"><Check size={20} /><strong>Bekleyen ödeme yok</strong><span>Eşleşmeyen Shopier bildirimleri bu sayfada görünür.</span></div>
  }

  return <>
    {message && <p className="account-success" role="status">{message}</p>}
    {error && <p className="account-error" role="alert">{error}</p>}
    <div className="admin-payment-list">
      {payments.map((payment) => <article className="admin-payment-card" key={payment.id}>
        <div className="admin-payment-heading">
          <div><span className="account-eyebrow">SHOPIER SİPARİŞİ</span><h2>{payment.shopierOrderId}</h2></div>
          <strong>{payment.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</strong>
        </div>
        <dl className="admin-payment-details">
          <div><dt>Ödeme e-postası</dt><dd>{payment.buyerEmail}</dd></div>
          <div><dt>Sipariş notu</dt><dd>{payment.orderNote || 'Not eklenmemiş'}</dd></div>
          <div><dt>Tarih</dt><dd>{new Date(payment.createdAt).toLocaleString('tr-TR')}</dd></div>
        </dl>
        <form className="admin-approve-form" action={(formData) => approve(payment.id, formData)}>
          <label htmlFor={`email-${payment.id}`}>Bakiyenin aktarılacağı doğrulanmış e-posta</label>
          <input id={`email-${payment.id}`} name={`email-${payment.id}`} type="email" required maxLength={320} defaultValue={payment.buyerEmail} />
          <button type="submit" className="button-primary" disabled={busyId === payment.id}>
            {busyId === payment.id ? <RefreshCw size={15} className="spin-icon" /> : <Check size={15} />}
            {busyId === payment.id ? 'Onaylanıyor…' : 'Bakiyeyi onayla'}
          </button>
        </form>
      </article>)}
    </div>
  </>
}
