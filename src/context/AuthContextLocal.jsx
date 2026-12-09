// Autenticação pelo Firebase Authentication (e-mail e senha).
// O perfil do usuário (nome, sobrenome, secretaria, nivel-acesso, ativo) vem da coleção
// "usuarios" do Firestore; o semestre atual é carregado junto, antes de as
// páginas protegidas serem exibidas.
//
// O nome do arquivo/hook foi mantido (useAuthLocal) para não mexer nas páginas.
import React, { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth } from "../services/firebase";
import { buscarPerfil } from "../services/usuarios";
import { carregarPeriodoAtual } from "../services/configuracoes";

const AuthContext = createContext({});

// Confere o perfil da conta logada. Devolve { user } ou { error }.
async function carregarUsuario(fbUser) {
  const perfil = await buscarPerfil(fbUser.uid);
  if (!perfil) return { error: "SEM_PERFIL" };
  if (perfil.ativo === false) return { error: "USUARIO_INATIVO" };
  await carregarPeriodoAtual();
  return {
    user: {
      uid: fbUser.uid,
      email: fbUser.email,
      nome: perfil.nome,
      sobrenome: perfil.sobrenome ?? "",
      secretaria: perfil.secretaria,
      "nivel-acesso": perfil["nivel-acesso"],
    },
  };
}

export const AuthProviderLocal = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Restaura a sessão ao abrir/recarregar o site
    return onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const r = await carregarUsuario(fbUser);
        if (r.error) await signOut(auth);
        setUser(r.user ?? null);
      } catch (e) {
        console.error("Erro ao carregar o usuário:", e);
        setUser(null);
      } finally {
        setLoading(false);
      }
    });
  }, []);

  async function login(email, senha) {
    try {
      const cred = await signInWithEmailAndPassword(auth, String(email || "").trim(), String(senha));
      const r = await carregarUsuario(cred.user);
      if (r.error) {
        await signOut(auth);
        return { ok: false, error: r.error };
      }
      setUser(r.user);
      return { ok: true };
    } catch (e) {
      const invalidas = ["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found", "auth/invalid-email"];
      if (invalidas.includes(e?.code)) return { ok: false, error: "CREDENCIAIS_INVALIDAS" };
      if (e?.code === "auth/too-many-requests") return { ok: false, error: "MUITAS_TENTATIVAS" };
      if (e?.code === "auth/user-disabled") return { ok: false, error: "USUARIO_INATIVO" };
      console.error("Erro no login:", e);
      return { ok: false, error: "FALHA" };
    }
  }

  async function logout() {
    setUser(null);
    await signOut(auth);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuthLocal = () => useContext(AuthContext);
