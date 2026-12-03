import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Eye,
  GitBranch,
  Grid3X3,
  ListChecks,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Timer,
  Trash2,
  X,
} from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

type Impacto = 'CRITICO' | 'ALTO' | 'MEDIO' | 'BAJO';
type Urgencia = 'INMEDIATA' | 'ALTA' | 'MEDIA' | 'BAJA';
type Prioridad = 'P1' | 'P2' | 'P3' | 'P4';
type Estado = 'ABIERTO' | 'EN_ATENCION' | 'ESCALADO' | 'RESUELTO' | 'CERRADO';
type Nivel = 'N1' | 'N2' | 'N3';

interface HistorialItem {
  id: string;
  accion: string;
  detalle: string;
  nivel: Nivel;
  createdAt: string;
  usuario: { nombre: string; apellidos: string; rol: string };
}

interface Incidente {
  id: string;
  codigo: string;
  titulo: string;
  descripcion: string;
  categoria: string;
  impacto: Impacto;
  urgencia: Urgencia;
  prioridad: Prioridad;
  estado: Estado;
  nivelEscalamiento: Nivel;
  slaRespuestaMin: number;
  slaResolucionMin: number;
  notasResolucion?: string | null;
  acknowledgedAt?: string | null;
  escalatedAt?: string | null;
  resolvedAt?: string | null;
  closedAt?: string | null;
  createdAt: string;
  reportadoPor: { nombre: string; apellidos: string; rol: string };
  asignadoA?: { nombre: string; apellidos: string; rol: string } | null;
  historial: HistorialItem[];
}

interface Kpis {
  total: number;
  activos: number;
  resueltos: number;
  escalados: number;
  mttaMin: number;
  mttrMin: number;
  slaCumplimientoPct: number;
  porPrioridad: Record<Prioridad, number>;
  porEstado: Record<Estado, number>;
  porNivel: Record<Nivel, number>;
}

const MATRIZ_PRIORIDAD: Record<Impacto, Record<Urgencia, Prioridad>> = {
  CRITICO: { INMEDIATA: 'P1', ALTA: 'P1', MEDIA: 'P2', BAJA: 'P3' },
  ALTO: { INMEDIATA: 'P1', ALTA: 'P2', MEDIA: 'P2', BAJA: 'P3' },
  MEDIO: { INMEDIATA: 'P2', ALTA: 'P3', MEDIA: 'P3', BAJA: 'P4' },
  BAJO: { INMEDIATA: 'P3', ALTA: 'P4', MEDIA: 'P4', BAJA: 'P4' },
};

const SLA_CONFIG: Record<Prioridad, { nombre: string; respuesta: string; resolucion: string; badge: string; desc: string }> = {
  P1: {
    nombre: 'P1 - Crítica',
    respuesta: '15 min',
    resolucion: '2 horas',
    badge: 'bg-red-100 text-red-700 border-red-200',
    desc: 'Interrupción total del registro NFC o caída del servicio productivo.',
  },
  P2: {
    nombre: 'P2 - Alta',
    respuesta: '30 min',
    resolucion: '4 horas',
    badge: 'bg-orange-100 text-orange-700 border-orange-200',
    desc: 'Degradación severa de sincronización o afectación a múltiples cuadrillas.',
  },
  P3: {
    nombre: 'P3 - Media',
    respuesta: '2 horas',
    resolucion: '24 horas',
    badge: 'bg-amber-100 text-amber-700 border-amber-200',
    desc: 'Fallo localizado en un dispositivo/tarjeta con alternativa operativa.',
  },
  P4: {
    nombre: 'P4 - Baja',
    respuesta: '8 horas',
    resolucion: '72 horas',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    desc: 'Ajustes menores, consultas o incidencias sin impacto en cosecha.',
  },
};

const ESTADO_BADGE: Record<Estado, string> = {
  ABIERTO: 'bg-rose-100 text-rose-700',
  EN_ATENCION: 'bg-blue-100 text-blue-700',
  ESCALADO: 'bg-purple-100 text-purple-700',
  RESUELTO: 'bg-emerald-100 text-emerald-700',
  CERRADO: 'bg-slate-200 text-slate-700',
};

const IMPACTOS: Impacto[] = ['CRITICO', 'ALTO', 'MEDIO', 'BAJO'];
const URGENCIAS: Urgencia[] = ['INMEDIATA', 'ALTA', 'MEDIA', 'BAJA'];

const CATEGORIAS = [
  'Hardware NFC',
  'Sincronización Offline',
  'Infraestructura Cloud',
  'Base de Datos',
  'Accesos y Seguridad',
  'Operación Campo',
];

function formatearMinutos(min: number): string {
  if (min < 60) return `${min.toFixed(1)} min`;
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return `${h}h ${m}m`;
}

export const IncidentesView: React.FC = () => {
  const [subTab, setSubTab] = useState<'registro' | 'matriz' | 'procedimiento'>('registro');
  const [incidentes, setIncidentes] = useState<Incidente[]>([]);
  const [kpis, setKpis] = useState<Kpis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filtros
  const [filtroEstado, setFiltroEstado] = useState('');
  const [filtroPrioridad, setFiltroPrioridad] = useState('');
  const [filtroNivel, setFiltroNivel] = useState('');

  // Modal Crear Incidente
  const [modalCrear, setModalCrear] = useState(false);
  const [formTitulo, setFormTitulo] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formCat, setFormCat] = useState(CATEGORIAS[0]);
  const [formImpacto, setFormImpacto] = useState<Impacto>('ALTO');
  const [formUrgencia, setFormUrgencia] = useState<Urgencia>('ALTA');
  const [saving, setSaving] = useState(false);

  // Modales de Flujo (Escalar, Resolver, Detalle)
  const [incDetalle, setIncDetalle] = useState<Incidente | null>(null);
  const [incEscalar, setIncEscalar] = useState<Incidente | null>(null);
  const [escalarNivel, setEscalarNivel] = useState<Nivel>('N2');
  const [escalarMotivo, setEscalarMotivo] = useState('');
  const [incResolver, setIncResolver] = useState<Incidente | null>(null);
  const [resolverNotas, setResolverNotas] = useState('');

  const cargarDatos = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getIncidentes({
        estado: filtroEstado || undefined,
        prioridad: filtroPrioridad || undefined,
        nivel: filtroNivel || undefined,
      });
      setIncidentes(data.incidentes);
      setKpis(data.kpis);
    } catch (err: any) {
      setError(err.message || 'Error al cargar incidentes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, [filtroEstado, filtroPrioridad, filtroNivel]);

  const prioridadPrevia = MATRIZ_PRIORIDAD[formImpacto][formUrgencia];

  const handleCrear = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await api.createIncidente({
        titulo: formTitulo,
        descripcion: formDesc,
        categoria: formCat,
        impacto: formImpacto,
        urgencia: formUrgencia,
      });
      setModalCrear(false);
      setFormTitulo('');
      setFormDesc('');
      await cargarDatos();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleReconocer = async (id: string) => {
    try {
      await api.reconocerIncidente(id);
      await cargarDatos();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleEscalarSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incEscalar) return;
    try {
      setSaving(true);
      await api.escalarIncidente(incEscalar.id, { nivel: escalarNivel, motivo: escalarMotivo });
      setIncEscalar(null);
      setEscalarMotivo('');
      await cargarDatos();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleResolverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incResolver) return;
    try {
      setSaving(true);
      await api.resolverIncidente(incResolver.id, resolverNotas);
      setIncResolver(null);
      setResolverNotas('');
      await cargarDatos();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCerrar = async (id: string) => {
    try {
      await api.cerrarIncidente(id);
      await cargarDatos();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleEliminar = async (id: string) => {
    if (!confirm('¿Eliminar este registro de incidente?')) return;
    try {
      await api.deleteIncidente(id);
      await cargarDatos();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSembrarDemo = async () => {
    try {
      setSaving(true);
      await api.sembrarIncidentesDemo();
      await cargarDatos();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const abrirDesdeMatriz = (imp: Impacto, urg: Urgencia) => {
    setFormImpacto(imp);
    setFormUrgencia(urg);
    setModalCrear(true);
  };

  const chartPrioridad = {
    labels: ['P1 Crítica', 'P2 Alta', 'P3 Media', 'P4 Baja'],
    datasets: [
      {
        label: 'Incidentes',
        data: [
          kpis?.porPrioridad.P1 || 0,
          kpis?.porPrioridad.P2 || 0,
          kpis?.porPrioridad.P3 || 0,
          kpis?.porPrioridad.P4 || 0,
        ],
        backgroundColor: ['#ef4444', '#f97316', '#f59e0b', '#64748b'],
        borderRadius: 8,
      },
    ],
  };

  const chartNiveles = {
    labels: ['Nivel 1 (Campo)', 'Nivel 2 (TI / Admin)', 'Nivel 3 (Cloud / Gerencia)'],
    datasets: [
      {
        data: [
          kpis?.porNivel.N1 || 0,
          kpis?.porNivel.N2 || 0,
          kpis?.porNivel.N3 || 0,
        ],
        backgroundColor: ['#10b981', '#3b82f6', '#8b5cf6'],
        borderWidth: 2,
        borderColor: '#ffffff',
      },
    ],
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold uppercase tracking-wider mb-2">
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Gestión de Incidentes ITIL</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Centro de Incidentes, Priorización P1–P4 y KPIs
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Procedimiento operativo, matriz impacto/urgencia, flujo de escalamiento N1–N3 y métricas MTTA, MTTR y SLA.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {kpis?.total === 0 && (
            <button
              onClick={handleSembrarDemo}
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-sm font-semibold transition-colors"
            >
              <Sparkles className="h-4 w-4" />
              <span>Generar Casos Demo</span>
            </button>
          )}
          <button
            onClick={cargarDatos}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition-colors"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
          <button
            onClick={() => setModalCrear(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm shadow-emerald-600/20 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Registrar Incidente</span>
          </button>
        </div>
      </div>

      {/* Tarjetas KPI (MTTA / MTTR / SLA / Activos) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>MTTA (Tiempo Reconocimiento)</span>
            <Timer className="h-4 w-4 text-blue-500" />
          </div>
          <div className="mt-2 text-3xl font-black text-slate-900">
            {formatearMinutos(kpis?.mttaMin || 0)}
          </div>
          <p className="text-xs text-slate-500 mt-1">Promedio hasta primera atención</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>MTTR (Tiempo Resolución)</span>
            <Clock className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-3xl font-black text-slate-900">
            {formatearMinutos(kpis?.mttrMin || 0)}
          </div>
          <p className="text-xs text-slate-500 mt-1">Promedio de cierre operativo</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Cumplimiento SLA</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-3xl font-black text-emerald-600">
            {kpis?.slaCumplimientoPct ?? 100}%
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all"
              style={{ width: `${Math.min(100, kpis?.slaCumplimientoPct ?? 100)}%` }}
            />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Activos / Escalados</span>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{kpis?.activos || 0}</span>
            <span className="text-sm font-semibold text-purple-600">({kpis?.escalados || 0} escalados)</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">Total histórico: {kpis?.total || 0} incidentes</p>
        </div>
      </div>

      {/* Sub-navegación de Evidencias */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm w-fit">
        <button
          onClick={() => setSubTab('registro')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
            subTab === 'registro' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ListChecks className="h-4 w-4" />
          <span>Registro y KPIs</span>
        </button>
        <button
          onClick={() => setSubTab('matriz')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
            subTab === 'matriz' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Grid3X3 className="h-4 w-4" />
          <span>Matriz de Priorización (P1–P4)</span>
        </button>
        <button
          onClick={() => setSubTab('procedimiento')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
            subTab === 'procedimiento' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <GitBranch className="h-4 w-4" />
          <span>Procedimiento y Flujo de Escalamiento</span>
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm font-medium">
          {error}
        </div>
      )}

      {/* TAB 1: REGISTRO Y KPIS */}
      {subTab === 'registro' && (
        <div className="space-y-6">
          {/* Gráficos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 mb-4">Incidentes por Prioridad (P1–P4)</h3>
              <div className="h-56">
                <Bar
                  data={chartPrioridad}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
                  }}
                />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 mb-4">Distribución por Nivel de Escalamiento</h3>
              <div className="h-56 flex items-center justify-center">
                <Doughnut
                  data={chartNiveles}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: 'right' } },
                  }}
                />
              </div>
            </div>
          </div>

          {/* Filtros + Tabla */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
              <h3 className="font-bold text-slate-800 text-sm">Bitácora de Incidentes ({incidentes.length})</h3>
              <div className="flex flex-wrap gap-2">
                <select
                  value={filtroPrioridad}
                  onChange={(e) => setFiltroPrioridad(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                >
                  <option value="">Todas las prioridades</option>
                  <option value="P1">P1 - Crítica</option>
                  <option value="P2">P2 - Alta</option>
                  <option value="P3">P3 - Media</option>
                  <option value="P4">P4 - Baja</option>
                </select>
                <select
                  value={filtroEstado}
                  onChange={(e) => setFiltroEstado(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                >
                  <option value="">Todos los estados</option>
                  <option value="ABIERTO">Abierto</option>
                  <option value="EN_ATENCION">En Atención</option>
                  <option value="ESCALADO">Escalado</option>
                  <option value="RESUELTO">Resuelto</option>
                  <option value="CERRADO">Cerrado</option>
                </select>
                <select
                  value={filtroNivel}
                  onChange={(e) => setFiltroNivel(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                >
                  <option value="">Todos los niveles</option>
                  <option value="N1">Nivel 1 (N1)</option>
                  <option value="N2">Nivel 2 (N2)</option>
                  <option value="N3">Nivel 3 (N3)</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Código</th>
                    <th className="px-4 py-3">Incidente</th>
                    <th className="px-4 py-3">Prioridad</th>
                    <th className="px-4 py-3">Nivel</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3">SLA Obj.</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {incidentes.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                        No hay incidentes registrados. Usa "Registrar Incidente" o "Generar Casos Demo".
                      </td>
                    </tr>
                  ) : (
                    incidentes.map((inc) => (
                      <tr key={inc.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-4 py-3 font-mono font-bold text-xs text-slate-700">{inc.codigo}</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{inc.titulo}</div>
                          <div className="text-xs text-slate-500">{inc.categoria} • Impacto {inc.impacto} / Urg. {inc.urgencia}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${SLA_CONFIG[inc.prioridad].badge}`}>
                            {inc.prioridad}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold text-xs text-indigo-700">{inc.nivelEscalamiento}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${ESTADO_BADGE[inc.estado]}`}>
                            {inc.estado.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          <div>Resp: {inc.slaRespuestaMin}m</div>
                          <div>Resol: {inc.slaResolucionMin >= 60 ? `${inc.slaResolucionMin / 60}h` : `${inc.slaResolucionMin}m`}</div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {inc.estado === 'ABIERTO' && (
                              <button
                                onClick={() => handleReconocer(inc.id)}
                                title="Reconocer (MTTA)"
                                className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold"
                              >
                                Atender
                              </button>
                            )}
                            {inc.estado !== 'RESUELTO' && inc.estado !== 'CERRADO' && (
                              <>
                                {inc.nivelEscalamiento !== 'N3' && (
                                  <button
                                    onClick={() => {
                                      setIncEscalar(inc);
                                      setEscalarNivel(inc.nivelEscalamiento === 'N1' ? 'N2' : 'N3');
                                    }}
                                    title="Escalar nivel"
                                    className="px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold inline-flex items-center gap-1"
                                  >
                                    <ArrowUpRight className="h-3 w-3" />
                                    Escalar
                                  </button>
                                )}
                                <button
                                  onClick={() => setIncResolver(inc)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold"
                                >
                                  Resolver
                                </button>
                              </>
                            )}
                            {inc.estado === 'RESUELTO' && (
                              <button
                                onClick={() => handleCerrar(inc.id)}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                              >
                                Cerrar
                              </button>
                            )}
                            <button
                              onClick={() => setIncDetalle(inc)}
                              title="Ver trazabilidad"
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleEliminar(inc.id)}
                              title="Eliminar"
                              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MATRIZ DE PRIORIZACIÓN */}
      {subTab === 'matriz' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">Matriz de Priorización (Impacto × Urgencia)</h2>
            <p className="text-sm text-slate-500 mb-5">
              Haz clic en cualquier celda para registrar un incidente pre-clasificado automáticamente según el estándar ITIL P1–P4.
            </p>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-center text-sm">
                <thead>
                  <tr>
                    <th className="p-3 bg-slate-900 text-white rounded-tl-xl text-left">Impacto \ Urgencia</th>
                    {URGENCIAS.map((u) => (
                      <th key={u} className="p-3 bg-slate-800 text-white font-bold">
                        {u}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {IMPACTOS.map((imp) => (
                    <tr key={imp} className="border-b border-slate-200">
                      <td className="p-3 bg-slate-100 font-bold text-slate-800 text-left">{imp}</td>
                      {URGENCIAS.map((urg) => {
                        const p = MATRIZ_PRIORIDAD[imp][urg];
                        return (
                          <td key={urg} className="p-2">
                            <button
                              onClick={() => abrirDesdeMatriz(imp, urg)}
                              className={`w-full py-3 px-4 rounded-xl border font-black transition-transform hover:scale-[1.03] ${SLA_CONFIG[p].badge}`}
                            >
                              <div>{p}</div>
                              <div className="text-[11px] font-medium opacity-80">
                                Resp: {SLA_CONFIG[p].respuesta}
                              </div>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tabla de SLAs */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {(['P1', 'P2', 'P3', 'P4'] as Prioridad[]).map((p) => (
              <div key={p} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${SLA_CONFIG[p].badge}`}>
                  {SLA_CONFIG[p].nombre}
                </span>
                <p className="text-xs text-slate-600 mt-3 min-h-[36px]">{SLA_CONFIG[p].desc}</p>
                <div className="mt-4 pt-3 border-t border-slate-100 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">SLA Respuesta (MTTA):</span>
                    <span className="font-bold text-slate-900">{SLA_CONFIG[p].respuesta}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">SLA Resolución (MTTR):</span>
                    <span className="font-bold text-slate-900">{SLA_CONFIG[p].resolucion}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: PROCEDIMIENTO Y FLUJO DE ESCALAMIENTO */}
      {subTab === 'procedimiento' && (
        <div className="space-y-6">
          {/* Procedimiento en 6 pasos */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-1">Procedimiento Estándar de Gestión de Incidentes</h2>
            <p className="text-sm text-slate-500 mb-5">
              Ciclo de vida implementado en la plataforma para restaurar la operación de monitoreo NFC en el menor tiempo posible.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { paso: '1. Detección', desc: 'Capataz, monitor automático (/api/health) o Admin detecta falla.' },
                { paso: '2. Registro', desc: 'Se genera código único (INC-XXXX) con categoría y detalle.' },
                { paso: '3. Clasificación', desc: 'Matriz Impacto × Urgencia asigna prioridad P1–P4 y SLA.' },
                { paso: '4. Atención (MTTA)', desc: 'Se reconoce el incidente e inicia diagnóstico en Nivel 1.' },
                { paso: '5. Escalamiento', desc: 'Si supera SLA o complejidad, escala a Nivel 2 o Nivel 3.' },
                { paso: '6. Resolución (MTTR)', desc: 'Se aplica solución, documenta causa raíz y cierra el caso.' },
              ].map((s) => (
                <div key={s.paso} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs font-black text-emerald-700 uppercase">{s.paso}</div>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Flujo de Escalamiento N1 -> N2 -> N3 */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-1">Flujo de Escalamiento Multinivel (N1 → N2 → N3)</h2>
            <p className="text-sm text-slate-500 mb-5">
              Rutas de escalamiento funcional y jerárquico con conteo en tiempo real de incidentes en cada nivel.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-5 rounded-2xl border-2 border-emerald-200 bg-emerald-50/40">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-black">NIVEL 1 (N1)</span>
                  <span className="text-xs font-bold text-emerald-800">{kpis?.porNivel.N1 || 0} casos</span>
                </div>
                <h3 className="font-bold text-slate-900 mt-3">Soporte de Campo / Capataces</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Atiende reemplazo de tarjetas NFC dañadas, verificación de conectividad móvil local y soporte básico a cuadrillas.
                </p>
                <div className="mt-3 text-[11px] font-semibold text-emerald-800">
                  Criterio de salto a N2: Sin solución en 15 min o afecta a &gt;1 cuadrilla.
                </div>
              </div>

              <div className="p-5 rounded-2xl border-2 border-blue-200 bg-blue-50/40">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-black">NIVEL 2 (N2)</span>
                  <span className="text-xs font-bold text-blue-800">{kpis?.porNivel.N2 || 0} casos</span>
                </div>
                <h3 className="font-bold text-slate-900 mt-3">Administrador / TI Operaciones</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Investiga fallas de sincronización masiva offline, integridad de lotes/jabas, roles de usuario y errores de API.
                </p>
                <div className="mt-3 text-[11px] font-semibold text-blue-800">
                  Criterio de salto a N3: Prioridad P1 crítica o caída de servicio cloud.
                </div>
              </div>

              <div className="p-5 rounded-2xl border-2 border-purple-200 bg-purple-50/40">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-purple-600 text-white text-xs font-black">NIVEL 3 (N3)</span>
                  <span className="text-xs font-bold text-purple-800">{kpis?.porNivel.N3 || 0} casos</span>
                </div>
                <h3 className="font-bold text-slate-900 mt-3">Infraestructura Cloud y Gerencia</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Resolución de indisponibilidad de Render, base de datos Neon PostgreSQL, parches de código y decisiones gerenciales.
                </p>
                <div className="mt-3 text-[11px] font-semibold text-purple-800">
                  Respuesta máxima P1: ≤ 15 min | Resolución objetivo: ≤ 2 horas.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CREAR INCIDENTE */}
      {modalCrear && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-black text-slate-900">Registrar Nuevo Incidente</h3>
              <button onClick={() => setModalCrear(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCrear} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Título del Incidente</label>
                <input
                  type="text"
                  required
                  value={formTitulo}
                  onChange={(e) => setFormTitulo(e.target.value)}
                  placeholder="Ej: Error de lectura NFC en Lote Norte"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Categoría</label>
                  <select
                    value={formCat}
                    onChange={(e) => setFormCat(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {CATEGORIAS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Impacto</label>
                  <select
                    value={formImpacto}
                    onChange={(e) => setFormImpacto(e.target.value as Impacto)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {IMPACTOS.map((i) => <option key={i} value={i}>{i}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Urgencia</label>
                  <select
                    value={formUrgencia}
                    onChange={(e) => setFormUrgencia(e.target.value as Urgencia)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {URGENCIAS.map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>

              <div className={`p-3 rounded-xl border text-xs flex items-center justify-between ${SLA_CONFIG[prioridadPrevia].badge}`}>
                <span className="font-bold">Prioridad Calculada: {SLA_CONFIG[prioridadPrevia].nombre}</span>
                <span>SLA: {SLA_CONFIG[prioridadPrevia].respuesta} / {SLA_CONFIG[prioridadPrevia].resolucion}</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Descripción detallada</label>
                <textarea
                  required
                  rows={3}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Describe qué ocurrió, cuadrilla o lote afectado y síntomas observados..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalCrear(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
                >
                  {saving ? 'Guardando...' : 'Registrar Incidente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL ESCALAR */}
      {incEscalar && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-black text-slate-900 mb-1">Escalar Incidente {incEscalar.codigo}</h3>
            <p className="text-xs text-slate-500 mb-4">Nivel actual: {incEscalar.nivelEscalamiento}</p>
            <form onSubmit={handleEscalarSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Nuevo Nivel</label>
                <select
                  value={escalarNivel}
                  onChange={(e) => setEscalarNivel(e.target.value as Nivel)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="N2">Nivel 2 (TI / Administrador)</option>
                  <option value="N3">Nivel 3 (Infraestructura Cloud / Gerencia)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Motivo del escalamiento</label>
                <textarea
                  required
                  rows={3}
                  value={escalarMotivo}
                  onChange={(e) => setEscalarMotivo(e.target.value)}
                  placeholder="Ej: Superó tiempo de primer contacto o requiere ajuste en servidor/BD..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setIncEscalar(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-sm font-semibold">
                  Cancelar
                </button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-purple-600 text-white text-sm font-semibold">
                  Confirmar Escalamiento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL RESOLVER */}
      {incResolver && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-black text-slate-900 mb-1">Resolver Incidente {incResolver.codigo}</h3>
            <p className="text-xs text-slate-500 mb-4">Se registrará la hora exacta de solución para el cálculo del MTTR y SLA.</p>
            <form onSubmit={handleResolverSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Acción correctiva / Causa raíz</label>
                <textarea
                  required
                  rows={3}
                  value={resolverNotas}
                  onChange={(e) => setResolverNotas(e.target.value)}
                  placeholder="Describe cómo se solucionó el incidente..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setIncResolver(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-sm font-semibold">
                  Cancelar
                </button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold">
                  Marcar como Resuelto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DETALLE Y TRAZABILIDAD */}
      {incDetalle && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <span className="font-mono text-xs font-bold text-slate-500">{incDetalle.codigo}</span>
                <h3 className="text-xl font-black text-slate-900">{incDetalle.titulo}</h3>
              </div>
              <button onClick={() => setIncDetalle(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-sm text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-200 mb-4">
              {incDetalle.descripcion}
            </p>

            {incDetalle.notasResolucion && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 mb-4">
                <div className="font-bold text-xs uppercase text-emerald-700 mb-1">Solución aplicada</div>
                {incDetalle.notasResolucion}
              </div>
            )}

            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
              Trazabilidad y Flujo de Atención
            </h4>
            <div className="space-y-3">
              {incDetalle.historial.map((h) => (
                <div key={h.id} className="p-3 rounded-xl border border-slate-200 text-xs flex justify-between gap-4">
                  <div>
                    <span className="font-bold text-slate-900">{h.accion}</span>
                    <span className="ml-2 px-2 py-0.5 rounded bg-slate-100 font-semibold text-indigo-700">{h.nivel}</span>
                    <p className="text-slate-600 mt-1">{h.detalle}</p>
                    <p className="text-slate-400 mt-1">Por: {h.usuario.nombre} {h.usuario.apellidos}</p>
                  </div>
                  <div className="text-slate-400 whitespace-nowrap">
                    {new Date(h.createdAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
