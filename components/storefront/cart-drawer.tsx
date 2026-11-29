'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, LoaderCircle, Minus, Plus, ShoppingBag, Trash2, WalletCards, X } from 'lucide-react'
import type { Product } from '@/lib/products'

type CartItem = Product & { quantity: number }
type CheckoutResult = { orderId: string; amount: number; balance: number }
type CheckoutError = { message: string; href?: string; action?: string }

export function CartDrawer({ open, onClose, items, subtotal, onQuantity, onPurchaseComplete }: {
  open: boolean
  onClose: () => void
  items: CartItem[]
  subtotal: number
  onQuantity: (id: string, amount: number) => void
  onPurchaseComplete: () => void
}) {
  const [isPurchasing, setIsPurchasing] = useState(false)
  const [checkoutError, setCheckoutError] = useState<CheckoutError | null>(null)
  const [purchase, setPurchase] = useState<CheckoutResult | null>(null)
  const requestRef = useRef<{ fingerprint: string; id: string } | null>(null)
  const fingerprint = JSON.stringify(items.map(({ id, quantity }) => [id, quantity]).sort(([first], [second]) => String(first).localeCompare(String(second))))

  async function checkout() {
    if (isPurchasing || items.length === 0) return
    setIsPurchasing(true)
    setCheckoutError(null)

    const requestId = requestRef.current?.fingerprint === fingerprint
      ? requestRef.current.id
      : crypto.randomUUID()
    requestRef.current = { fingerprint, id: requestId }

    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientRequestId: requestId,
          items: items.map(({ id, quantity }) => ({ id, quantity })),
        }),
      })
      const result = await response.json() as CheckoutResult & { error?: string; message?: string }

      if (response.status === 402) {
        setCheckoutError({
          message: result.message ?? 'Bakiyen bu siparişi tamamlamak için yetersiz.',
          href: '/bakiye-yukle',
          action: 'Yeni sekmede bakiye yükle',
        })
        return
      }
      if (response.status === 401) {
        setCheckoutError({
          message: result.error ?? 'Satın alma için hesabına giriş yapmalısın.',
          href: '/sign-in?callbackURL=%2F',
          action: 'Yeni sekmede giriş yap',
        })
        return
      }
      if (!response.ok || !result.orderId) {
        setCheckoutError({ message: result.error ?? result.message ?? 'Satın alma tamamlanamadı. Lütfen tekrar dene.' })
        return
      }

      setPurchase(result)
      requestRef.current = null
      onPurchaseComplete()
    } catch {
      setCheckoutError({ message: 'Bağlantı kurulamadı. Tekrar denediğinde aynı sipariş güvenle kontrol edilir.' })
    } finally {
      setIsPurchasing(false)
    }
  }

  if (!open) return null

  return <div className="drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
    <div className="drawer-header"><div><span className="eyebrow"><span className="eyebrow-dash"/> ALIŞVERİŞİN</span><h2 id="cart-title">Sepetim <span>({items.reduce((sum, item) => sum + item.quantity, 0)})</span></h2></div><button className="icon-button" onClick={onClose} aria-label="Sepeti kapat"><X/></button></div>
    {purchase ? <section className="checkout-success" role="status" aria-live="polite">
      <div className="checkout-success-icon"><CheckCircle2 aria-hidden="true"/></div>
      <span className="eyebrow">SİPARİŞ TAMAMLANDI</span>
      <h3>Satın alımın başarılı.</h3>
      <p>{purchase.amount.toLocaleString('tr-TR')} ₺ bakiyenden tahsil edildi.</p>
      <div className="checkout-order-reference"><span>SİPARİŞ NUMARASI</span><strong>{purchase.orderId}</strong></div>
      <p className="checkout-balance"><WalletCards aria-hidden="true"/> Kalan bakiye: {purchase.balance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</p>
      <button className="button-primary checkout-success-button" onClick={onClose}>Alışverişe devam et</button>
    </section> : items.length ? <><div className="cart-items">{items.map((item) => <article className="cart-item" key={item.id}><div className={`cart-thumb ${item.visual}`}><span>{item.symbol}</span></div><div className="cart-item-copy"><span className="product-category">{item.category}</span><h3>{item.title}</h3><strong>{(item.price * item.quantity).toLocaleString('tr-TR')} ₺</strong><div className="quantity-control"><button onClick={() => onQuantity(item.id, -1)} aria-label={`${item.title} miktarını azalt`}><Minus size={13}/></button><span>{item.quantity}</span><button onClick={() => onQuantity(item.id, 1)} aria-label={`${item.title} miktarını artır`}><Plus size={13}/></button></div></div><button className="remove-item" onClick={() => onQuantity(item.id, -item.quantity)} aria-label={`${item.title} ürününü kaldır`}><Trash2 size={16}/></button></article>)}</div><div className="drawer-summary"><div className="subtotal-row"><span>Toplam</span><strong>{subtotal.toLocaleString('tr-TR')} ₺</strong></div><p>Ödeme, CAN MEDIA hesabındaki bakiyenden güvenle alınır.</p>
      {checkoutError && <div className="checkout-feedback" role="alert"><p>{checkoutError.message}</p>{checkoutError.href && <Link className="checkout-recovery-link" href={checkoutError.href} target="_blank" rel="noopener noreferrer">{checkoutError.action}</Link>}</div>}
      <button className="button-primary checkout-button" type="button" onClick={checkout} disabled={isPurchasing} aria-live="polite">{isPurchasing ? <LoaderCircle className="checkout-spinner" size={17} aria-hidden="true"/> : <ShoppingBag size={17} aria-hidden="true"/>}{isPurchasing ? 'Satın alma işleniyor…' : 'Bakiyemle satın al'}</button><button className="continue-shopping" onClick={onClose}>Alışverişe devam et</button></div></> : <div className="cart-empty"><div className="empty-bag"><ShoppingBag/></div><h3>Sepetin şimdilik boş.</h3><p>Beğendiğin ürünleri ekle, alışverişe başlayalım.</p><button className="button-primary" onClick={onClose}>Ürünleri keşfet <Plus size={16}/></button></div>}
  </aside></div>
}
