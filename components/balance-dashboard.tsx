import Link from 'next/link'
import { ArrowLeft, ArrowUpRight, Award, Clock3, Medal, ShieldCheck, Sparkles, Trophy, WalletCards } from 'lucide-react'
import { SignOutButton } from '@/components/sign-out-button'
import { balancePackages } from '@/lib/balance-packages'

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

type CustomerLoyalty = {
  experiencePoints: number
  completedPayments: number
}

const customerLevels = [
  { level: 1, name: 'Acemi', minXp: 0 },
  { level: 2, name: 'Çaylak', minXp: 250 },
  { level: 3, name: 'Tecrübeli', minXp: 750 },
  { level: 4, name: 'Uzman', minXp: 1_500 },
  { level: 5, name: 'Amatör', minXp: 3_000 },
  { level: 6, name: 'Usta', minXp: 6_000 },
  { level: 7, name: 'Elit', minXp: 12_000 },
]

const paymentBadges = [
  { title: 'İlk adım', target: 1, icon: Sparkles },
  { title: 'Devamlı müşteri', target: 5, icon: Medal },
  { title: 'Sadık müşteri', target: 10, icon: Trophy },
  { title: 'Efsanevi müşteri', target: 25, icon: Award },
]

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
  loyalty,
  isAdmin,
}: {
  account: BalanceAccount
  transactions: BalanceTransaction[]
  loyalty: CustomerLoyalty
  isAdmin: boolean
}) {
  const shopierUrl = getShopierUrl()
  const displayName = account.username ? `@${account.username}` : account.name || account.email
  const currentLevel = customerLevels.reduce(
    (current, level) => loyalty.experiencePoints >= level.minXp ? level : current,
    customerLevels[0],
  )
  const currentLevelIndex = customerLevels.findIndex((level) => level.level === currentLevel.level)
  const nextLevel = customerLevels[currentLevelIndex + 1]
  const levelProgress = nextLevel
    ? Math.min(100, Math.round(((loyalty.experiencePoints - currentLevel.minXp) / (nextLevel.minXp - currentLevel.minXp)) * 100))
    : 100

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

        <section className="loyalty-card" aria-labelledby="loyalty-heading">
          <div className="loyalty-card-header">
            <div className="loyalty-card-title">
              <Trophy size={21} aria-hidden="true" />
              <div><span>MÜŞTERİ LİGİ · SEVİYE {currentLevel.level}</span><h2 id="loyalty-heading">{currentLevel.name}</h2></div>
            </div>
            <div className="loyalty-xp"><span>TOPLAM DENEYİM</span><strong>{loyalty.experiencePoints.toLocaleString('tr-TR')} XP</strong></div>
          </div>
          <div className="loyalty-progress-copy">
            <span>{nextLevel ? `Seviye ${nextLevel.level} · ${nextLevel.name}` : 'En üst ligdesin'}</span>
            <span>{nextLevel ? `${Math.max(0, nextLevel.minXp - loyalty.experiencePoints).toLocaleString('tr-TR')} XP kaldı` : 'Maksimum seviye'}</span>
          </div>
          <div className="loyalty-progress" role="progressbar" aria-label="Bir sonraki seviyeye ilerleme" aria-valuemin={0} aria-valuemax={100} aria-valuenow={levelProgress}>
            <span style={{ width: `${levelProgress}%` }} />
          </div>
          <p className="loyalty-note">Her 1 ₺ tutarındaki onaylı Shopier bakiye yüklemesi 1 XP kazandırır. Rozetler tamamlanan ödeme sayına göre açılır.</p>
          <div className="loyalty-badges" aria-label="Ödeme rozetleri">
            {paymentBadges.map(({ title, target, icon: BadgeIcon }) => {
              const earned = loyalty.completedPayments >= target
              return <div className={`loyalty-badge ${earned ? 'loyalty-badge-earned' : ''}`} key={target} aria-label={`${title}: ${earned ? 'kazanıldı' : `${target} onaylı ödeme gerekli`}`}>
                <BadgeIcon size={17} aria-hidden="true" />
                <strong>{title}</strong>
                <span>{loyalty.completedPayments}/{target} onaylı ödeme</span>
              </div>
            })}
          </div>
        </section>

        <section className="balance-packages" aria-labelledby="packages-heading">
          <div className="account-section-heading">
            <div><span className="account-eyebrow">SHOPIER İLE GÜVENLİ ÖDEME</span><h2 id="packages-heading">Bakiye paketi seç.</h2></div>
            <p>Shopier&apos;da aynı tutardaki bakiye ürününü seç.</p>
          </div>
          <div className="balance-package-grid">
            {balancePackages.map((balancePackage) => <article className={`balance-package ${balancePackage.amount === 300 ? 'balance-package-popular' : ''}`} key={balancePackage.amount}>
              {balancePackage.amount === 300 && <span className="popular-badge">EN POPÜLER</span>}
              <span className="package-label">BAKİYE PAKETİ</span>
              <strong>{balancePackage.amount.toLocaleString('tr-TR')} <small>₺</small></strong>
              <p className="package-description">{balancePackage.description}</p>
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
