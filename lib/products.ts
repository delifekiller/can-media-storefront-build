export type Product = { id: string; title: string; category: string; description: string; price: number; visual: string; symbol: string; badge?: string }

export const products: Product[] = [
  { id: 'nova-kod', title: 'Nova Dijital Kod', category: 'Dijital Kod', description: 'Dijital dünyana yeni bir başlangıç.', price: 249, visual: 'visual-violet', symbol: 'N', badge: 'POPÜLER' },
  { id: 'pixel-oyun', title: 'Pixel Oyun Paketi', category: 'Dijital Kod', description: 'Oyun keyfine özel dijital içerik.', price: 389, visual: 'visual-blue', symbol: 'P' },
  { id: 'premium-hesap', title: 'Premium Başlangıç', category: 'Oyun Hesabı', description: 'Yeni maceran için hazır bir hesap.', price: 549, visual: 'visual-rose', symbol: '✳', badge: 'YENİ' },
  { id: 'hizli-destek', title: 'Öncelikli Destek', category: 'Hizmet', description: 'Soruların için hızlı ve kişisel destek.', price: 149, visual: 'visual-amber', symbol: '↗' },
  { id: 'arcade-kart', title: 'Arcade Dijital Kart', category: 'Dijital Kod', description: 'Sevdiğin oyunlara dijital dokunuş.', price: 299, visual: 'visual-green', symbol: 'A' },
  { id: 'seviye-paketi', title: 'Seviye Atla Paketi', category: 'Hizmet', description: 'Oyun deneyimine özel destek paketi.', price: 699, visual: 'visual-purple', symbol: '↑', badge: 'ÖNE ÇIKAN' },
  { id: 'oyun-koleksiyon', title: 'Oyun Koleksiyonu', category: 'Oyun Hesabı', description: 'Yeni keşiflere hazır dijital dünya.', price: 799, visual: 'visual-cyan', symbol: '◎' },
  { id: 'gece-paketi', title: 'Gece Modu Paketi', category: 'Dijital Kod', description: 'Gece oyunlarına özel dijital içerik.', price: 199, visual: 'visual-pink', symbol: '☾' },
]
