import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { SimuladorCargaPanel } from './SimuladorCargaPanel';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowUpRight,
  Cpu,
  Database,
  Info,
  Plus,
  Radio,
  RefreshCw,
  Server,
  Sparkles,
  X,
  Gauge,
} from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

type TipoEvento = 'INFORMATIVO' | 'ADVERTENCIA' | 'CRITICO';

interface EventoItem {
  id: string;
  origen: string;
  tipo: TipoEvento;
  codigoEvento: string;
  mensaje: string;
  latenciaMs?: number | null;
  estadoHttp?: number | null;
  atendido: boolean;
  incidenteId?: string | null;
  createdAt: string;
}

interface Telemetria {
  estadoServicio: string;
  dbLatenciaMs: number;
  latenciaPromedioMs: number;
  uptimeSeg: number;
  memoriaRssMb: number;
  memoriaHeapMb: number;
  nodeVersion: string;
  motorBd: string;
}

interface Conteos {
  total: number;
  informativos: number;
  advertencias: number;
  criticos: number;
  pendientes: number;
}

const TIPO_BADGE: Record<TipoEvento, string> = {
  INFORMATIVO: 'bg-blue-100 text-blue-700 border-blue-200',
  ADVERTENCIA: 'bg-amber-100 text-amber-800 border-amber-200',
  CRITICO: 'bg-red-100 text-red-700 border-red-200',
};

export const MonitoreoView: React.FC = () => {
  const [subTab, setSubTab] = useState<'telemetria' | 'simulador'>('telemetria');
  const [telemetria, setTelemetria] = useState<Telemetria | null>(null);
  const [conteos, setConteos] = useState<Conteos | null>(null);
  const [eventos, setEventos] = useState<EventoItem[]>([]);
  const [filtroTipo, setFiltroTipo] = useState('');
  const [loading, setLoading] = useState(true);
  const [ejecutando, setEjecutando] = useState(false);

  const [modalEvento, setModalEvento] = useState(false);
  const [origen, setOrigen] = useState('Terminal NFC Campo');
  const [tipo, setTipo] = useState<TipoEvento>('ADVERTENCIA');
  const [codigoEvento, setCodigoEvento] = useState('EVT-CUSTOM');
  const [mensaje, setMensaje] = useState('');

  const cargar = async () => {
    try {
      setLoading(true);
      const res = await api.getMonitoreo(filtroTipo || undefined);
      setTelemetria(res.telemetria);
      setConteos(res.conteos);
      setEventos(res.eventos);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargar();
  }, [filtroTipo]);

  const handleHealthCheck = async () => {
    try {
      setEjecutando(true);
      await api.ejecutarHealthCheck();
      await cargar();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setEjecutando(false);
    }
  };

  const handleSembrarDemo = async () => {
    try {
      setEjecutando(true);
      await api.sembrarEventosDemo();
      await cargar();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setEjecutando(false);
    }
  };

  const handleCrearEvento = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setEjecutando(true);
      await api.createEventoManual({ origen, tipo, codigoEvento, mensaje });
      setModalEvento(false);
      setMensaje('');
      await cargar();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setEjecutando(false);
    }
  };

  const handleEscalar = async (id: string) => {
    try {
      setEjecutando(true);
      const inc = await api.escalarEventoAIncidente(id);
      alert(`Evento correlacionado exitosamente como Incidente ${inc.codigo} (${inc.prioridad}).`);
      await cargar();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setEjecutando(false);
    }
  };

  const chartEventosTipo = {
    labels: ['Informativos', 'Advertencias', 'Críticos'],
    datasets: [
      {
        label: 'Cantidad de Eventos',
        data: [
          conteos?.informativos || 0,
          conteos?.advertencias || 0,
          conteos?.criticos || 0,
        ],
        backgroundColor: ['#3b82f6', '#f59e0b', '#ef4444'],
        borderRadius: 8,
      },
    ],
  };

  const eventosConLatencia = [...eventos]
    .filter((e) => typeof e.latenciaMs === 'number')
    .slice(0, 12)
    .reverse();

  const chartLatencia = {
    labels: eventosConLatencia.map((e) => e.codigoEvento),
    datasets: [
      {
        label: 'Latencia (ms)',
        data: eventosConLatencia.map((e) => e.latenciaMs || 0),
        borderColor: '#0ea5e9',
        backgroundColor: 'rgba(14, 165, 233, 0.15)',
        tension: 0.3,
        fill: true,
      },
    ],
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold uppercase tracking-wider mb-2">
            <Activity className="h-3.5 w-3.5" />
            <span>Monitoreo y Gestión de Eventos</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Telemetría en Vivo y Bitácora de Eventos
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Supervisión de salud API Express, latencia Neon PostgreSQL, clasificación de eventos y correlación automática a incidentes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {conteos?.total === 0 && (
            <button
              onClick={handleSembrarDemo}
              disabled={ejecutando}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-sm font-semibold"
            >
              <Sparkles className="h-4 w-4" />
              <span>Generar Eventos Demo</span>
            </button>
          )}
          <button
            onClick={handleHealthCheck}
            disabled={ejecutando}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm"
          >
            <Radio className="h-4 w-4" />
            <span>Ejecutar Sonda /health</span>
          </button>
          <button
            onClick={() => setModalEvento(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            <span>Registrar Evento</span>
          </button>
          <button
            onClick={cargar}
            className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Sub-navegación */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm w-fit">
        <button
          onClick={() => setSubTab('telemetria')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
            subTab === 'telemetria' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Activity className="h-4 w-4" />
          <span>Telemetría y Eventos</span>
        </button>
        <button
          onClick={() => setSubTab('simulador')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
            subTab === 'simulador' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Gauge className="h-4 w-4" />
          <span>Simulador de Carga (Stress Test)</span>
        </button>
      </div>

      {subTab === 'simulador' && <SimuladorCargaPanel onEvidenciaGuardada={cargar} />}

      {subTab === 'telemetria' && (
        <>
      {/* Telemetría en Vivo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Estado de Servicio</span>
            <Server className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-2xl font-black text-emerald-700">
              {telemetria?.estadoServicio || 'OPERATIVO'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Uptime proceso: {telemetria?.uptimeSeg || 0}s ({telemetria?.nodeVersion || 'Node.js'})
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Latencia Neon BD</span>
            <Database className="h-4 w-4 text-blue-500" />
          </div>
          <div className="mt-2 text-3xl font-black text-slate-900">
            {telemetria?.dbLatenciaMs ?? 0} ms
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {telemetria?.motorBd || 'Neon PostgreSQL'}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Memoria Backend (RSS)</span>
            <Cpu className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-3xl font-black text-slate-900">
            {telemetria?.memoriaRssMb ?? 0} MB
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Heap usado: {telemetria?.memoriaHeapMb ?? 0} MB
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Alertas sin Escalar</span>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-amber-600">{conteos?.pendientes ?? 0}</span>
            <span className="text-xs font-semibold text-slate-500">({conteos?.criticos ?? 0} críticos)</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">Total eventos: {conteos?.total ?? 0}</p>
        </div>
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800 mb-4">Clasificación ITIL de Eventos</h3>
          <div className="h-56">
            <Bar
              data={chartEventosTipo}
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
          <h3 className="text-sm font-bold text-slate-800 mb-4">Comportamiento de Latencia (ms)</h3>
          <div className="h-56">
            <Line
              data={chartLatencia}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
              }}
            />
          </div>
        </div>
      </div>

      {/* Tabla de Eventos */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
          <h3 className="font-bold text-slate-800 text-sm">Log de Eventos del Sistema ({eventos.length})</h3>
          <select
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
          >
            <option value="">Todos los tipos</option>
            <option value="INFORMATIVO">Informativo</option>
            <option value="ADVERTENCIA">Advertencia</option>
            <option value="CRITICO">Crítico</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Código / Origen</th>
                <th className="px-4 py-3">Tipo</th>
                <th className="px-4 py-3">Mensaje</th>
                <th className="px-4 py-3">Latencia / HTTP</th>
                <th className="px-4 py-3">Fecha</th>
                <th className="px-4 py-3 text-right">Correlación ITIL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {eventos.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                    Sin eventos registrados. Ejecuta una sonda /health o genera eventos demo.
                  </td>
                </tr>
              ) : (
                eventos.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="font-mono font-bold text-xs text-slate-800">{ev.codigoEvento}</div>
                      <div className="text-xs text-slate-500">{ev.origen}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${TIPO_BADGE[ev.tipo]}`}>
                        {ev.tipo === 'CRITICO' && <AlertOctagon className="h-3 w-3" />}
                        {ev.tipo === 'ADVERTENCIA' && <AlertTriangle className="h-3 w-3" />}
                        {ev.tipo === 'INFORMATIVO' && <Info className="h-3 w-3" />}
                        {ev.tipo}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 max-w-md">{ev.mensaje}</td>
                    <td className="px-4 py-3 text-xs font-mono text-slate-600">
                      {ev.latenciaMs ? `${ev.latenciaMs} ms` : '—'} {ev.estadoHttp ? `(${ev.estadoHttp})` : ''}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(ev.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {ev.incidenteId ? (
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold">
                          Convertido a Incidente
                        </span>
                      ) : ev.tipo !== 'INFORMATIVO' ? (
                        <button
                          onClick={() => handleEscalar(ev.id)}
                          disabled={ejecutando}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" />
                          <span>Escalar a Incidente</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Normal</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

      {/* Modal Evento Manual */}
      {modalEvento && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-black text-slate-900">Registrar Evento de Monitoreo</h3>
              <button onClick={() => setModalEvento(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCrearEvento} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Origen</label>
                <input
                  type="text"
                  required
                  value={origen}
                  onChange={(e) => setOrigen(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Tipo ITIL</label>
                  <select
                    value={tipo}
                    onChange={(e) => setTipo(e.target.value as TipoEvento)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="INFORMATIVO">INFORMATIVO</option>
                    <option value="ADVERTENCIA">ADVERTENCIA</option>
                    <option value="CRITICO">CRITICO</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Código</label>
                  <input
                    type="text"
                    value={codigoEvento}
                    onChange={(e) => setCodigoEvento(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Mensaje / Detalle</label>
                <textarea
                  required
                  rows={3}
                  value={mensaje}
                  onChange={(e) => setMensaje(e.target.value)}
                  placeholder="Describe el evento observado..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModalEvento(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-sm font-semibold">
                  Cancelar
                </button>
                <button type="submit" disabled={ejecutando} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold">
                  Guardar Evento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
