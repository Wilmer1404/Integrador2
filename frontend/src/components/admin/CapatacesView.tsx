import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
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
  ShieldCheck,
  Mail,
  Phone
} from 'lucide-react';

interface Usuario {
  id: string;
  nombre: string;
  apellidos: string;
  dni: string;
  email: string;
  telefono: string | null;
  rol: string;
  activo: boolean;
  createdAt: string;
  _count?: {
    cuadrillas: number;
  };
}

export const CapatacesView: React.FC = () => {
  const { usuario: currentUser } = useAuth();
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUsuario, setEditingUsuario] = useState<Usuario | null>(null);

  // Form state
  const [nombre, setNombre] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [dni, setDni] = useState('');
  const [email, setEmail] = useState('');
  const [telefono, setTelefono] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState('CAPATAZ');
  const [activo, setActivo] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchUsuarios = async () => {
    try {
      setLoading(true);
      const res = await api.getUsuarios();
      setUsuarios(res);
    } catch (err: any) {
      console.error(err);
      setFeedbackMsg({ type: 'error', text: err.message || 'Error al cargar usuarios' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsuarios();
  }, []);

  const openCreateModal = () => {
    setEditingUsuario(null);
    setNombre('');
    setApellidos('');
    setDni('');
    setEmail('');
    setTelefono('');
    setPassword('');
    setRol('CAPATAZ');
    setActivo(true);
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (usuario: Usuario) => {
    setEditingUsuario(usuario);
    setNombre(usuario.nombre);
    setApellidos(usuario.apellidos);
    setDni(usuario.dni || '');
    setEmail(usuario.email);
    setTelefono(usuario.telefono || '');
    setPassword(''); // No mostramos la contraseña actual por seguridad
    setRol(usuario.rol || 'CAPATAZ');
    setActivo(usuario.activo);
    setFormError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingUsuario(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!nombre.trim() || !apellidos.trim() || !email.trim()) {
      setFormError('Nombre, apellidos y correo son obligatorios.');
      return;
    }

    if (!editingUsuario && !password) {
      setFormError('La contraseña es obligatoria para un nuevo usuario.');
      return;
    }

    if (password && password.length < 6) {
      setFormError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (dni && !/^\d{8}$/.test(dni.trim())) {
      setFormError('El DNI debe contener exactamente 8 dígitos numéricos.');
      return;
    }

    setFormLoading(true);
    setFormError(null);

    try {
      const payload: any = {
        empresaId: currentUser?.empresaId, // Asignar a la misma empresa
        nombre: nombre.trim(),
        apellidos: apellidos.trim(),
        dni: dni.trim() || undefined,
        email: email.trim(),
        telefono: telefono.trim() || undefined,
        activo,
        rol,
      };

      if (password) {
        payload.password = password;
      }

      if (editingUsuario) {
        await api.updateUsuario(editingUsuario.id, payload);
        setFeedbackMsg({
          type: 'success',
          text: `Usuario ${payload.nombre} actualizado correctamente.`,
        });
      } else {
        await api.createUsuario(payload);
        setFeedbackMsg({
          type: 'success',
          text: `Usuario ${payload.nombre} creado exitosamente. Ya puede acceder al sistema.`,
        });
      }

      closeModal();
      await fetchUsuarios();
    } catch (err: any) {
      setFormError(err.message || 'Error al guardar el usuario');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (usuario: Usuario) => {
    const confirmMsg = `¿Está seguro de eliminar o dar de baja al capataz ${usuario.nombre} ${usuario.apellidos}?`;
    if (!window.confirm(confirmMsg)) return;

    try {
      const res = await api.deleteUsuario(usuario.id);
      setFeedbackMsg({ type: 'success', text: res.message || 'Usuario procesado exitosamente.' });
      await fetchUsuarios();
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || 'Error al eliminar usuario' });
    }
  };

  // Filtrado local
  const filteredUsuarios = usuarios.filter(u => 
    u.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.apellidos.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (u.dni && u.dni.includes(searchTerm)) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <Users className="h-6 w-6 text-blue-600" />
            <span>Usuarios y Capataces</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Gestione las cuentas de acceso al sistema para los responsables de cuadrilla (App Móvil).
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm shadow-blue-600/30 transition-all hover:scale-[1.02]"
        >
          <Plus className="h-4 w-4" />
          Nuevo Capataz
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
        <div className="relative flex-1 sm:max-w-md w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nombre, correo o DNI..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
        </div>
        <div className="text-xs text-slate-500 font-medium">
          Total capataces: <strong className="text-slate-800">{filteredUsuarios.length}</strong>
        </div>
      </div>

      {/* Tabla de Usuarios */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center text-slate-400">
            <RefreshCw className="h-7 w-7 animate-spin text-blue-500 mb-2" />
            <p className="text-sm">Cargando usuarios...</p>
          </div>
        ) : filteredUsuarios.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <ShieldCheck className="h-10 w-10 mx-auto text-slate-300 mb-2" />
            <p className="text-base font-semibold text-slate-700">No hay capataces registrados</p>
            <p className="text-sm text-slate-500 mt-1">
              Crea tu primer capataz para que pueda iniciar sesión en la App Móvil.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
              <thead className="bg-slate-50/80 text-slate-500 text-xs uppercase font-semibold">
                <tr>
                  <th className="py-3 px-4">Capataz</th>
                  <th className="py-3 px-4">Contacto</th>
                  <th className="py-3 px-4">Cuadrillas</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredUsuarios.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-slate-900 flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-lg bg-indigo-100/70 text-indigo-700 flex items-center justify-center font-bold text-xs">
                        {u.nombre.substring(0, 1)}{u.apellidos.substring(0, 1)}
                      </div>
                      <div>
                        <div>{u.nombre} {u.apellidos}</div>
                        <div className="flex gap-2 text-[11px] text-slate-400 font-mono font-normal">
                          <span>DNI: {u.dni || 'Sin DNI'}</span>
                          <span className="text-emerald-500 font-bold">{u.rol}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 text-xs">
                        <Mail className="h-3.5 w-3.5 text-slate-400" />
                        <span>{u.email}</span>
                      </div>
                      {u.telefono && (
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          <span>{u.telefono}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {u._count?.cuadrillas ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200">
                          {u._count.cuadrillas} cuadrillas
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 italic">No asignado</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          u.activo
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {u.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEditModal(u)}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Editar usuario"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(u)}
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

      {/* Modal / Formulario */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800">
                    {editingUsuario ? 'Editar Usuario' : 'Nuevo Usuario'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {editingUsuario
                      ? 'Actualice los datos o cambie la contraseña.'
                      : 'Registre un usuario para que pueda acceder al sistema.'}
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
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                    Nombres <span className="text-red-500">*</span>
                  </label>
                  <input type="text" required value={nombre} onChange={(e) => setNombre(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                    Apellidos <span className="text-red-500">*</span>
                  </label>
                  <input type="text" required value={apellidos} onChange={(e) => setApellidos(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                    DNI <span className="text-red-500">*</span>
                  </label>
                  <input type="text" maxLength={8} required value={dni} onChange={(e) => setDni(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono font-medium text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                    Teléfono
                  </label>
                  <input type="text" maxLength={9} value={telefono} onChange={(e) => setTelefono(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Correo Electrónico (Para Login) <span className="text-red-500">*</span>
                </label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-slate-800"
                  placeholder="usuario@empresa.com"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Contraseña (Para Login) {editingUsuario ? '' : <span className="text-red-500">*</span>}
                </label>
                <input type="password" required={!editingUsuario} minLength={6} value={password} onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-slate-800"
                  placeholder={editingUsuario ? "Dejar en blanco para no cambiarla" : "Mínimo 6 caracteres"}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                    Rol en el Sistema <span className="text-red-500">*</span>
                  </label>
                  <select value={rol} onChange={(e) => setRol(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-slate-800"
                  >
                    <option value="CAPATAZ">Capataz (App Móvil)</option>
                    <option value="ADMINISTRADOR">Administrador (Panel Web)</option>
                  </select>
                </div>

                <div className="flex items-center gap-3 mt-6">
                  <input type="checkbox" id="usuarioActivo" checked={activo} onChange={(e) => setActivo(e.target.checked)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-300 rounded cursor-pointer"
                  />
                  <label htmlFor="usuarioActivo" className="text-sm font-medium text-slate-700 cursor-pointer">
                    Acceso activo
                  </label>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                <button type="button" onClick={closeModal}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancelar
                </button>
                <button type="submit" disabled={formLoading}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm shadow-blue-600/30 transition-all disabled:opacity-50"
                >
                  {formLoading && <RefreshCw className="h-4 w-4 animate-spin" />}
                  {editingUsuario ? 'Guardar Cambios' : 'Registrar Usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
