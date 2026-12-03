# 🌾 Proyecto Integrador 2 - Planificación y Reparto de Tareas

El sistema actualmente cuenta con la Base de Datos (Supabase) configurada a nivel profesional (Multi-Tenant) y el núcleo de seguridad y autenticación JWT listo en el backend. 

Sin embargo, **el sistema aún no está completo**. Faltan desarrollar las lógicas de negocio, las APIs y las pantallas del Frontend para los 3 perfiles de usuario de nuestro sistema.

Para avanzar eficientemente y en paralelo, el trabajo se ha dividido en 3 grandes módulos "Full-Stack". Cada integrante será dueño de un Rol.

---

## 👨‍💻 1. Módulo SUPERADMIN (Leo Saba)
**Objetivo:** Desarrollar el panel maestro (SaaS) donde se gestionan y se dan de alta a las empresas agrícolas que usarán el software.

### Tareas de Backend
- [ ] Crear CRUD completo de `Empresa` (Endpoints `GET`, `POST`, `PUT`, `DELETE` en `/api/empresas`).
- [ ] Crear endpoint para registrar al usuario principal (Rol: `ADMINISTRADOR`) de una empresa recién creada.
- [ ] Asegurar estas rutas en Express para que solo acepte tokens cuyo `req.user.rol === 'SUPERADMIN'`.

### Tareas de Frontend
- [ ] Diseñar y crear la ruta `/superadmin` (Dashboard global).
- [ ] Construir una tabla dinámica usando React y TailwindCSS que liste todas las empresas registradas.
- [ ] Crear un formulario (Modal) para registrar nuevas Empresas (pidiendo RUC, Razón Social, etc.) y su primer Administrador.

---

## 👨‍💻 2. Módulo ADMINISTRADOR (Gabriel)
**Objetivo:** Construir el panel administrativo web propio de la Empresa Agrícola, donde el dueño o gerente gestiona a su personal y monitorea la cosecha.

### Tareas de Backend
- [ ] Crear endpoints CRUD para `Sector` (`/api/sectores`).
- [ ] Crear endpoints CRUD para `Cuadrilla` y asignarles un usuario `CAPATAZ` (`/api/cuadrillas`).
- [ ] Crear endpoints CRUD para `Jornalero` (`/api/jornaleros`), asegurando que se guarde correctamente el código **NFC UID** físico de su tarjeta.
- [ ] *Regla de Oro:* Todos tus queries de Prisma (`findMany`, `create`) deben obligatoriamente filtrar por el `req.user.empresaId` del Administrador que hace la petición.

### Tareas de Frontend
- [ ] Construir la interfaz de escritorio `/admin` con un menú lateral (Sidebar: Dashboard, Sectores, Cuadrillas, Jornaleros).
- [ ] Crear formularios para dar de alta trabajadores y campos de cultivo.
- [ ] **Tablero Gerencial:** Consumir los registros de cosecha para graficar (con *Recharts* o *Chart.js*) cuántas jabas de uva se produjeron por día, por sector y por cuadrilla.

---

## 👨‍💻 3. Módulo CAPATAZ / Móvil Offline (Wilmer)
**Objetivo:** Finalizar la aplicación móvil (PWA) que usarán los capataces en medio del campo sin conexión a internet.

### Tareas de Backend
- [ ] Crear endpoint `GET /api/sync/download` para que la app del Capataz descargue la lista actualizada de los `Jornaleros` de su cuadrilla y los `Sectores` antes de ir al campo.
- [ ] Ayudar a probar y perfeccionar el endpoint de subida que ya existe (`POST /api/cosecha/sync`).

### Tareas de Frontend (App Móvil Offline)
- [ ] Configurar `vite-plugin-pwa` para que el Frontend de React pueda instalarse en celulares (Android/iOS) como app nativa y funcione sin WiFi.
- [ ] Al hacer Login, guardar el catálogo de jornaleros en `localforage` (IndexDB).
- [ ] **Modificar el Lector NFC:** Conectar `NfcReader.tsx` para que al escanear una pulsera, busque velozmente en `localforage` a quién le pertenece ese `NFC UID` y le sume `+1 Jaba`.
- [ ] Guardar las cosechas hechas sin internet en memoria.
- [ ] Crear el "Botón Mágico" de sincronización que detecte internet, envíe los datos a la nube (`/api/cosecha/sync`) y vacíe la memoria caché.

---

## 🔗 Hitos Finales de Integración (Todo el Equipo)
- [ ] Implementar `react-router-dom` en el Frontend para unificar las pantallas de Leo, Gabriel y Wilmer en una sola aplicación con redirección según el rol que inició sesión.
- [ ] Subir (Deploy) el repositorio completo a GitHub.
- [ ] Configurar Vercel para subir el Backend y conectarlo a Supabase.
- [ ] Configurar Vercel para subir el Frontend (apuntando la API de VITE a la URL del backend recién subido).
- [ ] Simulación final: Leo crea empresa -> Gabriel agrega capataz y jornalero -> Wilmer entra como capataz al móvil, escanea offline y sincroniza -> Gabriel ve la gráfica generada en su panel.

---

## 🗄️ Backup Automático de Base de Datos (Neon PostgreSQL)

El workflow [`.github/workflows/db-backup.yml`](.github/workflows/db-backup.yml) genera automáticamente un respaldo lógico comprimido (`.sql.gz`) de la base de datos Neon cada **12 horas** (`00:00` y `12:00` hora Perú, UTC-5), verifica su integridad con `gzip -t` y lo publica como Artifact descargable con retención de **30 días**. También puede lanzarse manualmente desde la pestaña **Actions** (`workflow_dispatch`).

### 1. Configurar el secret `NEON_DIRECT_URL` en GitHub
1. En el repositorio de GitHub, ve a **Settings → Secrets and variables → Actions**.
2. Haz clic en **New repository secret**.
3. Nombre: `NEON_DIRECT_URL`
4. Valor: la cadena de conexión **directa** (*Direct connection / non-pooled*, sin `-pooler`) de tu base de datos en Neon (incluyendo `?sslmode=require`).

### 2. Restaurar un backup `.sql.gz`
Descarga el Artifact desde la ejecución deseada en **Actions → Backup Automático BD Neon**, descomprime el `.zip` para obtener el archivo `.sql.gz` y ejecuta:

```bash
export NEON_DIRECT_URL="postgresql://usuario:password@host-directo.neon.tech/neondb?sslmode=require"
gunzip -c agromonitor-neon-YYYYMMDD-HHMMSS.sql.gz | psql "$NEON_DIRECT_URL"
```

> **Nota:** Antes de restaurar, puedes validar el archivo localmente con `gzip -t archivo.sql.gz` y contrastar su checksum `sha256sum archivo.sql.gz` con el resumen publicado en la ejecución del workflow.

