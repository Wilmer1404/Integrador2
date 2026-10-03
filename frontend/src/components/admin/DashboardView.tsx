import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import {
  TrendingUp,
  MapPin,
  Users,
  Award,
  RefreshCw,
  Sparkles,
  AlertCircle,
  Calendar,
  Layers,
} from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface DashboardData {
  resumen: {
    totalJabas: number;
    totalRegistros: number;
    totalSectores: number;
    totalCuadrillas: number;
    totalJornaleros: number;
  };
  jabasPorDia: { fecha: string; jabas: number }[];
  jabasPorSector: { sector: string; jabas: number }[];
  jabasPorCuadrilla: { cuadrilla: string; jabas: number }[];
  ultimosRegistros: any[];
}

export const DashboardView: React.FC = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.getDashboardData();
      setData(res);
    } catch (err: any) {
      console.error('Error cargando dashboard:', err);
      setError(err.message || 'Error al cargar datos del tablero gerencial');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleSeedDemo = async () => {
    try {
      setIsSeeding(true);
      await api.sembrarDemoData();
      await fetchDashboard();
    } catch (err: any) {
      alert(err.message || 'Error al generar datos de prueba. Asegúrese de haber creado al menos un Lote y un Jornalero.');
    } finally {
      setIsSeeding(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-400">
        <RefreshCw className="h-8 w-8 animate-spin text-emerald-500 mb-3" />
        <p className="text-sm font-medium">Cargando Tablero Gerencial...</p>
      </div>
    );
  }

  // 1. Opciones y datos para Jabas por Día (Line Chart)
  const lineChartData = {
    labels: data?.jabasPorDia.map((d) => d.fecha) || [],
    datasets: [
      {
        label: 'Jabas de Uva Cosechadas',
        data: data?.jabasPorDia.map((d) => d.jabas) || [],
        borderColor: '#10b981', // Emerald 500
        backgroundColor: 'rgba(16, 185, 129, 0.15)',
        tension: 0.35,
        fill: true,
        pointBackgroundColor: '#059669',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2,
        pointRadius: 5,
        pointHoverRadius: 7,
      },
    ],
  };

  // 2. Opciones y datos para Jabas por Sector (Bar Chart)
  const sectorChartData = {
    labels: data?.jabasPorSector.map((s) => s.sector) || [],
    datasets: [
      {
        label: 'Jabas Producidas',
        data: data?.jabasPorSector.map((s) => s.jabas) || [],
        backgroundColor: [
          '#6366f1', // Indigo
          '#3b82f6', // Blue
          '#06b6d4', // Cyan
          '#10b981', // Emerald
          '#f59e0b', // Amber
          '#ec4899', // Pink
        ],
        borderRadius: 8,
      },
    ],
  };

  // 3. Opciones y datos para Jabas por Cuadrilla (Bar Chart)
  const cuadrillaChartData = {
    labels: data?.jabasPorCuadrilla.map((c) => c.cuadrilla) || [],
    datasets: [
      {
        label: 'Jabas por Cuadrilla',
        data: data?.jabasPorCuadrilla.map((c) => c.jabas) || [],
        backgroundColor: '#8b5cf6', // Violet 500
        borderRadius: 8,
        hoverBackgroundColor: '#7c3aed',
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: '#1e293b',
        titleColor: '#f8fafc',
        bodyColor: '#e2e8f0',
        padding: 12,
        cornerRadius: 8,
        boxPadding: 4,
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
        ticks: {
          color: '#64748b',
          font: { size: 11 },
        },
      },
      y: {
        beginAtZero: true,
        grid: {
          color: '#f1f5f9',
        },
        ticks: {
          color: '#64748b',
          font: { size: 11 },
          precision: 0,
        },
      },
    },
  };

  return (
    <div className="space-y-6">
      {/* Encabezado del Dashboard */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <span>Tablero Gerencial de Cosecha</span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
              En Vivo
            </span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Supervisión integral de rendimiento por día, sector y cuadrilla de cosecha de uva.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchDashboard}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg shadow-sm hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
          <button
            onClick={handleSeedDemo}
            disabled={isSeeding}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-purple-700 bg-purple-50 border border-purple-200 rounded-lg shadow-sm hover:bg-purple-100 transition-colors"
            title="Genera lecturas de cosecha de prueba para visualizar los gráficos"
          >
            <Sparkles className="h-4 w-4" />
            {isSeeding ? 'Generando...' : 'Simular Datos Demo'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3 text-red-700 text-sm">
          <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
          <div>{error}</div>
        </div>
      )}

      {/* Tarjetas KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-xl group-hover:bg-emerald-500/20 transition-all -mr-6 -mt-6" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Jabas de Uva</span>
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-800">
              {data?.resumen.totalJabas.toLocaleString() || 0}
            </span>
            <span className="text-xs font-medium text-emerald-600">jabas registradas</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            En {data?.resumen.totalRegistros || 0} escaneos NFC de campo
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-full blur-xl group-hover:bg-indigo-500/20 transition-all -mr-6 -mt-6" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Fundos Activos</span>
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
              <MapPin className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-800">
              {data?.resumen.totalSectores || 0}
            </span>
            <span className="text-xs font-medium text-indigo-600">campos de uva</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">Lotes en producción</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/10 rounded-full blur-xl group-hover:bg-purple-500/20 transition-all -mr-6 -mt-6" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Cuadrillas</span>
            <div className="p-2.5 rounded-xl bg-purple-50 text-purple-600">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-800">
              {data?.resumen.totalCuadrillas || 0}
            </span>
            <span className="text-xs font-medium text-purple-600">grupos activos</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">Lideradas por capataces</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full blur-xl group-hover:bg-amber-500/20 transition-all -mr-6 -mt-6" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Jornaleros Enrolados</span>
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
              <Award className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-800">
              {data?.resumen.totalJornaleros || 0}
            </span>
            <span className="text-xs font-medium text-amber-600">con tarjeta NFC</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">Trabajadores registrados</div>
        </div>
      </div>

      {/* Gráficos Principales */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfico 1: Producción de jabas por día (Full Width o 2 Cols) */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-800">Jabas de Uva Producidas por Día</h2>
                <p className="text-xs text-slate-500">Evolución de cosecha diaria registrada en campo</p>
              </div>
            </div>
          </div>
          <div className="h-72 w-full mt-2">
            {data?.jabasPorDia.length ? (
              <Line data={lineChartData} options={chartOptions} />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <p className="text-sm">No hay registros de cosecha para graficar aún.</p>
                <p className="text-xs mt-1 text-slate-400">Use el botón "Simular Datos Demo" para poblar el tablero.</p>
              </div>
            )}
          </div>
        </div>

        {/* Gráfico 2: Producción por Sector */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-800">Jabas por Lugar (Fundo/Lote)</h2>
                <p className="text-xs text-slate-500">Distribución por campo de cultivo</p>
              </div>
            </div>
          </div>
          <div className="h-72 w-full mt-2">
            {data?.jabasPorSector.length ? (
              <Bar data={sectorChartData} options={chartOptions} />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <p className="text-sm">Sin datos por sector.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Gráfico 3: Rendimiento por Cuadrilla y Tabla de Últimas Lecturas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfico de Cuadrilla */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-purple-50 text-purple-600">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-800">Rendimiento por Cuadrilla</h2>
                <p className="text-xs text-slate-500">Volumen total cosechado por equipo</p>
              </div>
            </div>
          </div>
          <div className="h-72 w-full mt-2">
            {data?.jabasPorCuadrilla.length ? (
              <Bar data={cuadrillaChartData} options={chartOptions} />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <p className="text-sm">Sin datos por cuadrilla.</p>
              </div>
            )}
          </div>
        </div>

        {/* Tabla de Últimas Lecturas de Cosecha */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-800">Últimas Lecturas de Cosecha</h2>
              <p className="text-xs text-slate-500">Transacciones de escaneo NFC recibidas en tiempo real</p>
            </div>
            <span className="text-xs text-slate-400 font-medium">Mostrando 10 más recientes</span>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
              <thead>
                <tr className="bg-slate-50/75 text-slate-500 uppercase font-semibold">
                  <th className="py-2.5 px-3">Fecha y Hora</th>
                  <th className="py-2.5 px-3">Jornalero</th>
                  <th className="py-2.5 px-3">Lugar (Lote)</th>
                  <th className="py-2.5 px-3">Cuadrilla</th>
                  <th className="py-2.5 px-3 text-right">Jabas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {data?.ultimosRegistros && data.ultimosRegistros.length > 0 ? (
                  data.ultimosRegistros.map((reg: any) => (
                    <tr key={reg.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-2 px-3 whitespace-nowrap text-slate-500">
                        {new Date(reg.fechaHoraLectura).toLocaleString()}
                      </td>
                      <td className="py-2 px-3 font-medium text-slate-900">
                        {reg.jornalero ? `${reg.jornalero.nombres} ${reg.jornalero.apellidos}` : 'Desconocido'}
                        <div className="text-[10px] text-slate-400">DNI: {reg.jornalero?.dni}</div>
                      </td>
                      <td className="py-2 px-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-800">
                          {reg.lote ? `${reg.lote.fundo.nombre} / ${reg.lote.nombre}` : 'N/A'}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-slate-600">
                        {reg.jornalero?.cuadrilla?.nombre || (
                          <span className="text-slate-400 italic">Sin cuadrilla</span>
                        )}
                      </td>
                      <td className="py-2 px-3 text-right font-bold text-emerald-600">
                        +{reg.cantidadJabas}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No hay registros recientes de cosecha.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
