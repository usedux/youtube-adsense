/* eslint-disable @next/next/no-img-element */
export function Topo({ chip, progresso, titulo = "Avaliação da receita do YouTube" }: { chip?: React.ReactNode; progresso?: number; titulo?: string }) {
  return (
    <header className="top">
      <div className="top-in">
        <img className="logo" src="/anti-logo.svg" alt="ANTI" width={84} height={26} />
        <div className="top-r">
          <span className="t">{titulo}</span>
          {chip}
        </div>
      </div>
      <div className="prog">
        <i style={{ width: `${Math.max(0, Math.min(100, progresso ?? 0))}%` }} />
      </div>
    </header>
  );
}
