> **Fuente usada:** `<IDEA>` y `<NOTAS_ADICIONALES>` del prompt llegaron como plantilla vacía; este contexto consolida la idea validada en `ideas/canchas-sinteticas-reservas/analisis.md`, `ideas/canchas-sinteticas-reservas/matriz-portales-y-actores.xlsx` (v2), decisiones previas del usuario (`TypeScript + PostgreSQL`, prototipo en `E:\ProyectoSinteticas`) y el código actual en `web/` y `gestion/`.

# 1. Visión
**CanchaViva** es un SaaS B2B modular para complejos deportivos privados en Colombia (2 a 6 canchas: fútbol 5/7/8/11, pádel, tenis, vóley). Resuelve dobles reservas, desorden por WhatsApp, inasistencias sin abono y fugas de caja mediante dos portales separados: reservas visuales 2D/3D para jugadores y gestión operativa/gerencial con segregación estricta de roles (`Empleado`, `Administrador`, `Superadmin`). Criterio de éxito Fase 1 (F1): complejos piloto vendiendo turnos con Wompi y cierre de caja real.

# 2. Estado actual del prototipo
- **Implementado y funcional (en memoria/archivo JSON):**
  - Portal público `web/` (`:3000`): selector de sedes (`web/src/components/stadium/VenueSelectorModal.tsx`), plano 2D (`CourtMap2D.tsx`), Estadio 3D WebGL (`StadiumScene3D.tsx`) bloqueado si `plan === "basico_2d"` (`VariantHybridFinal.tsx`), sectores modulares S1/S2/S3 (`stadium-store.tsx`), códigos `CV-XXXXXX` (`web/src/lib/utils.ts`), flujo checkout Wompi simulado, `Mis reservas` con OTP demo `482910` (`MyBookingsModal.tsx`) y aplicación de saldo a favor.
  - Software independiente `gestion/` (`:3001`): login por roles con cambio obligatorio de clave temporal (`gestion/src/app/login/page.tsx`), Portal Empleado (`EmployeeWorkspace.tsx`, `BookingActionDrawer.tsx`) con sede fija, apertura/cierre de caja, cobros con referencia (`RN-09`), `no_show`, cancelación según política (`RN-04`/`RN-05`), lote por lluvia + `wa.me` y solicitudes de devolución; Portal Administrador (`AdminWorkspace.tsx`) en solo lectura operativa + turno de contingencia (`ADM-17`), ingresos multi-sede, ranking de canchas/horas, auditoría, devoluciones, mantenimientos (`ADM-13`) y equipo; Portal Superadmin (`PlatformWorkspace.tsx` en `/plataforma`) para clientes, planes `2D/Pro 3D`, soporte auditado y reset exclusivo de demos.
  - Sincronización bidireccional HTTP polling (`2500ms`) entre `web/` y `gestion/src/app/api/sync/route.ts` sobre `gestion/.prototype-state.json`.
- **Parcial / experimental:**
  - Auth, OTP (`482910` fijo), webhooks Wompi (botón simulado en `BookingActionDrawer.tsx`), `auditLog` en JSON, exportación CSV y métricas `7d`/`30d` escaladas por factor determinista (`computeAnalyticsForVenues` en `gestion/src/lib/domain.ts`) en vez de históricos reales en BD.
  - Fallback 3D verifica WebGL (`VariantHybridFinal.tsx`), pero no mide FPS/gama baja (`RNF-03`).
- **No existe todavía:**
  - Base de datos PostgreSQL + esquema multi-tenant con Row-Level Security (RLS).
  - Backend autenticado (cookies/JWT, hash de contraseñas, 2FA, control 403 en servidor).
  - Pasarela Wompi real con webhooks firmados HMAC e idempotencia (`RN-11`).
  - Proveedor real de SMS/OTP y WhatsApp Business API (F2), reservas fijas semanales (`EMP-21`, F1b), marcador IoT/cámaras (F3) y suite de pruebas automatizadas (`0` tests en `web/src` y `gestion/src`).
- **Diferencias entre prototipo e idea/v2:**
  - `web/next.config.ts` usa `output: "export"` estático (incompatible con rutas API/SSR en la misma app si no se separa backend o se pasa a servidor Node).
  - `gestion/src/app/api/sync/route.ts` tiene `Access-Control-Allow-Origin: *` y no valida sesión ni rol en servidor (`RNF-06`, `RNF-15`).
  - `web/src/components/stadium/{AdminWorkspace.tsx,AdminReportsPanel.tsx}` y `web/src/components/variants/{Variant2DTactical.tsx,Variant3DStadium.tsx}` conservan vistas antiguas de prototipo (`web/src/app/prototypes/estadio/page.tsx`).

# 3. Arquitectura y stack
- **Stack actual:** Next.js `16.4.6` (Turbopack), React `19.3.0`, TypeScript `strict: true`, Tailwind CSS v4, `lucide-react`, Three.js `0.187.0` + `@react-three/fiber` `9.8.2` + `@react-three/drei` `10.7.9` + GSAP `3.15.1` (solo `web/`). Caché npm en `E:\npm-cache` (`web/.npmrc`, `gestion/.npmrc`). **Sin ORM ni driver PostgreSQL instalados aún.**
- **Estructura clave:**
  - `web/src/`: `data/mock-complex.ts` (sedes/canchas/horarios), `context/stadium-store.tsx` (estado jugador + sync HTTP a `:3001/api/sync`), `components/stadium/*` (2D/3D, `BookingSheet.tsx`, `MyBookingsModal.tsx`).
  - `gestion/src/`: `data/seed.ts` (tipos y semilla v2), `lib/domain.ts` (precios, intersección sectores S1–S3, analítica), `lib/shared-file-store.ts` (reductor atómico `applySyncAction` sobre `.prototype-state.json`), `context/gestion-store.tsx` (sesión `localStorage` + polling `/api/sync`), `components/{EmployeeWorkspace,AdminWorkspace,PlatformWorkspace,BookingActionDrawer,PortalShell,CourtGridMap2D,StadiumPreview3D}.tsx`.
- **Flujo principal:** Jugador en `:3000` consulta disponibilidad (envía `record_inquiry` a `:3001`), reserva/paga o autogestiona por OTP → `postGestionSync` actualiza `.prototype-state.json` → `:3001` y `:3000` reflejan cambios vía polling cada `2.5s`.
- **Convenciones detectadas:** Español en UI/comentarios; `font-mono-num` para cifras COP sin decimales; componentes cliente (`"use client"`) con React Compiler activo (memoización estricta); validación ESLint zero-warnings.

# 4. Decisiones tomadas
| Decisión | Motivo | ¿Reversible? |
|---|---|---|
| Stack de producción: **TypeScript + PostgreSQL** | Elegido por el usuario frente a Laravel/MySQL | Sí (antes de código F1) |
| Dos apps separadas (`web/` `:3000` y `gestion/` `:3001`) | Aislar portal público de operación y gerencia | Sí |
| Roles: Jugador, Empleado, Admin, Superadmin | Segregación de caja (`v2`): Admin no opera mostrador salvo `ADM-17` | Sí |
| Cambio de plan `2D / Pro 3D` exclusivo de Superadmin | Evitar auto-activación sin pago SaaS | Sí |
| Prototipo v2 sobre `.prototype-state.json` sin BD | Validar flujos con complejo piloto antes de infraestructura | Sí (reemplazo obligatorio en F1 real) |
| `.npmrc` con `cache=E:\npm-cache` y repo en `E:\ProyectoSinteticas` | Disco `C:` tenía espacio crítico (`0,03 GB` antes de migrar) | Sí |

# 5. Deuda técnica y riesgos
1. **[CRÍTICO] Sin autenticación/autorización real ni aislamiento multi-tenant:** `/api/sync` tiene CORS `*`, contraseñas en texto plano en `gestion/src/data/seed.ts` y sesión en `localStorage`; cualquiera puede enviar un `POST` arbitrario.
2. **[CRÍTICO] Concurrencia y doble reserva (`RNF-04`):** `isCourtRangeAvailable` corre en memoria sin bloqueos de fila ni constraints SQL de intersección de sectores; en producción dos usuarios simultáneos podrían chocar.
3. **[ALTO] Wompi y holds simulados en cliente:** `ActiveHold` (`10 min`) vive solo en `stadium-store.tsx` (navegador) y no hay webhooks HMAC ni conciliación idempotente (`RN-11`).
4. **[ALTO] Cero pruebas automatizadas:** Sin tests unitarios para matriz de sectores, caja (`RN-12`) ni reglas `RN-04/RN-05`, y la verificación E2E en Chromium quedó pendiente.
5. **[MEDIO] Auditoría truncable y métricas simuladas:** `auditLog` vive en JSON editable en disco; reportes `7d/30d` en `domain.ts` multiplican el día base por factores fijos (`5.8` y `22.5`).
6. **[MEDIO] Rendimiento HDD y peso 3D:** `E:` reporta sistema de archivos lento en Next dev; modelos `.glb` en `public/models` no están auditados bajo techo `< 5 MB` con Draco (`RNF-03`) `[NO VERIFICADO]`.

# 6. Plan para la fase de desarrollo
- **Objetivo de la fase (F1 · MVP vendible):** Migrar el prototipo v2 de `web/` y `gestion/` a un backend real en **TypeScript + PostgreSQL** multi-tenant, con Wompi productivo, OTP real, auditoría inmutable y tests de regresión críticos.
- **Hitos ordenados:**
  1. **Esquema PostgreSQL + RLS + Seed migrado:** tablas `clients`, `venues`, `courts`, `staff_users`, `reservations` (con restricción transaccional por sectores), `reservation_holds`, `player_credits`, `refund_requests`, `cash_shifts`, `scheduled_maintenances`, `audit_log` (append-only sin UPDATE/DELETE). *Terminado:* migraciones limpias + pruebas de aislamiento entre tenants (`RNF-05`).
  2. **Auth real y API autorizada (`gestion/` y `web/`):** sesiones HTTP-only, hash `argon2/bcrypt`, cambio clave temporal, 2FA Admin/Superadmin, endpoints por rol con `403` real y CORS restringido. *Terminado:* pruebas de permisos `EMP-20` / `ADM-07` / `SUP-01`.
  3. **Motor de reservas + Webhooks Wompi + Tiempo real:** holds en servidor (`RN-01`), webhook firmado idempotente (`RN-11`), envío SSE/WebSocket `< 2.5s` y `Mis reservas` con OTP SMS real. *Terminado:* test de concurrencia sin doble reserva.
  4. **Operación de caja, devoluciones y Plataforma SaaS:** apertura/arqueo inmutable, lotes `wa.me`, devoluciones `EMP-16/ADM-14`, `/plataforma` completa. *Terminado:* suite de tests unitarios de reglas `RN-01..RN-25` + E2E Playwright en móvil/escritorio.
- **Primer paso concreto recomendado:** Elegir proveedor PostgreSQL + estrategia de API/ORM (Prisma o Drizzle + Next.js Route Handlers en `gestion/` o API compartida) tras cerrar las Preguntas Abiertas (`D-01`..`D-09`), y quitar `output: "export"` de `web/next.config.ts` si usará SSR/cookies.
- **Fuera de alcance por ahora:** F1b (`EMP-21` reservas fijas/torneos), F2 (WhatsApp Business API + IA + lista de espera `RES-14`), F3 (marcadores RF/cámaras PoE), facturación electrónica DIAN (`D-11`).

# 7. Preguntas abiertas
1. Confirmar las decisiones marcadas `"Asumida · confirmar"` en el Excel v2: **modelo marketplace multi-cliente (`D-01`)**, **turno de contingencia del dueño (`D-02` / `ADM-17`)**, **reglas de dinero `RN-04`..`RN-08`** (`30%` abono, `24h` cancelación, `15 min` no-show, `30 días` saldo a favor, alerta caja `> $10.000 COP`) y **OTP para jugador (`D-07`)**.
2. Confirmar con el complejo piloto la matriz de sectores (`D-09`: si F7 y F8 comparten 2 sectores `S1+S2`/`S2+S3` y medidas reales).
3. Definir infraestructura de desarrollo/producción: **PostgreSQL gestionado (ej. Supabase/Neon/RDS) vs local**, ORM (**Prisma vs Drizzle**), y proveedor concreto de **SMS OTP** (costos en Colombia `[NO VERIFICADO]`).
4. Definir si `web/` y `gestion/` compartirán **una sola base/API en `gestion/`** o un paquete/backend separado en el monorepo, y qué pasa con las vistas heredadas en `web/src/app/prototypes/estadio` y `web/src/components/variants/Variant{2D,3D}*.tsx`.

# 8. Instrucciones para el siguiente agente
- **Leer primero:** `AGENTS.md`, `CONTEXT.md`, `ideas/canchas-sinteticas-reservas/analisis.md`, `gestion/src/data/seed.ts`, `gestion/src/lib/domain.ts`, `gestion/src/lib/shared-file-store.ts`, `web/src/context/stadium-store.tsx`. *(El detalle completo de v2 está en `ideas/canchas-sinteticas-reservas/matriz-portales-y-actores.xlsx`).*
- **Qué no tocar sin confirmar:** coordenadas 2D/3D de sedes y modelos `.glb` en `web/public/models/` y `gestion/public/models/`; regla global en `E:\` (usar `E:\npm-cache`, no mover el proyecto de vuelta a `C:` ni limpiar caché global en `C:`).
- **Cómo ejecutar:**
  - `cd E:\ProyectoSinteticas\web && npm run dev` (`:3000`; `npm run start` para build compilado)
  - `cd E:\ProyectoSinteticas\gestion && npm run dev` (`:3001`; `/login`, `/panel`, `/plataforma`)
  - Checks: `npm run lint && npm run build` en ambas carpetas; `.\.agents\skills\impeccable\scripts\impeccable.cmd detect --json <carpeta>/src`.
- **Estilo de cambios:** Seguir reglas de `impeccable` (`Operate` / `craft-floor.md`: sin eyebrows, sin emojis, sin gradient text), mantener `strict: true` en TypeScript y React Compiler clean, y nunca asumir reglas financieras sin revisar `RN-01..RN-25`.
