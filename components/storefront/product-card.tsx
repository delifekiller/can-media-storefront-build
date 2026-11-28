import { ArrowUpRight, Plus } from 'lucide-react'
import type { Product } from '@/lib/products'

export function ProductCard({ product, onAdd, onDetails }: { product: Product; onAdd: (product: Product) => void; onDetails: (product: Product) => void }) {
  return <article className="product-card">
    <button className={`product-visual ${product.visual}`} onClick={() => onDetails(product)} aria-label={`${product.title} detaylarını görüntüle`}>
      <span className="visual-orbit"/><span className="visual-symbol">{product.symbol}</span><span className="visual-label">CAN MEDIA / DIGITAL</span>
      {product.badge && <span className="product-badge">{product.badge}</span>}
      <span className="visual-open"><ArrowUpRight size={16}/></span>
    </button>
    <div className="product-info"><span className="product-category">{product.category}</span><button className="product-title" onClick={() => onDetails(product)}>{product.title}</button><p>{product.description}</p>
      <div className="product-purchase"><span className="product-price">{product.price.toLocaleString('tr-TR')} <small>₺</small></span><button className="add-button" onClick={() => onAdd(product)} aria-label={`${product.title} sepete ekle`}><Plus size={17}/><span>Sepete ekle</span></button></div>
    </div>
  </article>
}
