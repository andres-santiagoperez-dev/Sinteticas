# Requerimientos: Software de reservas 2D/3D (Fase 1), IA (Fase 2) y marcador (Fase 3)

| Campo | Valor |
|---|---|
| Idea | canchas-sinteticas-reservas |
| Fecha | 2026-11-29 |
| Versión | 0.2 |
| Estado | revisado |

## 1. Alcance y objetivos

**Problema:** Los complejos privados de canchas sintéticas (2 a 6 canchas) en Colombia pierden ingresos por inasistencias sin seña previa, errores de doble reserva en cuadernos o Excel y congestión diaria atendiendo manualmente mensajes de WhatsApp, sin ofrecer una interfaz visual espacial atractiva para reservar.

**Resultado esperado:** Entregar la **Fase 1** del aplicativo web construible y vendible: una plataforma multi-sede (*multi-tenant*) donde cada complejo configura su mapa visual **2D/2.5D** por tipo de cancha, publica un enlace web de reservas para celular (sin obligar al jugador a descargar app), cobra señas en línea con Wompi (Nequi, PSE, tarjetas) y controla su agenda y caja diaria básica.

**Métricas de éxito (primeros 60 días de operación en piloto):**
- Tiempo de reserva completa del jugador (desde abrir el link hasta iniciar pago Wompi): `≤ 90 segundos` en pruebas controladas.
- Dobles reservas por conflicto de horario simultáneo: `0 %` (cero solapamientos confirmados).
- Reducción de mensajes manuales de coordinación en recepción en complejos piloto: `≥ 40 %` frente a línea base previa.
- Al menos `3` complejos operando semanalmente con pagos reales o reservas confirmadas en Fase 1 antes de iniciar desarrollo de Fase 2.

| Dentro del alcance (Fase 1 — MVP construible) | Fuera del alcance por ahora (Fases 2 y 3 / Postergado) |
|---|---|
| Panel administrativo por complejo (configuración de sedes, canchas multi-deporte y franjas tarifarias) | **Fase 2:** Asistente IA 24/7 en WhatsApp, rescate automático de cancelaciones y copiloto de promociones IA |
| Constructor visual y vista pública de mapa interactivo **2D/2.5D** del complejo (+ vista 3D/360° opcional por ficha) | **Fase 3:** Marcador automático en vivo con hardware físico (botonera RF, LED P10, cámaras IP PoE y visión IA) |
| Reserva web móvil sin descarga de app ni registro obligatorio pesado para el jugador | Modelado 3D pesado en tiempo real personalizado por cada sede |
| Pago de señas/saldo online vía **Wompi** (Nequi, PSE, tarjeta) + registro manual de efectivo/transferencias en sede | App móvil nativa publicada en App Store / Google Play |
| Cierre básico de caja diaria **exclusivo de ingresos por reservas** (señas + saldos) + bloqueos de mantenimiento/torneo | Ventas en el local (bebidas, comida, tienda/cafetería), facturación electrónica DIAN automática y marketplace B2C multi-ciudad |

## 2. Actores y roles

| Actor | Descripción | Qué necesita hacer |
|---|---|---|
| **Jugador / Capitán** | Usuario final que organiza el partido y reserva desde su celular | Consultar disponibilidad visualmente en el mapa 2D/2.5D, elegir cancha y horario, pagar seña con Wompi y recibir/compartir comprobante por WhatsApp |
| **Recepcionista / Operador** | Encargado de turno en la sede del complejo | Ver agenda visual del día, registrar reservas recibidas por chat o en persona, cobrar saldos pendientes al llegar el equipo y revisar caja del turno |
| **Dueño / Administrador** | Propietario o gerente del complejo deportivo | Configurar sedes, canchas, plano 2D/2.5D, tarifas por horario, políticas de seña, bloqueos y consultar ingresos totales |
| **Administrador de Plataforma (SaaS)** | Operador técnico del producto (tú) | Dar de alta nuevos complejos, gestionar estado de suscripción de cada sede y monitorear fallos de webhooks o pagos |
| **Pasarela de Pagos (Wompi)** | Sistema externo de recaudo en Colombia | Procesar pagos por Nequi, PSE y tarjeta, y notificar el resultado oficial vía webhook firmado |

## 3. Requisitos funcionales

*(Alcance estricto de construcción para **Fase 1** en prioridades `Debe`, `Debería` y `Podría`; las capacidades de Fases 2 y 3 quedan registradas como `No por ahora` para trazabilidad.)*

| ID | Requisito | Prioridad (MoSCoW) | Criterio de aceptación breve |
|---|---|---|---|
| **RF-001** | Permitir al dueño registrar la configuración general del complejo (nombre, ciudad, dirección, teléfono WhatsApp y horario de operación por día) | **Debe** | El complejo queda guardado y su horario de apertura/cierre delimita las franjas visibles en el calendario público |
| **RF-002** | Permitir al administrador crear canchas asociadas al complejo indicando nombre, tipo de deporte (fútbol 5, fútbol 7, fútbol 8, pádel, tenis u otro), si es cubierta o descubierta y su estado activo | **Debe** | La nueva cancha aparece de inmediato en el editor de mapa y en la agenda administrativa |
| **RF-003** | Permitir al administrador editar o desactivar una cancha existente sin alterar ni borrar el historial de reservas ya registradas | **Debe** | Los cambios aplican a futuras consultas; las reservas pasadas conservan el nombre y monto originales |
| **RF-004** | Permitir al administrador ubicar, rotar y dimensionar gráficamente cada cancha y zonas de referencia (parqueadero, cafetería/recepción) sobre un plano interactivo 2D/2.5D | **Debe** | La posición guardada en el editor se refleja de forma idéntica en la vista pública del jugador |
| **RF-005** | Permitir al administrador configurar reglas de tarifa por hora para cada cancha según día de la semana y franja horaria (ej. tarifa valle diurna vs tarifa pico nocturna) | **Debe** | Al consultar cualquier fecha/hora, el sistema calcula automáticamente el precio exacto de la franja |
| **RF-006** | Permitir al administrador establecer el porcentaje o monto mínimo de seña requerido para confirmar reservas online del complejo | **Debe** | El checkout muestra exactamente el valor de la seña a pagar hoy y el saldo restante a pagar en sede |
| **RF-007** | Mostrar al jugador una vista pública web móvil con el mapa interactivo 2D/2.5D del complejo indicando en tiempo real qué canchas tienen cupo disponible para la fecha y hora elegida | **Debe** | Las canchas libres, ocupadas y en mantenimiento se distinguen visualmente por color y etiqueta de estado y precio |
| **RF-008** | Permitir al jugador seleccionar una cancha disponible, elegir 1 o más horas consecutivas continuas e ingresar nombre y número de WhatsApp para iniciar la reserva | **Debe** | El formulario valida teléfono colombiano válido (10 dígitos) y calcula el total a pagar antes de ir a la pasarela |
| **RF-009** | Aplicar un bloqueo temporal exclusivo (*hold*) sobre la cancha y franja elegida durante `10 minutos` mientras el jugador completa el pago en línea | **Debe** | Ningún otro usuario puede iniciar reserva sobre esa misma cancha y hora mientras el *hold* esté vigente; si vence sin pago, el horario se libera automáticamente |
| **RF-010** | Integrar el cobro en línea de señas o pagos totales mediante Wompi (Nequi, PSE y tarjeta) y confirmar la reserva únicamente tras validar la firma del webhook o consulta oficial de transacción | **Debe** | Solo las transacciones con estado `APPROVED` pasan la reserva a estado `Confirmada`; estados `DECLINED` o `ERROR` liberan el bloqueo |
| **RF-011** | Generar una página y enlace único de comprobante de reserva con código identificador, cancha, horario, valor abonado, saldo en sede y botón para abrir/compartir por WhatsApp | **Debe** | El jugador puede abrir el enlace sin iniciar sesión y verificar el estado actualizado de su reserva |
| **RF-012** | Permitir al recepcionista crear una reserva manual en el panel administrativo indicando cancha, horario, datos del cliente y estado de pago (pendiente, abono manual en efectivo/Nequi directo o pagado) | **Debe** | La franja pasa a estado ocupado en tiempo real tanto en recepción como en el mapa público |
| **RF-013** | Permitir al recepcionista registrar el cobro del saldo pendiente de una reserva confirmada indicando el método de pago recibido en sede (efectivo, transferencia directa o datáfono) | **Debe** | El saldo de la reserva pasa a `$0` y el ingreso queda sumado en el cierre de caja de la fecha del cobro |
| **RF-014** | Permitir al administrador bloquear franjas específicas de una o varias canchas por mantenimiento, clima o torneo interno | **Debe** | Las franjas bloqueadas no aparecen disponibles para reserva pública y muestran el motivo solo al panel administrativo |
| **RF-015** | Permitir al administrador o recepcionista cancelar una reserva existente registrando usuario y motivo, liberando inmediatamente la franja para que otro capitán pueda reservarla o reprogramar | **Debe** | El horario vuelve a quedar disponible en el mapa público en tiempo real y, si fue cancelación anticipada dentro de la ventana del complejo, la seña queda registrada como saldo a favor reprogramable |
| **RF-016** | Mostrar al administrador un resumen de caja diaria filtrado por fecha que incluya **únicamente** los ingresos de reservas de canchas desglosados por método de pago (Wompi, efectivo, transferencia directa, datáfono) y saldos pendientes | **Debe** | La suma de los pagos de reservas coincide exactamente con el detalle del día; no mezcla ingresos de cafetería/tienda en Fase 1 |
| **RF-017** | Permitir al administrador o al capitán (dentro del plazo permitido) reprogramar una reserva cancelada anticipadamente o activa hacia otra cancha o franja disponible manteniendo la seña pagada | **Debería** | Se libera el horario anterior para terceros, se ocupa el nuevo horario y se conserva el abono previo en el historial |
| **RF-018** | Permitir alternar la vista pública del mapa entre plano superior 2D e isométrico ligero 2.5D manteniendo exactamente el mismo estado de disponibilidad | **Debería** | El cambio entre vista 2D y 2.5D ocurre sin recargar la página ni perder la fecha seleccionada |
| **RF-019** | Permitir al administrador cargar hasta 4 fotos o un enlace de recorrido 3D/360° opcional por cada cancha para mostrarla al jugador antes de pagar | **Podría** | Al tocar el detalle de la cancha se muestran sus imágenes o vista previa sin bloquear la selección de horario |
| **RF-020** | Permitir al administrador crear reservas semanales recurrentes (clientes fijos en la misma cancha y hora por N semanas) omitiendo fechas ya ocupadas con alerta previa | **Podría** | Se generan todas las reservas libres de la serie y se listan los conflictos detectados antes de confirmar |
| **RF-021** | Enviar confirmación y recordatorio automático previo al partido mediante plantilla de WhatsApp Cloud API o correo electrónico | **Podría** | El jugador recibe mensaje con link de su reserva `2 horas` antes del partido *(diferible si no hay línea WhatsApp API verificada en piloto)* |
| **RF-022** | Automatizar atención de consultas por WhatsApp 24/7, rescate automático de cancelaciones y copiloto de promociones con IA bajo aprobación del dueño *(Fase 2)* | **No por ahora** | Diferido explícitamente a Fase 2 tras validar tracción comercial de Fase 1 |
| **RF-023** | Integrar marcador en vivo ligado a la reserva activa con recepción de eventos desde botonera RF o cámaras PoE con visión IA y clips de gol *(Fase 3)* | **No por ahora** | Diferido explícitamente a Fase 3; la estructura de reservas ya usará IDs estables para vincular partidos futuros |
| **RF-024** | Permitir al dueño configurar si la comisión de la pasarela Wompi (`2,65 % + $700 COP + IVA sobre comisión`) la asume el complejo o se traslada al jugador como cargo por servicio en el checkout | **Debería** | Si se elige traslado, el checkout desglosa claramente el cargo por servicio antes de pagar; si lo asume el complejo, el jugador paga exacto el valor de la seña |
| **RF-025** | Registrar ventas locales del complejo (área de bebidas, snacks/comida y alquiler de accesorios) integradas al cierre de caja diario *(Futura fase)* | **No por ahora** | Diferido explícitamente a fase posterior tras consolidar las reservas de Fase 1 |

*(Resumen RF: **16 Debe**, **3 Debería**, **3 Podría**, **3 No por ahora** — Total: **25 RF**).*

## 4. Requisitos no funcionales

| ID | Categoría | Requisito medible | Prioridad |
|---|---|---|---|
| **RNF-001** | Rendimiento | La vista pública del mapa 2D/2.5D y la disponibilidad del día deben cargar su primer contenido útil en `≤ 2,0 segundos` y responder consultas de disponibilidad en `≤ 800 ms` para el `95 %` de peticiones sobre red móvil 4G | **Debe** |
| **RNF-002** | Concurrencia e integridad | La creación de *holds* y confirmación de reservas debe ejecutarse mediante restricción transaccional en base de datos garantizando `0 %` de dobles reservas simultáneas ante 20+ solicitudes concurrentes al mismo horario | **Debe** |
| **RNF-003** | Disponibilidad | El servicio web de reservas y recepción de webhooks debe operar con disponibilidad mínima de `99,5 %` mensual en horario operativo deportivo (6:00 a. m. – 12:00 a. m. hora Colombia, UTC-5) | **Debe** |
| **RNF-004** | Seguridad y acceso | Panel administrativo protegido mediante autenticación por correo/contraseña o enlace mágico, aislamiento estricto por sede (*Row-Level Security* por `complejo_id`) y verificación criptográfica HMAC/SHA256 obligatoria en todo webhook de Wompi | **Debe** |
| **RNF-005** | Privacidad y Ley 1581 | Cumplir la Ley 1581 de 2012 (Colombia): consentimiento explícito de tratamiento de datos personales en el checkout, política de privacidad visible y prohibición de almacenar datos de tarjetas de crédito (delegado 100 % a Wompi) | **Debe** |
| **RNF-006** | Compatibilidad móvil | Interfaz pública responsiva funcional en pantallas desde `360 px` de ancho en Chrome Android, Safari iOS y navegadores internos de WhatsApp/Instagram sin descarga de app nativa | **Debe** |
| **RNF-007** | Usabilidad operativa | Un recepcionista nuevo debe poder registrar una reserva manual o cobrar un saldo en `≤ 30 segundos` y `≤ 4 clics` desde la pantalla principal de agenda | **Debería** |
| **RNF-008** | Escalabilidad multi-sede | La arquitectura de datos debe soportar al menos `200` complejos deportivos simultáneos y `1.200` canchas bajo el mismo despliegue sin requerir instancias dedicadas por cliente | **Debería** |

## 5. Datos e integraciones

| Dato o sistema | Origen | Quién lo ve | Retención | Notas de privacidad y control |
|---|---|---|---|---|
| **Datos del complejo y canchas** (nombre, dirección, geometría 2D/2.5D, tarifas) | Panel del Dueño | Público (lectura disponibilidad/precio) y Dueño/Admin (edición) | Mientras la cuenta esté activa + 90 días tras baja | Sin datos personales sensibles |
| **Datos del jugador que reserva** (nombre, celular WhatsApp, correo opcional) | Checkout público web o registro manual en recepción | Recepcionista y Dueño de ese complejo; jugador vía link propio | `24 meses` desde última reserva (o eliminación por solicitud) | Autorización explícita Ley 1581 de 2012; aislado por `complejo_id` |
| **Registro de reservas y caja** (fecha, hora, monto total, abono, método, saldo, auditoría cancelación) | Checkout web, webhook Wompi y panel recepción | Dueño y Recepcionista del complejo; Plataforma SaaS (métricas agregadas) | `5 años` (trazabilidad contable/operativa básica del complejo) | Logs inmutables de cambios de estado y anulaciones |
| **Pasarela de pagos Wompi** | API / Checkout Wompi Colombia (`wompi.co`) | Jugador (pasarela) y complejo (referencia/estado de transacción) | Referencia transaccional permanente junto a la reserva | No se guardan números de tarjeta ni CVV; verificación de firma en webhook |
| **Compartición por WhatsApp** | Enlace `wa.me` / API nativa del navegador en Fase 1 (WhatsApp Cloud API opcional en Podría / Fase 2) | Jugador y Recepcionista | No almacena historial de chats en Fase 1 | Evita dependencia bloqueante de aprobación Meta Business para lanzar Fase 1 |

## 6. Requisitos de hardware (diferidos a Fase 3)

**Fase 1 y Fase 2 requieren `0` hardware en cancha.** Los requisitos siguientes aplican únicamente cuando se habilite la **Fase 3** (documentados aquí para compatibilidad futura de IDs y eventos):

| ID | Variable a medir | Precisión requerida | Conectividad | Alimentación | Entorno |
|---|---|---|---|---|---|
| **RH-001** | Pulso manual de gol en banca/árbitro *(Escalón 3A, Fase 3)* | 100 % evento discreto con *debounce* ≥ 3 s | RF 433 MHz hacia receptor ESP32 + Wi-Fi 2,4 GHz hacia backend | Emisor batería moneda/AA; receptor 5 V DC red AC | Exterior/bolsillo IP54–IP65 |
| **RH-002** | Cruce de balón en plano de gol vía visión por computador *(Escalón 3B, Fase 3)* | ≥ 95 % detección real, < 2 % falsos positivos frente a arquero | Ethernet PoE (802.3af) a switch/Mini PC local + fibra a nube | PoE 48 V / red AC 110 V con respaldo básico | Cámaras en altura 4–6 m exterior IP67 |
| **RH-003** | Visualización de marcador en vivo en cancha *(Fase 3)* | Refresco < 500 ms desde confirmación en backend | Wi-Fi 2,4 GHz / LAN local vía WebSockets | Red AC 110 V (TV existente o fuente 5 V LED P10) | Exterior IP65 (si tablero LED) |

## 7. Historias de usuario

*(Basadas en formato persona, acción, beneficio de `deliver-user-stories` para el MVP de **Fase 1**.)*

| ID | Como... | Quiero... | Para... | Prioridad |
|---|---|---|---|---|
| **HU-001** | Dueño de complejo deportivo | Dibujar en un plano 2D/2.5D las canchas reales de mi sede indicando deporte, si son techadas y sus tarifas por horario | Mostrar mi complejo de forma visual y evitar explicar precios y ubicación de cada cancha por chat | **Debe** |
| **HU-002** | Jugador o capitán de equipo | Ver el mapa interactivo de las canchas desde el navegador de mi celular sin descargar ninguna app | Elegir de un vistazo la cancha disponible que más me gusta por ubicación, tamaño y tarifa | **Debe** |
| **HU-003** | Jugador o capitán de equipo | Pagar en línea la seña de mi turno mediante Wompi (Nequi, PSE o tarjeta) mientras la franja queda reservada temporalmente | Asegurar mi partido al instante sin riesgo de que alguien más me gane la hora ni tener que esperar confirmación manual | **Debe** |
| **HU-004** | Jugador o capitán de equipo | Recibir un enlace de comprobante compartible por WhatsApp con cancha, fecha, horario y saldo pendiente | Compartir la reserva en el grupo de mi equipo y presentar el respaldo al llegar al complejo | **Debe** |
| **HU-005** | Recepcionista del complejo | Registrar manualmente reservas que llegan en persona o por chat y cobrar el saldo restante cuando llega el equipo | Mantener un solo calendario unificado sin dobles reservas y cuadrar mi turno | **Debe** |
| **HU-006** | Dueño o administrador | Bloquear horarios específicos por mantenimiento o torneo y cancelar reservas dejando registro del motivo | Evitar que los jugadores reserven canchas no disponibles y controlar anulaciones del personal | **Debe** |
| **HU-007** | Dueño del complejo | Consultar un cierre diario de caja separado por Wompi, efectivo, transferencia directa y datáfono | Saber exactamente cuánto ingresó cada día y qué reservas tienen saldo pendiente por cobrar | **Debe** |
| **HU-008** | Recepcionista del complejo | Reprogramar una reserva existente a otra hora o cancha libre manteniendo la seña pagada | Atender cambios solicitados por clientes frecuentes sin perder el control del abono | **Debería** |
| **HU-009** | Jugador o capitán de equipo | Alternar entre vista superior 2D y vista isométrica 2.5D y ver fotos/vista 360° opcionales de la cancha | Conocer cómo se ve realmente la cancha antes de confirmar el pago | **Podría** |

## 8. Criterios de aceptación (Dado, Cuando, Entonces)

*(Escenarios verificables para todas las historias de prioridad **Debe**, siguiendo `deliver-acceptance-criteria`.)*

### HU-001 — Configuración del plano 2D/2.5D y tarifas del complejo
- **Camino feliz:** **Dado** que el dueño ha creado su complejo con horario de 6:00 a. m. a 11:00 p. m., **cuando** agrega la "Cancha 1 (Fútbol 5, techada)", la posiciona en el editor 2D/2.5D y define tarifa de `$90.000 COP` (6 a. m.–5 p. m.) y `$120.000 COP` (5 p. m.–11 p. m.), **entonces** la vista pública muestra esa cancha en esa posición con la tarifa correspondiente según la hora consultada.
- **Caso borde / error:** **Dado** que el dueño intenta guardar una tarifa negativa o una franja donde la hora de fin es menor o igual a la de inicio, **cuando** presiona guardar, **entonces** el sistema rechaza la regla con un mensaje claro en español y conserva la configuración previa sin corromper la agenda.
- **Integridad histórica:** **Dado** que una cancha tiene reservas pasadas registradas, **cuando** el dueño desactiva o cambia el nombre de esa cancha, **entonces** deja de ofrecerse para fechas futuras pero los reportes pasados siguen mostrando las reservas anteriores.

### HU-002 — Consulta visual pública desde el celular
- **Camino feliz:** **Dado** que un jugador abre el enlace público del complejo desde su celular (`≥ 360 px`), **cuando** selecciona la fecha de hoy y la franja `7:00 p. m.`, **entonces** ve el mapa 2D/2.5D en `≤ 2,0 s` con cada cancha diferenciada por estado (*Disponible + tarifa*, *Ocupada* o *No disponible*) y puede tocar cualquier cancha libre.
- **Caso borde (fuera de horario):** **Dado** que el complejo cierra a las `11:00 p. m.`, **cuando** el jugador consulta las `11:00 p. m.` o una fecha pasada, **entonces** no se habilita la selección de reserva y se muestra el horario de atención del complejo.

### HU-003 — Bloqueo temporal (*hold*) y pago de seña en Wompi
- **Camino feliz:** **Dado** que el jugador selecciona "Cancha 1" para hoy a las `8:00 p. m.` (tarifa `$120.000 COP`, seña configurada `30 % = $36.000 COP`) e ingresa nombre y WhatsApp válido de 10 dígitos, **cuando** confirma ir a pago, **entonces** el sistema crea un *hold* por `10 minutos`, muestra el checkout Wompi por `$36.000 COP` y, al llegar webhook `APPROVED` con firma válida, marca la reserva como `Confirmada` con saldo pendiente de `$84.000 COP`.
- **Concurrencia:** **Dado** que dos jugadores tocan exactamente la misma cancha y hora al mismo instante, **cuando** ambos presionan confirmar pago, **entonces** solo la primera transacción obtiene el *hold* y el segundo jugador recibe un aviso claro (*"Esta franja acaba de ser tomada por otro usuario"*) junto con sugerencia de horarios libres cercanos.
- **Pago fallido o expirado:** **Dado** que un jugador abre el checkout de Wompi pero cierra la pestaña o su pago resulta `DECLINED`, **cuando** llega el estado rechazado o transcurren `10 minutos` sin aprobación, **entonces** el *hold* expira automáticamente y la franja vuelve a mostrarse disponible en el mapa público.

### HU-004 — Comprobante único y enlace compartible por WhatsApp
- **Camino feliz:** **Dado** que una reserva pasa a estado `Confirmada`, **cuando** el jugador regresa desde Wompi o abre su enlace único `/reserva/<codigo>`, **entonces** visualiza código de reserva, dirección del complejo, cancha, fecha/hora, monto abonado, saldo por pagar en sede y un botón `"Compartir por WhatsApp"` que abre WhatsApp con el resumen prellenado.
- **Recuperación si se cierra el navegador:** **Dado** que el jugador cerró el navegador justo después de pagar en Nequi antes de volver al sitio, **cuando** el webhook oficial confirma el pago, **entonces** la reserva queda confirmada igualmente en base de datos y el complejo puede verla y reenviarle el enlace desde recepción.

### HU-005 — Reserva manual y cobro de saldo en recepción
- **Camino feliz:** **Dado** que un recepcionista autenticado está en la agenda del complejo, **cuando** crea una reserva manual para un cliente presencial registrando abono en efectivo de `$50.000 COP` sobre turno de `$110.000 COP`, **entonces** la cancha se bloquea inmediatamente en el mapa público y la reserva queda registrada con saldo pendiente de `$60.000 COP`.
- **Cobro de saldo al llegar:** **Dado** que un equipo llega a jugar con saldo pendiente de `$84.000 COP`, **cuando** el recepcionista abre la reserva y registra pago de saldo por `Transferencia directa`, **entonces** el saldo queda en `$0` y el abono queda asociado al usuario operador y hora del cobro.
- **No funcional:** El flujo completo de registrar reserva manual o cobrar saldo toma `≤ 4 clics` desde la vista de agenda.

### HU-006 — Bloqueos de cancha y cancelaciones auditadas
- **Camino feliz:** **Dado** que empieza a llover fuerte sobre una cancha descubierta o se programa mantenimiento, **cuando** el administrador bloquea hoy de `4:00 p. m.` a `6:00 p. m.` con motivo *"Mantenimiento / lluvia"*, **entonces** ninguna franja dentro de ese rango permite nuevas reservas públicas y, si ya existía una reserva en ese rango, el sistema alerta al administrador antes de aplicar el bloqueo.
- **Cancelación:** **Dado** que se cancela una reserva confirmada indicando motivo, **cuando** se confirma la cancelación, **entonces** la franja vuelve a estado `Disponible`, la reserva pasa a `Cancelada` (sin borrarse del historial) y se registra quién la canceló y en qué fecha/hora.

### HU-007 — Cierre básico de caja diaria
- **Camino feliz:** **Dado** que durante el día entraron `3` señas por Wompi (`$108.000 COP`), `2` pagos de saldo en efectivo (`$160.000 COP`) y `1` transferencia directa (`$110.000 COP`), **cuando** el dueño consulta el cierre de caja de hoy, **entonces** ve el total recaudado (`$378.000 COP`), el subtotal exacto por cada método de pago y la lista de reservas del día que aún tienen saldo pendiente.

## 9. Casos borde y errores

*(Catálogo sistemático de fallos y rutas de recuperación basado en `deliver-edge-cases`.)*

| Flujo | Caso borde / Error | Impacto y probabilidad | Comportamiento esperado y ruta de recuperación |
|---|---|---|---|
| **Reserva simultánea** | Dos usuarios seleccionan la misma cancha y hora al mismo segundo (*race condition*) | Alta probabilidad / Alto impacto | La base de datos aplica restricción única / transacción atómica al crear el *hold*; el segundo usuario recibe HTTP 409 con mensaje amable y recarga automática de franjas libres |
| **Pago en Wompi** | El jugador aprueba el pago en Nequi pero cierra el navegador antes de la redirección de retorno | Alta probabilidad / Alto impacto | El webhook firmado de Wompi en backend confirma la reserva de forma asíncrona aunque el usuario haya cerrado la pantalla; la recepción ve el pago en vivo |
| **Webhook tardío tras expirar *hold*** | El usuario tarda `11 minutos` en aprobar el pago en PSE, justo después de vencer el *hold* de `10 minutos` | Baja probabilidad / Alto impacto | Al recibir webhook `APPROVED` fuera de ventana: (1) si el horario sigue libre, lo confirma normalmente; (2) si otro usuario ya lo ocupó, marca el pago como `Pago en conflicto / pendiente de reubicación o reembolso` y alerta al administrador |
| **Webhook duplicado o manipulado** | Wompi reintenta el mismo webhook 2 veces, o un tercero envía un JSON falso sin firma | Media probabilidad / Crítico | El endpoint valida la firma criptográfica antes de procesar (rechaza `401` si falla) y aplica idempotencia por `wompi_transaction_id` para no duplicar abonos ni confirmaciones |
| **Edición del plano o tarifas** | El dueño cambia el precio de la hora pico o mueve una cancha en el mapa teniendo reservas futuras confirmadas | Media probabilidad / Medio impacto | Las reservas ya creadas congelan su `precio_total` y `sena_pactada` al momento de reservar; el cambio de tarifa aplica solo a reservas nuevas |
| **Reserva multi-hora parcial** | Un jugador pide `2 horas` (`7:00 p. m.–9:00 p. m.`), pero `8:00 p. m.` está bloqueada por mantenimiento | Media probabilidad / Medio impacto | El selector impide elegir rangos que crucen una hora ocupada/bloqueada y muestra claramente qué horas individuales siguen libres |
| **Caída de internet en sede** | El recepcionista intenta cobrar un saldo o registrar reserva manual sin conexión estable en el complejo | Media probabilidad / Medio impacto | La interfaz muestra aviso visible de pérdida de conexión, reintenta envío seguro sin duplicar registros al volver la red y evita dar falsos positivos de guardado |
| **Teléfono mal escrito** | El jugador ingresa un número de WhatsApp inválido (menos de 10 dígitos o con letras) | Alta probabilidad / Bajo impacto | Validación inmediata en cliente y servidor antes de generar el *hold*, resaltando el campo con ejemplo (`3001234567`) |

## 10. Trazabilidad

| Objetivo de negocio / producto | Requisitos que lo cubren |
|---|---|
| **OBJ-01:** Mostrar el complejo visualmente en 2D/2.5D (y 3D/fotos opcionales) de forma rápida en móvil | `RF-001`, `RF-002`, `RF-004`, `RF-007`, `RF-018`, `RF-019`, `RNF-001`, `RNF-006` |
| **OBJ-02:** Eliminar dobles reservas y reducir horas perdidas cobrando seña anticipada online | `RF-005`, `RF-006`, `RF-008`, `RF-009`, `RF-010`, `RF-011`, `RF-012`, `RNF-002`, `RNF-004` |
| **OBJ-03:** Dar control simple de agenda, bloqueos y caja diaria al complejo | `RF-003`, `RF-012`, `RF-013`, `RF-014`, `RF-015`, `RF-016`, `RF-017`, `RF-024`, `RNF-003`, `RNF-007` |
| **OBJ-04:** Cumplir marco legal colombiano y soportar crecimiento multi-complejo | `RF-001`, `RF-010`, `RNF-004`, `RNF-005`, `RNF-008` |
| **OBJ-05:** Dejar el sistema preparado para crecer hacia Fase 2 (IA), Fase 3 (Marcador/Sensores) y POS local futuro | `RF-022`, `RF-023`, `RF-025`, `RH-001`, `RH-002`, `RH-003` |

## 11. Supuestos, riesgos y preguntas abiertas

**Supuestos:**
- **S1.** La Fase 1 se construye como aplicación web responsiva (*mobile-first* para jugadores y escritorio/tablet para complejo), evitando el costo y fricción de aprobar e instalar apps nativas.
- **S2.** El complejo cuenta con cuenta de comercio activa en Wompi Colombia (o acepta registrarse en ella) para recibir los pagos de señas online directamente.
- **S3.** El sistema no exige a los jugadores crear usuario/contraseña para reservar; basta con nombre y número de WhatsApp verificado por formato + enlace único de comprobante (con consentimiento Ley 1581).
- **S4.** Los precios de planes de suscripción SaaS y costos de API de fases posteriores permanecen como hipótesis de validación en calle (conforme a tus aportes humanos en `propuesta-explicativa-3-fases-v0.3.docx`).

**Riesgos técnicos y de producto:**
- **R1.** Que el cliente en el complejo siga prefiriendo transferir directo al Nequi personal del dueño en lugar de usar el checkout de Wompi por evitar la comisión de pasarela (`2,65 % + $700 COP + IVA sobre comisión`). *Mitigación (`RF-024`):* permitir al complejo configurar si asume esa tarifa (estilo AlquilaTuCancha) o si la muestra como cargo de servicio al jugador (estilo EasyCancha/Playtomic), y mantener en `RF-012` el registro rápido de transferencia directa desde recepción.
- **R2.** Que la creación del plano visual 2D/2.5D sea percibida como lenta al dar de alta complejos nuevos. *Mitigación:* proveer plantillas arrastrables predefinidas por tipo de cancha (Fútbol 5, 7, 8, Pádel, Tenis) para armar una sede en `< 15 minutos`.

**Decisiones cerradas en revisión `v0.2` (antes preguntas abiertas P1–P3):**
- **P1 resuelta:** Al cancelar con anticipación, la franja vuelve a quedar disponible de inmediato para que otro capitán la reserve o reprograme (`RF-015`, `RF-017`).
- **P2 resuelta (con referencia de mercado):** Se hace configurable (`RF-024`) si la comisión Wompi la asume el complejo (como AlquilaTuCancha) o se suma como cargo de servicio al jugador (como EasyCancha/Playtomic), y se validará en entrevistas qué prefieren los complejos en Colombia.
- **P3 resuelta:** La caja de Fase 1 registra **exclusivamente** ingresos de reservas (`RF-016`); bebidas y comida del local quedan para una fase futura (`RF-025`, `No por ahora`).

## Historial de cambios
| Fecha | Cambio |
|---|---|
| 2026-11-29 | Versión inicial de requerimientos funcionales, no funcionales, historias, criterios de aceptación, casos borde y trazabilidad enfocados en la construcción de **Fase 1** (con Fases 2 y 3 trazadas como `No por ahora`). |
| 2026-11-29 | **Versión 0.2:** Incorporadas definiciones P1 (liberación inmediata y reprogramación), P2 (`RF-024` comisión Wompi configurable frente a EasyCancha/Playtomic/ATC) y P3 (`RF-016` caja solo reservas y `RF-025` ventas de bebidas/comida diferidas). |
