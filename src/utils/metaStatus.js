import { PERIODO_ATUAL } from "../config/periodoAtual";

// Verifica se o campo relevante do semestre atual está preenchido para a meta,
// de acordo com o plano selecionado (cada plano usa um campo diferente):
// - Plano de Governo: não tem "plano de ação" nem "resultado indicador",
//   então usa o status do semestre atual (vazio == opção "Selecionar"), além
//   dos campos de porcentagem de execução e previsão de conclusão.
// - PPA e LDO: usam o resultado do indicador do semestre atual.
// - Demais planos (planos gerais): usam o status do semestre atual (o campo
//   "plano de ação" saiu do modal), além da porcentagem de execução e da
//   previsão de conclusão.
// Meta com rascunho salvo (ainda não enviada por "Salvar Alterações") é
// sempre considerada pendente.
export const temRascunho = (row) => Boolean(row?.rascunho || row?.["rascunho-atualizado-em"]);

export function isMetaCompleta(row, plano) {
  if (temRascunho(row)) return false;

  const porcentagemExecucao = String(row?.["porcentagem-execucao"] ?? "").trim();
  const previsaoConclusao = String(row?.["data-conclusao"] ?? "").trim();

  if (plano === "plano-governo") {
    const status = String(row?.[`status-${PERIODO_ATUAL}`] ?? "").trim();
    return status !== "" && porcentagemExecucao !== "" && previsaoConclusao !== "";
  }

  if (plano === "plano-plurianual" || plano === "ldo-2026") {
    const resultado = String(row?.[`resultado-indicador-${PERIODO_ATUAL}`] ?? "").trim();
    return resultado !== "";
  }

  const status = String(row?.[`status-${PERIODO_ATUAL}`] ?? "").trim();
  return status !== "" && porcentagemExecucao !== "" && previsaoConclusao !== "";
}
