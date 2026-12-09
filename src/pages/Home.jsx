import React, { useEffect, useRef, useState,  useCallback  } from "react";
import { useAuthLocal } from "../context/AuthContextLocal";

import EditPGModal from './pop-up_meta';
import EditPlanos_geraisModal from './Pop_up_planos_gerais';
import EditPPALDOModal from './pop-up-ldo-ppa';
import EditPPAModal from './pop-up-ppa';
import '../estilos/Home.css';
import NavBar from "../components/NavBar";
import Footer from "./footer";
import PainelMetas from "./PainelMetas";
import { useDadosMetas, atualizarMeta, camposAlterados, salvarRascunhoMeta, apagarRascunho, metaComRascunho, semRascunho } from "../services/consultas";
import { calcularPorcentagemExecucao } from "../utils/etapas";
import { PERIODO_ATUAL } from "../config/periodoAtual";
import { FaCheckCircle, FaExclamationTriangle } from "react-icons/fa";
import { isMetaCompleta, temRascunho } from "../utils/metaStatus";
import { gerarPlanilha } from "../utils/planilha";



import { listItems, updateItem, uploadFile } from "../api";

// Se quiser usar Chart.js pelo npm, instale: npm i chart.js
// e descomente as linhas abaixo:
// import { Chart, ArcElement, Tooltip, Legend } from "chart.js";
// Chart.register(ArcElement, Tooltip, Legend);

export default function Home() {

  const { user } = useAuthLocal();



  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isModalplanosOpen, setIsModalplanosOpen] = useState(false);  
  const [isModalPPALDOOpen, setIsModalPPALDOOpen] = useState(false);
  const [isModalPPAOpen, setIsModalPPAOpen] = useState(false);
  const [selected, setSelected] = useState({});
  const [saving, setSaving] = useState(false);
  const [salvandoRascunho, setSalvandoRascunho] = useState(false);
  const [secretariaSelecionada, setsecretariaSelecionada] = useState(user.secretaria);
  const [plano, setPlano] = useState("plano-governo");
  const [isAdmin, setisAdmin] = useState(false);



const { rows, setRows } = useDadosMetas(plano, secretariaSelecionada);

useEffect(()=> {

  if(user?.secretaria === "SEGOV"){

    setisAdmin(true);

  } else{

    setisAdmin(false);
  }


}, [user]);


const metaAoAbrir = useRef(null);

function openModal(row) {
  // Plano de Governo e planos gerais: a porcentagem de execução é sempre
  // recalculada a partir das 5 etapas (soma dos pesos das etapas "Concluída").
  // PPA e LDO não possuem esse campo.
  const temPorcentagem = plano !== "plano-plurianual" && plano !== "ldo-2026";
  // Se houver rascunho salvo, o modal abre com os valores dele
  const meta = metaComRascunho(row);
  const inicial = temPorcentagem
    ? { ...meta, "porcentagem-execucao": calcularPorcentagemExecucao(meta) }
    : meta;
  metaAoAbrir.current = inicial; // para saber, ao fechar, se algo foi alterado
  setSelected(inicial);
  // Deve bater com o 'value' do <select>
  if (plano === "plano-governo") {
     setIsModalOpen(true);
  } else if(plano === "plano-plurianual") {

    setIsModalPPAOpen(true);
    
  } else if(plano === "ldo-2026"){

     setIsModalPPALDOOpen(true);

   

  } else{

     setIsModalplanosOpen(true);
  }
}

  // "Salvar rascunho": grava o que foi preenchido sem enviar a meta (ela
  // continua pendente até "Salvar Alterações")
  async function onSaveDraft() {
    const ok = window.confirm(
      "As informações preenchidas serão registradas como rascunho.\n\n" +
        "Atenção: a meta ainda NÃO será enviada e continuará marcada como pendente. " +
        "Para enviar a meta, é necessário clicar em \"Salvar Alterações\"."
    );
    if (!ok) return;
    try {
      setSalvandoRascunho(true);
      const original = rows.find((r) => r.id === selected.id) || {};
      const campos = camposAlterados(semRascunho(original), selected);
      const dados = await salvarRascunhoMeta(plano, selected.id, campos, user.nome || "Anônimo");
      setRows((prevRows) =>
        prevRows.map((item) => (item.id === selected.id ? { ...item, ...dados } : item))
      );
      closeModal(); // fecha o modal após registrar o rascunho
    } catch (error) {
      console.error("Erro ao salvar rascunho:", error);
      alert("Erro ao salvar rascunho: " + error.message);
    } finally {
      setSalvandoRascunho(false);
    }
  }

  // Botão X dos modais: pede confirmação se houver alterações não salvas
  function fecharModalConfirmando() {
    const alterados = Object.keys(camposAlterados(metaAoAbrir.current || {}, selected));
    if (alterados.length && !window.confirm("Há alterações não salvas nesta meta. Deseja fechar mesmo assim e descartá-las?")) return;
    closeModal();
  }

  function closeModal() {
    setIsModalOpen(false);
    setIsModalplanosOpen(false);
    setIsModalPPALDOOpen(false);
    setIsModalPPAOpen(false);
    setSelected({});
  }



  const onChangeField = (field, value) => {
  setSelected(prev => ({
    ...prev,
    [field]: value // O uso de [field] entre colchetes é obrigatório para nomes com hífen
  }));
};
  
async function onSave() {

  try {

    setSaving(true);

    // Grava apenas os campos alterados no modal (não sobrescreve o documento inteiro)
    const original = rows.find((r) => r.id === selected.id) || {};
    const dadosAtualizados = {
      ...camposAlterados(original, selected),
      ...apagarRascunho(),
      "data-ultima-atualizacao": new Date().toLocaleString("pt-BR"),
      "responsavel-ultima-atualizacao": user.nome || "Anônimo",
    };

    console.log("Verificando link antes de salvar:", dadosAtualizados["documentos-comprobatorios"]);

    await atualizarMeta(plano, selected.id, dadosAtualizados);

    /*Para que a lista de metas na tela atualize sem precisar dar reload*/
    setRows(prevRows => 
      prevRows.map(item => item.id === selected.id ? semRascunho({ ...item, ...dadosAtualizados }) : item)
    );
   
      alert("Atualizado com sucesso!");
      closeModal();
      
    
  } catch (err) {
    console.error("Erro ao salvar:", err);
    alert("Erro ao salvar!");
  } finally {
    setSaving(false);
  }
}
   
/*

const refresh = useCallback(async () => {
    try {
      const secretaria = (user?.secretaria || "").trim();
      const res = await listItems(plano, secretaria); // ← filtros no servidor
      if (res.ok) {
        console.log("Dados filtrados:", res.data.length);
        setRows(res.data);
      } else {
        console.error("Erro ao buscar dados:", res.error);
      }
    } catch (err) {
      console.error("Exceção ao buscar dados:", err);
    }
  }, [plano, user?.secretaria]);


  // Carrega na montagem e sempre que plano/secretaria mudarem
  useEffect(() => {
    refresh();
  }, [refresh]);

*/





  // Estados simples para os contadores
 
  const [totalMetas, setTotalMetas] = useState(0);
  const [concluidas, setConcluidas] = useState(0);
  const [emPartes, setEmPartes] = useState(0);
  const [planejadas, setPlanejadas] = useState(0);
  const [naoContempladas, setNaoContempladas] = useState(0);

  // Refs para elementos que no HTML eram por id
  const graficoStatusRef = useRef(null);

  // Exemplo de inicialização do Chart.js
  useEffect(() => {
    // Se NÃO for usar Chart.js agora, você pode remover todo esse useEffect.
    // if (!graficoStatusRef.current) return;
    // const ctx = graficoStatusRef.current.getContext("2d");
    // const chart = new Chart(ctx, {
    //   type: "doughnut",
    //   data: {
    //     labels: ["Concluídas", "Em Partes", "Planejadas", "Não contempladas"],
    //     datasets: [
    //       {
    //         data: [concluidas, emPartes, planejadas, naoContempladas],
    //       },
    //     ],
    //   },
    //   options: {
    //     responsive: true,
    //     maintainAspectRatio: false,
    //     plugins: { legend: { display: true } },
    //   },
    // });
    // return () => chart.destroy();
  }, [concluidas, emPartes, planejadas, naoContempladas]);

  function handlePesquisar() {
    // Aqui você implementa a lógica para buscar/atualizar os indicadores
    // conforme o "plano" selecionado.
    // Abaixo deixo valores mock para visualizar:
    setTotalMetas(120);
    setConcluidas(42);
    setEmPartes(25);
    setPlanejadas(40);
    setNaoContempladas(13);
  }

  const handleFileUpload = async (file, field) => {
  if (!file) return;

  // Ajuste os nomes para bater com os campos do Firestore (minúsculos)
  const res = await uploadFile({
    numero: selected.numero,
    secretaria: selected["secretaria-responsavel"], 
    field: field, 
    file: file,
    plano: plano, // O estado 'plano' que você já usa no select
  });

  if (res.ok) {
    onChangeField(field, res.url);
    await refresh(); // Garante que a lista reflita a nova URL do documento
  } else {
    alert("Falha no upload: " + (res.error || "erro desconhecido"));
  }
};




  const uploadParaDrive = async (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
      const base64 = reader.result.split(",")[1]; // Remove o cabeçalho do base64
      
      try {
        const response = await fetch("https://script.google.com/macros/s/AKfycbzMf-2lcYgfAEMEad5jw7tz33kawnSym2LkLCocqgZDKJlFEBpEYnnavIQrciT3-Cs3VQ/exec", {
          method: "POST",
          body: JSON.stringify({
            base64: base64,
            mimeType: file.type,
            fileName: `${new Date().getTime()}_${file.name}`
          }),
        });
        
        const res = await response.json();
        resolve(res); // Retorna { ok: true, url: "..." }
      } catch (err) {
        reject(err);
      }
    };
  });
};

  return (
    <section className="dashboard">
     

    
      <NavBar />

      <div className="conteudo">

        
       


     

          <div className="pesquisa_planos">
          
          
                <span className="titulo_campo" htmlFor="planos">
                  Instrumento de Planejamento:
                </span>

                <div className="pesquisa" >  
               
<select 
  id="planos" 
  className="select_planos" 
  value={plano} 
  onChange={(e) => setPlano(e.target.value)}
>
  <option value="plano-governo">Plano de Governo</option>
  <option value="plano-plurianual">Plano Plurianual 2026-2029</option>
  <option value="ldo-2026">Lei de Diretrizes Orçamentárias 2026</option>
  <option value="plano-diretor">Plano Diretor</option>
  <option value="plano-primeira-infancia">Plano Municipal da 1ª Infância</option>
  <option value="plano-tres-lagoas-sustentavel">Plano Três Lagoas Sustentável</option>
  <option value="plano-setorial">Plano Setorial - Assistência Social</option>
  <option value="plano-setorial-smas-2026-2029">Plano Setorial SMAS - 2026-2029</option>
  {isAdmin &&   <option value="base-teste">Teste</option>}



  {/* Adicione os outros mapeando para as coleções corretas */}
</select>

<button
  type="button"
  onClick={() => gerarPlanilha(rows, plano, secretariaSelecionada)}
  style={{
    padding: "8px 16px",
    backgroundColor: "#1e7e34",
    color: "#fff",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
    fontWeight: "bold",
  }}
>
  Gerar Planilha
</button>

                 <hr className="horizontal-line" />

                </div>
            
         
        
        </div>

        <PainelMetas rows={rows} />




       
      
        <div className="metas">
{rows.map((row) => (
  <div className="meta" key={row.id} onClick={() => openModal(row)}>


    <div className="meta-info">
    <span> {row.numero} - </span>
      {plano === "plano-governo" && <span>{row.objetivo}</span>}
      {plano !== "plano-governo" && <span>{row.meta}</span>}
    
    <br/><br/>

    <div className="status" style={{
      background: {
        "Concluída": "rgba(0, 226, 0, 0.7)",
        "Em Partes": "rgba(0, 96, 163, 0.7 )",
        "Planejada": "rgba(255, 255, 0, 0.7)",
        "Não Contemplada": "rgba(232, 36, 36, 0.7 )"
      }[row[`status-${PERIODO_ATUAL}`]] || "gray", // Adicionado fallback        
      padding: "8px",
      borderRadius: "5px",
      color: "#000",
    }}>
      <strong>Status:</strong> {row[`status-${PERIODO_ATUAL}`]}
    </div>
    <br/>
    <span> Previsão de conclusão: {row["data-conclusao"]}</span>
  </div>

      <div className="meta-status-icon-container" >
    {isMetaCompleta(row, plano) ? (
      <FaCheckCircle
        className="meta-status-icon meta-status-ok"
        title="Campo do semestre atual preenchido"
      />
    ) : (
      <FaExclamationTriangle
        className="meta-status-icon meta-status-pendente"
        title={temRascunho(row)
          ? "Rascunho salvo: clique em \"Salvar Alterações\" na meta para enviá-la"
          : "Campo do semestre atual pendente"}
      />
    )}
     </div> 
  </div>
  
))}

            
            

        </div>

         <Footer/>



        
       
       

       </div>
       


        <EditPGModal
  isOpen={isModalOpen}
  meta={selected}
  loading={saving}
  onClose={fecharModalConfirmando}
  onSaveDraft={onSaveDraft}
  loadingDraft={salvandoRascunho}
  onChangeField={onChangeField}
  onSave={onSave}
  uploadParaDrive={uploadParaDrive}

/>

<EditPlanos_geraisModal  
  isOpen={isModalplanosOpen}
  meta={selected}
  loading={saving}
  onClose={fecharModalConfirmando}
  onSaveDraft={onSaveDraft}
  loadingDraft={salvandoRascunho}
  onChangeField={onChangeField}
  onSave={onSave}
  uploadParaDrive={uploadParaDrive}
  plano={plano}
  
/>

<EditPPALDOModal  
  isOpen={isModalPPALDOOpen}
  meta={selected}
  loading={saving}
  onClose={fecharModalConfirmando}
  onSaveDraft={onSaveDraft}
  loadingDraft={salvandoRascunho}
  onChangeField={onChangeField}
  onSave={onSave}
  uploadParaDrive={uploadParaDrive}
  
/>


<EditPPAModal  
  isOpen={isModalPPAOpen}
  meta={selected}
  loading={saving}
  onClose={fecharModalConfirmando}
  onSaveDraft={onSaveDraft}
  loadingDraft={salvandoRascunho}
  onChangeField={onChangeField}
  onSave={onSave}
  uploadParaDrive={uploadParaDrive}
  
/>

    </section>
    
  );
}