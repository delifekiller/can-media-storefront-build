'use client';
import { useEffect, useState } from 'react';
import SmsPurchasePanel from './SmsPurchasePanel';

type State = 'loading' | 'live' | 'login' | 'down';

/** "Yakında / Sanal numara kataloğu" kartının yerine geçer. */
export default function NumberCatalogSection() {
  const [state, setState] = useState<State>('loading');

  useEffect(() => {
    fetch('/api/sms/catalog')
      .then(async (r) => {
        if (r.status === 401) return setState('login');
        const d = await r.json();
        setState(r.ok && Array.isArray(d) && d.length > 0 ? 'live' : 'down');
      })
      .catch(() => setState('down'));
  }, []);

  const pill = {
    loading: { dot: 'bg-purple-400', text: 'Kontrol ediliyor' },
    live: { dot: 'bg-emerald-400', text: 'API bağlı' },
    login: { dot: 'bg-amber-400', text: 'Giriş gerekli' },
    down: { dot: 'bg-amber-400', text: 'API bağlantısı bekleniyor' },
  }[state];

  return (
    <section className="rounded-2xl border border-white/10 bg-[#120d1a] p-6 md:p-8">
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-5">
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl border border-purple-500/30 bg-purple-500/10 text-purple-300">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="12" cy="12" r="9" /><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4" opacity=".6" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-purple-300">
              <span className="h-px w-5 bg-purple-400" />{state === 'live' ? 'AKTİF' : 'YAKINDA'}
            </div>
            <h2 className="mt-2 text-2xl font-semibold text-white">Sanal numara kataloğu</h2>
            <p className="mt-2 max-w-xl text-sm text-white/55">
              {state === 'live'
                ? 'Servis ve ülke seçin, numarayı alın. SMS kodu 5 dakika içinde burada görünür.'
                : 'Ülke ve hizmet seçenekleri sağlayıcı API’si bağlandığında burada canlı olarak listelenecek. Şimdilik katalogda doğrulanmış stok veya fiyat gösterilmiyor.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start rounded-full border border-white/10 px-4 py-2 text-xs text-white/70 md:self-center">
          <span className={`h-2 w-2 rounded-full ${pill.dot}`} />{pill.text}
        </div>
      </div>

      {state === 'live' && <div className="mt-6"><SmsPurchasePanel /></div>}
      {state === 'login' && <p className="mt-6 text-sm text-white/60">Numara almak için lütfen giriş yapın.</p>}
    </section>
  );
}
