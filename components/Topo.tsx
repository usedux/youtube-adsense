/* eslint-disable @next/next/no-img-element */
export function Topo({ chip, progresso }: { chip?: React.ReactNode; progresso?: number }) {
  return (
    <header className="top">
      <div className="top-in">
        <img className="logo" src="/anti-logo.svg" alt="ANTI" width={84} height={26} />
        <div className="top-r">
          <span className="t">Avaliação da receita do YouTube</span>
          {chip}
        </div>
      </div>
      <div className="prog">
        <i style={{ width: `${Math.max(0, Math.min(100, progresso ?? 0))}%` }} />
      </div>
    </header>
  );
}
