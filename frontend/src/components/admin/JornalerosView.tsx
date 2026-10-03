import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import {
  CreditCard,
  Plus,
  Search,
  Edit2,
  Trash2,
  RefreshCw,
  X,
  CheckCircle,
  AlertCircle,
  Wifi,
  Sparkles,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { CapacitorNfc } from '@capgo/capacitor-nfc';

interface Cuadrilla {
  id: string;
  nombre: string;
}

interface Jornalero {
  id: string;
  nfcUid: string;
  dni: string;
  nombres: string;
  apellidos: string;
  cuadrillaId: string | null;
  activo: boolean;
  createdAt: string;
  cuadrilla: {
    id: string;
    nombre: string;
    capataz?: {
      id: string;
      nombre: string;
      apellidos: string;
    };
  } | null;
  _count?: {
    cosechas: number;
  };
}

export const JornalerosView: React.FC = () => {
  const [jornaleros, setJornaleros] = useState<Jornalero[]>([]);
  const [cuadrillas, setCuadrillas] = useState<Cuadrilla[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroCuadrilla, setFiltroCuadrilla] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingJornalero, setEditingJornalero] = useState<Jornalero | null>(null);

  // Form state
  const [nfcUid, setNfcUid] = useState('');
  const [dni, setDni] = useState('');
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [cuadrillaId, setCuadrillaId] = useState('');
  const [activo, setActivo] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isScanningNfc, setIsScanningNfc] = useState(false);

  const fetchJornaleros = async () => {
    try {
      setLoading(true);
      const [resJornaleros, resCuadrillas] = await Promise.all([
        api.getJornaleros({
          search: searchTerm || undefined,
          cuadrillaId: filtroCuadrilla || undefined,
        }),
        api.getCuadrillas({ activo: true }),
      ]);
      setJornaleros(resJornaleros);
      setCuadrillas(resCuadrillas);
    } catch (err: any) {
      console.error(err);
      setFeedbackMsg({ type: 'error', text: err.message || 'Error al cargar jornaleros' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJornaleros();
  }, [searchTerm, filtroCuadrilla]);

  const openCreateModal = () => {
    setEditingJornalero(null);
    setNfcUid('');
    setDni('');
    setNombres('');
    setApellidos('');
    setCuadrillaId('');
    setActivo(true);
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (jornalero: Jornalero) => {
    setEditingJornalero(jornalero);
    setNfcUid(jornalero.nfcUid);
    setDni(jornalero.dni);
    setNombres(jornalero.nombres);
    setApellidos(jornalero.apellidos);
    setCuadrillaId(jornalero.cuadrillaId || '');
    setActivo(jornalero.activo);
    setFormError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingJornalero(null);
    setIsScanningNfc(false);
  };

  // Simular o leer tarjeta física NFC para enrolamiento
  const handleSimularNfc = () => {
    // Genera un UID NFC típico (ej: 04:A1:B2:C3:D4:E5:F6)
    const bytes = Array.from({ length: 7 }, () =>
      Math.floor(Math.random() * 256)
        .toString(16)
        .padStart(2, '0')
        .toUpperCase()
    );
    setNfcUid(bytes.join(':'));
  };

  const handleLeerNfcFisico = async () => {
    setIsScanningNfc(true);
    if (Capacitor.isNativePlatform()) {
      try {
        await CapacitorNfc.startScanning({ invalidateAfterFirstRead: true });
        CapacitorNfc.addListener('tagDiscovered', (event: any) => {
          const uidBytes = event.tag?.id;
          if (uidBytes) {
            const hex = uidBytes.map((b: number) => {
              const unsigned = b < 0 ? b + 256 : b;
              return unsigned.toString(16).padStart(2, '0').toUpperCase();
            }).join(':');
            setNfcUid(hex);
            setIsScanningNfc(false);
          }
        });
      } catch (err) {
        console.error('Error CapacitorNFC:', err);
        handleSimularNfc();
        setIsScanningNfc(false);
      }
    } else if ('NDEFReader' in window) {
      try {
        // @ts-ignore
        const ndef = new window.NDEFReader();
        await ndef.scan();
        // @ts-ignore
        ndef.onreading = (event: any) => {
          const serialNumber = event.serialNumber;
          if (serialNumber) {
            setNfcUid(serialNumber.toUpperCase());
            setIsScanningNfc(false);
          }
        };
      } catch (err: any) {
        setIsScanningNfc(false);
        handleSimularNfc();
      }
    } else {
      // Si el navegador de escritorio no tiene Web NFC, simulamos la lectura
      handleSimularNfc();
      setIsScanningNfc(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!nfcUid.trim()) {
      setFormError('El código NFC UID físico de la tarjeta es obligatorio.');
      return;
    }

    const dniLimpio = dni.trim();
    if (!/^\d{8}$/.test(dniLimpio)) {
      setFormError('El DNI debe contener exactamente 8 dígitos numéricos.');
      return;
    }

    if (!nombres.trim() || !apellidos.trim()) {
      setFormError('Nombres y apellidos son obligatorios.');
      return;
    }

    setFormLoading(true);
    setFormError(null);

    try {
      const payload = {
        nfcUid: nfcUid.trim().toUpperCase(),
        dni: dniLimpio,
        nombres: nombres.trim(),
        apellidos: apellidos.trim(),
        cuadrillaId: cuadrillaId ? cuadrillaId : null,
        activo,
      };

      if (editingJornalero) {
        await api.updateJornalero(editingJornalero.id, payload);
        setFeedbackMsg({
          type: 'success',
          text: `Jornalero ${payload.nombres} ${payload.apellidos} actualizado correctamente.`,
        });
      } else {
        await api.createJornalero(payload);
        setFeedbackMsg({
          type: 'success',
          text: `Jornalero ${payload.nombres} ${payload.apellidos} dado de alta con tarjeta NFC vinculada.`,
        });
      }

      closeModal();
      await fetchJornaleros();
    } catch (err: any) {
      setFormError(err.message || 'Error al guardar el jornalero');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (jornalero: Jornalero) => {
    const confirmMsg = `¿Está seguro de eliminar o dar de baja al jornalero ${jornalero.nombres} ${jornalero.apellidos}?`;
    if (!window.confirm(confirmMsg)) return;

    try {
      const res = await api.deleteJornalero(jornalero.id);
      setFeedbackMsg({ type: 'success', text: res.message || 'Jornalero procesado exitosamente.' });
      await fetchJornaleros();
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || 'Error al eliminar jornalero' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <CreditCard className="h-6 w-6 text-blue-600" />
            <span>Trabajadores y Enrolamiento NFC</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Gestione el padrón de jornaleros de campo y asigne el chip NFC físico que usarán para marcar sus jabas.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm shadow-blue-600/30 transition-all hover:scale-[1.02]"
        >
          <Plus className="h-4 w-4" />
          Dar de Alta Trabajador
        </button>
      </div>

      {feedbackMsg && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-sm ${
            feedbackMsg.type === 'success'
              ? 'bg-blue-50 text-blue-800 border border-blue-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackMsg.type === 'success' ? (
              <CheckCircle className="h-4 w-4 text-blue-600" />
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
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto flex-1">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por DNI, nombre o NFC..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>

          <select
            value={filtroCuadrilla}
            onChange={(e) => setFiltroCuadrilla(e.target.value)}
            className="px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-slate-700"
          >
            <option value="">Todas las cuadrillas</option>
            {cuadrillas.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Total jornaleros: <strong className="text-slate-800">{jornaleros.length}</strong>
        </div>
      </div>

      {/* Tabla de Jornaleros */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center text-slate-400">
            <RefreshCw className="h-7 w-7 animate-spin text-blue-500 mb-2" />
            <p className="text-sm">Cargando trabajadores...</p>
          </div>
        ) : jornaleros.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <CreditCard className="h-10 w-10 mx-auto text-slate-300 mb-2" />
            <p className="text-base font-semibold text-slate-700">No hay trabajadores encontrados</p>
            <p className="text-sm text-slate-500 mt-1">
              Haga clic en "Dar de Alta Trabajador" para enrolar la primera tarjeta NFC.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
              <thead className="bg-slate-50/80 text-slate-500 text-xs uppercase font-semibold">
                <tr>
                  <th className="py-3 px-4">Trabajador</th>
                  <th className="py-3 px-4">DNI</th>
                  <th className="py-3 px-4">Tarjeta NFC UID Físico</th>
                  <th className="py-3 px-4">Cuadrilla Asignada</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {jornaleros.map((j) => (
                  <tr key={j.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-slate-900 flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-lg bg-blue-100/70 text-blue-700 flex items-center justify-center font-bold text-xs">
                        {j.nombres.substring(0, 1)}
                        {j.apellidos.substring(0, 1)}
                      </div>
                      <div>
                        <div>
                          {j.nombres} {j.apellidos}
                        </div>
                        <div className="text-[11px] text-slate-400 font-normal">
                          {j._count?.cosechas || 0} marcas registradas
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-800 font-medium">{j.dni}</td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-slate-900 text-emerald-400 shadow-inner">
                        <Wifi className="h-3 w-3 text-emerald-400" />
                        {j.nfcUid}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {j.cuadrilla ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200">
                          {j.cuadrilla.nombre}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 italic">Sin cuadrilla</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          j.activo
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {j.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEditModal(j)}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Editar trabajador o reasignar tarjeta"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(j)}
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

      {/* Modal / Formulario de Alta y Edición de Jornalero */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 relative max-h-[85dvh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800">
                    {editingJornalero ? 'Editar Jornalero' : 'Dar de Alta Trabajador'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {editingJornalero
                      ? 'Actualice los datos o reasigne la tarjeta NFC'
                      : 'Registre un nuevo trabajador y vincule su tarjeta física NFC'}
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
              {/* Sección NFC */}
              <div className="p-3 bg-slate-900 rounded-xl text-white">
                <div className="flex items-center justify-between mb-2 gap-2">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5 leading-none">
                    <Wifi className="h-4 w-4 flex-shrink-0" />
                    UID Físico <span className="text-red-400">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleLeerNfcFisico}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/30 rounded-lg transition-colors flex-shrink-0"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {isScanningNfc ? 'Acercar...' : 'Escanear'}
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Ej: 04:A1:B2:C3:D4:E5:F6"
                  value={nfcUid}
                  onChange={(e) => setNfcUid(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 font-mono text-base bg-slate-800 border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400 text-emerald-300 placeholder-slate-500"
                />
              </div>

              {/* DNI */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  DNI (8 dígitos) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  maxLength={8}
                  required
                  placeholder="Ej: 47895123"
                  value={dni}
                  onChange={(e) => setDni(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3.5 py-2 text-base bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono font-medium text-slate-800"
                />
              </div>

              {/* Nombres y Apellidos */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                    Nombres <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Juan Carlos"
                    value={nombres}
                    onChange={(e) => setNombres(e.target.value)}
                    className="w-full px-3.5 py-2 text-base bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                    Apellidos <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Pérez Mendoza"
                    value={apellidos}
                    onChange={(e) => setApellidos(e.target.value)}
                    className="w-full px-3.5 py-2 text-base bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-slate-800"
                  />
                </div>
              </div>

              {/* Cuadrilla */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Cuadrilla Asignada (Opcional)
                </label>
                <select
                  value={cuadrillaId}
                  onChange={(e) => setCuadrillaId(e.target.value)}
                  className="w-full px-3.5 py-2 text-base bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-slate-800"
                >
                  <option value="">Sin cuadrilla (temporalmente libre)</option>
                  {cuadrillas.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="jornaleroActivo"
                  checked={activo}
                  onChange={(e) => setActivo(e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-300 rounded cursor-pointer"
                />
                <label htmlFor="jornaleroActivo" className="text-sm font-medium text-slate-700 cursor-pointer">
                  Trabajador activo en planilla de campo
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
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm shadow-blue-600/30 transition-all disabled:opacity-50"
                >
                  {formLoading && <RefreshCw className="h-4 w-4 animate-spin" />}
                  {editingJornalero ? 'Guardar Cambios' : 'Registrar Trabajador'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
