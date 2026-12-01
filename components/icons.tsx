export const VAULT = process.env.NEXT_PUBLIC_VAULT_EMAIL || "vault@wearedux.com";

type P = { size?: number };
export const IconOk = ({ size = 18 }: P) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="9" stroke="#5EE08A" strokeWidth="1.5" /><path d="M6 10.2l2.6 2.6L14 7.5" stroke="#5EE08A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
export const IconNo = ({ size = 18 }: P) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="9" stroke="#FF6B6B" strokeWidth="1.5" /><path d="M7 7l6 6M13 7l-6 6" stroke="#FF6B6B" strokeWidth="1.8" strokeLinecap="round" /></svg>
);
export const IconWarn = ({ size = 18 }: P) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 2l8.5 15h-17L10 2z" stroke="#FFB020" strokeWidth="1.5" strokeLinejoin="round" /><path d="M10 8v4M10 14.5v.5" stroke="#FFB020" strokeWidth="1.8" strokeLinecap="round" /></svg>
);
export const IconInfo = ({ size = 18 }: P) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="9" stroke="#E9FC00" strokeWidth="1.5" /><path d="M10 9v5M10 6v.5" stroke="#E9FC00" strokeWidth="1.8" strokeLinecap="round" /></svg>
);
export const IconDot = ({ size = 18 }: P) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="9" stroke="#8C8C8C" strokeWidth="1.5" strokeDasharray="3 3" /></svg>
);
export const IconSpin = ({ size = 18 }: P) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="9" stroke="#2B2B2B" strokeWidth="2" /><path d="M10 1a9 9 0 0 1 9 9" stroke="#E9FC00" strokeWidth="2" strokeLinecap="round" /></svg>
);
export const IconSearch = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="5.5" stroke="#8C8C8C" strokeWidth="1.6" /><path d="M12.2 12.2L16 16" stroke="#8C8C8C" strokeWidth="1.6" strokeLinecap="round" /></svg>
);
export const IconTick = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 6.2l2.3 2.3L9.5 3.5" stroke="#000" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

export function iniciais(n: string): string {
  const p = String(n).trim().split(/\s+/).filter((w) => w.length > 2 || /^[A-Z]/.test(w));
  if (!p.length) return "?";
  return (p[0][0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}

const CORES = ["#ff0033", "#c4002a", "#8a1430", "#3a4f8a", "#2f6b3a", "#7a3cff", "#5c5c5c"];
export function corDe(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return CORES[h % CORES.length];
}

/* eslint-disable @next/next/no-img-element */
export function Avatar({ nome, thumb, size = 40, cor }: { nome: string; thumb?: string | null; size?: number; cor?: string }) {
  return (
    <span className="av" style={{ background: cor ?? corDe(nome), width: size, height: size, fontSize: Math.max(10, size / 3.2) }}>
      {thumb ? <img src={thumb} alt="" referrerPolicy="no-referrer" /> : iniciais(nome)}
    </span>
  );
}
