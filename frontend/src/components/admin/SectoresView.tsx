import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import {
  MapPin,
  Plus,
  Search,
  Edit2,
  Trash2,
  RefreshCw,
  X,
  CheckCircle,
  AlertCircle,
  Layers,
} from 'lucide-react';

interface Sector {
  id: string;
  nombre: string;
  hectareas: number | null;
  activo: boolean;
  createdAt: string;
  _count?: {
    registros: number;
  };
}

export const SectoresView: React.FC = () => {
  const [sectores, setSectores] = useState<Sector[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSector, setEditingSector] = useState<Sector | null>(null);

  // Form state
  const [nombre, setNombre] = useState('');
  const [hectareas, setHectareas] = useState('');
  const [activo, setActivo] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchSectores = async () => {
    try {
      setLoading(true);
      const res = await api.getSectores({ search: searchTerm || undefined });
      setSectores(res);
    } catch (err: any) {
      console.error(err);
      setFeedbackMsg({ type: 'error', text: err.message || 'Error al cargar sectores' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSectores();
  }, [searchTerm]);

  const openCreateModal = () => {
    setEditingSector(null);
    setNombre('');
    setHectareas('');
    setActivo(true);
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (sector: Sector) => {
    setEditingSector(sector);
    setNombre(sector.nombre);
    setHectareas(sector.hectareas !== null ? String(sector.hectareas) : '');
    setActivo(sector.activo);
    setFormError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingSector(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) {
      setFormError('El nombre del sector / campo de cultivo es obligatorio.');
      return;
    }

    setFormLoading(true);
    setFormError(null);

    try {
      const payload = {
        nombre: nombre.trim(),
        hectareas: hectareas ? parseFloat(hectareas) : null,
        activo,
      };

      if (editingSector) {
        await api.updateSector(editingSector.id, payload);
        setFeedbackMsg({ type: 'success', text: `Sector "${payload.nombre}" actualizado exitosamente.` });
      } else {
        await api.createSector(payload);
        setFeedbackMsg({ type: 'success', text: `Nuevo sector "${payload.nombre}" dado de alta con éxito.` });
      }

      closeModal();
      await fetchSectores();
    } catch (err: any) {
      setFormError(err.message || 'Error al guardar el sector');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (sector: Sector) => {
    const confirmMsg = `¿Está seguro de eliminar o desactivar el sector "${sector.nombre}"?`;
    if (!window.confirm(confirmMsg)) return;

    try {
      const res = await api.deleteSector(sector.id);
      setFeedbackMsg({ type: 'success', text: res.message || 'Sector procesado exitosamente.' });
      await fetchSectores();
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || 'Error al eliminar el sector.' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <MapPin className="h-6 w-6 text-emerald-600" />
            <span>Campos de Cultivo y Sectores</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Administre los lotes, parcelas y sectores geográficos donde se realiza la cosecha de uva.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm shadow-emerald-600/30 transition-all hover:scale-[1.02]"
        >
          <Plus className="h-4 w-4" />
          Dar de Alta Sector
        </button>
      </div>

      {feedbackMsg && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-sm ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackMsg.type === 'success' ? (
              <CheckCircle className="h-4 w-4 text-emerald-600" />
            ) : (
              <AlertCircle className="h-4 w-4 text-red-600" />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
          <button onClick={() => setFeedbackMsg(null)} className="text-slate-400 hover:text-slate-600">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Barra de Filtros */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar sector por nombre..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
          />
        </div>
        <div className="text-xs text-slate-500 font-medium">
          Total de sectores: <span className="font-bold text-slate-800">{sectores.length}</span>
        </div>
      </div>

      {/* Tabla de Sectores */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center text-slate-400">
            <RefreshCw className="h-7 w-7 animate-spin text-emerald-500 mb-2" />
            <p className="text-sm">Cargando sectores...</p>
          </div>
        ) : sectores.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <Layers className="h-10 w-10 mx-auto text-slate-300 mb-2" />
            <p className="text-base font-semibold text-slate-700">No se encontraron sectores</p>
            <p className="text-sm text-slate-500 mt-1">Haga clic en "Dar de Alta Sector" para registrar el primero.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
              <thead className="bg-slate-50/80 text-slate-500 text-xs uppercase font-semibold">
                <tr>
                  <th className="py-3 px-4">Nombre del Sector</th>
                  <th className="py-3 px-4">Extensión (Hectáreas)</th>
                  <th className="py-3 px-4">Cosechas Registradas</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {sectores.map((sec) => (
                  <tr key={sec.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-slate-900 flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-lg bg-emerald-100/60 text-emerald-700 flex items-center justify-center font-bold text-xs">
                        {sec.nombre.substring(0, 2).toUpperCase()}
                      </div>
                      <span>{sec.nombre}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {sec.hectareas !== null ? (
                        <span className="font-medium text-slate-800">{sec.hectareas} ha</span>
                      ) : (
                        <span className="text-slate-400 italic">No especificado</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                        {sec._count?.registros || 0} lecturas
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          sec.activo
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {sec.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEditModal(sec)}
                          className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                          title="Editar sector"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(sec)}
                          className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Eliminar o dar de baja"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal / Formulario de Alta y Edición de Sector */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800">
                    {editingSector ? 'Editar Campo de Cultivo' : 'Dar de Alta Campo de Cultivo'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {editingSector ? 'Modifique los parámetros del sector' : 'Complete los datos del nuevo sector de cosecha'}
                  </p>
                </div>
              </div>
              <button onClick={closeModal} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start gap-2">
                <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Nombre del Sector / Parcela <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Lote San Pedro 01, Parra A"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-medium text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Extensión en Hectáreas (Opcional)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Ej: 15.5"
                  value={hectareas}
                  onChange={(e) => setHectareas(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-medium text-slate-800"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="sectorActivo"
                  checked={activo}
                  onChange={(e) => setActivo(e.target.checked)}
                  className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-slate-300 rounded cursor-pointer"
                />
                <label htmlFor="sectorActivo" className="text-sm font-medium text-slate-700 cursor-pointer">
                  Sector habilitado para cosecha activa
                </label>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm shadow-emerald-600/30 transition-all disabled:opacity-50"
                >
                  {formLoading && <RefreshCw className="h-4 w-4 animate-spin" />}
                  {editingSector ? 'Guardar Cambios' : 'Crear Sector'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
