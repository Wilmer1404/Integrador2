import NfcReader from './NfcReader';
import Login from './components/Login';
import { useAuth } from './context/AuthContext';
import { LogOut, Leaf } from 'lucide-react';

function App() {
  const { isAuthenticated, logout, usuario } = useAuth();

  if (!isAuthenticated) {
    return <Login />;
  }

  return (
    <div className="antialiased text-slate-900 min-h-screen bg-gray-50 flex flex-col">
      {/* Navbar Premium */}
      <nav className="bg-slate-900 shadow-lg shadow-slate-900/10 border-b border-slate-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-xl flex items-center justify-center shadow-md shadow-emerald-500/20">
                <Leaf className="h-6 w-6 text-white" />
              </div>
              <div>
                <span className="text-xl font-bold text-white tracking-tight">Cosecha<span className="text-emerald-500">App</span></span>
                {usuario && (
                  <div className="text-xs text-slate-400 font-medium">
                    {usuario.nombre} • <span className="uppercase text-emerald-400">{usuario.rol}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center">
              <button
                onClick={logout}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-md mx-auto p-4 sm:p-6 pb-24">
        <NfcReader />
      </main>
    </div>
  );
}

export default App;