import Login from './components/Login';
import { AdminLayout } from './components/admin/AdminLayout';
import { useAuth } from './context/AuthContext';

function App() {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Login />;
  }

  // Interfaz de escritorio /admin con Menú Lateral (Sidebar)
  return <AdminLayout />;
}

export default App;