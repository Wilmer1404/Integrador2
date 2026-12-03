// Configuración base de la API
const rawUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').trim().replace(/\/+$/, '');
const API_URL = rawUrl.endsWith('/api') ? rawUrl : `${rawUrl}/api`;

const getHeaders = (token?: string | null) => {
  const authToken = token || localStorage.getItem('token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }
  return headers;
};

export const api = {
  // Autenticación y Registro
  async registerCompany(data: any) {
    const res = await fetch(`${API_URL}/auth/register-company`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al registrar la empresa');
    return res.json();
  },

  async createUsuario(data: any) {
    const res = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al registrar usuario');
    return res.json();
  },

  async getUsuarios() {
    const res = await fetch(`${API_URL}/usuarios`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al obtener usuarios');
    return res.json();
  },

  async updateUsuario(id: string, data: any) {
    const res = await fetch(`${API_URL}/usuarios/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al actualizar usuario');
    return res.json();
  },

  async deleteUsuario(id: string) {
    const res = await fetch(`${API_URL}/usuarios/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al eliminar usuario');
    return res.json();
  },

  // Fundos y Lotes
  async getFundos() {
    const res = await fetch(`${API_URL}/fundos`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al obtener fundos');
    return res.json();
  },

  async createFundo(data: { nombre: string; activo?: boolean }) {
    const res = await fetch(`${API_URL}/fundos`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al crear fundo');
    return res.json();
  },

  async updateFundo(id: string, data: { nombre?: string; activo?: boolean }) {
    const res = await fetch(`${API_URL}/fundos/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al actualizar fundo');
    return res.json();
  },

  async deleteFundo(id: string) {
    const res = await fetch(`${API_URL}/fundos/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al eliminar fundo');
    return res.json();
  },

  // Lotes (anidados bajo fundo)
  async createLote(fundoId: string, data: { nombre: string; hectareas?: number | null; activo?: boolean }) {
    const res = await fetch(`${API_URL}/fundos/${fundoId}/lotes`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al crear lote');
    return res.json();
  },

  async updateLote(fundoId: string, loteId: string, data: { nombre?: string; hectareas?: number | null; activo?: boolean }) {
    const res = await fetch(`${API_URL}/fundos/${fundoId}/lotes/${loteId}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al actualizar lote');
    return res.json();
  },

  async deleteLote(fundoId: string, loteId: string) {
    const res = await fetch(`${API_URL}/fundos/${fundoId}/lotes/${loteId}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al eliminar lote');
    return res.json();
  },

  // Cuadrillas
  async getCuadrillas(params?: { activo?: boolean; search?: string }) {
    const query = new URLSearchParams();
    if (params?.activo !== undefined) query.append('activo', String(params.activo));
    if (params?.search) query.append('search', params.search);
    const res = await fetch(`${API_URL}/cuadrillas?${query.toString()}`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al obtener cuadrillas');
    return res.json();
  },

  async getCapatacesDisponibles() {
    const res = await fetch(`${API_URL}/cuadrillas/capataces`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al obtener lista de capataces');
    return res.json();
  },

  async createCuadrilla(data: { nombre: string; capatazId: string; activo?: boolean }) {
    const res = await fetch(`${API_URL}/cuadrillas`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al crear cuadrilla');
    return res.json();
  },

  async updateCuadrilla(id: string, data: { nombre?: string; capatazId?: string; activo?: boolean }) {
    const res = await fetch(`${API_URL}/cuadrillas/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al actualizar cuadrilla');
    return res.json();
  },

  async deleteCuadrilla(id: string) {
    const res = await fetch(`${API_URL}/cuadrillas/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al eliminar cuadrilla');
    return res.json();
  },

  // Jornaleros
  async getJornaleros(params?: { cuadrillaId?: string; activo?: boolean; search?: string }) {
    const query = new URLSearchParams();
    if (params?.activo !== undefined) query.append('activo', String(params.activo));
    if (params?.cuadrillaId) query.append('cuadrillaId', params.cuadrillaId);
    if (params?.search) query.append('search', params.search);
    const res = await fetch(`${API_URL}/jornaleros?${query.toString()}`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al obtener jornaleros');
    return res.json();
  },

  async createJornalero(data: {
    nfcUid: string;
    dni: string;
    nombres: string;
    apellidos: string;
    cuadrillaId?: string | null;
    activo?: boolean;
  }) {
    const res = await fetch(`${API_URL}/jornaleros`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al registrar jornalero');
    return res.json();
  },

  async updateJornalero(
    id: string,
    data: {
      nfcUid?: string;
      dni?: string;
      nombres?: string;
      apellidos?: string;
      cuadrillaId?: string | null;
      activo?: boolean;
    }
  ) {
    const res = await fetch(`${API_URL}/jornaleros/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al actualizar jornalero');
    return res.json();
  },

  async deleteJornalero(id: string) {
    const res = await fetch(`${API_URL}/jornaleros/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al eliminar jornalero');
    return res.json();
  },

  // Cosecha y Dashboard Gerencial
  async getDashboardData() {
    const res = await fetch(`${API_URL}/cosecha/dashboard`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al obtener estadísticas del dashboard');
    return res.json();
  },

  async sembrarDemoData() {
    const res = await fetch(`${API_URL}/cosecha/sembrar-demo`, {
      method: 'POST',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al sembrar datos demo');
    return res.json();
  },

  // Sincronización offline del capataz
  async syncCosecha(registros: Array<{
    id: string;
    nfcUid: string;
    jornaleroId: string | null;
    sectorId: string;
    cuadrillaId: string;
    cantidadJabas: number;
    fechaHoraLectura: string;
  }>) {
    const res = await fetch(`${API_URL}/cosecha/sync`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ registros }),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al sincronizar cosecha');
    return res.json();
  },

  // Gestión de Incidentes (ITIL: Priorización P1-P4, Escalamiento N1-N3, MTTA/MTTR/SLA)
  async getIncidentes(params?: { estado?: string; prioridad?: string; nivel?: string }) {
    const query = new URLSearchParams();
    if (params?.estado) query.set('estado', params.estado);
    if (params?.prioridad) query.set('prioridad', params.prioridad);
    if (params?.nivel) query.set('nivel', params.nivel);
    const qs = query.toString();
    const res = await fetch(`${API_URL}/incidentes${qs ? `?${qs}` : ''}`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al obtener incidentes');
    return res.json();
  },

  async createIncidente(data: {
    titulo: string;
    descripcion: string;
    categoria: string;
    impacto: 'CRITICO' | 'ALTO' | 'MEDIO' | 'BAJO';
    urgencia: 'INMEDIATA' | 'ALTA' | 'MEDIA' | 'BAJA';
  }) {
    const res = await fetch(`${API_URL}/incidentes`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al registrar incidente');
    return res.json();
  },

  async reconocerIncidente(id: string) {
    const res = await fetch(`${API_URL}/incidentes/${id}/reconocer`, {
      method: 'PATCH',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al reconocer incidente');
    return res.json();
  },

  async escalarIncidente(id: string, data: { nivel?: 'N1' | 'N2' | 'N3'; motivo?: string }) {
    const res = await fetch(`${API_URL}/incidentes/${id}/escalar`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al escalar incidente');
    return res.json();
  },

  async resolverIncidente(id: string, notasResolucion: string) {
    const res = await fetch(`${API_URL}/incidentes/${id}/resolver`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ notasResolucion }),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al resolver incidente');
    return res.json();
  },

  async cerrarIncidente(id: string) {
    const res = await fetch(`${API_URL}/incidentes/${id}/cerrar`, {
      method: 'PATCH',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al cerrar incidente');
    return res.json();
  },

  async deleteIncidente(id: string) {
    const res = await fetch(`${API_URL}/incidentes/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al eliminar incidente');
    return res.json();
  },

  async sembrarIncidentesDemo() {
    const res = await fetch(`${API_URL}/incidentes/sembrar-demo`, {
      method: 'POST',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al generar incidentes demo');
    return res.json();
  },

  // Punto 2: Monitoreo y Gestión de Eventos
  async getMonitoreo(tipo?: string) {
    const qs = tipo ? `?tipo=${encodeURIComponent(tipo)}` : '';
    const res = await fetch(`${API_URL}/monitoreo${qs}`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al obtener monitoreo');
    return res.json();
  },

  async ejecutarHealthCheck() {
    const res = await fetch(`${API_URL}/monitoreo/health-check`, {
      method: 'POST',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al ejecutar sonda');
    return res.json();
  },

  async createEventoManual(data: {
    origen: string;
    tipo: 'INFORMATIVO' | 'ADVERTENCIA' | 'CRITICO';
    codigoEvento?: string;
    mensaje: string;
  }) {
    const res = await fetch(`${API_URL}/monitoreo/eventos`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al registrar evento');
    return res.json();
  },

  async escalarEventoAIncidente(eventoId: string) {
    const res = await fetch(`${API_URL}/monitoreo/eventos/${eventoId}/escalar-incidente`, {
      method: 'POST',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al escalar evento');
    return res.json();
  },

  async sembrarEventosDemo() {
    const res = await fetch(`${API_URL}/monitoreo/sembrar-demo`, {
      method: 'POST',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al sembrar eventos demo');
    return res.json();
  },

  // Punto 4: Gestión de Continuidad del Servicio (BCM / DRP)
  async getContinuidad() {
    const res = await fetch(`${API_URL}/continuidad`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al obtener datos de continuidad');
    return res.json();
  },

  async ejecutarRespaldoBd() {
    const res = await fetch(`${API_URL}/continuidad/respaldo`, {
      method: 'POST',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al generar respaldo');
    return res.json();
  },

  async registrarSimulacroContinuidad(data: {
    tipo: 'RESPALDO_BD' | 'PRUEBA_RESTORE' | 'SIMULACRO_OFFLINE' | 'PRUEBA_CARGA';
    titulo: string;
    resultado: 'EXITOSO' | 'CON_OBSERVACIONES' | 'FALLIDO';
    rpoMin: number;
    rtoMin: number;
    detalle: string;
  }) {
    const res = await fetch(`${API_URL}/continuidad/simulacro`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al registrar simulacro');
    return res.json();
  },

  async sembrarContinuidadDemo() {
    const res = await fetch(`${API_URL}/continuidad/sembrar-demo`, {
      method: 'POST',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al sembrar evidencias de continuidad');
    return res.json();
  },
};
