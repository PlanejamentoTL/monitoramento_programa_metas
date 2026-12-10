import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { MdOutlineExitToApp } from "react-icons/md";
import { FaUserAlt, FaHouseUser, FaFileAlt, FaGlobeAmericas, FaEdit, FaCog } from "react-icons/fa";
import { useAuthLocal } from "../context/AuthContextLocal";
import { ehAdmin } from "../services/usuarios";
import "../estilos/Home.css";

// Itens do menu. `admin: true` = visível só para nível de acesso "administrador".
const LINKS = [
  { rota: "/monitoramento_programa_metas", rotulo: "Atualização de Planos", icone: <FaFileAlt /> },
  { rota: "/visualizacao_geral", rotulo: "Visualização Geral", icone: <FaGlobeAmericas />, admin: true },
  { rota: "/edicao_geral", rotulo: "Edição Geral", icone: <FaEdit />, admin: true },
  { rota: "/configuracao", rotulo: "Configuração", icone: <FaCog />, admin: true },
];

export default function NavBar() {
  const { user, logout } = useAuthLocal();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isAdmin = ehAdmin(user);

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <div className="barra_lateral">
      <div>
        <img
          className="logo_image"
          src="https://i.ibb.co/CphSWNsZ/programa-metas-limpo-1.png"
          alt="logo"
        />
      </div>

      <div className="menu-items">
        <span className="link-name">
          <FaUserAlt />
          <span>Olá, <span id="nome_usuario">{user?.nome || user?.email}</span></span>
        </span>

        <span id="nome_secretaria" className="link-name">
          <FaHouseUser />
          <span>{user?.secretaria}</span>
        </span>

        {LINKS.filter((l) => !l.admin || isAdmin).map((l) => {
          const ativo = pathname === l.rota;
          return (
            <span
              key={l.rota}
              className={ativo ? "link-name2 ativo" : "link-name2"}
              onClick={ativo ? undefined : () => navigate(l.rota)}
            >
              {l.icone}
              <span>{l.rotulo}</span>
            </span>
          );
        })}
      </div>

      <div className="logout_div">
        <button className="LogoutButton" onClick={handleLogout}>
          <MdOutlineExitToApp />
          <i className="uil uil-signout" /> Logout
        </button>
      </div>
    </div>
  );
}
