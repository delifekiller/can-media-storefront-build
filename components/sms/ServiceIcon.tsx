import type { ReactNode } from 'react';

const W = 'white';
const icons: Record<string, ReactNode> = {
  whatsapp: (<><circle cx="12" cy="12" r="12" fill="#25D366" /><path d="M12 5.5a6.5 6.5 0 0 0-5.6 9.8L5.5 18.5l3.3-.9A6.5 6.5 0 1 0 12 5.5z" fill="none" stroke={W} strokeWidth="1.6" /><path d="M9.7 9.4c.3 2 2.1 3.9 4.1 4.4l.9-1-1.4-.8-.6.5c-.8-.3-1.5-1-1.8-1.8l.5-.6-.8-1.4z" fill={W} /></>),
  instagram: (<><defs><linearGradient id="ig" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#FEDA75" /><stop offset=".4" stopColor="#FA7E1E" /><stop offset=".7" stopColor="#D62976" /><stop offset="1" stopColor="#4F5BD5" /></linearGradient></defs><rect width="24" height="24" rx="7" fill="url(#ig)" /><rect x="5.5" y="5.5" width="13" height="13" rx="4" fill="none" stroke={W} strokeWidth="1.7" /><circle cx="12" cy="12" r="3.1" fill="none" stroke={W} strokeWidth="1.7" /><circle cx="16.2" cy="7.8" r="1" fill={W} /></>),
  telegram: (<><circle cx="12" cy="12" r="12" fill="#229ED9" /><path d="M5.5 11.6l12-4.7-2 10-3.4-2.5-1.8 1.7-.3-3.6z" fill={W} /></>),
  google: (<><circle cx="12" cy="12" r="12" fill={W} /><text x="12" y="17" textAnchor="middle" fontSize="15" fontWeight="700" fontFamily="Arial,sans-serif" fill="#4285F4">G</text></>),
  tiktok: (<><rect width="24" height="24" rx="7" fill="#000" /><path d="M13 5v9.2a2.4 2.4 0 1 1-2.4-2.4M13 5c.3 2 1.6 3.2 3.6 3.4" fill="none" stroke="#25F4EE" strokeWidth="2" transform="translate(-.7 -.5)" /><path d="M13 5v9.2a2.4 2.4 0 1 1-2.4-2.4M13 5c.3 2 1.6 3.2 3.6 3.4" fill="none" stroke="#FE2C55" strokeWidth="2" transform="translate(.7 .5)" /><path d="M13 5v9.2a2.4 2.4 0 1 1-2.4-2.4M13 5c.3 2 1.6 3.2 3.6 3.4" fill="none" stroke={W} strokeWidth="1.8" /></>),
  discord: (<><circle cx="12" cy="12" r="12" fill="#5865F2" /><rect x="5.5" y="8" width="13" height="8.5" rx="4" fill={W} /><circle cx="9.7" cy="12.2" r="1.3" fill="#5865F2" /><circle cx="14.3" cy="12.2" r="1.3" fill="#5865F2" /></>),
  x: (<><rect width="24" height="24" rx="6" fill="#000" /><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke={W} strokeWidth="2" strokeLinecap="round" /></>),
};

const ALIASES: Record<string, string> = { wa: 'whatsapp', ig: 'instagram', tg: 'telegram', go: 'google', lf: 'tiktok', tk: 'tiktok', ds: 'discord', tw: 'x', twitter: 'x' }

/** Bilinmeyen servis => varsayılan ikon (asla kırık görsel yok). Resmi marka SVG'leriyle değiştirebilirsiniz. */
export default function ServiceIcon({ service, size = 28 }: { service: string; size?: number }) {
  const icon = icons[ALIASES[service] ?? service] ?? (
    <><circle cx="12" cy="12" r="12" fill="#7c3aed" /><path d="M7 8.5h10v6H11l-3 2.5v-2.5H7z" fill={W} /></>
  );
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">{icon}</svg>;
}
