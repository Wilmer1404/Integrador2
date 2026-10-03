import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import {
  MapPin,
  Plus,
  Edit2,
  Trash2,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  X,
  ChevronRight,
  ChevronDown,
  Layers
} from 'lucide-react';

interface Lote {
  id: string;
  fundoId: string;
  nombre: string;
  hectareas: number | null;
  activo: boolean;
  createdAt: string;
}

interface Fundo {
  id: string;
  nombre: string;
  activo: boolean;
  createdAt: string;
  lotes: Lote[];
  _count?: {
    lotes: number;
  };
}

export const FundosView: React.FC = () => {
  const [fundos, setFundos] = useState<Fundo[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedFundoId, setExpandedFundoId] = useState<string | null>(null);

  // Fundo Form
  const [fundoModalOpen, setFundoModalOpen] = useState(false);
  const [editingFundo, setEditingFundo] = useState<Fundo | null>(null);
  const [fundoNombre, setFundoNombre] = useState('');
  
  // Lote Form
  const [loteModalOpen, setLoteModalOpen] = useState(false);
  const [editingLote, setEditingLote] = useState<{lote: Lote, fundoId: string} | null>(null);
  const [selectedFundoForLote, setSelectedFundoForLote] = useState<string | null>(null);
  const [loteNombre, setLoteNombre] = useState('');
  const [loteHectareas, setLoteHectareas] = useState('');

  const [formLoading, setFormLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchFundos = async () => {
    try {
      setLoading(true);
      const data = await api.getFundos();
      setFundos(data);
    } catch (err: any) {
      setError(err.message || 'Error al cargar los fundos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFundos();
  }, []);

  const openFundoModal = (fundo?: Fundo) => {
    setEditingFundo(fundo || null);
    setFundoNombre(fundo ? fundo.nombre : '');
    setError(null);
    setFundoModalOpen(true);
  };

  const openLoteModal = (fundoId: string, lote?: Lote) => {
    setSelectedFundoForLote(fundoId);
    setEditingLote(lote ? { lote, fundoId } : null);
    setLoteNombre(lote ? lote.nombre : '');
    setLoteHectareas(lote && lote.hectareas ? lote.hectareas.toString() : '');
    setError(null);
    setLoteModalOpen(true);
  };

  const handleFundoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    setError(null);

    try {
      if (editingFundo) {
        await api.updateFundo(editingFundo.id, { nombre: fundoNombre });
        setSuccess('Fundo actualizado correctamente.');
      } else {
        await api.createFundo({ nombre: fundoNombre });
        setSuccess('Fundo creado correctamente.');
      }
      setFundoModalOpen(false);
      fetchFundos();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  const handleLoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFundoForLote && !editingLote) return;
    
    setFormLoading(true);
    setError(null);
    const targetFundoId = editingLote ? editingLote.fundoId : selectedFundoForLote!;

    const payload = {
      nombre: loteNombre,
      hectareas: loteHectareas ? parseFloat(loteHectareas) : null
    };

    try {
      if (editingLote) {
        await api.updateLote(targetFundoId, editingLote.lote.id, payload);
        setSuccess('Lote actualizado correctamente.');
      } else {
        await api.createLote(targetFundoId, payload);
        setSuccess('Lote creado correctamente.');
      }
      setLoteModalOpen(false);
      fetchFundos();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteFundo = async (fundo: Fundo) => {
    if (!window.confirm(`¿Seguro que desea eliminar el fundo ${fundo.nombre}?`)) return;
    try {
      await api.deleteFundo(fundo.id);
      setSuccess('Fundo procesado correctamente.');
      fetchFundos();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteLote = async (fundoId: string, lote: Lote) => {
    if (!window.confirm(`¿Seguro que desea eliminar el lote ${lote.nombre}?`)) return;
    try {
      await api.deleteLote(fundoId, lote.id);
      setSuccess('Lote procesado correctamente.');
      fetchFundos();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const toggleExpand = (fundoId: string) => {
    setExpandedFundoId(expandedFundoId === fundoId ? null : fundoId);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <MapPin className="h-6 w-6 text-emerald-600" />
            <span>Fundos y Lotes</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Gestione sus fundos (sectores principales) y divídalos en lotes para la cosecha.
          </p>
        </div>
        <button
          onClick={() => openFundoModal()}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm shadow-emerald-600/30 transition-all hover:scale-[1.02]"
        >
          <Plus className="h-4 w-4" />
          Dar de Alta Fundo
        </button>
      </div>

      {success && (
        <div className="p-4 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl flex justify-between items-center text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-emerald-600" />
            {success}
          </div>
          <button onClick={() => setSuccess(null)}><X className="h-4 w-4" /></button>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center text-slate-400">
            <RefreshCw className="h-7 w-7 animate-spin text-emerald-500 mb-2" />
            <p className="text-sm">Cargando mapa de fundos...</p>
          </div>
        ) : fundos.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <MapPin className="h-10 w-10 mx-auto text-slate-300 mb-2" />
            <p className="text-base font-semibold text-slate-700">No hay fundos registrados</p>
            <p className="text-sm text-slate-500 mt-1">Crea tu primer fundo para agrupar tus lotes.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {fundos.map(fundo => (
              <div key={fundo.id} className="bg-white">
                <div 
                  className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50 transition-colors"
                  onClick={() => toggleExpand(fundo.id)}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700">
                      <MapPin className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800">{fundo.nombre}</h3>
                      <div className="text-xs text-slate-500 font-medium mt-0.5">
                        {fundo.lotes.length} lotes registrados
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1">
                      <button onClick={(e) => { e.stopPropagation(); openFundoModal(fundo); }} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg">
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); handleDeleteFundo(fundo); }} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    {expandedFundoId === fundo.id ? <ChevronDown className="h-5 w-5 text-slate-400" /> : <ChevronRight className="h-5 w-5 text-slate-400" />}
                  </div>
                </div>

                {expandedFundoId === fundo.id && (
                  <div className="bg-slate-50/50 p-4 border-t border-slate-100">
                    <div className="flex items-center justify-between mb-3 pl-12">
                      <h4 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                        <Layers className="h-4 w-4 text-emerald-500" /> Lotes en {fundo.nombre}
                      </h4>
                      <button onClick={() => openLoteModal(fundo.id)} className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg transition-colors">
                        + Añadir Lote
                      </button>
                    </div>
                    
                    {fundo.lotes.length === 0 ? (
                      <div className="pl-12 text-xs text-slate-400 italic py-2">No hay lotes en este fundo.</div>
                    ) : (
                      <div className="pl-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {fundo.lotes.map(lote => (
                          <div key={lote.id} className="bg-white border border-slate-200 rounded-xl p-3 flex items-start justify-between hover:border-emerald-300 transition-colors shadow-sm">
                            <div>
                              <div className="font-bold text-sm text-slate-800">{lote.nombre}</div>
                              <div className="text-[11px] text-slate-500 mt-1">
                                {lote.hectareas ? `${lote.hectareas} hectáreas` : 'Superficie no definida'}
                              </div>
                            </div>
                            <div className="flex items-center flex-shrink-0">
                              <button onClick={() => openLoteModal(fundo.id, lote)} className="p-1 text-slate-400 hover:text-blue-600">
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                              <button onClick={() => handleDeleteLote(fundo.id, lote)} className="p-1 text-slate-400 hover:text-red-600">
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Fundo */}
      {fundoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-800">{editingFundo ? 'Editar Fundo' : 'Nuevo Fundo'}</h3>
              <button onClick={() => setFundoModalOpen(false)} className="text-slate-400"><X className="h-5 w-5"/></button>
            </div>
            {error && <div className="mb-4 text-xs text-red-600 bg-red-50 p-2 rounded-lg">{error}</div>}
            <form onSubmit={handleFundoSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Nombre del Fundo</label>
                <input required type="text" value={fundoNombre} onChange={e => setFundoNombre(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-sm" placeholder="Ej. Fundo Sur" />
              </div>
              <button type="submit" disabled={formLoading} className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-50">
                {formLoading ? 'Guardando...' : 'Guardar Fundo'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Lote */}
      {loteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-800">{editingLote ? 'Editar Lote' : 'Nuevo Lote'}</h3>
              <button onClick={() => setLoteModalOpen(false)} className="text-slate-400"><X className="h-5 w-5"/></button>
            </div>
            {error && <div className="mb-4 text-xs text-red-600 bg-red-50 p-2 rounded-lg">{error}</div>}
            <form onSubmit={handleLoteSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Nombre del Lote</label>
                <input required type="text" value={loteNombre} onChange={e => setLoteNombre(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-sm" placeholder="Ej. Lote 1" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Hectáreas (Opcional)</label>
                <input type="number" step="0.01" value={loteHectareas} onChange={e => setLoteHectareas(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-sm" placeholder="Ej. 12.5" />
              </div>
              <button type="submit" disabled={formLoading} className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-50">
                {formLoading ? 'Guardando...' : 'Guardar Lote'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
