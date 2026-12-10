// "Edição Geral" (página exclusiva de administradores): os mesmos modais de
// meta, mas com todos os campos editáveis e a secretaria responsável em um select.
// Os modais leem o modo pelo contexto, sem precisar de props novas.
import React, { createContext, useContext } from "react";
import { SIGLAS_SECRETARIAS } from "../config/secretarias";

const EdicaoGeralContext = createContext(false);

export function EdicaoGeralProvider({ ativo, children }) {
  return <EdicaoGeralContext.Provider value={!!ativo}>{children}</EdicaoGeralContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useEdicaoGeral = () => useContext(EdicaoGeralContext);

// Mostra o valor como texto (modo normal) ou como campo editável (Edição Geral).
// `as` é o elemento usado no modo normal (span, h1, h3...).
export function ValorEditavel({ as = "span", campo, meta, onChange, ...attrs }) {
  const Tag = as;
  const edicao = useEdicaoGeral();
  const valor = meta?.[campo] ?? "";
  if (!edicao) return <Tag {...attrs}>{valor}</Tag>;
  const longo = String(valor).length > 80;
  const props = {
    className: "campo_input campo-edicao-geral",
    value: valor,
    onChange: (e) => onChange(campo, e.target.value),
    title: campo,
  };
  return longo ? <textarea rows={3} {...props} /> : <input {...props} />;
}

// Select da secretaria responsável (aparece só na Edição Geral)
export function CampoSecretaria({ meta, onChange }) {
  const edicao = useEdicaoGeral();
  if (!edicao) return null;
  const atual = meta?.["secretaria-responsavel"] ?? "";
  const opcoes = atual && !SIGLAS_SECRETARIAS.includes(atual) ? [atual, ...SIGLAS_SECRETARIAS] : SIGLAS_SECRETARIAS;
  return (
    <div className="campo">
      <label>Secretaria responsável:</label>
      <br />
      <br />
      <select
        className="campo_input"
        value={atual}
        onChange={(e) => onChange("secretaria-responsavel", e.target.value)}
      >
        <option value="">Selecionar</option>
        {opcoes.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
    </div>
  );
}
