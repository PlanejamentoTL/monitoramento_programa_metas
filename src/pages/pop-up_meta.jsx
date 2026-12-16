import React, { useMemo, useState } from "react";
import { MdClose, MdSave, MdDescription, MdDelete } from "react-icons/md";
import { useEdicaoGeral, ValorEditavel, CampoSecretaria } from "../components/EdicaoGeral";
import "../estilos/pop-up.css";
import EtapasMeta from "../components/EtapasMeta";
import DocumentoComprobatorio from "../components/DocumentoComprobatorio";
import AvisoValidacao from "../components/AvisoValidacao";
import { validarMeta, campoStatusAtual, aplicarNaoContemplada } from "../utils/validacaoMeta";

export default function EditPGModal({
  isOpen,
  meta = {},
  loading = false,
  onClose,
  onChangeField,
  onSave,
  onSaveDraft,
  loadingDraft = false,
  onDelete,
  loadingDelete = false,
  uploadParaDrive,
}) {
  const edicaoGeral = useEdicaoGeral(); // página "Edição Geral": tudo editável

  const [aviso, setAviso] = useState(null);
  if (!isOpen) return null;
    console.log("Dados recebidos no Modal:", meta);

  // Helper para buscar o valor no objeto 'meta'
  const gv = (k) => meta?.[k] ?? "";

  function handleChange(k, v) {
    onChangeField?.(k, v);
    // Status atual "Não Contemplada": replica nos demais semestres e preenche
    // os obrigatórios vazios com "-"/"0" (o documento continua obrigatório)
    aplicarNaoContemplada(k, v, meta, onChangeField, { campos: camposObrigatorios, semestres: ["2025-1", "2025-2", "2026-1", "2026-2", "2027-1", "2027-2", "2028-1", "2028-2"] });
  }

  // Campos obrigatórios deste modal (além das etapas e do documento, quando exigido)
  const camposObrigatorios = [
    campoStatusAtual(),
  ];

  function handleSave() {
    // Edição Geral: salva direto, sem verificar campos obrigatórios
    if (edicaoGeral) {
      onSave?.();
      return;
    }
    const resultado = validarMeta(meta, { campos: camposObrigatorios });
    if (!resultado.ok) {
      setAviso(resultado);
      return;
    }
    onSave?.();
  }

  return (
    <div id="popup-container-PG" className="popup-overlay">
      {/* Clicar fora não fecha o modal (evita perder o que foi preenchido); só o botão X fecha */}
      <div className="popup" onClick={(e) => e.stopPropagation()}>
        <AvisoValidacao resultado={aviso} onFechar={() => setAviso(null)} />
        {/* Cabeçalho */}
        <div className="popup-header">
          <h2>Editar Dados - Plano de Governo</h2>
          <div className="popup-header-acoes">
            {edicaoGeral && onDelete && (
              <button
                className="btn-excluir-meta"
                type="button"
                onClick={onDelete}
                disabled={loading || loadingDelete}
                title="Exclui a meta do banco de dados"
              >
                <MdDelete /> {loadingDelete ? "Excluindo..." : "Excluir meta"}
              </button>
            )}
            <button
              className="btn-salvar-header"
              type="button"
              onClick={handleSave}
              disabled={loading || loadingDraft || loadingDelete}
              title="Valida e envia a meta"
            >
              <MdSave /> {loading ? "Salvando..." : "Salvar Alterações"}
            </button>
            {!edicaoGeral && (
              <button
                className="btn-rascunho"
                type="button"
                onClick={onSaveDraft}
                disabled={loading || loadingDraft}
                title="Registra o que foi preenchido sem enviar a meta"
              >
                <MdDescription /> {loadingDraft ? "Registrando..." : "Registrar Rascunho"}
              </button>
            )}
            <button className="button_close" type="button" onClick={onClose}>
            <MdClose />
          </button>
          </div>
        </div>

        {/* Conteúdo */}
        <div className="popup-content">
          <CampoSecretaria meta={meta} onChange={handleChange} />
          <br />

          {/* Cabeçalho da meta - IDs ajustados para os campos do Firestore */}
          <div className="destaque">
            <div className="activity-data">
              <ValorEditavel as="h1" campo="numero" meta={meta} onChange={handleChange} />
              <h1 className="descricao">-</h1>
              <ValorEditavel as="h3" campo="objetivo" meta={meta} onChange={handleChange} />
            </div>

            <div className="campo">
              <h4><i className="uil-bullseye"></i> Objetivo:</h4>
              
              <ValorEditavel as="span" campo="objetivo" meta={meta} onChange={handleChange} />
            </div>

            <div className="campo">
              <h4><i className="uil-link"></i> ODS Vinculados:</h4>
              <ValorEditavel as="span" campo="ods-vinculados" meta={meta} onChange={handleChange} />
            </div>
          </div>

          {/* STATUS - Semestre 2025.1 */}

         <div>
            <h2>Histórico de Status</h2>
            <p>Adicione um documento comprobatório caso o status seja "Concluída" ou um documento de justificativa caso o status seja "Não Contemplada".</p>
          </div>

 <div className="activity-data" style={{ alignContent:"center"}} >

            <div className="campo">
            <label>Status 2025-1:</label>
            <br />
            <br />
            <select
              id="campo_status_meta2"
              className="campo_input"
              value={gv("status-2025-1")}
              onChange={(e) => handleChange("status-2025-1", e.target.value)}
              disabled={!edicaoGeral}
            >
              <option value="">Selecionar</option>
              <option value="Concluída">Concluída</option>
              <option value="Em Partes">Em Partes</option>
              <option value="Planejada">Planejada</option>
              <option value="Não Contemplada">Não Contemplada</option>
            </select>
          </div>

          <div className="campo">
            <label>Status 2025-2:</label>
            <br />
            <br />
            <select
              id="campo_status_meta2"
              className="campo_input"
              value={gv("status-2025-2")}
              onChange={(e) => handleChange("status-2025-2", e.target.value)}
              disabled={!edicaoGeral}
            >
              <option value="">Selecionar</option>
              <option value="Concluída">Concluída</option>
              <option value="Em Partes">Em Partes</option>
              <option value="Planejada">Planejada</option>
              <option value="Não Contemplada">Não Contemplada</option>
            </select>
          </div>

            <div className="campo">
            <label>Status 2026-1:</label>
            <br />
            <br />
            <select
              id="campo_status_meta2"
              className="campo_input"
              value={gv("status-2026-1")}
              onChange={(e) => handleChange("status-2026-1", e.target.value)}
              disabled={!edicaoGeral}
            >
              <option value="">Selecionar</option>
              <option value="Concluída">Concluída</option>
              <option value="Em Partes">Em Partes</option>
              <option value="Planejada">Planejada</option>
              <option value="Não Contemplada">Não Contemplada</option>
            </select>
          </div>

          <div className="campo">
            <label>Status 2026-2*:</label>
            <br />
            <br />
            <select
              id="campo_status_meta2"
              className="campo_input"
              value={gv("status-2026-2")}
              onChange={(e) => handleChange("status-2026-2", e.target.value)}
            >
              <option value="">Selecionar</option>
              <option value="Concluída">Concluída</option>
              <option value="Em Partes">Em Partes</option>
              <option value="Planejada">Planejada</option>
              <option value="Não Contemplada">Não Contemplada</option>
            </select>
          </div>
        </div>

          <div className="activity-data" style={{ alignContent:"center"}} >

            <div className="campo">
            <label>Status 2027-1:</label>
            <br />
            <br />
            <select
              id="campo_status_meta2"
              className="campo_input"
              value={gv("status-2027-1")}
              onChange={(e) => handleChange("status-2027-1", e.target.value)}
              disabled={!edicaoGeral}
            >
              <option value="">Selecionar</option>
              <option value="Concluída">Concluída</option>
              <option value="Em Partes">Em Partes</option>
              <option value="Planejada">Planejada</option>
              <option value="Não Contemplada">Não Contemplada</option>
            </select>
          </div>

          <div className="campo">
            <label>Status 2027-2:</label>
            <br />
            <br />
            <select
              id="campo_status_meta2"
              className="campo_input"
              value={gv("status-2027-2")}
              onChange={(e) => handleChange("status-2027-2", e.target.value)}
              disabled={!edicaoGeral}
            >
              <option value="">Selecionar</option>
              <option value="Concluída">Concluída</option>
              <option value="Em Partes">Em Partes</option>
              <option value="Planejada">Planejada</option>
              <option value="Não Contemplada">Não Contemplada</option>
            </select>
          </div>

            <div className="campo">
            <label>Status 2028-1:</label>
            <br />
            <br />
            <select
              id="campo_status_meta2"
              className="campo_input"
              value={gv("status-2028-1")}
              onChange={(e) => handleChange("status-2028-1", e.target.value)}
              disabled={!edicaoGeral}
            >
              <option value="">Selecionar</option>
              <option value="Concluída">Concluída</option>
              <option value="Em Partes">Em Partes</option>
              <option value="Planejada">Planejada</option>
              <option value="Não Contemplada">Não Contemplada</option>
            </select>
          </div>

          <div className="campo">
            <label>Status 2028-2:</label>
            <br />
            <br />
            <select
              id="campo_status_meta2"
              className="campo_input"
              value={gv("status-2028-2")}
              onChange={(e) => handleChange("status-2028-2", e.target.value)}
              disabled={!edicaoGeral}
            >
              <option value="">Selecionar</option>
              <option value="Concluída">Concluída</option>
              <option value="Em Partes">Em Partes</option>
              <option value="Planejada">Planejada</option>
              <option value="Não Contemplada">Não Contemplada</option>
            </select>
          </div>


        </div>

          <EtapasMeta meta={meta} onChangeField={handleChange} atualizarPorcentagem />

          <br />

          {/* Porcentagem e Data */}
          <div className="activity-data">

            <div className="campo">
              <label>Previsão de Conclusão:</label>
              <br />
              <br />
              <input
                className="campo_input"
                type="date"
                value={normalizeDateInput(gv("data-conclusao"))}
                onChange={(e) => handleChange("data-conclusao", e.target.value)}
              />
            </div>
          </div>


          <DocumentoComprobatorio
            meta={meta}
            onChangeField={onChangeField}
            uploadParaDrive={uploadParaDrive}
          />

          {/* Justificativa */}
          <div className="activity-data">
            <div className="campo" style={{ width: '100%' }}>
              <label>Justificativa de não conclusão:</label>
              <br />
              <br />
              <input
                className="campo_input"
                value={gv("justificativa-nao-conclusao")}
                onChange={(e) => handleChange("justificativa-nao-conclusao", e.target.value)}
              />
            </div>
          </div>

          {/* Informações adicionais - Agora editável */}
          <div className="campo">
            <label><b>Informações adicionais:</b></label>
            <br />
            <br />
            <textarea
              className="campo_input"
              style={{ width: '100%', minHeight: '60px' }}
              value={gv("informacoes-adicionais")}
              onChange={(e) => handleChange("informacoes-adicionais", e.target.value)}
            />
          </div>

          {/* Última atualização e responsável - Apenas visualização */}
          <div className="activity-data" style={{ fontSize: '13px', marginTop: '10px' }}>
            <div className="campo">
              <label><b>Última atualização:</b></label>
              <span> {gv("data-ultima-atualizacao")}</span>
            </div>

            <div className="campo">
              <label><b> 
                
                Responsável envio:</b></label>
              <span> {gv("responsavel-ultimo-envio")}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function normalizeDateInput(val) {
  if (!val) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
  const d = new Date(val);
  if (Number.isNaN(+d)) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}