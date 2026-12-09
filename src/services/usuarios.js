// Usuários do sistema.
//  - Login/senha: Firebase Authentication (a senha nunca fica legível).
//  - Perfil (nome, sobrenome, email, secretaria, nivel-acesso, ativo): Firestore, coleção "usuarios",
//    documento com o mesmo id (uid) da conta no Authentication.
import { db, auth, firebaseConfig } from "./firebase";
import { initializeApp, getApps } from "firebase/app";
import {
  initializeAuth,
  inMemoryPersistence,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from "firebase/auth";
import { collection, doc, getDoc, getDocs, setDoc, updateDoc, serverTimestamp } from "firebase/firestore";

// Nível de acesso: "administrador" (páginas da SEGOV: Visualização Geral e
// Configuração) ou "normal" (apenas a atualização das metas da secretaria)
export const NIVEIS_ACESSO = { administrador: "Administrador", normal: "Normal" };
export const nivelPadrao = (secretaria) => (secretaria === "SEGOV" ? "administrador" : "normal");
export const ehAdmin = (usuario) => usuario?.["nivel-acesso"] === "administrador";
export const nomeCompleto = (u) => [u?.nome, u?.sobrenome].filter(Boolean).join(" ");

export async function buscarPerfil(uid) {
  const snap = await getDoc(doc(db, "usuarios", uid));
  return snap.exists() ? { uid, ...snap.data() } : null;
}

export async function listarUsuarios() {
  const snap = await getDocs(collection(db, "usuarios"));
  // A coleção também tem documentos antigos de uma sincronização da planilha
  // (campos "email-usuario", "codigo-acesso"...): só entram os perfis do login novo.
  return snap.docs
    .map((d) => ({ uid: d.id, ...d.data() }))
    .filter((u) => u.email && u["nivel-acesso"])
    .sort((a, b) => String(a.nome).localeCompare(String(b.nome), "pt-BR"));
}

// Criar uma conta pelo SDK do navegador faz login automático nela. Por isso o
// cadastro usa uma segunda instância do Firebase (sem persistência): a sessão
// da SEGOV na instância principal não é afetada.
let _authCadastro = null;
function authDoCadastro() {
  if (!_authCadastro) {
    const app = getApps().find((a) => a.name === "cadastro") ?? initializeApp(firebaseConfig, "cadastro");
    _authCadastro = initializeAuth(app, { persistence: inMemoryPersistence });
  }
  return _authCadastro;
}

export async function cadastrarUsuario({ nome, sobrenome, email, secretaria, nivelAcesso, senha }, criadoPor) {
  const authCadastro = authDoCadastro();
  const cred = await createUserWithEmailAndPassword(authCadastro, email.trim(), senha);
  try {
    // Gravado com a sessão da SEGOV (instância principal), conforme as regras
    await setDoc(doc(db, "usuarios", cred.user.uid), {
      nome: nome.trim(),
      sobrenome: (sobrenome ?? "").trim(),
      email: email.trim().toLowerCase(),
      secretaria,
      "nivel-acesso": nivelAcesso || nivelPadrao(secretaria),
      ativo: true,
      criadoEm: serverTimestamp(),
      criadoPor: criadoPor?.email ?? "",
    });
  } finally {
    await signOut(authCadastro);
  }
  return cred.user.uid;
}

export async function atualizarUsuario(uid, campos) {
  await updateDoc(doc(db, "usuarios", uid), { ...campos, atualizadoEm: serverTimestamp() });
}

// Envia ao usuário o e-mail do Firebase para ele mesmo definir uma nova senha
export async function enviarRedefinicaoSenha(email) {
  await sendPasswordResetEmail(auth, email);
}

// Mensagens amigáveis para os códigos de erro do Firebase Authentication
export function mensagemErroAuth(e) {
  const mapa = {
    "auth/email-already-in-use": "Já existe um usuário com este e-mail.",
    "auth/invalid-email": "E-mail inválido.",
    "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.",
    "auth/missing-password": "Informe a senha.",
    "auth/user-not-found": "Não há conta no login com este e-mail.",
    "auth/too-many-requests": "Muitas tentativas. Aguarde alguns minutos e tente de novo.",
    "auth/network-request-failed": "Falha de conexão. Verifique a internet.",
    "permission-denied": "Sem permissão para esta operação.",
  };
  return mapa[e?.code] || e?.message || String(e);
}
