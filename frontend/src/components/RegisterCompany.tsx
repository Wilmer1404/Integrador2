import React, { useState } from 'react';
import { api } from '../services/api';
import { Leaf, Building2, User, Mail, Lock, Phone, CreditCard, RefreshCw, AlertCircle, ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export const RegisterCompany: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    ruc: '',
    razonSocial: '',
    direccion: '',
    telefonoEmpresa: '',
    adminNombre: '',
    adminApellidos: '',
    adminEmail: '',
    adminPassword: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleNext = () => {
    if (step === 1) {
      if (!formData.ruc || !formData.razonSocial) {
        setError('El RUC y la Razón Social son obligatorios.');
        return;
      }
      if (formData.ruc.length !== 11) {
        setError('El RUC debe tener 11 dígitos.');
        return;
      }
      setError(null);
      setStep(2);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.adminNombre || !formData.adminEmail || !formData.adminPassword) {
      setError('Por favor complete todos los datos obligatorios del administrador.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await api.registerCompany(formData);
      alert('¡Empresa registrada exitosamente! Ahora puede iniciar sesión.');
      navigate('/login');
    } catch (err: any) {
      setError(err.message || 'Ocurrió un error al registrar la empresa.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans antialiased">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2 mb-6 group w-fit mx-auto">
          <ArrowLeft className="h-4 w-4 text-slate-400 group-hover:-translate-x-1 transition-transform" />
          <span className="text-sm font-semibold text-slate-500 hover:text-slate-800 transition-colors">Volver al inicio</span>
        </Link>
        <div className="flex justify-center">
          <div className="h-12 w-12 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/25">
            <Leaf className="h-7 w-7 text-white" />
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-black text-slate-900 tracking-tight">
          Registrar Empresa
        </h2>
        <p className="mt-2 text-center text-sm text-slate-600">
          Obtén tu propio entorno aislado en la nube
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-xl shadow-slate-200/50 sm:rounded-3xl sm:px-10 border border-slate-100">
          
          {/* Progress Indicator */}
          <div className="flex items-center justify-center mb-8">
            <div className={`h-2.5 flex-1 rounded-l-full ${step >= 1 ? 'bg-emerald-500' : 'bg-slate-100'}`} />
            <div className="w-1 bg-white h-2.5" />
            <div className={`h-2.5 flex-1 rounded-r-full ${step >= 2 ? 'bg-emerald-500' : 'bg-slate-100'}`} />
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3 text-red-700 text-sm">
              <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
              <div>{error}</div>
            </div>
          )}

          <form className="space-y-6" onSubmit={step === 2 ? handleSubmit : (e) => e.preventDefault()}>
            
            {step === 1 && (
              <div className="animate-fade-in space-y-5">
                <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2 border-b border-slate-100 pb-2">
                  <Building2 className="h-5 w-5 text-emerald-600" /> Datos de la Empresa
                </h3>
                
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    RUC (11 dígitos) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <CreditCard className="h-4 w-4 text-slate-400" />
                    </div>
                    <input name="ruc" type="text" maxLength={11} required value={formData.ruc} onChange={(e) => setFormData({...formData, ruc: e.target.value.replace(/\D/g, '')})}
                      className="block w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 sm:text-sm transition-all"
                      placeholder="Ej. 20123456789" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Razón Social <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <Building2 className="h-4 w-4 text-slate-400" />
                    </div>
                    <input name="razonSocial" type="text" required value={formData.razonSocial} onChange={handleChange}
                      className="block w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 sm:text-sm transition-all"
                      placeholder="Agrícola del Sur S.A.C." />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Dirección (Opcional)</label>
                  <input name="direccion" type="text" value={formData.direccion} onChange={handleChange}
                    className="block w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 sm:text-sm transition-all"
                    placeholder="Fundo San José, Parcela 4" />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Teléfono Empresa (Opcional)</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <Phone className="h-4 w-4 text-slate-400" />
                    </div>
                    <input name="telefonoEmpresa" type="text" maxLength={9} value={formData.telefonoEmpresa} onChange={(e) => setFormData({...formData, telefonoEmpresa: e.target.value.replace(/\D/g, '')})}
                      className="block w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 sm:text-sm transition-all"
                      placeholder="056234567" />
                  </div>
                </div>

                <button type="button" onClick={handleNext}
                  className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none transition-all shadow-emerald-500/30 hover:scale-[1.02]">
                  Siguiente paso
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="animate-fade-in space-y-5">
                <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2 border-b border-slate-100 pb-2">
                  <User className="h-5 w-5 text-blue-600" /> Cuenta Administrador
                </h3>
                <p className="text-xs text-slate-500 mb-4">Este será el usuario principal con acceso total al sistema de su empresa.</p>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Nombres <span className="text-red-500">*</span></label>
                    <input name="adminNombre" type="text" required value={formData.adminNombre} onChange={handleChange}
                      className="block w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 sm:text-sm transition-all"
                      placeholder="Juan" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Apellidos <span className="text-red-500">*</span></label>
                    <input name="adminApellidos" type="text" required value={formData.adminApellidos} onChange={handleChange}
                      className="block w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 sm:text-sm transition-all"
                      placeholder="Pérez" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Correo Electrónico <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <Mail className="h-4 w-4 text-slate-400" />
                    </div>
                    <input name="adminEmail" type="email" required value={formData.adminEmail} onChange={handleChange}
                      className="block w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 sm:text-sm transition-all"
                      placeholder="admin@empresa.com" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Contraseña <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <Lock className="h-4 w-4 text-slate-400" />
                    </div>
                    <input name="adminPassword" type="password" required minLength={6} value={formData.adminPassword} onChange={handleChange}
                      className="block w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 sm:text-sm transition-all"
                      placeholder="Mínimo 6 caracteres" />
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setStep(1)}
                    className="w-1/3 flex justify-center py-3 px-4 border border-slate-200 rounded-xl shadow-sm text-sm font-bold text-slate-600 bg-white hover:bg-slate-50 focus:outline-none transition-all">
                    Volver
                  </button>
                  <button type="submit" disabled={loading}
                    className="w-2/3 flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none transition-all shadow-emerald-500/30 hover:scale-[1.02] disabled:opacity-50">
                    {loading && <RefreshCw className="h-4 w-4 animate-spin" />}
                    Crear Empresa
                  </button>
                </div>
              </div>
            )}
          </form>

          <div className="mt-8 text-center text-sm text-slate-500 border-t border-slate-100 pt-6">
            ¿Ya tienes una cuenta?{' '}
            <Link to="/login" className="font-bold text-emerald-600 hover:text-emerald-500">
              Inicia sesión aquí
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
