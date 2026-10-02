// Configuración base de la API
const API_URL = 'http://localhost:3000/api';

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
  // Sectores
  async getSectores(params?: { activo?: boolean; search?: string }) {
    const query = new URLSearchParams();
    if (params?.activo !== undefined) query.append('activo', String(params.activo));
    if (params?.search) query.append('search', params.search);
    const res = await fetch(`${API_URL}/sectores?${query.toString()}`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al obtener sectores');
    return res.json();
  },

  async createSector(data: { nombre: string; hectareas?: number | null; activo?: boolean }) {
    const res = await fetch(`${API_URL}/sectores`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al crear sector');
    return res.json();
  },

  async updateSector(id: string, data: { nombre?: string; hectareas?: number | null; activo?: boolean }) {
    const res = await fetch(`${API_URL}/sectores/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al actualizar sector');
    return res.json();
  },

  async deleteSector(id: string) {
    const res = await fetch(`${API_URL}/sectores/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Error al eliminar sector');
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
};
