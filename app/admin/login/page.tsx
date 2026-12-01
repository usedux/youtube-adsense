import { Topo } from "@/components/Topo";
import { segredoAuth, dominiosPermitidos } from "@/lib/auth";
import { googleConfigurado } from "@/lib/google";

export const metadata = { title: "Admin · ANTI" };
export const dynamic = "force-dynamic";

const ERROS: Record<string, string> = {
  dominio: "Essa conta não tem permissão. Entre com o seu e-mail @wearedux.com.",
  convite: "Essa conta ainda não tem acesso. Peça a alguém da equipe para te convidar na aba Equipe do admin.",
  estado: "O login expirou ou foi aberto em outra aba. Tente de novo.",
  cancelado: "Login cancelado.",
  google: "O Google não confirmou o login. Tente de novo.",
  config: "O login com Google ainda não está configurado (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET e AUTH_SECRET).",
};

export default async function Login({ searchParams }: { searchParams: Promise<{ erro?: string; saiu?: string }> }) {
  const { erro, saiu } = await searchParams;
  const pronto = googleConfigurado() && !!segredoAuth();
  const dominios = dominiosPermitidos().map((d) => "@" + d).join(", ");
  return (
    <>
      <Topo chip={<span className="chip a">Admin</span>} />
      <main>
        <div className="col" style={{ maxWidth: 440 }}>
          <div className="eyebrow">Somente equipe ANTI</div>
          <h1>Área administrativa</h1>
          <p className="p">Envios do formulário, status de cada acesso e testes do vault@. Entre com a sua conta Google {dominios}.</p>
          {!pronto && <div className="note warn"><span>{ERROS.config}</span></div>}
          {erro && ERROS[erro] && pronto && <div className="note warn"><span>{ERROS[erro]}</span></div>}
          {saiu && <div className="note"><span>Você saiu.</span></div>}
          <div className="btns">
            <a className="btn p" href="/api/auth/google" aria-disabled={!pronto}>
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
              Entrar com Google
            </a>
          </div>
        </div>
      </main>
    </>
  );
}
