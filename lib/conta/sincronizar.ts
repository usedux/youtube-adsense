import { CAMPOS_SOCIO, docsDe, secoesDe } from "./campos";
import { contaStore, type Cadastro } from "./store";
import { formatarDocumento, nomeSocio, progresso } from "./valida";
import { criarPasta, driveConectado, gravarTexto, linkArquivo, pastaRaiz, renomear } from "../drive";

/** Nome da pasta no Drive: "CNPJ - e-mail" (um cadastro por CNPJ + e-mail de quem começou). */
export function nomePasta(c: Cadastro) {
  return `${formatarDocumento(c.tipo, c.documento)} - ${c.email}`;
}

/** Título do README: a pasta mais a razão social, quando já informada. */
function tituloReadme(c: Cadastro) {
  const nome = c.tipo === "pj" ? c.dados.secoes.empresa?.razaoSocial : c.dados.secoes.pessoais?.nome;
  return `${nomePasta(c)}${nome ? ` · ${nome}` : ""}`;
}

const fmt = (v: unknown) => (Array.isArray(v) ? v.join(", ") : String(v ?? "")).replace(/\n/g, " ");
const dataBr = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });

/** README da pasta: tudo o que foi enviado até agora e o que falta. */
export function gerarReadme(c: Cadastro) {
  const p = progresso(c.tipo, c.dados, c.documentos);
  const l: string[] = [];
  l.push(`# ${tituloReadme(c)}`, "");
  l.push(`- **Tipo:** ${c.tipo === "pj" ? "Pessoa jurídica" : "Pessoa física"}`);
  l.push(`- **Status:** ${c.status}`);
  l.push(`- **Preenchido:** ${p.pct}%`);
  l.push(`- **Contato:** ${c.nomeContato ?? "—"} · ${c.email}`);
  l.push(`- **Começou em:** ${dataBr(c.criadoEm)} · **Última atualização:** ${dataBr(c.atualizadoEm)}`, "");
  l.push("> Gerado automaticamente pelo portal de abertura de conta da ANTI. Não edite: ele é reescrito a cada envio.", "");

  const faltas = [...p.secoes.flatMap((s) => s.faltando.map((f) => `${s.titulo}: ${f}`)), ...p.docs.faltando.map((f) => `Documento: ${f}`)];
  l.push("## O que falta", "");
  l.push(...(faltas.length ? faltas.map((f) => `- [ ] ${f}`) : ["Nada. Cadastro completo."]), "");

  for (const s of secoesDe(c.tipo)) {
    const vals = c.dados.secoes[s.id] ?? {};
    l.push(`## ${s.titulo}`, "", "| Campo | Valor |", "|---|---|");
    for (const campo of s.campos) {
      if (campo.seCampo && vals[campo.seCampo.id] !== campo.seCampo.valor) continue;
      l.push(`| ${campo.rotulo} | ${fmt(vals[campo.id]) || "—"} |`);
    }
    l.push("");
  }
  if (c.tipo === "pj") {
    l.push("## Sócios e administradores", "");
    if (!c.dados.socios.length) l.push("Nenhum cadastrado ainda.", "");
    for (const so of c.dados.socios) {
      l.push(`### ${nomeSocio(so)} (${so.tipo})`, "", "| Campo | Valor |", "|---|---|");
      for (const campo of CAMPOS_SOCIO[so.tipo]) l.push(`| ${campo.rotulo} | ${fmt(so.valores[campo.id]) || "—"} |`);
      l.push("");
    }
  }
  l.push("## Documentos", "");
  for (const slot of docsDe(c.tipo)) {
    const arqs = c.documentos.filter((d) => d.slot === slot.id);
    l.push(`### ${slot.titulo}${slot.opcional ? " (opcional)" : ""}`, "");
    if (!arqs.length) l.push("Nenhum arquivo.", "");
    for (const a of arqs) {
      const pessoa = a.pessoaId ? c.dados.socios.find((s) => s.id === a.pessoaId) : null;
      l.push(`- [${a.nome}](${linkArquivo(a.fileId)})${pessoa ? ` · ${nomeSocio(pessoa)}` : ""} · ${(a.tamanho / 1024 / 1024).toFixed(1)} MB · ${dataBr(a.enviadoEm)}`);
    }
    l.push("");
  }
  return l.join("\n");
}

/** Garante a pasta do cadastro no Drive e reescreve README.md e dados.json. Sem Drive conectado, não faz nada. */
export async function sincronizarDrive(c: Cadastro): Promise<Cadastro> {
  if (!(await driveConectado())) return c;
  try {
    const store = contaStore();
    let folder = c.driveFolderId;
    if (!folder) {
      folder = await criarPasta(nomePasta(c), await pastaRaiz());
      c = await store.salvar(c.id, { driveFolderId: folder });
    } else {
      await renomear(folder, nomePasta(c)).catch(() => {});
    }
    const readme = await gravarTexto({ id: c.driveReadmeId, nome: "README.md", mime: "text/markdown", conteudo: gerarReadme(c), parent: folder });
    const { id: _i, documento, tipo, email, nomeContato, status, criadoEm, atualizadoEm, dados, documentos } = c;
    const json = await gravarTexto({ id: c.driveJsonId, nome: "dados.json", mime: "application/json", conteudo: JSON.stringify({ tipo, documento, email, nomeContato, status, criadoEm, atualizadoEm, dados, documentos }, null, 2), parent: folder });
    if (readme !== c.driveReadmeId || json !== c.driveJsonId) c = await store.salvar(c.id, { driveReadmeId: readme, driveJsonId: json });
    return c;
  } catch (e) {
    console.error("Falha ao sincronizar com o Drive", e);
    return c;
  }
}
