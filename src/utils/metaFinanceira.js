// Soma das metas financeiras anuais (campos "meta-financeira-AAAA") dos planos
// gerais, do PPA e da LDO.

const CAMPO = /^meta-financeira-(\d{4})$/;

// Converte o texto do campo em número. Aceita "1234567.89", "R$ 1.234.567,89",
// "$0", "1.234.567" e trata vazio, "-" ou texto não numérico como 0.
export function valorMonetario(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  let s = String(v ?? "").replace(/R?\$|\s/g, "").trim();
  if (!s || s === "-") return 0;
  if (s.includes(",")) {
    s = s.replace(/\./g, "").replace(",", "."); // formato brasileiro
  } else if ((s.match(/\./g) || []).length > 1) {
    s = s.replace(/\./g, ""); // "1.234.567" = separador de milhar
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

// { anos: ["2026", ...], totais: [soma, ...], geral } — anos vazios se o
// plano não tiver campos de meta financeira (ex.: Plano de Governo)
export function somarMetasFinanceiras(rows = []) {
  const anos = new Set();
  rows.forEach((r) => Object.keys(r).forEach((k) => {
    const m = k.match(CAMPO);
    if (m) anos.add(m[1]);
  }));
  const lista = [...anos].sort();
  const totais = lista.map((a) => rows.reduce((s, r) => s + valorMonetario(r[`meta-financeira-${a}`]), 0));
  return { anos: lista, totais, geral: totais.reduce((a, b) => a + b, 0) };
}

const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const BRL_CURTO = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});

export const formatarReal = (n) => BRL.format(n || 0);
export const formatarRealCurto = (n) => BRL_CURTO.format(n || 0);
