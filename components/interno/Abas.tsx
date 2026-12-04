import Link from "next/link";

/** Endereço público do formulário e do tutorial (subdomínios, quando configurados). */
function linksPublicos() {
  const tutorialHost = (process.env.HOST_TUTORIAL ?? "").split(",")[0]?.trim();
  return {
    formulario: process.env.URL_FORMULARIO || "/",
    tutorial: tutorialHost ? `https://${tutorialHost}` : "/tutorial",
    conta: (process.env.HOST_CONTA ?? "").split(",")[0]?.trim() ? `https://${(process.env.HOST_CONTA ?? "").split(",")[0].trim()}` : "/cnpj-forms-account",
  };
}

/** Barra de links e sub-abas da área administrativa. */
export function Abas({ atual, usuario }: { atual: "envios" | "conta" | "equipe"; usuario: string }) {
  const { formulario, tutorial, conta } = linksPublicos();
  return (
    <>
      <div className="barra-links">
        <span className="lbl">Links</span>
        <a href={formulario} target="_blank" rel="noopener noreferrer">Formulário ↗</a>
        <a href={tutorial} target="_blank" rel="noopener noreferrer">Tutorial ↗</a>
        <a href={conta} target="_blank" rel="noopener noreferrer">Abertura de conta ↗</a>
        <a href="https://mail.google.com/mail/u/1/#search/from%3Ayoutube" target="_blank" rel="noopener noreferrer">Gmail do vault@ ↗</a>
        <a href="https://studio.youtube.com/?authuser=1" target="_blank" rel="noopener noreferrer">YouTube Studio ↗</a>
      </div>
      <div className="ph-head" style={{ alignItems: "center" }}>
        <nav className="abas" aria-label="Área administrativa">
          <Link href="/admin" aria-current={atual === "envios" ? "page" : undefined}>Envios e testes</Link>
          <Link href="/admin/conta" aria-current={atual === "conta" ? "page" : undefined}>Abertura de conta</Link>
          <Link href="/admin/equipe" aria-current={atual === "equipe" ? "page" : undefined}>Equipe</Link>
        </nav>
        <div className="btns">
          <span className="small" style={{ fontFamily: "var(--f-mono)" }}>{usuario}</span>
          <form method="post" action="/api/auth/logout"><button className="btn s" type="submit">Sair</button></form>
        </div>
      </div>
    </>
  );
}
