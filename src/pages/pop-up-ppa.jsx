import React, { useMemo, useState } from "react";
import { MdClose, MdSave, MdDescription, MdDelete } from "react-icons/md";
import { useEdicaoGeral, ValorEditavel, CampoSecretaria } from "../components/EdicaoGeral";
import "../estilos/pop-up.css";
import { PERIODO_ATUAL } from "../config/periodoAtual";
import EtapasMeta from "../components/EtapasMeta";
import DocumentoComprobatorio from "../components/DocumentoComprobatorio";
import AvisoValidacao from "../components/AvisoValidacao";
import { validarMeta, campoStatusAtual, aplicarNaoContemplada } from "../utils/validacaoMeta";

export default function EditPPAModal({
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
    aplicarNaoContemplada(k, v, meta, onChangeField, { campos: camposObrigatorios, semestres: ["2026-1", "2026-2", "2027-1", "2027-2", "2028-1", "2028-2", "2029-1", "2029-2"] });
  }

  // Campos obrigatórios deste modal (além das etapas e do documento, quando exigido)
  const camposObrigatorios = [
    campoStatusAtual(),
    { key: "meta-fisica-2026", label: "Meta Indicador 2026" },
    { key: "meta-fisica-2027", label: "Meta Indicador 2027" },
    { key: "meta-fisica-2028", label: "Meta Indicador 2028" },
    { key: "meta-fisica-2029", label: "Meta Indicador 2029" },
    { key: `resultado-indicador-${PERIODO_ATUAL}`, label: `Resultado Indicador ${PERIODO_ATUAL}` },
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
          <h2>Editar Dados - PPA</h2>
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
              <ValorEditavel as="h3" campo="meta" meta={meta} onChange={handleChange} />
            </div>


            <div className="campo">
              <h4><i className="uil-bullseye"></i> Detalhamento:</h4>
              
              <ValorEditavel as="span" campo="detalhamento" meta={meta} onChange={handleChange} />
            </div>

            <div className="campo">
              <h4><i className="uil-bullseye"></i> Objetivo do Plano de Governo Vinculado:</h4>
              
              <ValorEditavel as="span" campo="objetivo" meta={meta} onChange={handleChange} />
            </div>

            <div className="activity-data" style={{ fontSize: '13px', marginTop: '10px' }}> 

            <div className="campo">
              <h4><i className="uil-link"></i> Indicador:</h4>
              <ValorEditavel as="p" campo="indicador" meta={meta} onChange={handleChange} />
            </div>
        

            <div className="campo">
              <h4><i className="uil-link"></i> Unidade de medida:</h4>
              <ValorEditavel as="span" campo="un-medida" meta={meta} onChange={handleChange} />
            </div>
          </div>
         </div>

                  <div>
            <h2>Histórico de Status</h2>
            <p>Adicione um documento comprobatório caso o status seja "Concluída" ou um documento de justificativa caso o status seja "Não Contemplada".</p>
          </div>

          <div className="activity-data" style={{ alignContent:"center"}} > 
          <div className="campo">
            <label>Status 2026-1:</label>
            <br />
            <br />
            <select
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


             <div className="campo" >
            <label>Status 2026-2*:</label>
            <br />
            <br />
            <select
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

            <div className="campo" >
            <label>Status 2027-1:</label>
            <br />
            <br />
            <select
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

         <div className="campo" >
            <label>Status 2027-2:</label>
            <br />
            <br />
            <select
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


        </div>

           <div className="activity-data" style={{ alignContent:"center"}} >

                     <div className="campo" >
            <label>Status 2028-1:</label>
            <br />
            <br />
            <select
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

         <div className="campo" >
            <label>Status 2028-2:</label>
            <br />
            <br />
            <select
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

         <div className="campo" >
            <label>Status 2029-1:</label>
            <br />
            <br />
            <select
              className="campo_input"
              value={gv("status-2029-1")}
              onChange={(e) => handleChange("status-2029-1", e.target.value)}
              disabled={!edicaoGeral}
            >
              <option value="">Selecionar</option>
              <option value="Concluída">Concluída</option>
              <option value="Em Partes">Em Partes</option>
              <option value="Planejada">Planejada</option>
              <option value="Não Contemplada">Não Contemplada</option>
            </select>
          </div>

         <div className="campo" >
            <label>Status 2029-2:</label>
            <br />
            <br />
            <select
              className="campo_input"
              value={gv("status-2029-2")}
              onChange={(e) => handleChange("status-2029-2", e.target.value)}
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

          <EtapasMeta meta={meta} onChangeField={handleChange} />

             <div className="destaque">
                <h2>Meta do indicador</h2>
           <div className="activity-data" style={{ alignContent:"center"}} >

            <div className="campo">
            <label>Meta Indicador 2026*:</label>
            <br />
            <br />
            <input
              className="campo_input"
              value={gv("meta-fisica-2026")}
              onChange={(e) => handleChange("meta-fisica-2026", e.target.value)}
              
              />
          </div>


            <div className="campo">
                <label>Meta Indicador 2027*:</label>
                <br />
                <br />
                <input
                    className="campo_input"
                    value={gv("meta-fisica-2027")}
                    onChange={(e) => handleChange("meta-fisica-2027", e.target.value)}
                />
            </div>

        

            <div className="campo">
            <label>Meta Indicador 2028*:</label>
            <br />
            <br />
            <input
              className="campo_input"
              value={gv("meta-fisica-2028")}
              onChange={(e) => handleChange("meta-fisica-2028", e.target.value)}
              />
          </div>

            <div className="campo">
                <label>Meta Indicador 2029*:</label>
                <br />
                <br />
                <input
                    className="campo_input"
                    value={gv("meta-fisica-2029")}
                    onChange={(e) => handleChange("meta-fisica-2029", e.target.value)}
                   
                />
            </div>
         </div>

         </div>

           

            <h2>Resultado do indicador</h2>
           <div className="activity-data" style={{ alignContent:"center"}} >
             
            <div className="campo">
            <label>Resultado Indicador 2026-1:</label>
            <br />
            <br />
            <input
              className="campo_input"
              value={gv("resultado-indicador-2026-1")}
              onChange={(e) => handleChange("resultado-indicador-2026-1", e.target.value)}
              readOnly={!edicaoGeral}
              
              />
          </div>

            <div className="campo">
                <label>Resultado Indicador 2026-2*:</label>
                <br />
                <br />
                <input
                    className="campo_input"
                    value={gv("resultado-indicador-2026-2")}
                    onChange={(e) => handleChange("resultado-indicador-2026-2", e.target.value)}
                />
            </div>

            <div className="campo">
                <label>Resultado Indicador 2027-1:</label>
                <br />
                <br />
                <input
                    className="campo_input"
                    value={gv("resultado-indicador-2027-1")}
                    onChange={(e) => handleChange("resultado-indicador-2027-1", e.target.value)}
                    readOnly={!edicaoGeral}
                />
            </div>

            <div className="campo">
                <label>Resultado Indicador 2027-2:</label>
                <br />
                <br />
                <input
                    className="campo_input"
                    value={gv("resultado-indicador-2027-2")}
                    onChange={(e) => handleChange("resultado-indicador-2027-2", e.target.value)}
                    readOnly={!edicaoGeral}
                />
            </div>
         </div>

           <div className="activity-data" style={{ alignContent:"center"}} >

            <div className="campo">
            <label>Resultado Indicador 2028-1:</label>
            <br />
            <br />
            <input
              className="campo_input"
              value={gv("resultado-indicador-2028-1")}
              onChange={(e) => handleChange("resultado-indicador-2028-1", e.target.value)}
              readOnly={!edicaoGeral}
              />
          </div>

            <div className="campo">
                <label>Resultado Indicador 2028-2:</label>
                <br />
                <br />
                <input
                    className="campo_input"
                    value={gv("resultado-indicador-2028-2")}
                    onChange={(e) => handleChange("resultado-indicador-2028-2", e.target.value)}
                    readOnly={!edicaoGeral}
                    
                />
            </div>

            <div className="campo">
                <label>Resultado Indicador 2029-1:</label>
                <br />
                <br />
                <input
                    className="campo_input"
                    value={gv("resultado-indicador-2029-1")}
                    onChange={(e) => handleChange("resultado-indicador-2029-1", e.target.value)}
                    readOnly={!edicaoGeral}
                   
                />
            </div>

            <div className="campo">
                <label>Resultado Indicador 2029-2:</label>
                <br />
                <br />
                <input
                    className="campo_input"
                    value={gv("resultado-indicador-2029-2")}
                    onChange={(e) => handleChange("resultado-indicador-2029-2", e.target.value)}
                    readOnly={!edicaoGeral}
                    
                />
            </div>
         </div>

      
          <DocumentoComprobatorio
            meta={meta}
            onChangeField={onChangeField}
            uploadParaDrive={uploadParaDrive}
          />

       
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


          <div className="destaque">

              <div className="activity-data" style={{ fontSize: '13px', marginTop: '10px' }}>
            <div className="campo">
              <label><b>Tipo Meta:</b></label> 
              <ValorEditavel as="span" campo="tipo-meta" meta={meta} onChange={handleChange} />
            </div>

            <div className="campo">
              <label><b>Custeio/Investimento:</b></label> 
              <ValorEditavel as="span" campo="custeio-investimento" meta={meta} onChange={handleChange} />
            </div>

              <div className="campo">
              <label><b>Fundo:</b></label> 
              <ValorEditavel as="span" campo="fundo" meta={meta} onChange={handleChange} />
            </div>

          </div>


           <div className="activity-data" style={{ fontSize: '13px', marginTop: '10px' }}>
            
            <div className="campo">
              <label><b>Programa:</b></label> <br/>
              <ValorEditavel as="span" campo="programa" meta={meta} onChange={handleChange} />
            </div>

            <div className="campo">
              <label><b>Projeto Atividade:</b></label> <br/>
              <ValorEditavel as="span" campo="projeto-atividade" meta={meta} onChange={handleChange} />
            </div>

            <div className="campo">
              <label><b>Função:</b></label> <br/>
              <ValorEditavel as="span" campo="funcao" meta={meta} onChange={handleChange} />
            </div>
            <div className="campo">
              <label><b>Subfunção:</b></label> <br/>
              <ValorEditavel as="span" campo="subfuncao" meta={meta} onChange={handleChange} />
            </div>

            <div className="campo">
              <label><b>Meta previamente planejada:</b></label> <br/>
              <ValorEditavel as="span" campo="meta-previamente-planejada" meta={meta} onChange={handleChange} />
            </div>

           </div>

           <div className="activity-data" style={{ fontSize: '13px', marginTop: '10px' }}>
            
            <div className="campo">
              <label><b>Meta física 2026:</b></label> <br/>
              <ValorEditavel as="span" campo="meta-fisica-2026" meta={meta} onChange={handleChange} />
            </div>

            <div className="campo">
              <label><b>Meta física 2027:</b></label> <br/>
              <ValorEditavel as="span" campo="meta-fisica-2027" meta={meta} onChange={handleChange} />
            </div>

            <div className="campo">
              <label><b>Meta física 2028:</b></label> <br/>
              <ValorEditavel as="span" campo="meta-fisica-2028" meta={meta} onChange={handleChange} />
            </div>
            <div className="campo">
              <label><b>Meta física 2029:</b></label> <br/>
              <ValorEditavel as="span" campo="meta-fisica-2029" meta={meta} onChange={handleChange} />
            </div>
           </div>

           <div className="activity-data" style={{ fontSize: '13px', marginTop: '10px' }}>
            
            <div className="campo">
              <label><b>Meta financeira 2026:</b></label> <br/>
              <ValorEditavel as="span" campo="meta-financeira-2026" meta={meta} onChange={handleChange} />
            </div>

            <div className="campo">
              <label><b>Meta financeira 2027:</b></label> <br/>
              <ValorEditavel as="span" campo="meta-financeira-2027" meta={meta} onChange={handleChange} />
            </div>

            <div className="campo">
              <label><b>Meta financeira 2028:</b></label> <br/>
              <ValorEditavel as="span" campo="meta-financeira-2028" meta={meta} onChange={handleChange} />
            </div>
            <div className="campo">
              <label><b>Meta financeira 2029:</b></label> <br/>
              <ValorEditavel as="span" campo="meta-financeira-2029" meta={meta} onChange={handleChange} />
            </div>

            

           </div>

          </div>

         
          <div className="activity-data" style={{ fontSize: '13px', marginTop: '10px' }}>
            <div className="campo">
              <label><b>Última atualização:</b></label>
              <span> {gv("data-ultima-atualizacao")}</span>
            </div>

            <div className="campo">
              <label><b>Responsável envio:</b></label>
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