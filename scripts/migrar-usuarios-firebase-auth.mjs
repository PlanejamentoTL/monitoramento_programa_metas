// Migra os usuários de src/data/users.json para o Firebase Authentication
// (mesmo e-mail e mesma senha) e cria o perfil de cada um no Firestore
// (coleção "usuarios", id = uid). Cria também configuracoes/sistema com o
// semestre atual, se ainda não existir.
//
// USO (na raiz do projeto):
//   node scripts/migrar-usuarios-firebase-auth.mjs --credenciais caminho/conta-servico.json
//       -> SIMULAÇÃO: mostra o que seria feito, não grava nada.
//   node scripts/migrar-usuarios-firebase-auth.mjs --credenciais caminho/conta-servico.json --executar
//       -> grava no Firebase.
//
// Pode ser executado de novo sem duplicar: contas que já existem no
// Authentication são mantidas (a senha NÃO é alterada) e só o perfil é atualizado.
// E-mails repetidos no users.json: vale a PRIMEIRA ocorrência (igual ao login antigo
// quando a senha confere com ela); as demais são listadas e ignoradas.
// Campos do perfil: nome, sobrenome (se o nome tiver mais de uma palavra),
// email, secretaria, nivel-acesso ("administrador" para SEGOV, "normal" para
// as demais) e ativo. Nenhuma senha é exibida.
import { readFileSync } from "node:fs";
import { initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

const PERIODO_INICIAL = "2026-2";

const args = process.argv.slice(2);
const opcao = (nome) => {
  const i = args.indexOf(nome);
  return i >= 0 ? args[i + 1] : undefined;
};
const executar = args.includes("--executar");
const caminhoCred = opcao("--credenciais") ?? process.env.GOOGLE_APPLICATION_CREDENTIALS;
const caminhoUsuarios = opcao("--usuarios") ?? "src/data/users.json";

if (!caminhoCred) {
  console.error("Informe --credenciais <arquivo da conta de serviço .json>");
  process.exit(1);
}

const credenciais = JSON.parse(readFileSync(caminhoCred, "utf8"));
initializeApp({ credential: cert(credenciais) });
const auth = getAuth();
const db = getFirestore();

const lista = JSON.parse(readFileSync(caminhoUsuarios, "utf8"));
const normEmail = (e) => String(e ?? "").trim().toLowerCase();

console.log(`Projeto: ${credenciais.project_id}`);
console.log(`Modo: ${executar ? "EXECUÇÃO (grava no Firebase)" : "SIMULAÇÃO (nada é gravado)"}`);
console.log(`Usuários no arquivo: ${lista.length}\n`);

const vistos = new Map();
const ignorados = [];
const usuarios = [];
lista.forEach((u, i) => {
  const email = normEmail(u.email);
  if (vistos.has(email)) {
    ignorados.push({ linha: i, nome: u.nome, secretaria: u.secretaria, mantido: vistos.get(email) });
    return;
  }
  vistos.set(email, `${u.nome} / ${u.secretaria}`);
  usuarios.push({ ...u, email });
});

const res = { criados: 0, existentes: 0, erros: 0 };

for (const u of usuarios) {
  // "Nome Sobrenome" -> nome = primeira palavra, sobrenome = o restante
  const [primeiro, ...resto] = String(u.nome ?? "").trim().split(/\s+/);
  const secretaria = String(u.secretaria ?? "").trim();
  const perfil = {
    nome: primeiro ?? "",
    sobrenome: resto.join(" "),
    email: u.email,
    secretaria,
    "nivel-acesso": secretaria === "SEGOV" ? "administrador" : "normal",
    ativo: u.ativo !== false,
  };
  try {
    let uid;
    let situacao;
    try {
      uid = (await auth.getUserByEmail(u.email)).uid;
      situacao = "já existia (senha mantida)";
      res.existentes++;
    } catch (e) {
      if (e.code !== "auth/user-not-found") throw e;
      situacao = "nova conta";
      res.criados++;
      if (executar) {
        const novo = await auth.createUser({
          email: u.email,
          password: String(u.senha),
          displayName: [perfil.nome, perfil.sobrenome].filter(Boolean).join(" "),
          disabled: !perfil.ativo,
        });
        uid = novo.uid;
      }
    }
    if (executar) {
      await db.doc(`usuarios/${uid}`).set(
        { ...perfil, migradoEm: FieldValue.serverTimestamp() },
        { merge: true }
      );
    }
    console.log(`${executar ? "OK " : "-- "} ${u.email}  [${perfil.secretaria}, ${perfil["nivel-acesso"]}${perfil.sobrenome ? ", com sobrenome" : ""}]  ${situacao}`);
  } catch (e) {
    res.erros++;
    console.log(`ERRO ${u.email}: ${e.code ?? ""} ${e.message}`);
  }
}

// Semestre atual (só cria se não existir; nunca sobrescreve)
const refSistema = db.doc("configuracoes/sistema");
const sistema = await refSistema.get();
if (sistema.exists && sistema.data()?.periodoAtual) {
  console.log(`\nconfiguracoes/sistema já existe (periodoAtual = ${sistema.data().periodoAtual}).`);
} else {
  console.log(`\nconfiguracoes/sistema: ${executar ? "criado" : "seria criado"} com periodoAtual = ${PERIODO_INICIAL}.`);
  if (executar) {
    await refSistema.set({ periodoAtual: PERIODO_INICIAL, atualizadoEm: FieldValue.serverTimestamp(), atualizadoPor: "migração" }, { merge: true });
  }
}

if (ignorados.length) {
  console.log("\nE-mails repetidos (ignorados; vale a primeira ocorrência):");
  ignorados.forEach((x) => console.log(`  posição ${x.linha}: ${x.nome} / ${x.secretaria}  -> mantido: ${x.mantido}`));
}
console.log(`\nResumo: ${res.criados} nova(s) conta(s), ${res.existentes} já existente(s), ${res.erros} erro(s).`);
if (!executar) console.log("Simulação concluída. Rode de novo com --executar para gravar.");
