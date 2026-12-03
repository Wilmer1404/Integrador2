import http from 'k6/http';
import { sleep, check } from 'k6';

// Configuración de la prueba de carga
export const options = {
  stages: [
    { duration: '15s', target: 100 }, // Sube hasta 100 usuarios virtuales concurrentes
    { duration: '1m', target: 100 },  //   Bombardeo constante de 100 usuarios por 1 minuto
    { duration: '15s', target: 0 },   // Disminuye a 0 suavemente
  ],
};

const BASE_URL = 'https://agromonitor-backend-i07f.onrender.com/api';

export default function () {
  // 1. Prueba de carga al endpoint de Login (Público)
  const loginPayload = JSON.stringify({
    identificador: 'test_capataz',
    password: 'password123',
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  const res = http.post(`${BASE_URL}/auth/login`, loginPayload, params);

  // Verificamos si responde correctamente (200 OK, o 401/404 si el usuario de prueba no existe)
  // Lo importante para la prueba de estrés es que el servidor no caiga y responda rápido (no dé 5xx)
  check(res, {
    'respondió rápido': (r) => r.timings.duration < 2000, // Debe responder en menos de 2s
    'no es error del servidor (5xx)': (r) => r.status < 500,
  });

  sleep(1); // Simula el tiempo que tarda un usuario antes de hacer otra petición
}
