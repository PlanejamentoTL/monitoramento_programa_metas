// Página de configuração do sistema (exclusiva da SEGOV):
//  - Semestre Atual: define o semestre de coleta usado em todo o sistema.
//  - Usuários cadastrados: lista, cadastro, edição (nome, sobrenome, secretaria,
//    nível de acesso), ativação/desativação e envio de e-mail de redefinição
//    de senha (as senhas não são visíveis).
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { MdClose } from "react-icons/md";
import { FaUserPlus } from "react-icons/fa";
import NavBar from "../components/NavBar";
import Footer from "./footer";
import { useAuthLocal } from "../context/AuthContextLocal";
import { PERIODO_ATUAL } from "../config/periodoAtual";
import { semestresDosAnos } from "../config/planos";
import { salvarPeriodoAtual } from "../services/configuracoes";
import {
  listarUsuarios,
  cadastrarUsuario,
  atualizarUsuario,
  enviarRedefinicaoSenha,
  mensagemErroAuth,
  NIVEIS_ACESSO,
  nivelPadrao,
  nomeCompleto,
} from "../services/usuarios";
import { NOMES_SECRETARIAS } from "../config/secretarias";
import "../estilos/Home.css";
import "../estilos/pop-up.css";
import "../estilos/Configuracao.css";

const SEMESTRES = semestresDosAnos([2025, 2026, 2027, 2028, 2029]);
const NOVO_USUARIO = { nome: "", sobrenome: "", email: "", secretaria: "", nivelAcesso: "normal", senha: "" };

export default function Configuracao() {
  const { user } = useAuthLocal();

  // ---- Semestre atual ----
  const [periodo, setPeriodo] = useState(PERIODO_ATUAL);
  const [periodoSalvo, setPeriodoSalvo] = useState(PERIODO_ATUAL);
  const [salvandoPeriodo, setSalvandoPeriodo] = useState(false);

  async function handleSalvarPeriodo() {
    const ok = window.confirm(
      `Alterar o semestre atual de ${periodoSalvo} para ${periodo}?\n\n` +
        "Isso muda, para todos os usuários, qual semestre é editável e obrigatório nos formulários, " +
        "o status exibido nas listas e os relatórios."
    );
    if (!ok) return;
    setSalvandoPeriodo(true);
    try {
      await salvarPeriodoAtual(periodo, user);
      setPeriodoSalvo(periodo);
      alert(`Semestre atual alterado para ${periodo}.`);
    } catch (e) {
      alert("Não foi possível salvar o semestre: " + mensagemErroAuth(e));
    } finally {
      setSalvandoPeriodo(false);
    }
  }

  // ---- Usuários ----
  const [usuarios, setUsuarios] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState(null);
  const [busca, setBusca] = useState("");
  const [modalAberto, setModalAberto] = useState(false);
  const [novo, setNovo] = useState(NOVO_USUARIO);
  const [salvandoNovo, setSalvandoNovo] = useState(false);
  const [erroNovo, setErroNovo] = useState(null);
  const [editando, setEditando] = useState(null); // usuário em edição (null = cadastro)
  const [ocupado, setOcupado] = useState(null); // uid em processamento

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErroLista(null);
    try {
      setUsuarios(await listarUsuarios());
    } catch (e) {
      setErroLista(mensagemErroAuth(e));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  // Sugestões de secretaria: as conhecidas + as já usadas por algum usuário
  const secretarias = useMemo(() => {
    const s = new Set(Object.keys(NOMES_SECRETARIAS).filter((k) => k !== "Todas"));
    usuarios.forEach((u) => u.secretaria && s.add(u.secretaria));
    return [...s].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [usuarios]);

  const filtrados = useMemo(() => {
    const t = busca.trim().toLowerCase();
    if (!t) return usuarios;
    return usuarios.filter((u) =>
      [nomeCompleto(u), u.email, u.secretaria].some((v) => String(v ?? "").toLowerCase().includes(t))
    );
  }, [usuarios, busca]);

  function abrirCadastro() {
    setEditando(null);
    setNovo(NOVO_USUARIO);
    setErroNovo(null);
    setModalAberto(true);
  }

  function abrirEdicao(u) {
    setEditando(u);
    setNovo({
      ...NOVO_USUARIO,
      nome: u.nome ?? "",
      sobrenome: u.sobrenome ?? "",
      email: u.email ?? "",
      secretaria: u.secretaria ?? "",
      nivelAcesso: u["nivel-acesso"] ?? nivelPadrao(u.secretaria),
    });
    setErroNovo(null);
    setModalAberto(true);
  }

  // Ao escolher a secretaria no cadastro, sugere o nível (SEGOV = administrador)
  function mudarSecretaria(valor) {
    setNovo((n) => ({ ...n, secretaria: valor, ...(editando ? {} : { nivelAcesso: nivelPadrao(valor.trim()) }) }));
  }

  async function handleCadastrar(e) {
    e.preventDefault();
    setErroNovo(null);
    if (!novo.nome.trim() || !novo.email.trim() || !novo.secretaria.trim() || (!editando && !novo.senha)) {
      setErroNovo("Preencha os campos obrigatórios.");
      return;
    }
    if (!editando && novo.senha.length < 6) {
      setErroNovo("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    setSalvandoNovo(true);
    try {
      if (editando) {
        await atualizarUsuario(editando.uid, {
          nome: novo.nome.trim(),
          sobrenome: novo.sobrenome.trim(),
          secretaria: novo.secretaria.trim(),
          "nivel-acesso": novo.nivelAcesso,
        });
      } else {
        await cadastrarUsuario({ ...novo, secretaria: novo.secretaria.trim() }, user);
      }
      setModalAberto(false);
      await carregar();
    } catch (e2) {
      setErroNovo(mensagemErroAuth(e2));
    } finally {
      setSalvandoNovo(false);
    }
  }

  async function alternarAtivo(u) {
    const acao = u.ativo === false ? "reativar" : "desativar";
    if (!window.confirm(`Deseja ${acao} o usuário ${nomeCompleto(u)} (${u.email})?`)) return;
    setOcupado(u.uid);
    try {
      await atualizarUsuario(u.uid, { ativo: u.ativo === false });
      await carregar();
    } catch (e) {
      alert(`Não foi possível ${acao}: ` + mensagemErroAuth(e));
    } finally {
      setOcupado(null);
    }
  }

  async function redefinirSenha(u) {
    if (!window.confirm(`Enviar para ${u.email} um e-mail para definir uma nova senha?`)) return;
    setOcupado(u.uid);
    try {
      await enviarRedefinicaoSenha(u.email);
      alert(`E-mail de redefinição enviado para ${u.email}.`);
    } catch (e) {
      alert("Não foi possível enviar: " + mensagemErroAuth(e));
    } finally {
      setOcupado(null);
    }
  }

  const campo = (k) => ({
    value: novo[k],
    onChange: (e) => setNovo((n) => ({ ...n, [k]: e.target.value })),
  });

  return (
    <section className="dashboard">
      <NavBar />

      <div className="conteudo">
        <div className="config">
          <h1 className="config-titulo">Configuração</h1>

          {/* ---------- Semestre atual ---------- */}
          <div className="config-secao">
            <h2>Semestre Atual</h2>
            <p className="config-ajuda">
              Semestre de coleta em andamento. Define qual status e resultado do indicador são editáveis e
              obrigatórios nos formulários, o status exibido nas listas e os dados atuais dos relatórios.
            </p>
            <div className="config-linha">
              <select className="select_planos config-select" value={periodo} onChange={(e) => setPeriodo(e.target.value)}>
                {SEMESTRES.map((s) => (
                  <option key={s} value={s}>
                    {s.replace("-", " - ")}º semestre
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="config-botao"
                onClick={handleSalvarPeriodo}
                disabled={salvandoPeriodo || periodo === periodoSalvo}
              >
                {salvandoPeriodo ? "Salvando..." : "Salvar"}
              </button>
            </div>
          </div>

          {/* ---------- Usuários ---------- */}
          <div className="config-secao">
            <div className="config-cabecalho">
              <h2>Usuários cadastrados</h2>
              <button type="button" className="config-botao" onClick={abrirCadastro}>
                <FaUserPlus /> Cadastrar novo usuário
              </button>
            </div>

            <input
              className="campo_input config-busca"
              placeholder="Buscar por nome, e-mail ou secretaria"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />

            {carregando && <p>Carregando usuários...</p>}
            {erroLista && <p className="config-erro">Erro ao carregar usuários: {erroLista}</p>}

            {!carregando && !erroLista && (
              <div className="config-tabela-wrap">
                <table className="config-tabela">
                  <thead>
                    <tr>
                      <th>Nome</th>
                      <th>E-mail</th>
                      <th>Secretaria</th>
                      <th>Nível de acesso</th>
                      <th>Situação</th>
                      <th>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtrados.map((u) => (
                      <tr key={u.uid} className={u.ativo === false ? "inativo" : ""}>
                        <td>{nomeCompleto(u)}</td>
                        <td>{u.email}</td>
                        <td>{u.secretaria}</td>
                        <td>{NIVEIS_ACESSO[u["nivel-acesso"]] ?? "-"}</td>
                        <td>{u.ativo === false ? "Inativo" : "Ativo"}</td>
                        <td className="config-acoes">
                          <button
                            type="button"
                            className="config-botao-sec"
                            disabled={ocupado === u.uid}
                            onClick={() => abrirEdicao(u)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="config-botao-sec"
                            disabled={ocupado === u.uid}
                            onClick={() => redefinirSenha(u)}
                          >
                            Redefinir senha
                          </button>
                          {u.uid !== user?.uid && (
                            <button
                              type="button"
                              className="config-botao-sec"
                              disabled={ocupado === u.uid}
                              onClick={() => alternarAtivo(u)}
                            >
                              {u.ativo === false ? "Reativar" : "Desativar"}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {filtrados.length === 0 && (
                      <tr>
                        <td colSpan={6}>Nenhum usuário encontrado.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
                <p className="config-ajuda">{filtrados.length} de {usuarios.length} usuário(s)</p>
              </div>
            )}
          </div>
        </div>

        <Footer />
      </div>

      {/* ---------- Modal de cadastro ---------- */}
      {modalAberto && (
        <div className="popup-overlay" onClick={() => !salvandoNovo && setModalAberto(false)}>
          <div className="popup config-modal" onClick={(e) => e.stopPropagation()}>
            <div className="popup-header">
              <h2>{editando ? "Editar usuário" : "Cadastrar novo usuário"}</h2>
              <button className="button_close" type="button" onClick={() => setModalAberto(false)} disabled={salvandoNovo}>
                <MdClose />
              </button>
            </div>
            <form className="popup-content" onSubmit={handleCadastrar} noValidate>
              <div className="campo">
                <label>Nome *</label>
                <input className="campo_input" {...campo("nome")} autoFocus />
              </div>
              <div className="campo">
                <label>Sobrenome</label>
                <input className="campo_input" {...campo("sobrenome")} />
              </div>
              <div className="campo">
                <label>E-mail *</label>
                <input
                  className="campo_input"
                  type="email"
                  autoComplete="off"
                  {...campo("email")}
                  readOnly={!!editando}
                  title={editando ? "O e-mail de login não pode ser alterado por aqui." : undefined}
                />
              </div>
              <div className="campo">
                <label>Secretaria *</label>
                <input
                  className="campo_input"
                  list="config-secretarias"
                  value={novo.secretaria}
                  onChange={(e) => mudarSecretaria(e.target.value)}
                />
                <datalist id="config-secretarias">
                  {secretarias.map((s) => (
                    <option key={s} value={s}>{NOMES_SECRETARIAS[s] ?? ""}</option>
                  ))}
                </datalist>
              </div>
              <div className="campo">
                <label>Nível de acesso *</label>
                <select
                  className="campo_input"
                  {...campo("nivelAcesso")}
                  disabled={editando?.uid === user?.uid}
                  title={editando?.uid === user?.uid ? "Você não pode alterar o próprio nível de acesso." : undefined}
                >
                  {Object.entries(NIVEIS_ACESSO).map(([valor, rotulo]) => (
                    <option key={valor} value={valor}>{rotulo}</option>
                  ))}
                </select>
              </div>
              {!editando && (
                <div className="campo">
                  <label>Senha inicial * (mínimo 6 caracteres)</label>
                  <input className="campo_input" type="password" autoComplete="new-password" {...campo("senha")} />
                </div>
              )}
              <p className="config-ajuda">
                Administrador: acessa Visualização Geral e Configuração. Normal: apenas a atualização das metas
                da própria secretaria.
              </p>
              {erroNovo && <p className="config-erro">{erroNovo}</p>}
              <button id="btnsalvar" type="submit" disabled={salvandoNovo} className={salvandoNovo ? "loading" : ""}>
                {salvandoNovo ? "Salvando..." : editando ? "Salvar alterações" : "Cadastrar"}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
