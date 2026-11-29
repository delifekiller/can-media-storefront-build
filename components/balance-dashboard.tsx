import Link from 'next/link'
import { ArrowLeft, ArrowUpRight, Clock3, ShieldCheck, WalletCards } from 'lucide-react'
import { SignOutButton } from '@/components/sign-out-button'

type BalanceAccount = {
  email: string
  name: string | null
  username: string | null
  balance: number | null
}

type BalanceTransaction = {
  id: string
  shopierOrderId: string
  amount: number
  status: string
  createdAt: Date
}

const balancePackages = [50, 100, 300, 500, 1_000]

function getShopierUrl() {
  const fallback = 'https://www.shopier.com/canmediashop'
  const value = process.env.NEXT_PUBLIC_SHOPIER_STORE_URL || fallback
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && (url.hostname === 'shopier.com' || url.hostname.endsWith('.shopier.com'))
      ? url.toString()
      : fallback
  } catch {
    return fallback
  }
}

export function BalanceDashboard({
  account,
  transactions,
  isAdmin,
}: {
  account: BalanceAccount
  transactions: BalanceTransaction[]
  isAdmin: boolean
}) {
  const shopierUrl = getShopierUrl()
  const displayName = account.username ? `@${account.username}` : account.name || account.email

  return (
    <main className="account-page">
      <div className="account-orb" aria-hidden="true" />
      <div className="account-container">
        <header className="account-header">
          <Link href="/" className="account-brand"><span className="account-brand-mark">CM</span><span>CAN MEDIA</span></Link>
          <nav className="account-nav" aria-label="Hesap navigasyonu">
            {isAdmin && <Link href="/admin/odemeler">Ödeme yönetimi</Link>}
            <SignOutButton />
          </nav>
        </header>

        <Link href="/" className="account-back"><ArrowLeft size={15} /> Mağazaya dön</Link>
        <section className="balance-hero" aria-labelledby="balance-heading">
          <div className="balance-hero-copy">
            <span className="account-eyebrow"><WalletCards size={14} /> CAN MEDIA HESABIN</span>
            <h1 id="balance-heading">Bakiyen ve yüklemelerin.</h1>
            <p>Merhaba, {displayName}. Hesap bilgilerin ve Shopier bakiye hareketlerin burada.</p>
          </div>
          <div className="balance-total">
            <span>MEVCUT BAKİYE</span>
            <strong>{(account.balance ?? 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} <small>₺</small></strong>
            <span className="verified-label"><ShieldCheck size={14} /> Doğrulanmış hesap</span>
          </div>
        </section>

        <section className="account-identity" aria-label="Hesap bilgileri">
          <div><span>E-posta</span><strong>{account.email}</strong></div>
          <div><span>Kullanıcı adı</span><strong>{account.username ? `@${account.username}` : 'Henüz ayarlanmamış'}</strong></div>
        </section>

        <section className="balance-packages" aria-labelledby="packages-heading">
          <div className="account-section-heading">
            <div><span className="account-eyebrow">SHOPIER İLE GÜVENLİ ÖDEME</span><h2 id="packages-heading">Bakiye paketi seç.</h2></div>
            <p>Shopier&apos;da aynı tutardaki bakiye ürününü seç.</p>
          </div>
          <div className="balance-package-grid">
            {balancePackages.map((amount) => <article className={`balance-package ${amount === 300 ? 'balance-package-popular' : ''}`} key={amount}>
              {amount === 300 && <span className="popular-badge">EN POPÜLER</span>}
              <span className="package-label">BAKİYE PAKETİ</span>
              <strong>{amount.toLocaleString('tr-TR')} <small>₺</small></strong>
              <a href={shopierUrl} target="_blank" rel="noopener noreferrer" className="button-primary package-button">
                Shopier ile hemen yükle <ArrowUpRight size={15} />
              </a>
            </article>)}
          </div>
          <div className="payment-instructions">
            <ShieldCheck size={20} />
            <div><strong>Ödemenin hesabına otomatik tanımlanması için</strong><p>Shopier&apos;de ödeme yaparken sitede kayıtlı e-posta adresini kullan veya Sipariş Notu kısmına kullanıcı adını ya da e-posta adresini yaz. Ödeme onaylandığında bakiyen hesabına aktarılır.</p></div>
          </div>
        </section>

        <section className="account-history" aria-labelledby="history-heading">
          <div className="account-section-heading">
            <div><span className="account-eyebrow"><Clock3 size={13} /> HESAP HAREKETLERİ</span><h2 id="history-heading">Bakiye yükleme geçmişi.</h2></div>
            <span className="history-count">{transactions.length} işlem</span>
          </div>
          {transactions.length === 0 ? <div className="account-empty"><WalletCards size={20} /><strong>Henüz bakiye yüklemen yok</strong><span>İlk Shopier ödemen tamamlandığında burada görünür.</span></div> :
            <div className="account-table-wrap"><table className="account-table">
              <thead><tr><th scope="col">Sipariş</th><th scope="col">Tutar</th><th scope="col">Durum</th><th scope="col">Tarih</th></tr></thead>
              <tbody>{transactions.map((transaction) => <tr key={transaction.id}>
                <td>#{transaction.shopierOrderId}</td>
                <td>{transaction.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</td>
                <td><span className={`payment-status ${transaction.status === 'completed' ? 'payment-status-complete' : ''}`}>{transaction.status === 'completed' ? 'Tamamlandı' : 'İnceleniyor'}</span></td>
                <td>{transaction.createdAt.toLocaleString('tr-TR')}</td>
              </tr>)}</tbody>
            </table></div>}
        </section>
      </div>
    </main>
  )
}
