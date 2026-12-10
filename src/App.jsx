// App.jsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProviderLocal } from "./context/AuthContextLocal";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import LoginLocal from "./pages/LoginLocal";
import VisualizacaoGeral from "./pages/visualizacaoGeral";
import Configuracao from "./pages/Configuracao";


export default function App() {
  return (
    <AuthProviderLocal>
      <BrowserRouter>
        <Routes>
          {/* Rota principal: Redireciona para o login ou home automaticamente */}
          <Route path="/" element={<Navigate to="/login" />} />

          {/* Rota da Home (Secretaria Específica) */}
          <Route
            path="/monitoramento_programa_metas"
            element={
              <ProtectedRoute>
                <Home />
              </ProtectedRoute>
            }
          />

          {/* Rota da Visualização Geral (Administrativo SEGOV) */}
          <Route
            path="/visualizacao_geral"
            element={
              <ProtectedRoute admin>
                <VisualizacaoGeral />
              </ProtectedRoute>
            }
          />

          {/* Edição Geral: mesma listagem da Visualização Geral, com todos os campos editáveis */}
          <Route
            path="/edicao_geral"
            element={
              <ProtectedRoute admin>
                <VisualizacaoGeral key="edicao-geral" edicaoGeral />
              </ProtectedRoute>
            }
          />

          {/* Configuração do sistema (semestre atual e usuários) - SEGOV */}
          <Route
            path="/configuracao"
            element={
              <ProtectedRoute admin>
                <Configuracao />
              </ProtectedRoute>
            }
          />

          <Route path="/login" element={<LoginLocal />} />
        </Routes>
      </BrowserRouter>
    </AuthProviderLocal>
  );
}
