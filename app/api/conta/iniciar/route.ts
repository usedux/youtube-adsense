import { after, NextResponse, type NextRequest } from "next/server";
import { avisarSlack, linkAdmin } from "@/lib/slack";
import { linkCadastro } from "@/lib/conta/acesso";
import { contaStore } from "@/lib/conta/store";
import { sincronizarDrive } from "@/lib/conta/sincronizar";
import { cnpjValido, cpfValido, formatarDocumento, soDigitos } from "@/lib/conta/valida";
import { hashToken, tokenAleatorio } from "@/lib/cripto";
import { enviarLinkCadastro } from "@/lib/notificar";

/**
 * Começa (ou retoma) um cadastro pelo CNPJ/CPF + e-mail. O cadastro é da dupla documento + e-mail:
 * quem digita o CNPJ de outra empresa só cria um cadastro novo, vazio, e nunca vê o dos outros.
 * Para retomar, o link novo vai SEMPRE por e-mail.
 */
export async function POST(req: NextRequest) {
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  if (b.site) return NextResponse.json({ ok: true }); // isca para robôs
  // Só pessoa jurídica por enquanto (o cadastro de PF continua no código, desligado).
  if (b.tipo === "pf") return NextResponse.json({ erro: "O cadastro é só para empresas (CNPJ)." }, { status: 422 });
  const tipo = "pj" as "pj" | "pf";
  const documento = soDigitos(String(b.documento ?? ""));
  const email = String(b.email ?? "").trim().toLowerCase();
  const nome = String(b.nome ?? "").trim().slice(0, 160) || null;
  if (tipo === "pj" ? !cnpjValido(documento) : !cpfValido(documento)) return NextResponse.json({ erro: tipo === "pj" ? "CNPJ inválido." : "CPF inválido." }, { status: 422 });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) return NextResponse.json({ erro: "E-mail inválido." }, { status: 422 });
  if (b.aceite !== true) return NextResponse.json({ erro: "Para continuar, aceite o tratamento dos dados." }, { status: 422 });

  const store = contaStore();
  const existente = await store.porDocumento(documento, email);
  const token = tokenAleatorio();
  const fmt = formatarDocumento(tipo, documento);

  if (existente) {
    // Retomada: troca o link e manda para o e-mail de quem começou.
    await store.trocarToken(existente.id, await hashToken(token));
    const enviado = await enviarLinkCadastro(email, linkCadastro(req, token), fmt, false);
    return NextResponse.json({ ok: true, retomada: true, enviado });
  }

  let c = await store.criar({ tipo, documento, email, nomeContato: nome, tokenHash: await hashToken(token) });
  if (tipo === "pj") c = await store.salvar(c.id, { dados: { secoes: { empresa: { cnpj: fmt } }, socios: [] } });
  else c = await store.salvar(c.id, { dados: { secoes: { pessoais: { cpf: fmt, email, ...(nome ? { nome } : {}) } }, socios: [] } });
  c = await sincronizarDrive(c);
  const pasta = c.driveFolderId ? `https://drive.google.com/drive/folders/${c.driveFolderId}` : null;
  after(() =>
    avisarSlack({
      titulo: "📝 Novo cadastro de abertura de conta",
      texto: "Alguém começou o formulário de abertura de conta (status: Em preenchimento).",
      campos: [["CNPJ", fmt], ["Contato", `${nome ?? "—"} · ${email}`], ["Pasta no Drive", pasta ?? "Drive não conectado"]],
      link: linkAdmin("/admin/conta"),
    }),
  );
  const enviado = await enviarLinkCadastro(email, linkCadastro(req, token), fmt, true);
  // Cadastro novo: quem acabou de criar já pode seguir direto (o link também vai por e-mail).
  return NextResponse.json({ ok: true, enviado, link: linkCadastro(req, token) }, { status: 201 });
}
