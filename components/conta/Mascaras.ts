import type { TipoCampo } from "@/lib/conta/campos";

const d = (s: string) => s.replace(/\D/g, "");

/** Máscaras de digitação (só formatam; a validação de verdade é no servidor). */
export function mascarar(tipo: TipoCampo, v: string): string {
  switch (tipo) {
    case "cpf": return d(v).slice(0, 11).replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
    case "cnpj": return d(v).slice(0, 14).replace(/^(\d{2})(\d)/, "$1.$2").replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d)/, ".$1/$2").replace(/(\d{4})(\d)/, "$1-$2");
    case "cep": return d(v).slice(0, 8).replace(/(\d{5})(\d)/, "$1-$2");
    case "ein": return d(v).slice(0, 9).replace(/(\d{2})(\d)/, "$1-$2");
    case "data": return d(v).slice(0, 8).replace(/(\d{2})(\d)/, "$1/$2").replace(/(\d{2})(\d)/, "$1/$2");
    case "mesAno": return d(v).slice(0, 6).replace(/(\d{2})(\d)/, "$1/$2");
    case "telefone": {
      const x = d(v).slice(0, 11);
      return x.length > 10 ? x.replace(/(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3") : x.replace(/(\d{2})(\d{4})(\d{0,4})/, "($1) $2-$3").replace(/-$/, "");
    }
    case "uf": return v.replace(/[^a-z]/gi, "").slice(0, 2).toUpperCase();
    case "moeda": {
      const x = d(v);
      if (!x) return "";
      const n = Number(x) / 100;
      return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    }
    default: return v;
  }
}
