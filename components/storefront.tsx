'use client'

import { useMemo, useState } from 'react'
import { ArrowDown, ArrowRight, Gamepad2, Headphones, Menu, MessageCircle, Plus, Search, Send, ShieldCheck, ShoppingBag, Sparkles, X, Zap } from 'lucide-react'
import { CartDrawer } from '@/components/storefront/cart-drawer'
import { ChatWidget } from '@/components/storefront/chat-widget'
import { ProductCard } from '@/components/storefront/product-card'
import { products, type Product } from '@/lib/products'
import { createTelegramLink, createWhatsAppLink } from '@/lib/contact'

const categories = ['Tümü', 'Dijital Kod', 'Oyun Hesabı', 'Hizmet']
const contactUrl = createWhatsAppLink()
const telegramUrl = createTelegramLink()

export function Storefront() {
  const [category, setCategory] = useState('Tümü')
  const [query, setQuery] = useState('')
  const [cart, setCart] = useState<Record<string, number>>({})
  const [cartOpen, setCartOpen] = useState(false)
  const [selected, setSelected] = useState<Product | null>(null)

  const visibleProducts = useMemo(() => products.filter((product) => {
    const matchesCategory = category === 'Tümü' || product.category === category
    const matchesQuery = `${product.title} ${product.description} ${product.category}`.toLocaleLowerCase('tr').includes(query.toLocaleLowerCase('tr'))
    return matchesCategory && matchesQuery
  }), [category, query])

  const cartItems = products.filter((product) => cart[product.id]).map((product) => ({ ...product, quantity: cart[product.id] }))
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const updateQuantity = (id: string, amount: number) => setCart((current) => {
    const nextQuantity = (current[id] ?? 0) + amount
    if (nextQuantity <= 0) {
      const next = { ...current }
      delete next[id]
      return next
    }
    return { ...current, [id]: nextQuantity }
  })
  const addToCart = (product: Product) => setCart((current) => ({ ...current, [product.id]: (current[product.id] ?? 0) + 1 }))

  return (
    <main className="min-h-screen overflow-hidden bg-[#09090d] text-white">
      <div className="announcement"><span className="announcement-dot" /> Dijital dünyana hoş geldin <span className="announcement-divider" /> Güvenli alışveriş, anında teslimat</div>
      <header className="site-header">
        <div className="header-inner">
          <a href="#anasayfa" className="brand" aria-label="CAN MEDIA ana sayfa"><span className="brand-mark">C<span>M</span></span><span className="brand-name">CAN<span>MEDIA</span></span></a>
          <nav className="desktop-nav" aria-label="Ana navigasyon">
            <a className="nav-active" href="#urunler">Mağaza</a><a href="#neden-biz">Neden biz?</a><a href="#iletisim">İletişim</a>
          </nav>
          <label className="header-search"><Search size={16} aria-hidden="true"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ürün ara..." aria-label="Ürün ara"/><kbd>⌘ K</kbd></label>
          <button className="cart-trigger" onClick={() => setCartOpen(true)} aria-label={`Sepeti aç, ${cartCount} ürün`}><ShoppingBag size={18}/><span className="cart-label">Sepet</span><span className="cart-count">{cartCount}</span></button>
          <a className="header-contact" href={contactUrl} target="_blank" rel="noreferrer"><MessageCircle size={16}/> <span>@cankay4</span></a>
          <button className="mobile-menu" aria-label="Ürünlere git" onClick={() => document.getElementById('urunler')?.scrollIntoView({ behavior: 'smooth' })}><Menu/></button>
        </div>
      </header>

      <section id="anasayfa" className="hero-shell">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={14}/> OYUNUN YENİ ADRESİ</div>
          <h1>Dijital dünyanda<br/><span>seviye atla.</span></h1>
          <p>Oyun keyfini bir üst seviyeye taşıyan dijital ürünler, hızlı teslimat ve güvenli alışveriş tek yerde.</p>
          <div className="hero-actions"><a href="#urunler" className="button-primary">Ürünleri İncele <ArrowRight size={17}/></a><a href={contactUrl} target="_blank" rel="noreferrer" className="button-secondary">İletişime Geç <ArrowDown size={15}/></a></div>
          <div className="hero-proof"><div className="avatar-stack"><i>C</i><i>M</i><i>+</i></div><span><strong>Güvenle tercih ediliyor</strong><small>Oyuncuların dijital marketi</small></span><span className="proof-stars">★★★★★</span></div>
        </div>
        <div className="hero-art"><img className="hero-logo-art" src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Neon%20Mor%20CM%20Logosu-7qwHAV5r51PxI0jShDLMpwnxffBLwd.png" alt="CAN MEDIA neon mor CM marka logosu"/><div className="floating-chip chip-top"><Zap size={15}/> HIZLI TESLİMAT</div><div className="floating-chip chip-bottom"><ShieldCheck size={16}/> GÜVENLİ ÖDEME</div></div>
        <div className="hero-bottom"><div className="scroll-hint"><span className="scroll-line"/> Keşfetmeye başla</div><div className="hero-index">01 <span>/</span> 03</div></div>
      </section>

      <section className="trust-strip" id="neden-biz" aria-label="Mağaza avantajları"><div><Zap/><span><strong>Anında teslimat</strong><small>Hızlı ve pratik</small></span></div><div><ShieldCheck/><span><strong>Güvenli alışveriş</strong><small>Gönül rahatlığıyla</small></span></div><div><Headphones/><span><strong>Her zaman destek</strong><small>Yanınızda bir ekip</small></span></div><div><Gamepad2/><span><strong>Özenle seçilmiş</strong><small>Kaliteli dijital ürünler</small></span></div></section>

      <section className="products-section" id="urunler">
        <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-dash"/> CAN MEDIA SEÇKİSİ</div><h2>Öne çıkan <span>ürünler.</span></h2><p>Oyun deneyimini tamamlayacak dijital favorilerini keşfet.</p></div><a className="all-products" href="#urunler">Tüm ürünler <ArrowRight size={16}/></a></div>
        <div className="product-toolbar"><div className="category-tabs" role="tablist" aria-label="Ürün kategorileri">{categories.map((item) => <button key={item} role="tab" aria-selected={category === item} className={category === item ? 'category-tab active' : 'category-tab'} onClick={() => setCategory(item)}>{item}</button>)}</div><span className="result-count">{visibleProducts.length} ürün</span></div>
        {visibleProducts.length ? <div className="product-grid">{visibleProducts.map((product) => <ProductCard key={product.id} product={product} onAdd={addToCart} onDetails={setSelected}/>)}</div> : <div className="empty-results"><Search size={24}/><p>Aramana uygun ürün bulamadık.</p><button onClick={() => { setQuery(''); setCategory('Tümü') }}>Filtreleri temizle</button></div>}
      </section>

      <section className="contact-banner" id="iletisim"><div className="contact-orb" aria-hidden="true"/><div><div className="eyebrow"><span className="eyebrow-dash"/> BİR MESAJ KADAR YAKIN</div><h2>Aklında bir şey mi var?</h2><p>WhatsApp veya Telegram üzerinden bize yaz.</p></div><div className="contact-actions"><a href={contactUrl} target="_blank" rel="noreferrer" className="button-primary">WhatsApp&apos;tan yaz <MessageCircle size={17}/></a><a href={telegramUrl} target="_blank" rel="noreferrer" className="button-telegram">Telegram&apos;dan yaz <Send size={17}/></a></div></section>

      <footer className="site-footer"><a href="#anasayfa" className="brand"><span className="brand-mark">C<span>M</span></span><span className="brand-name">CAN<span>MEDIA</span></span></a><p>Dijital oyun dünyasında yanında.</p><div className="footer-links"><a href="#mesafeli">Mesafeli Satış</a><a href="#iade">İade Koşulları</a><a href="#gizlilik">Gizlilik</a><a href={contactUrl} target="_blank" rel="noreferrer">WhatsApp</a><a href={telegramUrl} target="_blank" rel="noreferrer">Telegram</a></div><small>© {new Date().getFullYear()} CAN MEDIA. Tüm hakları saklıdır.</small></footer>

      <a className="whatsapp-float" href={contactUrl} target="_blank" rel="noreferrer" aria-label="WhatsApp üzerinden @cankay4 ile iletişime geç"><MessageCircle size={22}/><span>Yardım mı lazım?</span></a>
      <ChatWidget />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} items={cartItems} subtotal={subtotal} onQuantity={updateQuantity}/>
      {selected && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null) }}><section className="detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title"><button className="icon-button modal-close" onClick={() => setSelected(null)} aria-label="Detayı kapat"><X/></button><div className={`product-visual ${selected.visual} detail-visual`}><span className="visual-orbit"/><span className="visual-symbol">{selected.symbol}</span><span className="visual-label">CAN MEDIA / DIGITAL</span></div><span className="product-category">{selected.category}</span><h2 id="detail-title">{selected.title}</h2><p>{selected.description}</p><div className="detail-bottom"><strong>{selected.price.toLocaleString('tr-TR')} ₺</strong><button className="button-primary" onClick={() => { addToCart(selected); setSelected(null); setCartOpen(true) }}>Sepete ekle <Plus size={17}/></button></div></section></div>}
    </main>
  )
}
