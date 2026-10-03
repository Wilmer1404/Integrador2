import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login';
import { AdminLayout } from './components/admin/AdminLayout';
import TerminalNFC from './components/capataz/TerminalNFC';
import { LandingPage } from './components/LandingPage';
import { RegisterCompany } from './components/RegisterCompany';
import { useAuth } from './context/AuthContext';

function PrivateRoute({ children, allowedRoles }: { children: React.ReactNode, allowedRoles?: string[] }) {
  const { isAuthenticated, usuario } = useAuth();
  
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (allowedRoles && usuario?.rol && !allowedRoles.includes(usuario.rol)) {
    return <Navigate to="/app" replace />;
  }
  return <>{children}</>;
}

function LoginRedirect() {
  const { isAuthenticated, usuario } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (usuario?.rol === 'CAPATAZ') return <Navigate to="/app/capataz" replace />;
  return <Navigate to="/app/admin" replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<RegisterCompany />} />
        
        {/* Helper para redirigir según el rol */}
        <Route path="/app" element={<LoginRedirect />} />
        
        <Route path="/app/capataz" element={
          <PrivateRoute allowedRoles={['CAPATAZ']}>
            <TerminalNFC />
          </PrivateRoute>
        } />
        
        <Route path="/app/admin/*" element={
          <PrivateRoute allowedRoles={['ADMINISTRADOR', 'SUPERADMIN']}>
            <AdminLayout />
          </PrivateRoute>
        } />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;