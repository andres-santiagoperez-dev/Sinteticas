# Análisis: Software de reservas 2D/3D (Fase 1), IA (Fase 2) y marcador automático con sensores (Fase 3)

| Campo | Valor |
|---|---|
| Idea | canchas-sinteticas-reservas |
| Fecha | 2026-11-26 |
| Versión | 0.2 |
| Estado | borrador |

## 1. Resumen ejecutivo
Plataforma SaaS B2B modular para complejos de canchas sintéticas (y multideporte) en Colombia desplegada en **3 fases**: **Fase 1** entrega el núcleo visual de reservas 2D/2.5D y cobros Wompi/Nequi (`$149.000 COP/mes`) para salir rápido a vender; **Fase 2** suma automatización con IA en WhatsApp y ocupación (`$249.000 COP/mes`); **Fase 3** agrega el marcador automático en cancha con hardware/cámaras como add-on. Arrancar Fase 1 requiere **$7.380.000 COP** en escenario austero (o **$28.464.000 COP** recomendado sin comprar hardware inicial). El mayor riesgo es complicar la Fase 1 con 3D pesado antes de cerrar los primeros complejos pagando.

## 2. Idea original y versión mejorada
**Idea original (fiel):** *"idea de software el manejo de reservaciones de canchas sinteticas(u otro tipo de canchas segun la empresa) con vista 2d y posiblemente 3d de la cancha para mas intuitividad y carga visual atractica al usuario,tambien manejo de goles segun un marcador automatico con posibles sensores en las canchas teniendo en cuenta que se debe de separar el proyecto por fases de decir primero hay una fase de digamos creacion de lo esencial del aplicativo que es la gestion de reservas de canchas luego en base a eso podemos empezar a vender o por lo menos dar a conocer el proyecto para luego hacer la fase 2 que seria automatizar cosas con ia y la fase 3 que podria ser posiblemente el manejo del marcador con sensores"*

**Versión mejorada:** Es una plataforma B2B por etapas para complejos deportivos privados en Colombia (empezando por canchas sintéticas de fútbol 5/7/8, configurable para pádel, tenis o vóley según la empresa). **En la Fase 1**, el producto resuelve lo esencial para vender desde el día uno: un **mapa interactivo 2D/2.5D del complejo real** (con vista 3D/360° ligera opcional) donde administradores y jugadores ven disponibilidad, reservan por link de WhatsApp y pagan señas con Wompi/Nequi. **En la Fase 2**, sobre la base de clientes activa, se agrega una capa de **automatización con IA** (asistente WhatsApp 24/7, lista de espera inteligente ante cancelaciones y precios dinámicos en horas valle). **En la Fase 3**, se despliega el módulo físico de **marcador automático de goles** (escalando de botonera RF económica a cámaras IP PoE con visión por computador y clips de goles).

**Propuesta de valor:** *Para dueños de complejos de canchas sintéticas de 2 a 6 canchas en Colombia que pierden ingresos por desorden en WhatsApp, dobles reservas e inasistencias, **CanchaViva** (nombre provisional) digitaliza el plano real de sus canchas en una agenda visual con cobros automáticos desde la semana uno, evoluciona a atención autónoma con IA y culmina en experiencia en vivo dentro de la cancha. A diferencia de planillas manuales o software genérico, permite salir rápido sin exigir hardware ni apps pesadas al jugador.*

### Crítica honesta de puntos débiles (socio técnico/negocio)
1. **Separar por fases acierta en el orden, pero cuidado con el 3D en Fase 1:** Si en la Fase 1 gastas tiempo modelando escenas 3D complejas por cada sede cliente, vas a frenar lo que más necesitas: salir a vender rápido. *Solución:* Usar un **mapa 2D / isométrico 2.5D paramétrico** (armado con bloques configurables de fútbol 5/7/8, pádel o tenis en 15 minutos) como vista principal rápida en celular, y dejar el 3D/360° como plantilla opcional.
2. **En Fase 2, la IA debe vender más horas de cancha, no ser un adorno:** Un chatbot genérico que solo dice "hola" no justifica subir de `$149.000` a `$249.000 COP/mes`. Debe conectarse directo a tu base de disponibilidad de Fase 1 para proponer horarios libres, cobrar la seña por Wompi y llenar cancelaciones de última hora.
3. **En Fase 3, sensores en arcos siguen siendo el punto más frágil:** En arcos reales de 3×2 m los sensores puntuales/cortinas dan falsos positivos con el arquero. Conviene validar primero con botonera RF (`$150.000–$410.000 COP`) o ir directo a cámaras PoE con IA que además generen clips de video del gol.

## 3. Problema que resuelve
- **Quién lo sufre:** Dueños y recepcionistas de complejos deportivos privados de 2 a 6 canchas en Colombia, y capitanes de equipos aficionados que organizan partidos semanales.
- **Frecuencia e intensidad:** Diario (especialmente martes a domingo entre 5:00 p. m. y 11:00 p. m.). Un complejo de 4 canchas atiende entre 30 y 80 mensajes de WhatsApp al día solo para confirmar disponibilidad, enviar Nequi y verificar comprobantes.
- **Cómo lo resuelve hoy:** Cuadernos, Excel/Google Sheets, respuestas manuales por WhatsApp y transferencias manuales; en cancha llevan el marcador de memoria o en tableros físicos manuales.
- **Costo de no resolverlo:** Pérdida de 2 a 6 horas semanales por cancelaciones sin seña ni lista de espera (entre **$160.000 y $900.000 COP/semana** no recuperados con tarifas de `$80.000–$150.000 COP/h` en fútbol 5, `gestabiz.com`, 2026-11-26), errores de doble reserva y horas muertas en franjas valle.

## 4. Alcance por fases

| Fase 1 — Esencial para vender (Semanas 1–8) | Fase 2 — Automatización con IA (Meses 3–6) | Fase 3 — Marcador y Sensores en Cancha (Meses 7–12) |
|---|---|---|
| Constructor rápido de plano **2D/2.5D** por complejo (multideporte según empresa) + ficha visual 3D/360° opcional por tipo de cancha | **Asistente IA 24/7 en WhatsApp** conectado en vivo a la disponibilidad y enlace de pago | **Marcador en vivo por partido** ligado a la reserva activa (web/TV o tablero LED P10) |
| Motor de reservas con link web compartible por WhatsApp (sin obligar a bajar app) | **Lista de espera automática** cuando se cancela una hora pico y reactivación de capitanes | **Nivel 3A (sin falsos positivos):** Botonera inalámbrica RF 433 MHz + ESP32 |
| Cobro de señas con **Wompi (Nequi, PSE, tarjeta)** + control de caja diaria y turnos | **Precios dinámicos y promos inteligentes** para llenar horas valle + resumen diario al dueño | **Nivel 3B (100 % automático + video):** Cámaras IP PoE + Mini PC N100 con visión por computador y **clips de gol** |

## 5. A quién va dirigido

Detalle completo en [`comprador-y-monetizacion.md`](comprador-y-monetizacion.md).

| Segmento | Tipo | Usuario | Comprador | Decisor | Tamaño aproximado |
|---|---|---|---|---|---|
| **Complejos privados de canchas sintéticas (2–6 canchas)** *(arranque)* | Micro y pequeña empresa / empresario | Recepcionista/admin y capitanes/jugadores | Dueño o socio administrador | Dueño del complejo | **Estimación: ~800 a 1.500 complejos privados en ciudades principales de Colombia** *(no verificada por censo nacional; ref. Bogotá supera 181 canchas públicas IDRD, `bogota.gov.co`, 2026-11-26)* |
| Clubes multideporte (fútbol, pádel, tenis) | Pyme deportiva / club | Coordinador deportivo y socios | Gerencia administrativa | Gerencia / junta | Estimación ~150–300 clubes formales en ciudades principales |
| Organizadores de torneos relámpago | Empresario independiente | Planillero, árbitro y equipos | Organizador del torneo | Organizador | Fragmentado (~300+ ligas locales estimadas) |

## 6. Cómo se vende y cómo gana dinero
- **Canales:** Venta directa presencial en horarios valle (10:00 a. m.–3:00 p. m.) mostrando el **plano real del complejo ya digitalizado en 2D/2.5D**, referidos con proveedores de grama sintética y organizadores de torneos, más pauta local en Meta Ads.
- **Ciclo de venta:** Corto en Fase 1 (**7 a 21 días**) ofreciendo 30 días piloto sin costo y carga asistida de horarios en 48 horas; en Fase 2 se vende como *upgrade* inmediato sobre la base activa de clientes.
- **Modelo de ingresos por fases:**
  - **Fase 1 (`Plan Base`):** **$149.000 COP/mes** por sede de hasta 4 canchas (reservas visuales + Wompi/Nequi + caja).
  - **Fase 2 (`Plan Pro IA`):** **$249.000 COP/mes** (agrega bot WhatsApp IA, lista de espera automática y tarifas dinámicas).
  - **Fase 3 (`Add-on Hardware / Clips`):** venta de kit desde `$410.000 COP` o suscripción adicional desde `+$60.000` a `+$120.000 COP/mes`/cancha.
- **Precio orientativo y fuente:** Referenciado frente a MiCancha Pro (~$39 USD ≈ `$141.605 COP/mes`) y AI Ace (~$65 USD ≈ `$236.008 COP/mes` con bot WhatsApp IA) (`micancha.net`, consulta 2026-11-26, TRM `$3.630,89 COP/USD`).

## 7. Rutas para llegar al resultado

| Ruta | Esfuerzo | Costo inicial | Tiempo a primera venta | Riesgo | Escalabilidad |
|---|---|---|---|---|---|
| **A. Desarrollo modular por fases (Next.js/React + Supabase + Wompi primero; API IA en F2; IoT/Visión en F3)** | Medio (aprovecha nivel técnico intermedio del fundador) | **$7,4M** (austero) a **$28,5M** (recomendado F1+F2) | **6–8 semanas** | **Bajo** (empiezas a vender antes de invertir en IA compleja o hardware) | **Alta** (SaaS multi-sede adaptable a cualquier deporte) |
| **B. Híbrida rápida No-code + Código (Landing/Cal.com/n8n para validar 3 sedes y luego código propio)** | Bajo | `$2M – $5M COP` | **2–3 semanas** | Medio (el mapa interactivo 2D/3D visual requiere componente web propio) | Media (sirve como puente inicial) |
| **C. Todo junto desde el día 1 (3D pesado + Bot IA + Sensores físicos en canchas)** | Muy alto | `$90M – $103M+ COP` | 6–9 meses | **Muy alto** (retrasar ventas 6 meses aumenta riesgo de construir funciones que no pagan) | Media |

**Recomendación:** **Ruta A (construcción estricta por fases)**, validando la maqueta del mapa 2D/2.5D con 10 complejos en la semana 1 y lanzando Fase 1 comercial antes de escribir una sola línea de integración de hardware.

## 8. Hardware y sensores
**NO aplica en Fase 1 ni en Fase 2; entra únicamente en Fase 3.** Para el detalle técnico y precios verificados de 6 arquitecturas ver [`costos-y-capital.md`](costos-y-capital.md):
- **Fases 1 y 2:** **0 hardware** (`$0 COP`).
- **Fase 3A (piloto físico simple):** Kit **botonera RF 433 MHz + ESP32 + display LED P10** (**$410.000 COP/cancha** o **~$150.000 COP** conectado a TV existente) — 0 % falsos positivos.
- **Fase 3B (marcador automático + clips de video):** **2 Cámaras IP PoE + Mini PC Intel N100** (**~$1.965.000 COP** 1.ª cancha y **~$760.000 COP** cancha extra en el mismo N100). Se descartan sensores puntuales (`TF-Luna`), cortinas `E3JK` y LiDAR 2D giratorios (`LD19`/`RPLIDAR A1`) en arcos.

## 9. Costos y capital inicial
Detalle por componentes, costos de API de IA (verificados 2026-11-26) y fases en [`costos-y-capital.md`](costos-y-capital.md):
- **Escenario Austero (arranca Fase 1 solo software por el fundador):** **$7.380.000 COP**.
- **Escenario Recomendado (lanza Fase 1 + prepara Fase 2 IA sin hardware inicial):** **$28.464.000 COP**.
- **Escenario Holgado (cubre hasta piloto físico Fase 3 con visión PoE/Mini PC N100 + sueldo base 6 meses):** **$102.570.000 COP**.

## 10. Rentabilidad (escenario base — mezcla Fase 1 + Fase 2 IA)

| Concepto | Valor (COP) | Fórmula o supuesto |
|---|---|---|
| Precio por cliente en solo Fase 1 | **$149.000 COP/mes** | Plan Base hasta 4 canchas |
| Precio promedio mezcla Fase 1 + Fase 2 IA (ARPU) | **$199.000 COP/mes** | 50 % Plan Base (`$149.000`) + 50 % Plan Pro IA (`$249.000`) |
| Costo variable por cliente (mezcla F1+F2) | **$35.000 COP/mes** | `$30.000` en F1 (`WhatsApp + nube + soporte`) y `$40.000` en F2 IA (`+$10.000` tokens LLM) |
| Margen bruto unitario (mezcla F1+F2) | **$164.000 COP/mes (82,4 %)** | `($199.000 − $35.000) ÷ $199.000` *(en solo F1: `$119.000 / 79,9 %`)* |
| Costo de adquirir un cliente (CAC supuesto) | **$450.000 COP** | Visitas directas + pauta digital local ÷ cierres (recuperación en **2,7 meses**) |
| Punto de equilibrio operativo (sin sueldo fundador) | **9 complejos** *(o 12 en solo F1)* | `$1.420.000 COP/mes` fijo ÷ `$164.000` *(o ÷ `$119.000` en solo F1)* |
| Punto de equilibrio con sueldo base ($4.500.000/mes) | **37 complejos** *(o 50 en solo F1)* | `($1.420.000 + $4.500.000) ÷ $164.000 = 36,1 → 37 complejos` |

## 11. Competencia y alternativas

| Alternativa | Qué hace | Precio (consulta 2026-11-26) | Diferencia con esta idea | Fuente |
|---|---|---|---|---|
| **EasyCancha** | App/marketplace de jugadores + software admin B2B | Suscripción/comisión B2B por cotización; PRIME `$2.490–$8.990 COP/mes` | Grilla estándar; sin mapa visual 2D/3D propio del complejo ni fases hacia marcador/clips | `easycancha.com` |
| **Ubitec / CanchaReserva** | SaaS Colombia para canchas sintéticas (turnos, caja, torneos, Wompi/Nequi) | Planes B2B por cotización según canchas | Back-office tradicional; sin mapa espacial 2D/3D ni capa de bot IA | `ubitec.co` / `canchareserva.com` |
| **MiCancha (`micancha.net`)** | Grilla de reservas + asistente IA por WhatsApp 24/7 | Free (`$0` hasta 2 canchas), Pro `~$39 USD` (`~$141.605 COP`), AI Ace `~$65 USD` (`~$236.008 COP`)/mes | Fuerte en bot IA WhatsApp (valida nuestra Fase 2), pero sin mapa visual 2D/3D ni expansión a marcador/cancha | `micancha.net` |
| **Playtomic** | Plataforma líder en pádel/tenis y clubes multideporte | Planes Standard a Master por cotización + comisión por reserva | Orientado a raqueta/clubes grandes | `playtomic.com` / `kodlify.com` |
| **Beelup / FútbolREC / MasterGolCam** | Cámaras fijas con IA en canchas para clips de goles | Alianza/cotización por complejo | Valida la demanda de clips/goles (nuestra Fase 3B), pero **no** gestionan reservas ni caja | `beelup.com` / `futbolrec.com` |

## 12. Riesgos y supuestos críticos

| # | Riesgo o supuesto | Cómo validarlo barato | Cuándo |
|---|---|---|---|
| 1 | **Retrasar las ventas de Fase 1 por querer meter 3D complejo, IA o sensores antes de tiempo** | Congelar el alcance de Fase 1 en reservas 2D/2.5D + Wompi y salir a vender en la semana 4 con maqueta real | Días 1–30 |
| 2 | **Los dueños no perciben suficiente valor para pagar `$149.000 COP/mes` frente a WhatsApp/Excel** | Mostrar a 10 dueños su complejo ya dibujado en 2D/2.5D y pedir carta de intención / piloto de 30 días | Días 1–7 |
| 3 | **Resistencia del jugador habitual a pagar seña anticipada por Wompi/Nequi** | Aplicar seña obligatoria solo en clientes nuevos o franjas pico (viernes/sábado noche) durante el piloto | Semanas 4–6 |
| 4 | **El bot IA de Fase 2 comete errores al confirmar horarios o precios** | Conectar la IA solo por herramientas deterministas (*tool calling*) sobre la base de Fase 1 y dejar paso a humano ante dudas | Inicio Fase 2 |
| 5 | **Falsos positivos en sensores de gol de Fase 3** | Probar botonera RF vs cámara PoE en 1 cancha piloto de un cliente ya fiel de Fase 1/2 antes de comercializar masivamente | Inicio Fase 3 |

## 13. Mejoras y alternativas propuestas (proactivo)
1. **Usar Fase 1 para capturar la base de datos que alimenta la Fase 2:** Cada reserva de Fase 1 guarda teléfono del capitán, día favorito y horario frecuente; cuando lances Fase 2 IA, esa base ya permite campañas automáticas para llenar huecos de martes y miércoles sin gastar en pauta.
2. **Pago dividido ("hacer la vaca") desde Fase 1/1.5:** Permitir que el capitán reserve con 1 link y comparta el cobro entre los 10–14 jugadores reduce cancelaciones y da a conocer tu software orgánicamente entre decenas de jugadores cada noche.
3. **Plantilla multideporte desde el editor 2D/2.5D:** Que el complejo pueda elegir bloques de Fútbol 5/7/8, Pádel o Tenis hace que la misma Fase 1 sirva a otros tipos de cancha sin reescribir código.
4. **En Fase 3, priorizar "clips de gol" sobre contador aislado:** Acoplar la detección en cancha a guardado de video de 20 s hace que el complejo recupere la inversión por marketing orgánico y mayor ocupación.

## 14. Próximos pasos
- **En 7 días (arranque Fase 1):**
  1. Visitar o contactar **10 complejos deportivos** en tu ciudad y mostrarles una maqueta 2D/2.5D real de sus propias canchas.
  2. Validar si prefieren empezar por `$149.000 COP/mes` (solo reservas + Wompi) y medir interés futuro en bot WhatsApp IA y marcador/clips.
  3. Cerrar **3 compromisos de piloto** de 30 días para Fase 1.
- **En 30 días:**
  1. Construir y publicar el **núcleo de Fase 1** (mapa 2D/2.5D configurable, calendario, link de reserva y Wompi/Nequi).
  2. Activar los **primeros 1 a 3 complejos piloto** en operación real y medir reservas procesadas.
  3. Con los primeros ingresos/feedback operando, diseñar los flujos exactos del **asistente IA de Fase 2** (y dejar **Fase 3** para cuando al menos 5–10 complejos ya usen el sistema a diario).

## 15. Supuestos y preguntas abiertas
**Supuestos:**
- S1. El mercado objetivo inicial es Colombia, con precios en COP (TRM `$3.630,89 COP/USD` al 2026-11-26) y foco en complejos privados de 2 a 6 canchas.
- S2. El fundador lidera o codirige la Fase 1 con nivel técnico intermedio; la Fase 2 IA usa APIs comerciales (`GPT-4o mini` / `GPT-5 mini` / `Gemini Flash`) sobre el backend de Fase 1.
- S3. El hardware físico de Fase 3 se financia preferiblemente con caja generada por clientes de Fases 1 y 2 o bajo venta/comodato al cliente.
- S4. Tamaños de mercado nacional (800–1.500 complejos) y tasas de upgrade (50 % a Plan Pro IA) son estimaciones pendientes de validar en campo.

**Preguntas abiertas:**
- P1. ¿Qué límite de tiempo te pones para terminar la **Fase 1** y salir a venderla (por ejemplo, 6 semanas sin añadir 3D complejo todavía)?
- P2. ¿En Fase 1 incluirás caja/inventario de tienda-cafetería del complejo o únicamente reservas + cobros?
- P3. ¿Prefieres que generemos ahora los **`/requerimientos`** detallados estrictamente de la **Fase 1** para que puedas empezar a construirla?

## Historial de cambios
| Fecha | Cambio |
|---|---|
| 2026-11-26 | Versión inicial completa (`analisis.md`, `comprador-y-monetizacion.md`, `costos-y-capital.md`, `brief.md` y registro `I-001` en `INDEX.md`). |
| 2026-11-26 | Actualizadas secciones 8 y 9 tras ampliar la comparativa de sensores (`E3JK`, `LD19`/`RPLIDAR A1`, `Mini PC Intel N100`) en `costos-y-capital.md`. |
| 2026-11-26 | **Versión 0.2:** Replantamiento completo a hoja de ruta en 3 fases: Fase 1 (núcleo reservas 2D/3D para vender rápido), Fase 2 (automatización IA WhatsApp/ocupación con tarifas LLM verificadas) y Fase 3 (marcador automático con sensores/cámaras). |