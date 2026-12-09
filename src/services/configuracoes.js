// Configurações gerais do sistema, no documento Firestore configuracoes/sistema.
import { db } from "./firebase";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { definirPeriodoAtual, periodoValido, PERIODO_ATUAL } from "../config/periodoAtual";

const refSistema = () => doc(db, "configuracoes", "sistema");

// Lê o semestre atual do Firestore e o aplica em todo o sistema.
// Em caso de falha mantém o valor já em uso (padrão de src/config/periodoAtual.js).
export async function carregarPeriodoAtual() {
  try {
    const snap = await getDoc(refSistema());
    definirPeriodoAtual(snap.data()?.periodoAtual);
  } catch (e) {
    console.error("Não foi possível carregar o semestre atual:", e);
  }
  return PERIODO_ATUAL;
}

// Grava o novo semestre atual (apenas SEGOV, garantido pelas regras do Firestore)
export async function salvarPeriodoAtual(periodo, usuario) {
  if (!periodoValido(periodo)) throw new Error(`Semestre inválido: ${periodo}`);
  await setDoc(
    refSistema(),
    {
      periodoAtual: periodo,
      atualizadoEm: serverTimestamp(),
      atualizadoPor: usuario?.email ?? "",
    },
    { merge: true }
  );
  definirPeriodoAtual(periodo);
}
