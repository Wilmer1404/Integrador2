import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import {
  Users,
  Plus,
  Search,
  Edit2,
  Trash2,
  RefreshCw,
  X,
  CheckCircle,
  AlertCircle,
  UserCheck,
  Phone,
  Mail,
} from 'lucide-react';

interface Capataz {
  id: string;
  nombre: string;
  apellidos: string;
  dni: string | null;
  email: string;
  telefono: string | null;
}

interface Cuadrilla {
  id: string;
  nombre: string;
  capatazId: string;
  activo: boolean;
  createdAt: string;
  capataz: Capataz;
  _count?: {
    jornaleros: number;
  };
}

export const CuadrillasView: React.FC = () => {
  const [cuadrillas, setCuadrillas] = useState<Cuadrilla[]>([]);
  const [capataces, setCapataces] = useState<Capataz[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCuadrilla, setEditingCuadrilla] = useState<Cuadrilla | null>(null);

  // Form state
  const [nombre, setNombre] = useState('');
  const [capatazId, setCapatazId] = useState('');
  const [activo, setActivo] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchCuadrillasAndCapataces = async () => {
    try {
      setLoading(true);
      const [resCuadrillas, resCapataces] = await Promise.all([
        api.getCuadrillas({ search: searchTerm || undefined }),
        api.getCapatacesDisponibles(),
      ]);
      setCuadrillas(resCuadrillas);
      setCapataces(resCapataces);
    } catch (err: any) {
      console.error(err);
      setFeedbackMsg({ type: 'error', text: err.message || 'Error al cargar cuadrillas o capataces' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCuadrillasAndCapataces();
  }, [searchTerm]);

  const openCreateModal = () => {
    setEditingCuadrilla(null);
    setNombre('');
    setCapatazId(capataces.length > 0 ? capataces[0]!.id : '');
    setActivo(true);
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (cuadrilla: Cuadrilla) => {
    setEditingCuadrilla(cuadrilla);
    setNombre(cuadrilla.nombre);
    setCapatazId(cuadrilla.capatazId);
    setActivo(cuadrilla.activo);
    setFormError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingCuadrilla(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) {
      setFormError('El nombre de la cuadrilla es obligatorio.');
      return;
    }
    if (!capatazId) {
      setFormError('Debe asignar un usuario con rol CAPATAZ.');
      return;
    }

    setFormLoading(true);
    setFormError(null);

    try {
      const payload = {
        nombre: nombre.trim(),
        capatazId,
        activo,
      };

      if (editingCuadrilla) {
        await api.updateCuadrilla(editingCuadrilla.id, payload);
        setFeedbackMsg({ type: 'success', text: `Cuadrilla "${payload.nombre}" actualizada con éxito.` });
      } else {
        await api.createCuadrilla(payload);
        setFeedbackMsg({ type: 'success', text: `Cuadrilla "${payload.nombre}" creada y capataz asignado.` });
      }

      closeModal();
      await fetchCuadrillasAndCapataces();
    } catch (err: any) {
      setFormError(err.message || 'Error al guardar la cuadrilla');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (cuadrilla: Cuadrilla) => {
    const confirmMsg = `¿Está seguro de eliminar la cuadrilla "${cuadrilla.nombre}"? Sus ${
      cuadrilla._count?.jornaleros || 0
    } jornaleros quedarán sin cuadrilla temporalmente.`;
    if (!window.confirm(confirmMsg)) return;

    try {
      const res = await api.deleteCuadrilla(cuadrilla.id);
      setFeedbackMsg({ type: 'success', text: res.message || 'Cuadrilla eliminada correctamente.' });
      await fetchCuadrillasAndCapataces();
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || 'Error al eliminar la cuadrilla.' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <Users className="h-6 w-6 text-purple-600" />
            <span>Gestión de Cuadrillas</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Organice los grupos de cosecha y asigne un usuario Capataz responsable a cada equipo de campo.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-sm shadow-purple-600/30 transition-all hover:scale-[1.02]"
        >
          <Plus className="h-4 w-4" />
          Nueva Cuadrilla
        </button>
      </div>

      {feedbackMsg && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-sm ${
            feedbackMsg.type === 'success'
              ? 'bg-purple-50 text-purple-800 border border-purple-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackMsg.type === 'success' ? (
              <CheckCircle className="h-4 w-4 text-purple-600" />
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
            placeholder="Buscar cuadrilla por nombre..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all"
          />
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-500 font-medium">
          <span>
            Cuadrillas registradas: <strong className="text-slate-800">{cuadrillas.length}</strong>
          </span>
          <span>
            Capataces disponibles: <strong className="text-purple-700">{capataces.length}</strong>
          </span>
        </div>
      </div>

      {/* Grid de Cuadrillas */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center text-slate-400 bg-white rounded-2xl border border-slate-200">
          <RefreshCw className="h-7 w-7 animate-spin text-purple-500 mb-2" />
          <p className="text-sm">Cargando cuadrillas...</p>
        </div>
      ) : cuadrillas.length === 0 ? (
        <div className="py-16 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
          <Users className="h-10 w-10 mx-auto text-slate-300 mb-2" />
          <p className="text-base font-semibold text-slate-700">No hay cuadrillas registradas</p>
          <p className="text-sm text-slate-500 mt-1">Cree una cuadrilla y asígnele un Capataz para comenzar.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {cuadrillas.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-sm">
                      {c.nombre.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-base leading-tight">{c.nombre}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            c.activo
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {c.activo ? 'Operativa' : 'Inactiva'}
                        </span>
                        <span className="text-xs text-slate-500 font-medium">
                          {c._count?.jornaleros || 0} jornaleros
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(c)}
                      className="p-1.5 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                      title="Editar cuadrilla"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(c)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Eliminar cuadrilla"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Capataz asignado */}
                <div className="mt-4 p-3 bg-slate-50/80 rounded-xl border border-slate-100">
                  <div className="flex items-center gap-2 text-xs font-semibold text-purple-700 uppercase tracking-wider mb-1.5">
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>Capataz a Cargo</span>
                  </div>
                  <div className="font-semibold text-sm text-slate-800">
                    {c.capataz?.nombre} {c.capataz?.apellidos}
                  </div>
                  <div className="text-xs text-slate-500 flex flex-col gap-0.5 mt-1.5">
                    <div className="flex items-center gap-1">
                      <Mail className="h-3 w-3 text-slate-400" />
                      <span>{c.capataz?.email}</span>
                    </div>
                    {c.capataz?.telefono && (
                      <div className="flex items-center gap-1">
                        <Phone className="h-3 w-3 text-slate-400" />
                        <span>{c.capataz.telefono}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                <span>ID: {c.id.substring(0, 8)}...</span>
                <span>{new Date(c.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal / Formulario de Creación y Edición */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800">
                    {editingCuadrilla ? 'Editar Cuadrilla' : 'Nueva Cuadrilla de Cosecha'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {editingCuadrilla
                      ? 'Actualice el nombre o reasigne el capataz'
                      : 'Configure el grupo de trabajo y asigne su capataz'}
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
                  Nombre de la Cuadrilla <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Cuadrilla Alfa, Los Halcones"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all font-medium text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Asignar Usuario Capataz <span className="text-red-500">*</span>
                </label>
                {capataces.length === 0 ? (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs">
                    No se encontraron usuarios con rol <strong>CAPATAZ</strong> en su empresa. Por favor registre un
                    usuario capataz primero.
                  </div>
                ) : (
                  <select
                    required
                    value={capatazId}
                    onChange={(e) => setCapatazId(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all font-medium text-slate-800"
                  >
                    <option value="" disabled>
                      Seleccione un Capataz...
                    </option>
                    {capataces.map((cap) => (
                      <option key={cap.id} value={cap.id}>
                        {cap.nombre} {cap.apellidos} {cap.dni ? `(DNI: ${cap.dni})` : ''}
                      </option>
                    ))}
                  </select>
                )}
                <p className="text-[11px] text-slate-400 mt-1">
                  El capataz es el responsable de escanear los códigos NFC con la app móvil.
                </p>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="cuadrillaActiva"
                  checked={activo}
                  onChange={(e) => setActivo(e.target.checked)}
                  className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-slate-300 rounded cursor-pointer"
                />
                <label htmlFor="cuadrillaActiva" className="text-sm font-medium text-slate-700 cursor-pointer">
                  Cuadrilla activa para asignación de cosecha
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
                  disabled={formLoading || capataces.length === 0}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-sm shadow-purple-600/30 transition-all disabled:opacity-50"
                >
                  {formLoading && <RefreshCw className="h-4 w-4 animate-spin" />}
                  {editingCuadrilla ? 'Guardar Cambios' : 'Crear Cuadrilla'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
