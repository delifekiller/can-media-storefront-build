import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import type { Product } from '@/lib/products'

type CartItem = Product & { quantity: number }
const SHOPIER_STORE_URL = 'https://www.shopier.com/'

export function CartDrawer({ open, onClose, items, subtotal, onQuantity }: { open: boolean; onClose: () => void; items: CartItem[]; subtotal: number; onQuantity: (id: string, amount: number) => void }) {
  if (!open) return null
  return <div className="drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
    <div className="drawer-header"><div><span className="eyebrow"><span className="eyebrow-dash"/> ALIŞVERİŞİN</span><h2 id="cart-title">Sepetim <span>({items.reduce((sum, item) => sum + item.quantity, 0)})</span></h2></div><button className="icon-button" onClick={onClose} aria-label="Sepeti kapat"><X/></button></div>
    {items.length ? <><div className="cart-items">{items.map((item) => <article className="cart-item" key={item.id}><div className={`cart-thumb ${item.visual}`}><span>{item.symbol}</span></div><div className="cart-item-copy"><span className="product-category">{item.category}</span><h3>{item.title}</h3><strong>{(item.price * item.quantity).toLocaleString('tr-TR')} ₺</strong><div className="quantity-control"><button onClick={() => onQuantity(item.id, -1)} aria-label={`${item.title} miktarını azalt`}><Minus size={13}/></button><span>{item.quantity}</span><button onClick={() => onQuantity(item.id, 1)} aria-label={`${item.title} miktarını artır`}><Plus size={13}/></button></div></div><button className="remove-item" onClick={() => onQuantity(item.id, -item.quantity)} aria-label={`${item.title} ürününü kaldır`}><Trash2 size={16}/></button></article>)}</div><div className="drawer-summary"><div className="subtotal-row"><span>Ara toplam</span><strong>{subtotal.toLocaleString('tr-TR')} ₺</strong></div><p>Ödeme adımı Shopier üzerinden güvenle tamamlanır.</p><a className="button-primary checkout-button" href={SHOPIER_STORE_URL} target="_blank" rel="noreferrer">Shopier ile Ödemeye Geç <ShoppingBag size={17}/></a><button className="continue-shopping" onClick={onClose}>Alışverişe devam et</button></div></> : <div className="cart-empty"><div className="empty-bag"><ShoppingBag/></div><h3>Sepetin şimdilik boş.</h3><p>Beğendiğin ürünleri ekle, alışverişe başlayalım.</p><button className="button-primary" onClick={onClose}>Ürünleri keşfet <Plus size={16}/></button></div>}
  </aside></div>
}
