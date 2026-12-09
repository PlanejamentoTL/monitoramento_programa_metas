import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthLocal } from '../context/AuthContextLocal';
import { ehAdmin } from '../services/usuarios';

// `admin`: página exclusiva do nível "administrador" (os demais voltam para a página inicial)
const ProtectedRoute = ({ children, admin = false }) => {
  const { user, loading } = useAuthLocal();
  if (loading) return <div>Carregando...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && !ehAdmin(user)) return <Navigate to="/monitoramento_programa_metas" replace />;
  return <>{children}</>;
};

export default ProtectedRoute;
