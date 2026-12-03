import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import {
  CheckCircle2,
  Cloud,
  DatabaseBackup,
  Download,
  HardDrive,
  LifeBuoy,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Timer,
  WifiOff,
  X,
} from 'lucide-react';

type TipoContinuidad = 'RESPALDO_BD' | 'PRUEBA_RESTORE' | 'SIMULACRO_OFFLINE' | 'PRUEBA_CARGA';
type ResultadoContinuidad = 'EXITOSO' | 'CON_OBSERVACIONES' | 'FALLIDO';

interface BiaServicio {
  proceso: string;
  criticidad: string;
  rpo: string;
  rto: string;
  estrategia: string;
}

interface RegistroContinuidadItem {
  id: string;
  tipo: TipoContinuidad;
  titulo: string;
  resultado: ResultadoContinuidad;
  rpoMin: number;
  rtoMin: number;
  detalle: string;
  checksum?: string | null;
  totalFilas?: number | null;
  createdAt: string;
  ejecutadoPor: { nombre: string; apellidos: string; rol: string };
}

interface ContinuidadResponse {
  plan: {
    rpoObjetivoMin: number;
    rtoObjetivoMin: number;
    retencionNeonHoras: number;
    biaServicios: BiaServicio[];
  };
  metricas: {
    totalPruebas: number;
    tasaExitoPct: number;
    rtoPromedioMin: number;
    ultimoRespaldoFecha: string | null;
    totalFilasActivas: number;
  };
  inventarioBd: Record<string, number>;
  registros: RegistroContinuidadItem[];
}

const RESULTADO_BADGE: Record<ResultadoContinuidad, string> = {
  EXITOSO: 'bg-emerald-100 text-emerald-700',
  CON_OBSERVACIONES: 'bg-amber-100 text-amber-800',
  FALLIDO: 'bg-red-100 text-red-700',
};

const TIPO_LABEL: Record<TipoContinuidad, string> = {
  RESPALDO_BD: 'Respaldo BD',
  PRUEBA_RESTORE: 'Prueba Restore Neon',
  SIMULACRO_OFFLINE: 'Simulacro Offline NFC',
  PRUEBA_CARGA: 'Prueba de Carga',
};

export const ContinuidadView: React.FC = () => {
  const [data, setData] = useState<ContinuidadResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [procesando, setProcesando] = useState(false);

  const [modalSimulacro, setModalSimulacro] = useState(false);
  const [simTipo, setSimTipo] = useState<TipoContinuidad>('PRUEBA_RESTORE');
  const [simTitulo, setSimTitulo] = useState('');
  const [simResultado, setSimResultado] = useState<ResultadoContinuidad>('EXITOSO');
  const [simRpo, setSimRpo] = useState(0);
  const [simRto, setSimRto] = useState(3);
  const [simDetalle, setSimDetalle] = useState('');

  const cargar = async () => {
    try {
      setLoading(true);
      const res = await api.getContinuidad();
      setData(res);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const handleEjecutarRespaldo = async () => {
    try {
      setProcesando(true);
      const res = await api.ejecutarRespaldoBd();
      // Descargar automáticamente archivo JSON verificado con SHA-256
      const blob = new Blob([JSON.stringify(res.snapshot, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup_agromonitor_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.json`;
      a.click();
      URL.revokeObjectURL(url);
      await cargar();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setProcesando(false);
    }
  };

  const handleSembrarDemo = async () => {
    try {
      setProcesando(true);
      await api.sembrarContinuidadDemo();
      await cargar();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setProcesando(false);
    }
  };

  const handleGuardarSimulacro = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setProcesando(true);
      await api.registrarSimulacroContinuidad({
        tipo: simTipo,
        titulo: simTitulo,
        resultado: simResultado,
        rpoMin: simRpo,
        rtoMin: simRto,
        detalle: simDetalle,
      });
      setModalSimulacro(false);
      setSimTitulo('');
      setSimDetalle('');
      await cargar();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold uppercase tracking-wider mb-2">
            <LifeBuoy className="h-3.5 w-3.5" />
            <span>Gestión de Continuidad del Servicio (BCM / DRP)</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Plan de Respaldo, Recuperación (RPO/RTO) y Resiliencia
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Análisis de impacto (BIA), backups verificados con firma SHA-256 desde Neon PostgreSQL y bitácora de simulacros DRP.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {data?.metricas.totalPruebas === 0 && (
            <button
              onClick={handleSembrarDemo}
              disabled={procesando}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-sm font-semibold"
            >
              <Sparkles className="h-4 w-4" />
              <span>Generar Evidencias Demo</span>
            </button>
          )}
          <button
            onClick={handleEjecutarRespaldo}
            disabled={procesando}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm"
          >
            <Download className="h-4 w-4" />
            <span>{procesando ? 'Generando...' : 'Respaldar y Descargar BD'}</span>
          </button>
          <button
            onClick={() => setModalSimulacro(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            <span>Registrar Simulacro</span>
          </button>
          <button
            onClick={cargar}
            className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Tarjetas RPO / RTO / Resiliencia */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>RPO Objetivo (Campo / BD)</span>
            <WifiOff className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">0 min / ≤ 6h</div>
          <p className="text-xs text-slate-500 mt-1">
            0 min en NFC Offline; PITR de {data?.plan.retencionNeonHoras || 6}h en Neon
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>RTO Promedio Medido</span>
            <Timer className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 text-3xl font-black text-blue-700">
            {data?.metricas.rtoPromedioMin ?? 0} min
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Meta RTO: ≤ {data?.plan.rtoObjetivoMin || 15} minutos
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Éxito en Pruebas DRP</span>
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-3xl font-black text-emerald-600">
            {data?.metricas.tasaExitoPct ?? 100}%
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Total evidencias auditadas: {data?.metricas.totalPruebas ?? 0}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Datos Protegidos en Neon</span>
            <DatabaseBackup className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-3xl font-black text-slate-900">
            {data?.metricas.totalFilasActivas ?? 0} filas
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Último respaldo:{' '}
            {data?.metricas.ultimoRespaldoFecha
              ? new Date(data.metricas.ultimoRespaldoFecha).toLocaleString()
              : 'Pendiente'}
          </p>
        </div>
      </div>

      {/* Matriz BIA + Inventario */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Cloud className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">Análisis de Impacto al Negocio (BIA) y Estrategias</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5">Servicio / Proceso Crítico</th>
                  <th className="px-3 py-2.5">Criticidad</th>
                  <th className="px-3 py-2.5">RPO</th>
                  <th className="px-3 py-2.5">RTO</th>
                  <th className="px-3 py-2.5">Mecanismo de Continuidad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.plan.biaServicios.map((s) => (
                  <tr key={s.proceso} className="hover:bg-slate-50">
                    <td className="px-3 py-3 font-bold text-slate-800">{s.proceso}</td>
                    <td className="px-3 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold ${
                          s.criticidad === 'CRÍTICA'
                            ? 'bg-red-100 text-red-700'
                            : s.criticidad === 'ALTA'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {s.criticidad}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-slate-600">{s.rpo}</td>
                    <td className="px-3 py-3 text-slate-600">{s.rto}</td>
                    <td className="px-3 py-3 text-slate-600">{s.estrategia}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <HardDrive className="h-5 w-5 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900">Inventario Respaldado (Neon)</h2>
          </div>
          <div className="space-y-2.5 text-sm">
            {data?.inventarioBd &&
              Object.entries(data.inventarioBd).map(([tabla, cantidad]) => (
                <div key={tabla} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="font-medium text-slate-700 capitalize">{tabla}</span>
                  <span className="font-mono font-bold text-emerald-700">{cantidad}</span>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Bitácora de Respaldos y Simulacros */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/70">
          <h3 className="font-bold text-slate-800 text-sm">
            Evidencias de Respaldos y Simulacros de Recuperación ({data?.registros.length || 0})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Tipo</th>
                <th className="px-4 py-3">Evidencia / Simulacro</th>
                <th className="px-4 py-3">Resultado</th>
                <th className="px-4 py-3">RPO / RTO</th>
                <th className="px-4 py-3">Integridad / SHA-256</th>
                <th className="px-4 py-3">Fecha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!data?.registros.length ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                    Sin evidencias aún. Haz clic en "Respaldar y Descargar BD" o "Generar Evidencias Demo".
                  </td>
                </tr>
              ) : (
                data.registros.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold">
                        {TIPO_LABEL[r.tipo]}
                      </span>
                    </td>
                    <td className="px-4 py-3 max-w-md">
                      <div className="font-bold text-slate-900">{r.titulo}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{r.detalle}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${RESULTADO_BADGE[r.resultado]}`}>
                        <CheckCircle2 className="h-3 w-3" />
                        {r.resultado.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-slate-700">
                      <div>RPO: {r.rpoMin}m</div>
                      <div>RTO: {r.rtoMin}m</div>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-slate-500">
                      {r.checksum ? `${r.checksum}...` : r.totalFilas ? `${r.totalFilas} reg.` : 'Verificado'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(r.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Registrar Simulacro */}
      {modalSimulacro && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-black text-slate-900">Registrar Prueba / Simulacro de Continuidad</h3>
              <button onClick={() => setModalSimulacro(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleGuardarSimulacro} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Tipo de Prueba</label>
                  <select
                    value={simTipo}
                    onChange={(e) => setSimTipo(e.target.value as TipoContinuidad)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="PRUEBA_RESTORE">Prueba Restore Neon</option>
                    <option value="SIMULACRO_OFFLINE">Simulacro Offline NFC</option>
                    <option value="PRUEBA_CARGA">Prueba de Carga</option>
                    <option value="RESPALDO_BD">Respaldo BD</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Resultado</label>
                  <select
                    value={simResultado}
                    onChange={(e) => setSimResultado(e.target.value as ResultadoContinuidad)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="EXITOSO">EXITOSO</option>
                    <option value="CON_OBSERVACIONES">CON_OBSERVACIONES</option>
                    <option value="FALLIDO">FALLIDO</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Título del Simulacro</label>
                <input
                  type="text"
                  required
                  value={simTitulo}
                  onChange={(e) => setSimTitulo(e.target.value)}
                  placeholder="Ej: Restauración de rama production en Neon"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">RPO Logrado (min)</label>
                  <input
                    type="number"
                    min={0}
                    value={simRpo}
                    onChange={(e) => setSimRpo(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">RTO Logrado (min)</label>
                  <input
                    type="number"
                    min={0}
                    value={simRto}
                    onChange={(e) => setSimRto(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Detalle y Evidencia</label>
                <textarea
                  required
                  rows={3}
                  value={simDetalle}
                  onChange={(e) => setSimDetalle(e.target.value)}
                  placeholder="Describe los pasos ejecutados y verificación de integridad..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModalSimulacro(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-sm font-semibold">
                  Cancelar
                </button>
                <button type="submit" disabled={procesando} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold">
                  Guardar Evidencia
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
