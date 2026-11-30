'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import ServiceIcon from './ServiceIcon';

type Svc = { service: string; label: string; fromPriceTry: number; countries: number };
type Country = { country: string; name: string; priceTry: number };
type Order = {
  id: string; service: string; serviceLabel: string; country: string; phone: string | null; status: string;
  chargedAmountTry: number; code: string | null; expiresAt: string | null; serverNow: string; canCancel: boolean; refunded: boolean;
};

const STATUS_TR: Record<string, string> = {
  PROVISIONING: 'Numara hazırlanıyor…', ACTIVE: 'SMS bekleniyor', CODE_RECEIVED: 'Kod geldi',
  CANCELING: 'İptal ediliyor…', EXPIRING: 'Süre doldu…', CANCELED: 'İptal edildi, ücret iade edildi',
  EXPIRED: 'Süre doldu, ücret iade edildi', FAILED: 'Hata, ücret iade edildi',
};
const LIVE = ['ACTIVE', 'PROVISIONING', 'CANCELING', 'EXPIRING'];

export default function SmsPurchasePanel() {
  const [services, setServices] = useState<Svc[]>([]);
  const [q, setQ] = useState('');
  const [service, setService] = useState('');
  const [countries, setCountries] = useState<Country[]>([]);
  const [country, setCountry] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [left, setLeft] = useState(0);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const offset = useRef(0);

  useEffect(() => { fetch('/api/sms/catalog').then((r) => r.json()).then((d) => Array.isArray(d) && setServices(d)); }, []);

  const pick = async (s: string) => {
    setService(s); setCountry(''); setCountries([]); setErr('');
    const r = await fetch(`/api/sms/catalog?service=${encodeURIComponent(s)}`);
    const d = await r.json();
    if (r.ok) setCountries(d.countries); else setErr(d.message ?? 'Hata');
  };

  const apply = (o: Order) => { offset.current = new Date(o.serverNow).getTime() - Date.now(); setOrder(o); };

  // Geri sayım: yalnızca gösterim, gerçek süre sunucuda
  useEffect(() => {
    if (!order?.expiresAt || order.status !== 'ACTIVE') return;
    const t = setInterval(() => setLeft(Math.max(0, Math.floor((new Date(order.expiresAt!).getTime() - (Date.now() + offset.current)) / 1000))), 500);
    return () => clearInterval(t);
  }, [order]);

  // SMS takibi (sağlayıcı limiti için 5 sn)
  useEffect(() => {
    if (!order || !LIVE.includes(order.status)) return;
    const t = setInterval(async () => {
      const r = await fetch(`/api/sms/orders/${order.id}`);
      if (r.ok) apply(await r.json());
    }, 5000);
    return () => clearInterval(t);
  }, [order]);

  const buy = async () => {
    setErr(''); setBusy(true);
    const r = await fetch('/api/sms/orders', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ service, country, clientRequestId: crypto.randomUUID() }), // fiyat gönderilmez
    });
    const d = await r.json(); setBusy(false);
    r.ok ? apply(d) : setErr(d.message ?? 'Hata');
  };

  const cancel = async () => {
    if (!order) return; setErr(''); setBusy(true);
    const r = await fetch(`/api/sms/orders/${order.id}/cancel`, { method: 'POST' });
    const d = await r.json(); setBusy(false);
    if (r.ok) apply(d); else { setErr(d.message ?? 'Hata'); const s = await fetch(`/api/sms/orders/${order.id}`); if (s.ok) apply(await s.json()); }
  };

  const shown = useMemo(() => services.filter((s) => (s.label + s.service).toLowerCase().includes(q.toLowerCase())), [services, q]);
  const price = countries.find((c) => c.country === country)?.priceTry;
  const mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(left % 60).padStart(2, '0');

  if (order) return (
    <div className="rounded-2xl border border-purple-500/30 bg-[#0d0716] p-5 text-purple-50 shadow-[0_0_30px_rgba(168,85,247,.15)]">
      <div className="flex items-center gap-3"><ServiceIcon service={order.service} size={36} /><div className="font-semibold">{order.serviceLabel}</div></div>
      <div className="mt-4 font-mono text-2xl tracking-wider text-purple-300">{order.phone ? `+${order.phone}` : '…'}</div>
      <div className="mt-1 text-sm text-purple-200/70">{STATUS_TR[order.status]}</div>
      {order.status === 'ACTIVE' && <div className="mt-3 font-mono text-3xl text-fuchsia-400">{mm}:{ss}</div>}
      {order.code && <div className="mt-4 rounded-xl bg-purple-600/20 p-4 text-center text-4xl font-bold tracking-[.3em] text-fuchsia-300">{order.code}</div>}
      {order.status === 'CODE_RECEIVED' && <p className="mt-2 text-xs text-purple-200/50">Kod geldiği için bu sipariş iptal edilemez.</p>}
      {err && <p className="mt-3 text-sm text-red-400">{err}</p>}
      <div className="mt-5 flex gap-3">
        <button disabled={!order.canCancel || busy} onClick={cancel}
          className="rounded-xl border border-red-500/40 px-4 py-2 text-red-300 disabled:cursor-not-allowed disabled:opacity-30">İptal Et</button>
        {!LIVE.includes(order.status) &&
          <button onClick={() => { setOrder(null); setLeft(0); }} className="rounded-xl bg-purple-600 px-4 py-2 text-white">Yeni numara</button>}
      </div>
    </div>
  );

  return (
    <div className="rounded-2xl border border-purple-500/30 bg-[#0d0716] p-5 text-purple-50 shadow-[0_0_30px_rgba(168,85,247,.15)]">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Servis ara (${services.length} servis)`}
        className="mb-3 w-full rounded-xl border border-purple-500/30 bg-[#150b24] p-2 text-sm outline-none focus:border-fuchsia-400" />
      <div className="grid max-h-72 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
        {shown.map((c) => (
          <button key={c.service} onClick={() => pick(c.service)}
            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left ${service === c.service ? 'border-fuchsia-400 bg-purple-600/25' : 'border-purple-500/20 hover:border-purple-400/60'}`}>
            <ServiceIcon service={c.service} /><span className="min-w-0 flex-1 truncate text-sm">{c.label}</span>
            <span className="text-xs text-purple-300/70">{c.fromPriceTry}₺</span>
          </button>
        ))}
      </div>
      {service && (
        <select value={country} onChange={(e) => setCountry(e.target.value)} className="mt-4 w-full rounded-xl border border-purple-500/30 bg-[#150b24] p-2">
          <option value="">Ülke seçin</option>
          {countries.map((c) => <option key={c.country} value={c.country}>{c.name} — {c.priceTry} ₺</option>)}
        </select>
      )}
      {err && <p className="mt-3 text-sm text-red-400">{err}</p>}
      <button disabled={!service || !country || busy} onClick={buy}
        className="mt-4 w-full rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-500 py-3 font-semibold text-white disabled:opacity-40">
        {price ? `Numara Al — ${price} ₺ (5 dk)` : 'Numara Al'}
      </button>
      <p className="mt-2 text-xs text-purple-200/50">Kod gelmezse veya kod gelmeden iptal ederseniz ücret otomatik iade edilir. Kod geldikten sonra iptal edilemez.</p>
    </div>
  );
}
