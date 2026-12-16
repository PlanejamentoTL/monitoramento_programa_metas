import { db } from "./firebase";
import {
  collection,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
  deleteField,
  deleteDoc,
} from "firebase/firestore";
import { useEffect, useState } from "react";


// Converte Timestamps do Firestore para string legível
function normalizarDoc(docSnap) {
  const data = docSnap.data();
  Object.keys(data).forEach(key => {
    if (data[key]?.seconds !== undefined && data[key]?.nanoseconds !== undefined) {
      data[key] = new Date(data[key].seconds * 1000).toLocaleString("pt-BR");
    }
  });
  return { ...data, id: docSnap.id };
}

// Busca as metas de um plano (coleção), filtrando por secretaria quando informada.
// "Todas" ou vazio = sem filtro.
export async function buscarMetas(plano, secretaria) {
  const collectionRef = collection(db, plano);
  const q = (!secretaria || secretaria === "Todas")
    ? query(collectionRef)
    : query(collectionRef, where("secretaria-responsavel", "==", secretaria));

  const snapshot = await getDocs(q);
  return snapshot.docs
    .map(normalizarDoc)
    .sort((a, b) => Number(a.numero) - Number(b.numero));
}

// Retorna apenas os campos de `atual` que diferem de `original` (ignora o "id"),
// para que o updateDoc não sobrescreva o documento inteiro.
export function camposAlterados(original = {}, atual = {}) {
  const alterados = {};
  Object.keys(atual).forEach((k) => {
    if (k === "id") return;
    if ((atual[k] ?? "") !== (original?.[k] ?? "")) alterados[k] = atual[k];
  });
  return alterados;
}

export async function atualizarMeta(plano, id, dados) {
  await updateDoc(doc(db, plano, id), dados);
}

// Hook: recarrega as metas sempre que plano ou secretaria mudarem.
// setRows é exposto para atualizar a lista localmente após salvar.
export function useDadosMetas(plano, secretaria) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelado = false;

    const getMetas = async () => {
      setLoading(true);
      setError(null);
      try {
        const dados = await buscarMetas(plano, secretaria);
        if (!cancelado) setRows(dados);
      } catch (err) {
        console.error("Erro ao buscar metas: ", err);
        if (!cancelado) {
          setError(err);
          setRows([]);
        }
      } finally {
        if (!cancelado) setLoading(false);
      }
    };

    getMetas();
    // Evita que uma resposta antiga sobrescreva a de um filtro mais recente
    return () => { cancelado = true; };
  }, [plano, secretaria]);

  return { rows, setRows, loading, error };
}

// ---------- Rascunho da meta ----------
// "Salvar rascunho" grava o que foi preenchido no modal no campo "rascunho" do
// documento, SEM alterar os campos oficiais da meta. A meta continua pendente
// (aviso de pendência na lista) até o usuário clicar em "Salvar Alterações",
// que grava os campos oficiais e apaga o rascunho.
export const CAMPOS_RASCUNHO = ["rascunho", "rascunho-atualizado-em", "rascunho-responsavel"];

export async function salvarRascunhoMeta(plano, id, campos, responsavel) {
  const dados = {
    rascunho: campos,
    "rascunho-atualizado-em": new Date().toLocaleString("pt-BR"),
    "rascunho-responsavel": responsavel,
  };
  await updateDoc(doc(db, plano, id), dados);
  return dados;
}

// Campos a incluir no updateDoc do "Salvar Alterações" para apagar o rascunho
export const apagarRascunho = () => Object.fromEntries(CAMPOS_RASCUNHO.map((k) => [k, deleteField()]));

// Valores da meta com o rascunho aplicado por cima (para abrir o modal)
export function metaComRascunho(row = {}) {
  const base = { ...row };
  CAMPOS_RASCUNHO.forEach((k) => delete base[k]);
  return { ...base, ...(row.rascunho || {}) };
}

// Versão local (lista na tela) da meta depois do "Salvar Alterações"
export function semRascunho(row = {}) {
  const r = { ...row };
  CAMPOS_RASCUNHO.forEach((k) => delete r[k]);
  return r;
}

// Exclui a meta (documento inteiro) do banco. Usado apenas na Edição Geral.
export async function excluirMeta(plano, id) {
  await deleteDoc(doc(db, plano, id));
}
