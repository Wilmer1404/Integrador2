import React, { useRef, useState } from 'react';
import { Bar } from 'react-chartjs-2';
import { api } from '../../services/api';
import { API_URL, FALLBACK_API_URL } from '../../services/http';
import {
  CheckCircle2,
  Gauge,
  Play,
  Save,
  Square,
  Zap,
} from 'lucide-react';

interface ResultadoCarga {
  nombre: string;
  url: string;
  usuarios: number;
  completadas: number;
  duracionSeg: number;
  rps: number;
  minMs: number;
  avgMs: number;
  p50Ms: number;
  p95Ms: number;
  maxMs: number;
  exitosas200: number;
  erroresTotal: number;
  statusCounts: Record<string, number>;
  errorCounts: Record<string, number>;
}

const RENDER_API = 'https://backend-nfc-emm7.onrender.com/api';
const VERCEL_API = FALLBACK_API_URL || 'https://integrador2-backend.vercel.app/api';

type ObjetivoCarga = 'activa' | 'render' | 'vercel' | 'comparar';
type EndpointPrueba = '/health' | '/fundos';

export const SimuladorCargaPanel: React.FC<{ onEvidenciaGuardada?: () => void }> = ({
  onEvidenciaGuardada,
}) => {
  const [usuarios, setUsuarios] = useState<number>(100);
  const [objetivo, setObjetivo] = useState<ObjetivoCarga>('comparar');
  const [endpoint, setEndpoint] = useState<EndpointPrueba>('/fundos');
  const [ejecutando, setEjecutando] = useState(false);
  const [progresoLabel, setProgresoLabel] = useState('');
  const [progresoPct, setProgresoPct] = useState(0);
  const [resultados, setResultados] = useState<ResultadoCarga[]>([]);
  const [guardadoOk, setGuardadoOk] = useState(false);

  const abortRef = useRef(false);

  async function ejecutarEtapa(
    nombre: string,
    baseUrl: string,
    ep: EndpointPrueba,
    totalUsuarios: number,
    timeoutMs = 35000
  ): Promise<ResultadoCarga> {
    const token = localStorage.getItem('token');
    const headers: Record<string, string> = {};
    if (ep === '/fundos' && token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const latencies: number[] = [];
    const statusCounts: Record<string, number> = {};
    const errorCounts: Record<string, number> = {};
    let completed = 0;
    let nextIndex = 0;

    setProgresoLabel(`Ejecutando ${totalUsuarios} usuarios sobre ${nombre}...`);
    setProgresoPct(0);

    const startAll = performance.now();

    async function worker() {
      while (!abortRef.current) {
        const idx = nextIndex++;
        if (idx >= totalUsuarios) return;

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        const t0 = performance.now();

        try {
          const res = await fetch(`${baseUrl}${ep}`, {
            headers,
            signal: controller.signal,
            cache: 'no-store',
          });
          await res.arrayBuffer();
          const dt = performance.now() - t0;
          latencies.push(dt);
          const code = String(res.status);
          statusCounts[code] = (statusCounts[code] || 0) + 1;
        } catch (err: any) {
          const dt = performance.now() - t0;
          latencies.push(dt);
          const key = err?.name === 'AbortError' ? 'TIMEOUT' : 'ERROR_RED';
          errorCounts[key] = (errorCounts[key] || 0) + 1;
        } finally {
          clearTimeout(timer);
          completed++;
          if (completed % 10 === 0 || completed === totalUsuarios) {
            setProgresoPct(Math.round((completed / totalUsuarios) * 100));
          }
        }
      }
    }

    const workersCount = Math.min(totalUsuarios, 1000);
    await Promise.all(Array.from({ length: workersCount }, () => worker()));
    const totalMs = Math.max(1, performance.now() - startAll);

    latencies.sort((a, b) => a - b);
    const avg = latencies.length > 0 ? latencies.reduce((s, x) => s + x, 0) / latencies.length : 0;
    const p50 = latencies[Math.floor(latencies.length * 0.5)] || 0;
    const p95 = latencies[Math.floor(latencies.length * 0.95)] || 0;
    const max = latencies[latencies.length - 1] || 0;
    const min = latencies[0] || 0;
    const exitosas200 = statusCounts['200'] || 0;
    const erroresTotal = completed - exitosas200;

    return {
      nombre,
      url: `${baseUrl}${ep}`,
      usuarios: totalUsuarios,
      completadas: completed,
      duracionSeg: Number((totalMs / 1000).toFixed(2)),
      rps: Number((completed / (totalMs / 1000)).toFixed(2)),
      minMs: Math.round(min),
      avgMs: Math.round(avg),
      p50Ms: Math.round(p50),
      p95Ms: Math.round(p95),
      maxMs: Math.round(max),
      exitosas200,
      erroresTotal,
      statusCounts,
      errorCounts,
    };
  }

  const handleEjecutar = async (e: React.FormEvent) => {
    e.preventDefault();
    const cantidad = Math.max(1, Math.min(1000, Number(usuarios) || 10));
    setUsuarios(cantidad);
    setEjecutando(true);
    setGuardadoOk(false);
    setResultados([]);
    abortRef.current = false;

    try {
      const lista: ResultadoCarga[] = [];

      if (objetivo === 'activa') {
        lista.push(await ejecutarEtapa('API Activa', API_URL, endpoint, cantidad));
      } else if (objetivo === 'render') {
        lista.push(await ejecutarEtapa('Backend Render', RENDER_API, endpoint, cantidad));
      } else if (objetivo === 'vercel') {
        lista.push(await ejecutarEtapa('Backend Vercel', VERCEL_API, endpoint, cantidad));
      } else {
        lista.push(await ejecutarEtapa('Backend Render (Principal)', RENDER_API, endpoint, cantidad));
        if (!abortRef.current) {
          lista.push(await ejecutarEtapa('Backend Vercel (Respaldo)', VERCEL_API, endpoint, cantidad));
        }
      }

      setResultados(lista);
    } catch (err: any) {
      alert(err.message || 'Error ejecutando prueba de carga');
    } finally {
      setEjecutando(false);
      setProgresoLabel('');
    }
  };

  const handleDetener = () => {
    abortRef.current = true;
  };

  const handleGuardarEvidencia = async () => {
    if (!resultados.length) return;
    try {
      const resumenTexto = resultados
        .map(
          (r) =>
            `${r.nombre}: ${r.exitosas200}/${r.completadas} OK (${r.rps} req/s, avg ${r.avgMs} ms, p95 ${r.p95Ms} ms, max ${r.maxMs} ms)`
        )
        .join(' | ');

      const totalErrores = resultados.reduce((s, r) => s + r.erroresTotal, 0);
      const totalReq = resultados.reduce((s, r) => s + r.completadas, 0);
      const tasaError = totalReq > 0 ? totalErrores / totalReq : 0;

      const tipoEvento = tasaError >= 0.2 ? 'CRITICO' : totalErrores > 0 ? 'ADVERTENCIA' : 'INFORMATIVO';
      const resultadoDrp = tasaError >= 0.2 ? 'FALLIDO' : totalErrores > 0 ? 'CON_OBSERVACIONES' : 'EXITOSO';

      await Promise.all([
        api.createEventoManual({
          origen: 'Simulador de Carga Web',
          tipo: tipoEvento,
          codigoEvento: `EVT-LOAD-${resultados[0].usuarios}`,
          mensaje: `Prueba de carga (${resultados[0].usuarios} usuarios en ${endpoint}): ${resumenTexto}`,
        }),
        api.registrarSimulacroContinuidad({
          tipo: 'PRUEBA_CARGA',
          titulo: `Prueba de estrés en vivo con ${resultados[0].usuarios} usuarios (${endpoint})`,
          resultado: resultadoDrp,
          rpoMin: 0,
          rtoMin: 1,
          detalle: resumenTexto,
        }),
      ]);

      setGuardadoOk(true);
      onEvidenciaGuardada?.();
    } catch (err: any) {
      alert(err.message || 'Error guardando evidencia');
    }
  };

  const chartData = {
    labels: resultados.map((r) => r.nombre),
    datasets: [
      {
        label: 'Throughput (Req/s)',
        data: resultados.map((r) => r.rps),
        backgroundColor: '#10b981',
        borderRadius: 8,
      },
      {
        label: 'Latencia Promedio (ms / 100)',
        data: resultados.map((r) => Number((r.avgMs / 100).toFixed(1))),
        backgroundColor: '#3b82f6',
        borderRadius: 8,
      },
    ],
  };

  return (
    <div className="space-y-6">
      {/* Panel de Configuración */}
      <form
        onSubmit={handleEjecutar}
        className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Gauge className="h-5 w-5 text-emerald-600" />
              <span>Simulador de Carga y Estrés en Vivo</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ingresa la cantidad de usuarios concurrentes (1 a 1000) y mide en tiempo real Duración, Throughput (req/s), Latencia Promedio, p95, Máxima y Códigos HTTP.
            </p>
          </div>
          {resultados.length > 0 && (
            <button
              type="button"
              onClick={handleGuardarEvidencia}
              disabled={guardadoOk}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                guardadoOk
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
            >
              {guardadoOk ? <CheckCircle2 className="h-4 w-4" /> : <Save className="h-4 w-4" />}
              <span>{guardadoOk ? 'Evidencia guardada en Neon' : 'Guardar en Eventos y DRP'}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
              Usuarios Concurrentes (1 - 1000)
            </label>
            <input
              type="number"
              min={1}
              max={1000}
              value={usuarios}
              onChange={(e) => setUsuarios(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-900"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {[10, 50, 100, 250, 500, 1000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setUsuarios(preset)}
                  className={`px-2 py-0.5 rounded-md text-xs font-bold border ${
                    usuarios === preset
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
              Nube / Servidor Objetivo
            </label>
            <select
              value={objetivo}
              onChange={(e) => setObjetivo(e.target.value as ObjetivoCarga)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white font-medium"
            >
              <option value="comparar">Comparar Ambas (Render vs. Vercel)</option>
              <option value="render">Backend Principal (Render)</option>
              <option value="vercel">Backend Respaldo (Vercel)</option>
              <option value="activa">API Activa actual ({API_URL})</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
              Endpoint a Evaluar
            </label>
            <select
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value as EndpointPrueba)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white font-medium"
            >
              <option value="/fundos">GET /api/fundos (JWT + Prisma + Neon)</option>
              <option value="/health">GET /api/health (Ping SELECT 1 Neon)</option>
            </select>
          </div>

          <div className="flex items-end">
            {ejecutando ? (
              <button
                type="button"
                onClick={handleDetener}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold"
              >
                <Square className="h-4 w-4" />
                <span>Detener Prueba</span>
              </button>
            ) : (
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm"
              >
                <Play className="h-4 w-4" />
                <span>Ejecutar Prueba</span>
              </button>
            )}
          </div>
        </div>

        {ejecutando && (
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-2">
            <div className="flex justify-between text-xs font-bold text-blue-800">
              <span>{progresoLabel}</span>
              <span>{progresoPct}%</span>
            </div>
            <div className="w-full h-2.5 bg-blue-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-150"
                style={{ width: `${progresoPct}%` }}
              />
            </div>
          </div>
        )}
      </form>

      {/* Resultados */}
      {resultados.length > 0 && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {resultados.map((r) => (
              <div key={r.nombre} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-black text-slate-900">{r.nombre}</h3>
                    <p className="text-xs font-mono text-slate-500 truncate max-w-xs">{r.url}</p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-black ${
                      r.erroresTotal === 0
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {r.exitosas200}/{r.completadas} OK (200)
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-[11px] font-bold text-slate-500 uppercase">Throughput</div>
                    <div className="text-xl font-black text-emerald-600">{r.rps} req/s</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-[11px] font-bold text-slate-500 uppercase">Duración</div>
                    <div className="text-xl font-black text-slate-900">{r.duracionSeg} s</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-[11px] font-bold text-slate-500 uppercase">Latencia Prom.</div>
                    <div className="text-xl font-black text-blue-600">{r.avgMs} ms</div>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  <div className="p-2 rounded-lg bg-slate-50">
                    <div className="text-slate-400 font-semibold">Min</div>
                    <div className="font-mono font-bold text-slate-800">{r.minMs} ms</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-50">
                    <div className="text-slate-400 font-semibold">p50</div>
                    <div className="font-mono font-bold text-slate-800">{r.p50Ms} ms</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-50">
                    <div className="text-slate-400 font-semibold">p95</div>
                    <div className="font-mono font-bold text-amber-700">{r.p95Ms} ms</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-50">
                    <div className="text-slate-400 font-semibold">Máx</div>
                    <div className="font-mono font-bold text-rose-700">{r.maxMs} ms</div>
                  </div>
                </div>

                {r.erroresTotal > 0 && (
                  <div className="text-xs text-red-700 bg-red-50 border border-red-200 p-2.5 rounded-xl font-mono">
                    Códigos/Errores: {JSON.stringify({ ...r.statusCounts, ...r.errorCounts })}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="h-4 w-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-800">Comparativa de Rendimiento</h3>
            </div>
            <div className="h-60">
              <Bar
                data={chartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: { y: { beginAtZero: true } },
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
