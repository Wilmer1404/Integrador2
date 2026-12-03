import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { DashboardView } from './DashboardView';
import { FundosView } from './FundosView';
import { CuadrillasView } from './CuadrillasView';
import { JornalerosView } from './JornalerosView';
import { CapatacesView } from './CapatacesView';
import { IncidentesView } from './IncidentesView';
import { MonitoreoView } from './MonitoreoView';
import { ContinuidadView } from './ContinuidadView';
import NfcReader from '../../NfcReader';
import {
  Activity,
  BarChart3,
  MapPin,
  Users,
  CreditCard,
  Smartphone,
  LogOut,
  Leaf,
  ChevronRight,
  LifeBuoy,
  ShieldCheck,
  ShieldAlert,
  Building2,
  Menu,
  X,
} from 'lucide-react';

type TabType =
  | 'dashboard'
  | 'fundos'
  | 'capataces'
  | 'cuadrillas'
  | 'jornaleros'
  | 'monitoreo'
  | 'incidentes'
  | 'continuidad'
  | 'lector-nfc';

export const AdminLayout: React.FC = () => {
  const { usuario, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const menuItems = [
    {
      id: 'dashboard' as TabType,
      label: 'Tablero Gerencial',
      icon: BarChart3,
      badge: 'En vivo',
      description: 'Métricas de producción de uva',
    },
    {
      id: 'fundos' as TabType,
      label: 'Fundos y Lotes',
      icon: MapPin,
      description: 'Campos de cultivo activos',
    },
    {
      id: 'capataces' as TabType,
      label: 'Usuarios y Capataces',
      icon: ShieldCheck,
      description: 'Cuentas de acceso móvil',
    },
    {
      id: 'cuadrillas' as TabType,
      label: 'Cuadrillas',
      icon: Users,
      description: 'Equipos y Capataces asignados',
    },
    {
      id: 'jornaleros' as TabType,
      label: 'Jornaleros (NFC)',
      icon: CreditCard,
      description: 'Enrolamiento de tarjetas físicas',
    },
    {
      id: 'monitoreo' as TabType,
      label: 'Monitoreo y Eventos',
      icon: Activity,
      badge: 'Live',
      description: 'Telemetría y eventos ITIL',
    },
    {
      id: 'incidentes' as TabType,
      label: 'Gestión de Incidentes',
      icon: ShieldAlert,
      badge: 'ITIL',
      description: 'Matriz P1-P4, Escalamiento y KPIs',
    },
    {
      id: 'continuidad' as TabType,
      label: 'Continuidad (DRP)',
      icon: LifeBuoy,
      badge: 'RPO/RTO',
      description: 'Backups, BIA y simulacros',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row antialiased text-slate-900">
      {/* Sidebar para Escritorio */}
      <aside className="hidden md:flex flex-col w-72 bg-slate-900 border-r border-slate-800 text-white select-none sticky top-0 h-screen z-30">
        {/* Branding */}
        <div className="p-6 border-b border-slate-800 flex items-center gap-3.5">
          <div className="h-11 w-11 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/25">
            <Leaf className="h-6 w-6 text-white" />
          </div>
          <div>
            <div className="text-lg font-black tracking-tight text-white flex items-center gap-1">
              <span>Agro</span>
              <span className="text-emerald-400">Monitor</span>
            </div>
            <div className="text-[11px] font-semibold text-slate-400 tracking-wider uppercase">
              Panel Administrativo
            </div>
          </div>
        </div>

        {/* Info de la Empresa */}
        <div className="px-5 py-4 border-b border-slate-800/80 bg-slate-950/40">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-1">
            <Building2 className="h-3.5 w-3.5 text-emerald-400" />
            <span>EMPRESA ACTIVA</span>
          </div>
          <div className="text-xs font-mono text-emerald-300 font-semibold truncate">
            {usuario?.empresaId ? `Tenant: ${usuario.empresaId.substring(0, 13)}...` : 'Empresa General'}
          </div>
        </div>

        {/* Menú de Navegación */}
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-2">
            Gestión de Operaciones
          </div>

          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-medium transition-all group ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`h-5 w-5 transition-transform group-hover:scale-110 ${
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-emerald-400'
                    }`}
                  />
                  <div className="text-left">
                    <div className="font-semibold leading-tight">{item.label}</div>
                  </div>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      isActive ? 'bg-emerald-700/80 text-white' : 'bg-slate-800 text-emerald-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-6">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-2">
              Módulos de Campo
            </div>
            <button
              onClick={() => setActiveTab('lector-nfc')}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-medium transition-all group ${
                activeTab === 'lector-nfc'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              <div className="flex items-center gap-3">
                <Smartphone className="h-5 w-5 text-blue-400 group-hover:scale-110 transition-transform" />
                <div className="text-left font-semibold">Terminal Escáner NFC</div>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-500" />
            </button>
          </div>
        </nav>

        {/* Footer / Perfil del Usuario */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-9 w-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-sm font-bold text-emerald-400 flex-shrink-0">
                {usuario?.nombre?.substring(0, 1) || 'A'}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-white truncate">
                  {usuario?.nombre} {usuario?.apellidos}
                </div>
                <div className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1 uppercase">
                  <ShieldCheck className="h-3 w-3" />
                  <span>{usuario?.rol || 'ADMINISTRADOR'}</span>
                </div>
              </div>
            </div>
            <button
              onClick={logout}
              title="Cerrar Sesión"
              className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors flex-shrink-0"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Header móvil */}
      <div className="md:hidden bg-slate-900 text-white p-4 flex items-center justify-between sticky top-0 z-40 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 bg-emerald-500 rounded-lg flex items-center justify-center">
            <Leaf className="h-5 w-5 text-white" />
          </div>
          <span className="font-bold text-white">AgroMonitor Admin</span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg"
        >
          {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Menú desplegable móvil */}
      <div className={`md:hidden bg-slate-900 border-b border-slate-800 space-y-2 text-white overflow-hidden transition-all duration-300 ease-in-out ${mobileMenuOpen ? 'max-h-[600px] opacity-100 p-4' : 'max-h-0 opacity-0 p-0'}`}>
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => {
              setActiveTab(item.id);
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${
              activeTab === item.id ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <item.icon className="h-4 w-4" />
            <span>{item.label}</span>
          </button>
        ))}
        <button
          onClick={() => {
            setActiveTab('lector-nfc');
            setMobileMenuOpen(false);
          }}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${
            activeTab === 'lector-nfc' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Smartphone className="h-4 w-4 text-blue-400" />
          <span>Terminal Escáner NFC</span>
        </button>
        <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-xs">
          <span className="text-slate-400">{usuario?.nombre} ({usuario?.rol})</span>
          <button onClick={logout} className="text-red-400 font-semibold hover:underline">
            Cerrar Sesión
          </button>
        </div>
      </div>

      {/* Contenedor Principal */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
        {activeTab === 'dashboard' && <DashboardView />}
        {activeTab === 'fundos' && <FundosView />}
        {activeTab === 'capataces' && <CapatacesView />}
        {activeTab === 'cuadrillas' && <CuadrillasView />}
        {activeTab === 'jornaleros' && <JornalerosView />}
        {activeTab === 'monitoreo' && <MonitoreoView />}
        {activeTab === 'incidentes' && <IncidentesView />}
        {activeTab === 'continuidad' && <ContinuidadView />}
        {activeTab === 'lector-nfc' && (
          <div className="max-w-md mx-auto">
            <div className="mb-4 text-center">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                Simulador de Terminal de Campo
              </span>
            </div>
            <NfcReader />
          </div>
        )}
      </main>
    </div>
  );
};
