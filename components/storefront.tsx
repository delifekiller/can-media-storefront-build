'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Check, Gamepad2, Globe2, Headphones, Menu, Plus, Search, Send, ShieldCheck, ShoppingBag, Sparkles, Star, X, Zap } from 'lucide-react'
import { CartDrawer } from '@/components/storefront/cart-drawer'
import { ChatWidget } from '@/components/storefront/chat-widget'
import { ProductCard } from '@/components/storefront/product-card'
import { products, type Product } from '@/lib/products'
import { createTelegramLink, createWhatsAppLink } from '@/lib/contact'

const categories = ['Tümü', 'Dijital Kod', 'Oyun Hesabı', 'Hizmet']
const contactUrl = createWhatsAppLink()
const telegramUrl = createTelegramLink()

function normalizeSearchText(value: string) {
  return value.toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

export function Storefront() {
  const [category, setCategory] = useState('Tümü')
  const [query, setQuery] = useState('')
  const [cart, setCart] = useState<Record<string, number>>({})
  const [cartOpen, setCartOpen] = useState(false)
  const [selected, setSelected] = useState<Product | null>(null)
  const [addedProduct, setAddedProduct] = useState<Product | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const visibleProducts = useMemo(() => products.filter((product) => {
    const matchesCategory = category === 'Tümü' || product.category === category
    const searchableText = normalizeSearchText(`${product.title} ${product.description} ${product.category}`)
    const matchesQuery = searchableText.includes(normalizeSearchText(query.trim()))
    return matchesCategory && matchesQuery
  }), [category, query])

  const handleSearch = (value: string) => {
    setQuery(value)
    setCategory('Tümü')
    if (value.trim()) document.getElementById('urunler')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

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
  const addToCart = (product: Product) => {
    setCart((current) => ({ ...current, [product.id]: (current[product.id] ?? 0) + 1 }))
    setAddedProduct(product)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setAddedProduct(null), 2800)

    try {
      const audioContext = new window.AudioContext()
      const playTone = (frequency: number, startAt: number) => {
        const oscillator = audioContext.createOscillator()
        const gain = audioContext.createGain()
        oscillator.type = 'sine'
        oscillator.frequency.value = frequency
        gain.gain.setValueAtTime(0.0001, startAt)
        gain.gain.exponentialRampToValueAtTime(0.12, startAt + 0.02)
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.18)
        oscillator.connect(gain)
        gain.connect(audioContext.destination)
        oscillator.start(startAt)
        oscillator.stop(startAt + 0.19)
      }
      playTone(587.33, audioContext.currentTime)
      playTone(783.99, audioContext.currentTime + 0.11)
      window.setTimeout(() => void audioContext.close(), 500)
    } catch {
      // Audio is optional; the visual confirmation still appears when unavailable.
    }
  }

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current)
  }, [])

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchInputRef.current?.focus()
      }
    }

    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  return (
    <main className="min-h-screen overflow-hidden bg-[#09090d] text-white">
      <div className="announcement"><span className="announcement-dot" /> Dijital dünyana hoş geldin <span className="announcement-divider" /> Güvenli alışveriş, anında teslimat</div>
      <header className="site-header">
        <div className="header-inner">
          <a href="#anasayfa" className="brand" aria-label="CAN MEDIA ana sayfa"><span className="brand-mark">CM</span><span className="brand-name">CAN<span>MEDIA</span></span></a>
          <nav className="desktop-nav" aria-label="Ana navigasyon">
            <a className="nav-active" href="#urunler">Mağaza</a><a href="#neden-biz">Neden biz?</a><a href="#sanal-numara">Sanal numara</a><a href="#iletisim">İletişim</a>
          </nav>
          <label className="header-search"><Search size={16} aria-hidden="true"/><input ref={searchInputRef} type="search" value={query} onChange={(event) => handleSearch(event.target.value)} placeholder="Ürün ara..." aria-label="Ürün ara" aria-controls="product-results"/><kbd>Ctrl / ⌘ K</kbd>{query && <button className="search-clear" type="button" onClick={() => handleSearch('')} aria-label="Aramayı temizle"><X size={14}/></button>}</label>
          <button className="cart-trigger" onClick={() => setCartOpen(true)} aria-label={`Sepeti aç, ${cartCount} ürün`}><ShoppingBag size={18}/><span className="cart-label">Sepet</span><span className="cart-count">{cartCount}</span></button>
          <a className="header-contact" href={contactUrl} target="_blank" rel="noreferrer"><img className="whatsapp-logo" src="/whatsapp-logo.svg" alt=""/><span>WhatsApp</span></a><a className="header-telegram" href={telegramUrl} target="_blank" rel="noreferrer" aria-label="Telegram iletişim"><Send size={15}/><span>Telegram</span></a>
          <button className="mobile-menu" aria-label="Ürünlere git" onClick={() => document.getElementById('urunler')?.scrollIntoView({ behavior: 'smooth' })}><Menu/></button>
        </div>
      </header>

      <section id="anasayfa" className="hero-shell">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={14}/> OYUNUN YENİ ADRESİ</div>
          <h1>Dijital dünyanda<br/><span>seviye atla.</span></h1>
          <p>Oyun keyfini bir üst seviyeye taşıyan dijital ürünler, hızlı teslimat ve güvenli alışveriş tek yerde.</p>
          <div className="hero-actions"><a href="#urunler" className="button-primary">Ürünleri İncele <ArrowRight size={17}/></a><a href={contactUrl} target="_blank" rel="noreferrer" className="button-secondary">WhatsApp&apos;tan iletişime geç <img className="whatsapp-logo" src="/whatsapp-logo.svg" alt=""/></a></div>
          <div className="hero-proof"><div className="avatar-stack"><img src="/community-woman.png" alt="CAN MEDIA topluluğundan kullanıcı"/><img src="/community-man.png" alt="CAN MEDIA topluluğundan kullanıcı"/></div><span><strong>Güvenle tercih ediliyor</strong><small>Dijital alışveriş topluluğu</small></span><span className="proof-stars" aria-label="5 üzerinden 5 yıldız">{Array.from({ length: 5 }, (_, index) => <Star key={index} size={12} fill="currentColor" aria-hidden="true"/>)}</span></div>
        </div>
        <div className="hero-art"><div className="hero-monogram" aria-label="CAN MEDIA marka logosu"><span>CM</span><small>CAN MEDIA</small><i aria-hidden="true"/></div><div className="floating-chip chip-top"><Zap size={15}/> HIZLI TESLİMAT</div><div className="floating-chip chip-bottom"><ShieldCheck size={16}/> GÜVENLİ ÖDEME</div></div>
        <div className="hero-bottom"><div className="scroll-hint"><span className="scroll-line"/> Keşfetmeye başla</div><div className="hero-index">01 <span>/</span> 03</div></div>
      </section>

      <section className="why-section" id="neden-biz" aria-labelledby="why-title">
        <header className="why-heading">
          <div className="eyebrow"><span className="eyebrow-dash"/> CAN MEDIA HAKKINDA</div>
          <h2 id="why-title">Hızlı doğrulama, <span>şeffaf kurallar.</span></h2>
        </header>
        <section className="trust-strip" aria-label="Mağaza avantajları"><div><Zap/><span><strong>Anında teslimat</strong><small>Hızlı ve pratik</small></span></div><div><ShieldCheck/><span><strong>Güvenli alışveriş</strong><small>Gönül rahatlığıyla</small></span></div><div><Headphones/><span><strong>Her zaman destek</strong><small>Yanınızda bir ekip</small></span></div><div><Gamepad2/><span><strong>Özenle seçilmiş</strong><small>Kaliteli dijital ürünler</small></span></div></section>
        <div className="why-grid">
          <article className="why-card"><span className="why-card-index">01 / HIZ</span><h3>Saniyeler İçinde Otomatik Kod İletimi</h3><p>Numaranı seçtiğin anda işlem başlar, doğrulama SMS&apos;i sisteme düştüğü an kod bekletilmeden ekranına yansır. Manuel uğraş veya karmaşık adımlar olmadan ihtiyacın olan kodu hızlıca alırsın.</p></article>
          <article className="why-card"><span className="why-card-index">02 / GÜVEN</span><h3>Net Kural, Şeffaf Bakiye Koruması</h3><p>Doğrulama kodu ekranına düştüğü anda iptal hakkı kilitlenir; kod gelmezse, numara kullanılamaz durumdaysa veya 5 dakikalık süre dolarsa kesilen TL tutarı bakiyene tek seferde ve eksiksiz iade edilir. Süre ve iade kuralları sunucu üzerinden kontrol edilir, sürpriz kesinti yaşanmaz.</p></article>
          <article className="why-card"><span className="why-card-index">03 / SEÇENEK</span><h3>Tek Panelde Geniş Uygulama ve Ülke Seçeneği</h3><p>Farklı platformlar ve ülkeler için ayrı ayrı sitelerde zaman kaybetmeden tek bir ekran üzerinden işlem yapabilirsin. Popüler servislerin yanı sıra farklı ihtiyaçlara yönelik seçenekleri tek cüzdandan yönetirsin.</p></article>
          <article className="why-card"><span className="why-card-index">04 / BAKİYE</span><h3>Ortak TL Bakiye ile Kesintisiz Kullanım</h3><p>Yüklediğin TL bakiyesini hem SMS onay işlemlerinde hem de sosyal medya paketlerinde tek cüzdan üzerinden kolayca kullanabilirsin. Bakiyen her zaman net görünür, yaptığın her işlem kayıt altında tutulur.</p></article>
        </div>
      </section>

      <section className="balance-feature" aria-labelledby="balance-title"><img src="/balance-promo.png" alt="CAN MEDIA 300 TL dijital içerik bakiyesi tanıtım görseli"/><div><div className="eyebrow"><span className="eyebrow-dash"/> SHOPIER BAKİYE DESTEĞİ</div><h2 id="balance-title">Bakiyeni kolayca yükle.</h2><p>Shopier bakiyesi ve ödeme adımları hakkında bilgi almak için destek ekibimize ulaş.</p><a className="button-primary" href="/bakiye-yukle">Bakiyeni yükle <ArrowRight size={17}/></a></div></section>

      <section className="products-section" id="urunler">
        <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-dash"/> CAN MEDIA SEÇKİSİ</div><h2>Öne çıkan <span>ürünler.</span></h2><p>Oyun deneyimini tamamlayacak dijital favorilerini keşfet.</p></div><a className="all-products" href="#urunler">Tüm ürünler <ArrowRight size={16}/></a></div>
        <div className="product-toolbar"><div className="category-tabs" role="tablist" aria-label="Ürün kategorileri">{categories.map((item) => <button key={item} role="tab" aria-selected={category === item} className={category === item ? 'category-tab active' : 'category-tab'} onClick={() => setCategory(item)}>{item}</button>)}</div><span className="result-count" aria-live="polite">{visibleProducts.length} ürün{query.trim() && ` · “${query.trim()}” için`}</span></div>
        {visibleProducts.length ? <div className="product-grid" id="product-results">{visibleProducts.map((product) => <ProductCard key={product.id} product={product} onAdd={addToCart} onDetails={setSelected}/>)}</div> : <div className="empty-results" id="product-results"><Search size={24}/><p>“{query}” için ürün bulamadık.</p><button onClick={() => handleSearch('')}>Aramayı temizle</button></div>}
      </section>

      <section className="virtual-numbers-section" id="sanal-numara" aria-labelledby="virtual-numbers-title"><div className="virtual-numbers-card"><div className="virtual-number-icon"><Globe2 size={24}/></div><div className="virtual-number-copy"><div className="eyebrow"><span className="eyebrow-dash"/> YAKINDA</div><h2 id="virtual-numbers-title">Sanal numara kataloğu</h2><p>Ülke ve hizmet seçenekleri sağlayıcı API’si bağlandığında burada canlı olarak listelenecek. Şimdilik katalogda doğrulanmış stok veya fiyat gösterilmiyor.</p></div><span className="virtual-number-status"><i/> API bağlantısı bekleniyor</span></div></section>
      <section className="contact-banner" id="iletisim"><div className="contact-orb" aria-hidden="true"/><div><div className="eyebrow"><span className="eyebrow-dash"/> BİR MESAJ KADAR YAKIN</div><h2>Aklında bir şey mi var?</h2><p>WhatsApp veya Telegram üzerinden bize yaz.</p></div><div className="contact-actions"><a href={contactUrl} target="_blank" rel="noreferrer" className="button-primary">WhatsApp&apos;tan yaz <img className="whatsapp-logo" src="/whatsapp-logo.svg" alt=""/></a><a href={telegramUrl} target="_blank" rel="noreferrer" className="button-telegram"><img className="telegram-profile-image" src="/community-member.png" alt="Telegram profil fotoğrafı"/>Telegram&apos;dan yaz <Send size={17}/></a></div></section>

      <footer className="site-footer"><a href="#anasayfa" className="brand"><span className="brand-mark">CM</span><span className="brand-name">CAN<span>MEDIA</span></span></a><p>Dijital oyun dünyasında yanında.</p><div className="footer-links"><a href="#mesafeli">Mesafeli Satış</a><a href="#iade">İade Koşulları</a><a href="#gizlilik">Gizlilik</a><a href={contactUrl} target="_blank" rel="noreferrer"><img className="whatsapp-logo" src="/whatsapp-logo.svg" alt=""/> WhatsApp</a><a href={telegramUrl} target="_blank" rel="noreferrer">Telegram</a></div><small>© {new Date().getFullYear()} CAN MEDIA. Tüm hakları saklıdır.</small></footer>

      <a className="whatsapp-float" href={contactUrl} target="_blank" rel="noreferrer" aria-label="WhatsApp üzerinden @cankay4 ile iletişime geç"><img className="whatsapp-logo" src="/whatsapp-logo.svg" alt=""/><span>Yardım mı lazım?</span></a>
      {addedProduct && <div className="cart-added-toast" role="status" aria-live="polite"><span className="cart-added-toast-icon"><Check aria-hidden="true"/></span><span className="cart-added-toast-copy"><strong>Sepete eklendi</strong><span>{addedProduct.title} sepetinde</span></span></div>}
      <ChatWidget />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} items={cartItems} subtotal={subtotal} onQuantity={updateQuantity} onPurchaseComplete={() => setCart({})}/>
      {selected && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null) }}><section className="detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title"><button className="icon-button modal-close" onClick={() => setSelected(null)} aria-label="Detayı kapat"><X/></button><div className={`product-visual ${selected.visual} detail-visual`}><span className="visual-orbit"/><span className="visual-symbol">{selected.symbol}</span><span className="visual-label">CAN MEDIA / DIGITAL</span></div><span className="product-category">{selected.category}</span><h2 id="detail-title">{selected.title}</h2><p>{selected.description}</p><div className="detail-bottom"><strong>{selected.price.toLocaleString('tr-TR')} ₺</strong><button className="button-primary" onClick={() => { addToCart(selected); setSelected(null); setCartOpen(true) }}>Sepete ekle <Plus size={17}/></button></div></section></div>}
    </main>
  )
}
