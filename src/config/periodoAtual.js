// Semestre vigente do ciclo de coleta de dados (ex.: "2026-2").
//
// O valor oficial fica no Firestore (configuracoes/sistema -> periodoAtual) e é
// alterado pela SEGOV na página Configuração. Ele é carregado no login
// (AuthContextLocal) antes de qualquer página protegida ser exibida.
//
// `PERIODO_ATUAL` é um `export let`: os módulos que o importam enxergam o valor
// atualizado por `definirPeriodoAtual` (live binding do ES module), então os
// usos existentes continuam funcionando sem alteração.

// Valor usado apenas se o Firestore ainda não tiver a configuração
export const PERIODO_PADRAO = "2026-2";

export let PERIODO_ATUAL = PERIODO_PADRAO;

export const periodoValido = (p) => /^\d{4}-[12]$/.test(String(p ?? ""));

export function definirPeriodoAtual(p) {
  if (periodoValido(p)) PERIODO_ATUAL = p;
}
