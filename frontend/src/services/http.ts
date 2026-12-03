function normalizeApiBase(raw: string): string {
  const cleaned = raw.trim().replace(/\/+$/, '');
  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
}

export const API_URL = normalizeApiBase(
  import.meta.env.VITE_API_URL || 'http://localhost:3000/api'
);

const rawFallback = (import.meta.env.VITE_API_FALLBACK_URL || '').trim();
export const FALLBACK_API_URL = rawFallback ? normalizeApiBase(rawFallback) : null;

const FAILOVER_STATUSES = new Set([502, 503, 504]);

/**
 * Ejecuta peticiones HTTP hacia la API principal y realiza failover automático
 * a la nube secundaria (ej. Vercel) si la principal falla por red o error 502/503/504.
 */
export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  try {
    const primaryRes = await fetch(`${API_URL}${path}`, init);
    if (!FALLBACK_API_URL || !FAILOVER_STATUSES.has(primaryRes.status)) {
      return primaryRes;
    }
  } catch (err) {
    if (!FALLBACK_API_URL) throw err;
  }

  return fetch(`${FALLBACK_API_URL}${path}`, init);
}
