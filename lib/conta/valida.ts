import { CAMPOS_SOCIO, TIPOS_SOCIO, docsDe, secoesDe, type Campo, type TipoCadastro, type TipoSocio } from "./campos";

/** Regras de cada tipo de campo. Valor vazio é aceito: o cadastro pode ser salvo em partes. */
export const soDigitos = (s: string) => s.replace(/\D/g, "");

export function cpfValido(v: string) {
  const d = soDigitos(v);
  if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
  const dv = (n: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += Number(d[i]) * (n + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10]);
}

export function cnpjValido(v: string) {
  const d = soDigitos(v);
  if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
  const dv = (n: number) => {
    const pesos = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const s = pesos.reduce((a, p, i) => a + p * Number(d[i]), 0);
    const r = s % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return dv(12) === Number(d[12]) && dv(13) === Number(d[13]);
}

const UFS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];

function dataValida(v: string) {
  const m = v.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return false;
  const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return d.getDate() === Number(m[1]) && d.getMonth() === Number(m[2]) - 1 && Number(m[3]) > 1900 && d <= new Date();
}

export function erroDoCampo(c: Campo, valor: unknown): string | null {
  if (valor == null || valor === "" || (Array.isArray(valor) && !valor.length)) return null;
  if (c.tipo === "multi" || c.tipo === "paises") {
    if (!Array.isArray(valor) || valor.some((x) => typeof x !== "string")) return "Escolha da lista.";
    if (c.opcoes && valor.some((x) => !c.opcoes!.includes(x))) return "Escolha só opções da lista.";
    return null;
  }
  if (typeof valor !== "string") return "Valor inválido.";
  const v = valor.trim();
  if (v.length > (c.tipo === "textarea" ? 2000 : 300)) return `Use no máximo ${c.tipo === "textarea" ? 2000 : 300} caracteres.`;
  switch (c.tipo) {
    case "cpf": return cpfValido(v) ? null : "CPF inválido.";
    case "cnpj": return cnpjValido(v) ? null : "CNPJ inválido.";
    case "ein": return soDigitos(v).length === 9 ? null : "EIN inválido (9 dígitos).";
    case "cep": return soDigitos(v).length === 8 ? null : "CEP inválido (8 dígitos).";
    case "uf": return UFS.includes(v.toUpperCase()) ? null : "UF inválida (use a sigla, por exemplo SP).";
    case "rg": { const n = v.replace(/[^\dXx]/g, "").length; return n >= 5 && n <= 11 ? null : "RG inválido (confira o número: de 5 a 11 dígitos)."; }
    case "numero": return /^(\d+[\w-]*|s\/?n)$/i.test(v) ? null : "Número inválido (use o número do endereço ou S/N).";
    case "data": return dataValida(v) ? null : "Data inválida (use DD/MM/AAAA).";
    case "mesAno": return /^(0[1-9]|1[0-2])\/\d{4}$/.test(v) ? null : "Use mm/aaaa.";
    case "email": return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? null : "E-mail inválido.";
    case "telefone": { const n = soDigitos(v).length; return n >= 10 && n <= 13 ? null : "Telefone inválido (informe DDD e número)."; }
    case "percentual": { const n = Number(v.replace("%", "").replace(",", ".")); return Number.isFinite(n) && n >= 0 && n <= 100 ? null : "Participação de 0 a 100%."; }
    case "moeda": return /\d/.test(v) ? null : "Informe um valor.";
    case "select": case "simnao": return c.opcoes && !c.opcoes.includes(v) ? "Escolha da lista." : null;
    default: return null;
  }
}

export type Valores = Record<string, string | string[]>;
export type Socio = { id: string; tipo: TipoSocio; valores: Valores };
export type Documento = { id: string; slot: string; pessoaId: string | null; nome: string; fileId: string; mime: string; tamanho: number; enviadoEm: string };
export type DadosCadastro = { secoes: Record<string, Valores>; socios: Socio[] };

const visivel = (c: Campo, vals: Valores) => !c.seCampo || vals[c.seCampo.id] === c.seCampo.valor;
const preenchido = (v: unknown) => (Array.isArray(v) ? v.length > 0 : typeof v === "string" && v.trim() !== "");

/** Limpa e valida o que veio do navegador. Campos inválidos voltam em `erros` e não são gravados. */
export function sanitizar(tipo: TipoCadastro, bruto: unknown): { dados: DadosCadastro; erros: Record<string, string> } {
  const b = (bruto ?? {}) as { secoes?: Record<string, Valores>; socios?: Socio[] };
  const erros: Record<string, string> = {};
  const secoes: Record<string, Valores> = {};
  for (const s of secoesDe(tipo)) {
    const entrada = b.secoes?.[s.id] ?? {};
    const saida: Valores = {};
    for (const c of s.campos) {
      const v = entrada[c.id];
      if (!preenchido(v)) continue;
      const e = erroDoCampo(c, v);
      if (e) erros[`${s.id}.${c.id}`] = e;
      else saida[c.id] = Array.isArray(v) ? v : String(v).trim();
    }
    secoes[s.id] = saida;
  }
  const socios: Socio[] = [];
  if (tipo === "pj" && Array.isArray(b.socios)) {
    for (const so of b.socios.slice(0, 30)) {
      if (!so || typeof so.id !== "string" || !/^[\w-]{4,40}$/.test(so.id) || !TIPOS_SOCIO.includes(so.tipo)) continue;
      const saida: Valores = {};
      for (const c of CAMPOS_SOCIO[so.tipo]) {
        const v = so.valores?.[c.id];
        if (!preenchido(v)) continue;
        const e = erroDoCampo(c, v);
        if (e) erros[`socio.${so.id}.${c.id}`] = e;
        else saida[c.id] = Array.isArray(v) ? v : String(v).trim();
      }
      socios.push({ id: so.id, tipo: so.tipo, valores: saida });
    }
  }
  return { dados: { secoes, socios }, erros };
}

export type Progresso = { secoes: { id: string; titulo: string; feitos: number; total: number; faltando: string[] }[]; docs: { feitos: number; total: number; faltando: string[] }; pct: number };

/** O que já foi preenchido e o que falta (para a tela, o README e o admin). */
export function progresso(tipo: TipoCadastro, d: DadosCadastro, docs: Documento[]): Progresso {
  const secoes = secoesDe(tipo).map((s) => {
    const vals = d.secoes[s.id] ?? {};
    const req = s.campos.filter((c) => !c.opcional && visivel(c, vals));
    const faltando = req.filter((c) => !preenchido(vals[c.id])).map((c) => c.rotulo);
    return { id: s.id, titulo: s.titulo, feitos: req.length - faltando.length, total: req.length, faltando };
  });
  if (tipo === "pj") {
    const socFalt: string[] = [];
    let total = 1, feitos = d.socios.length ? 1 : 0;
    if (!d.socios.length) socFalt.push("Pelo menos um sócio ou administrador");
    for (const so of d.socios) {
      for (const c of CAMPOS_SOCIO[so.tipo].filter((c) => !c.opcional)) {
        total++;
        if (preenchido(so.valores[c.id])) feitos++;
        else socFalt.push(`${nomeSocio(so)}: ${c.rotulo}`);
      }
    }
    secoes.splice(3, 0, { id: "socios", titulo: "Sócios e administradores", feitos, total, faltando: socFalt });
  }
  const pessoas = tipo === "pj" ? d.socios.filter((s) => s.tipo === "Pessoa física") : [];
  const docFalt: string[] = [];
  let dTotal = 0, dFeitos = 0;
  for (const slot of docsDe(tipo)) {
    if (slot.opcional) continue;
    if (slot.porPessoa) {
      for (const p of pessoas) {
        dTotal++;
        if (docs.some((x) => x.slot === slot.id && x.pessoaId === p.id)) dFeitos++;
        else docFalt.push(`${slot.titulo}: ${nomeSocio(p)}`);
      }
      if (!pessoas.length) { dTotal++; docFalt.push(`${slot.titulo} (cadastre os sócios primeiro)`); }
    } else {
      dTotal++;
      if (docs.some((x) => x.slot === slot.id)) dFeitos++;
      else docFalt.push(slot.titulo);
    }
  }
  const tot = secoes.reduce((a, s) => a + s.total, 0) + dTotal;
  const fei = secoes.reduce((a, s) => a + s.feitos, 0) + dFeitos;
  return { secoes, docs: { feitos: dFeitos, total: dTotal, faltando: docFalt }, pct: tot ? Math.round((100 * fei) / tot) : 0 };
}

export function nomeSocio(s: Socio) {
  const v = s.valores;
  return String(v.nome || v.razaoSocial || "Sócio sem nome");
}

export function formatarDocumento(tipo: TipoCadastro, d: string) {
  const x = soDigitos(d);
  return tipo === "pj" ? x.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5") : x.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
}
