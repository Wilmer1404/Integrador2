import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf, Scan, BarChart3, Users, ChevronRight, ShieldCheck, Smartphone } from 'lucide-react';

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-50 font-sans antialiased text-slate-900 overflow-hidden">
      {/* Navbar */}
      <nav className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/25">
                <Leaf className="h-6 w-6 text-white" />
              </div>
              <span className="text-xl font-black tracking-tight flex gap-1">
                <span>Agro</span><span className="text-emerald-500">Monitor</span>
              </span>
            </div>
            <div className="flex items-center gap-4">
              <Link to="/login" className="text-sm font-semibold text-slate-600 hover:text-emerald-600 transition-colors hidden sm:block">
                Iniciar Sesión
              </Link>
              <Link to="/register" className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-all shadow-md hover:shadow-lg">
                Registrar Empresa
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-20 pb-32 overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-full bg-gradient-to-b from-emerald-50/50 to-transparent -z-10" />
        <div className="absolute top-10 right-0 w-96 h-96 bg-emerald-300/20 rounded-full blur-3xl -z-10" />
        <div className="absolute bottom-10 left-10 w-72 h-72 bg-blue-300/20 rounded-full blur-3xl -z-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold uppercase tracking-wider mb-8">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            Control de Cosecha 2.0
          </div>
          
          <h1 className="text-5xl md:text-7xl font-black text-slate-900 tracking-tight leading-tight mb-6">
            Digitaliza tu campo con <br className="hidden md:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-blue-600">Tecnología NFC</span>
          </h1>
          
          <p className="mt-4 text-lg md:text-xl text-slate-600 max-w-3xl mx-auto mb-10 leading-relaxed">
            AgroMonitor transforma la manera en que gestionas tu producción agrícola. 
            Reemplaza el papel por escaneos NFC instantáneos en el campo, con funcionamiento offline y sincronización en la nube.
          </p>
          
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link to="/register" className="inline-flex items-center justify-center gap-2 px-8 py-4 text-base font-bold text-white bg-emerald-600 rounded-2xl hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-600/30 hover:scale-105 group">
              Comenzar Gratis
              <ChevronRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link to="/login" className="inline-flex items-center justify-center gap-2 px-8 py-4 text-base font-bold text-slate-700 bg-white border-2 border-slate-200 rounded-2xl hover:border-slate-300 hover:bg-slate-50 transition-all">
              Ingresar al Sistema
            </Link>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-black text-slate-900 mb-4">Todo lo que tu empresa necesita</h2>
            <p className="text-slate-500 max-w-2xl mx-auto">Una suite completa para el control de asistencia, rendimiento y pago por destajo en tiempo real.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="bg-slate-50 rounded-3xl p-8 border border-slate-100 hover:shadow-xl transition-all group">
              <div className="h-14 w-14 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Scan className="h-7 w-7" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Marcación NFC Offline</h3>
              <p className="text-slate-600 leading-relaxed">
                Tus capataces pueden escanear las pulseras NFC de los jornaleros directamente en el campo. La app móvil guarda todo localmente si no hay internet y lo sincroniza después.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-slate-50 rounded-3xl p-8 border border-slate-100 hover:shadow-xl transition-all group">
              <div className="h-14 w-14 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <BarChart3 className="h-7 w-7" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Tablero Gerencial</h3>
              <p className="text-slate-600 leading-relaxed">
                Visualiza el rendimiento de tu cosecha en tiempo real. Gráficos de producción por día, por sector de cultivo y rendimiento exacto de cada cuadrilla.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-slate-50 rounded-3xl p-8 border border-slate-100 hover:shadow-xl transition-all group">
              <div className="h-14 w-14 bg-purple-100 text-purple-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Users className="h-7 w-7" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Gestión Multi-Tenant</h3>
              <p className="text-slate-600 leading-relaxed">
                Registra tu empresa y obtén tu propio entorno aislado. Administra tus propios sectores, cuadrillas, capataces y base de datos de jornaleros con total privacidad.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-24 bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-black mb-4">¿Cómo funciona?</h2>
            <p className="text-slate-400">En 3 simples pasos tendrás digitalizada tu cosecha</p>
          </div>

          <div className="grid md:grid-cols-3 gap-12 relative">
            <div className="hidden md:block absolute top-12 left-[15%] right-[15%] h-0.5 bg-gradient-to-r from-emerald-500 to-blue-500" />
            
            <div className="relative flex flex-col items-center text-center">
              <div className="h-24 w-24 bg-slate-800 border-4 border-slate-900 rounded-full flex items-center justify-center z-10 mb-6 shadow-xl">
                <ShieldCheck className="h-10 w-10 text-emerald-400" />
              </div>
              <h3 className="text-lg font-bold mb-2">1. Registra tu Empresa</h3>
              <p className="text-slate-400 text-sm">Crea tu cuenta SaaS, configura tus campos de cultivo y da de alta a tus capataces.</p>
            </div>

            <div className="relative flex flex-col items-center text-center">
              <div className="h-24 w-24 bg-slate-800 border-4 border-slate-900 rounded-full flex items-center justify-center z-10 mb-6 shadow-xl">
                <Users className="h-10 w-10 text-blue-400" />
              </div>
              <h3 className="text-lg font-bold mb-2">2. Enrola Jornaleros</h3>
              <p className="text-slate-400 text-sm">Desde el panel web, escanea pulseras NFC y vincúlalas al DNI de cada trabajador de campo.</p>
            </div>

            <div className="relative flex flex-col items-center text-center">
              <div className="h-24 w-24 bg-slate-800 border-4 border-slate-900 rounded-full flex items-center justify-center z-10 mb-6 shadow-xl">
                <Smartphone className="h-10 w-10 text-purple-400" />
              </div>
              <h3 className="text-lg font-bold mb-2">3. A Cosechar</h3>
              <p className="text-slate-400 text-sm">El capataz usa la app móvil en el campo (con o sin internet) para registrar cada jaba cosechada solo acercando el celular.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-950 py-12 border-t border-slate-800 text-center">
        <div className="flex items-center justify-center gap-2 mb-6">
          <Leaf className="h-5 w-5 text-emerald-500" />
          <span className="text-lg font-bold text-white tracking-tight">AgroMonitor</span>
        </div>
        <p className="text-slate-500 text-sm">© {new Date().getFullYear()} AgroMonitor SaaS. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
};
