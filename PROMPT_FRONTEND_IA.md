# Contexto del Sistema: Trazabilidad Agrícola con NFC (Arquitectura Multi-Tenant y Offline-First)

**Instrucción para la IA que programará el Frontend:**
Actúa como un desarrollador Frontend Senior experto en React, Vite, TailwindCSS, Progressive Web Apps (PWA) y Arquitecturas Offline-First. Tu objetivo es crear la estructura de rutas, componentes y la UI completa para un sistema de Trazabilidad de Cosecha usando tecnología NFC. 

A continuación tienes todo el contexto del backend y las reglas de negocio que debes respetar.

---

## 1. Stack Tecnológico Exigido
*   **Framework:** React 19 + Vite (TypeScript). El proyecto debe ser empaquetado como una **Web para Laptops/Desktop** (uso de administradores) y también convertido a una posible **APK / PWA** nativa para teléfonos móviles (uso de capataces en campo).
*   **Estilos:** TailwindCSS (diseño responsive estricto: paneles expansivos en web, vistas de un solo toque en móvil).
*   **Iconos:** `lucide-react`.
*   **Almacenamiento Offline:** `localforage` (IndexDB) para manejar grandes cantidades de registros en el celular sin internet.
*   **Enrutamiento:** `react-router-dom` v6+ (Rutas protegidas basadas en Roles y Autenticación JWT).

## 2. Lógica del Negocio (Roles de Usuario)
El sistema es **Multi-Tenant** (SaaS). Muchas empresas agrícolas usarán este mismo sistema, pero ninguna debe ver los datos de otra.

Existen 3 roles estrictos de usuarios:
1.  **SUPERADMIN:**
    *   Dueño del software.
    *   **Pantallas requeridas:** Un Dashboard (web desktop) donde ve una lista de todas las `Empresas` clientes registradas. Tiene formularios para dar de alta a una nueva Empresa y asignarle su primer usuario "Administrador".
2.  **ADMINISTRADOR:**
    *   Dueño o gerente de una finca agrícola específica.
    *   **Pantallas requeridas:** Panel web (Sidebar) con opciones:
        *   *Dashboard:* Gráficas (Recharts) que muestran cuántas jabas (cajas) de uva/fruta se recolectaron hoy por sector y por cuadrilla.
        *   *Gestión:* CRUDs para Sectores, Cuadrillas y Jornaleros.
        *   *Hardware:* Interfaz para registrar a un nuevo jornalero y enlazar físicamente el UID de su pulsera/tarjeta NFC (`nfcUid`).
3.  **CAPATAZ (App Móvil / PWA):**
    *   El trabajador en el campo que **NO TIENE INTERNET**. Usa la app en su celular Android/iOS.
    *   **Pantallas requeridas:**
        *   *Inicio de Cosecha:* Selecciona el Sector y la Cuadrilla en la que va a trabajar hoy.
        *   *Escáner NFC:* Una gran pantalla optimizada para el sol. Al acercar una pulsera al celular, la app lee el `nfcUid`, busca en `localforage` (caché) a qué jornalero pertenece y suma `+1 Jaba` en la memoria local, haciendo un sonido o vibración de éxito.
        *   *Sincronización:* Una pantalla que muestra cuántos registros hay pendientes en memoria. Cuando el capataz llega a una zona con WiFi, presiona "Sincronizar" y envía un Payload en JSON (lote masivo) a la API del backend.

## 3. Funcionamiento Técnico Offline (Muy Importante)
El módulo del Capataz debe ser estrictamente **Offline-First**. 
El flujo es:
1.  Con internet, el capataz inicia sesión.
2.  El frontend hace un `GET` a la API y guarda todo el "Catálogo" (Lista de Sectores, Cuadrillas y Jornaleros con sus UIDs NFC) en `localforage`.
3.  El capataz va al campo. Se va la señal.
4.  Cada vez que escanea el NFC, se crea un objeto `RegistroCosecha` con `id` (UUID local), `empresaId`, `jornaleroId`, `capatazId`, `sectorId` y la hora exacta. Esto se guarda en un array en `localforage`.
5.  Al volver al WiFi, un botón hace `POST /api/cosecha/sync` enviando el array completo.

## 4. Requerimiento de Diseño Visual y Plataforma
*   Debe sentirse como una aplicación **Enterprise moderna**.
*   **Para Laptop/Desktop (SuperAdmin y Admin):** Interfaz tipo Dashboard Web (Sidebar izquierdo, barra superior amplia, tablas con filtros avanzados y gráficas legibles en monitores grandes).
*   **Para Teléfonos / APK (Capataz):** El módulo debe comportarse y verse como una App Móvil Nativa (botones muy grandes legibles a plena luz del sol, diseño vertical, modo oscuro opcional, feedback visual gigante de "Correcto" o "Error" al leer un NFC).

## Primera Tarea que debes hacer:
Basado en este contexto, genera toda la estructura de carpetas sugerida para `src/` y proporcioname el código completo de configuración de `react-router-dom` con los "Protected Routes" (Guardias) para separar visualmente las pantallas de SUPERADMIN, ADMINISTRADOR y CAPATAZ.
