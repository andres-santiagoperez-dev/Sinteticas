# Costos y capital inicial: Software de reservas 2D/3D y marcador automático para canchas

| Campo | Valor |
|---|---|
| Idea | canchas-sinteticas-reservas |
| Fecha | 2026-11-26 |
| Moneda | COP (TRM oficial usada para conversiones: **$3.630,89 COP/USD**, `wilkinsonpc.com.co` / `banrep.gov.co`, consulta 2026-11-26) |
| Estado | borrador |

## 1. ¿Hace falta hardware?

**NO hace falta hardware para lanzar ni vender el producto (Fase 1 de reservas 2D/3D y Fase 2 de automatización con IA); el hardware aparece únicamente en la Fase 3 si se decide llevar el marcador automático físico a las canchas.**

Aplicando el árbol de decisión por fases del negocio:
1. **Fase 1 — Núcleo de reservas visuales 2D/3D, caja y pagos:** no mide magnitudes físicas; todo ocurre en software web/móvil (`$0` en hardware).
2. **Fase 2 — Automatización con IA (WhatsApp 24/7, lista de espera y tarifas dinámicas):** opera 100 % en la nube sobre los datos de Fase 1 (`$0` en hardware).
3. **Fase 3 — Marcador automático de goles en cancha:** el dato de "gol anotado" sí ocurre en el mundo físico, aunque existen tres escalones técnicos:
   - **Sin hardware dedicado:** marcador web en celular/tablet o TV existente del complejo.
   - **Hardware simple sin sensores en arcos:** botonera inalámbrica RF 433 MHz + ESP32 + tablero LED P10 o TV (`0 %` falsos positivos).
   - **Hardware con detección automática real:** cámaras IP PoE en altura + Mini PC N100 con visión por computador (detecta goles sin falsos positivos del arquero y entrega **clips de video del gol**). Se descartan sensores puntuales o cortinas en arcos para producción comercial.

**Recomendación técnica:** Lanzar **Fase 1** y **Fase 2** con **0 hardware**, empezar a vender y dar a conocer la marca desde la semana 1, y financiar el piloto de **Fase 3** (botonera RF o cámaras PoE + clips) únicamente con clientes que ya paguen las primeras dos fases.

## 2. Requisitos físicos (para la función de marcador automático en cancha)

| Variable o equipo | Precisión | Frecuencia | Entorno | Alimentación | Conectividad |
|---|---|---|---|---|---|
| Cruce de balón en arco de fútbol 5 (~3 m × 2 m) | Alta en plano completo (>95 % detección, <2 % falsos positivos frente a arquero/jugadores y rebotes en malla) | Lectura ≥ 50 Hz (cada ≤ 20 ms) para no perder remates rápidos (~60–90 km/h) | Exterior o semicubierto (lluvia, polvo, sol directo, vibración e impactos de balón; mínimo **IP65**) | Red AC 110 V del complejo con fuente regulada 5 V / 12 V (o PoE para cámara) | Wi-Fi 2,4 GHz local del complejo o Ethernet cableado hacia router/servidor |
| Pulso manual de gol desde banca/árbitro (alternativa botón RF) | 100 % (decisión humana) | Evento puntual (<100 veces por hora) | Exterior/bolsillo o poste lateral (IP54–IP65, resistente a caídas) | Emisor con batería tipo moneda/AA (6–12 meses); receptor 5 V desde red | RF 433 MHz (alcance ~30–80 m en línea de vista con antena 17 cm) → ESP32 Wi-Fi |
| Display marcador visible en cancha | Legible a 25–40 m bajo sol o reflectores nocturnos | Refresco < 500 ms | Exterior IP65 (módulo LED exterior P10 o TV bajo techo) | Red AC 110 V → Fuente 5 V 10 A / 20 A | Wi-Fi / LAN local sincronizado con la reserva activa |

## 3. Opciones de sensores y dispositivos

*Nota sobre escalas de precio: En tiendas locales de Colombia (`mercadolibre.com.co`, `vistronica.com`) los precios consultados corresponden a **1 unidad**. Para **100 y 1.000 unidades**, cuando hay tarifa publicada en distribuidor internacional (`digikey.com`, `mouser.com`) se cita la fuente; en los demás componentes se marca como estimación por descuento por volumen mayorista (+ importación/envío aparte).*

| Variable | Opción | Ventajas | Desventajas | Precio 1 ud | Precio 100 ud | Precio 1.000 ud | Fuente y fecha |
|---|---|---|---|---|---|---|---|
| Registro de gol | **Sin hardware dedicado** (marcador web en celular/tablet o TV del complejo) | Costo $0 de equipo; despliegue inmediato el día 1; 0 mantenimiento | Requiere que alguien (árbitro, banca o recepción) toque "+1 gol" | $0 COP | $0 COP | $0 COP | Estimación directa (software ya incluido), 2026-11-26 |
| Registro de gol + tablero | **A: Botonera RF 433 MHz + ESP32 + 2 módulos LED P10 exterior** (1 kit por cancha) | 0 % falsos positivos; barato; funciona con lluvia/golpes; visible en cancha | Sigue requiriendo pulsar el botón al anotar (no es 100 % automático sin persona) | $338.000 – $532.000 COP (ref. medio **$410.000 COP**; o **~$150.000 COP** si usa TV existente) | Estimado $275.000 – $390.000 COP/kit *(est. −20 % a −25 % volumen)* | Estimado $220.000 – $310.000 COP/kit *(est. importación directa −35 %)* | Componentes locales: `mercadolibre.com.co` y `vistronica.com`, 2026-11-26 |
| Detección física puntual en arco | **B: Sensor LiDAR Benewake TF-Luna + ESP32-S3** (mín. 2 nodos por cancha; 1 por arco) | Lectura rápida sin cámara; bajo consumo | Un solo haz lineal no cubre el plano 3×2 m completo; confunde cuerpo/manos del arquero con balón; expuesto a balonazos | Nodo local: ~$359.000 COP (**$718.000 COP** los 2 arcos, sin display). Componente importado ref.: TF-Luna $24,99 USD ($90.736 COP) + ESP32-S3 $5,66 USD ($20.551 COP) | TF-Luna est. $18–$21 USD ($65.356–$76.249 COP) + ESP32-S3 $4,27 USD ($15.504 COP) *(solo módulos base + importación)* | TF-Luna est. $14–$16 USD ($50.832–$58.094 COP) + ESP32-S3 est. $3,50–$3,80 USD ($12.708–$13.797 COP) | `mouser.com`, `digikey.com`, `mercadolibre.com.co`, 2026-11-26 |
| Cortina / barrera múltiple en arco | **C: 20–30 sensores fotoeléctricos `E3JK` o láser `VL53L1X` + 2 ESP32** (10–15 por arco) | Respuesta instantánea por corte de haz sin procesar video | Costo alto en sensores y cableado por poste; **alto índice de falsos positivos** con manos/cuerpo del arquero y rebotes en malla | `E3JK` ($30.000–$70.000 c/u) → **~$920.000 – $2.430.000 COP**/cancha *(ref. 20 uds: $1.328.000)*; con `VL53L1X` ($45.000–$80.000 c/u) → **~$1.228.000 – $1.928.000 COP** | Estimado −20 % por volumen *(no verificado — orden de magnitud)* | Estimado −35 % por importación directa *(no verificado — orden de magnitud)* | `mercadolibre.com.co` y ref. genérica `vistronica.com`, 2026-11-26 |
| Barrido láser 2D del arco | **D: 2 LiDAR 2D giratorios (`LD19` o `RPLIDAR A1`) + 2 ESP32** (1 en cada arco) | Un solo sensor por arco barre todo el plano `3 m × 2 m` y distingue tamaño aproximado | Frecuencia típica 10 Hz (`100 ms`/vuelta) puede perder remates a 80 km/h (`2,2 m` cada 100 ms); motor mecánico vulnerable a golpes e intemperie | Con `LD19` ($450.000–$650.000 c/u): **~$1.140.000 – $1.650.000 COP**/cancha *(ref. $1.398.000)*. Con `RPLIDAR A1` ($600.000–$850.000 c/u): **~$1.440.000 – $2.050.000 COP** | Estimado −15 % a −20 % por volumen *(no verificado — orden de magnitud)* | Estimado −25 % a −30 % por volumen OEM *(no verificado — orden de magnitud)* | `mercadolibre.com.co` y `robotshop.com`, 2026-11-26 |
| Detección IA + clips de gol | **E: 2 Cámaras IP PoE exterior + Mini PC Intel N100 (o Raspberry Pi 4/5)** por cancha | No toca los arcos (altura 4–6 m); distingue balón vs arquero; entrega **clips de video del gol**; un Mini PC N100 puede atender 2–3 canchas | Inversión inicial alta; exige fibra estable, buena iluminación LED nocturna y entrenamiento/ajuste del modelo de visión | Con **Mini PC N100** ($850.000–$1.400.000): **~$1.965.000 COP** 1.ª cancha *(cancha extra en el mismo N100: ~$760.000 COP)*. Con **Raspberry Pi 4/5** ($395.000–$715.000): **~$1.185.000 COP**/cancha | Estimado −15 % a −20 % por volumen *(no verificado — orden de magnitud)* | Estimado −25 % a −35 % OEM *(no verificado — orden de magnitud)* | `mercadolibre.com.co` (cámaras Dahua PoE, Mini PC Intel N100 y Raspberry Pi 4/5), 2026-11-26 |

**Selección recomendada y por qué:**
1. **Para validar y lanzar (Mes 1–4):** **Sin hardware dedicado** en los arcos + marcador web en vivo sincronizado con cada reserva. Permite vender el software desde la semana 1 sin inmovilizar capital ni dar soporte eléctrico en canchas.
2. **Para piloto físico de bajo costo (Mes 3–6):** **Opción A (Botonera RF 433 MHz + ESP32 + display P10 o TV)** por su costo (`$150.000–$410.000 COP`) y 0 % falsos positivos.
3. **Para automatización real 100 % sin botones (Fase 2+):** **Opción E (Cámaras IP PoE + Mini PC Intel N100 con visión por computador)** porque protege los equipos en altura y monetiza además los clips de goles. Se descartan **Opción B, C y D** (LiDAR puntual, cortinas `E3JK` y LiDAR 2D mecánico en arcos) por falsos positivos con el arquero, exposición física y alto costo de cableado/mantenimiento.

## 4. Lista de materiales (por dispositivo)

### 4A. Opción A recomendada como primer piloto físico (Botonera RF + Display LED P10, 1 kit/cancha)

| Componente | Modelo de referencia | Cantidad | Precio unitario (COP) | Subtotal (COP) | Fuente y fecha |
|---|---|---|---|---|---|
| Microcontrolador Wi-Fi / BT | ESP32 DevKitC (o ESP32-S3-WROOM-1) | 1 | $29.000 *(rango $23.000–$35.000)* | $29.000 | `mercadolibre.com.co`, 2026-11-26 |
| Emisores inalámbricos (Equipo A / B) | Control / Pulsador RF 433 MHz (1–2 botones) | 2 | $18.000 *(rango $10.000–$25.000)* | $36.000 | `mercadolibre.com.co`, 2026-11-26 |
| Módulo receptor RF 433 MHz + antena 17 cm | Receptor 5 V tipo MX-05V / RXC6 | 1 | $10.000 *(rango $5.000–$12.000; par $8.000–$15.000)* | $10.000 | `vistronica.com` / `mercadolibre.com.co`, 2026-11-26 |
| Módulos display LED exterior | Matriz LED P10 exterior (32×16 cm) | 2 | $82.500 *(rango $75.000–$90.000)* | $165.000 | `mercadolibre.com.co`, 2026-11-26 |
| Controlador Wi-Fi para matriz LED | Controlador tipo HD-W00 / WF1 | 1 | $45.000 *(rango $30.000–$60.000)* | $45.000 | `mercadolibre.com.co`, 2026-11-26 |
| Fuente regulada 5 V 10 A | Fuente switching metálica 5 V 10 A | 1 | $50.000 *(rango $35.000–$70.000)* | $50.000 | `mercadolibre.com.co`, 2026-11-26 |
| Caja estanca y accesorios eléctricos | Gabinete plástico IP65 + prensaestopas + cables | 1 | $75.000 *(rango $40.000–$120.000)* | $75.000 | `mercadolibre.com.co` (rango cajas IP65), 2026-11-26 |
| **Total BOM Opción A (con LED P10)** | — | — | — | **$410.000 COP** *(rango $338.000–$532.000)* | Desglose propio sumando ítems anteriores |
| *Variante económica sin LED P10 (usa TV existente)* | *Solo ESP32 + 2 botones RF + receptor + fuente pequeña + caja* | *1* | — | *~$150.000 COP* | *Estimación descontando LED P10 + controlador + fuente grande* |

### 4B. Opción E para automatización por visión + clips de gol (1.ª cancha piloto con Mini PC N100)

| Componente | Modelo de referencia | Cantidad | Precio unitario (COP) | Subtotal (COP) | Fuente y fecha |
|---|---|---|---|---|---|
| Cámaras IP exteriores PoE (2MP–4MP) | Dahua / Hikvision PoE exterior | 2 | $255.000 *(rango $180.000–$330.000)* | $510.000 | `mercadolibre.com.co`, 2026-11-26 |
| Computador local de procesamiento IA | Mini PC Intel N100 (8–16 GB RAM, SSD 256–500 GB) | 1 | $1.125.000 *(rango $850.000–$1.400.000)* | $1.125.000 | `mercadolibre.com.co`, 2026-11-26 |
| Switch PoE + cableado UTP exterior | Switch PoE 4 puertos + cable UTP cat5e/6 | 1 | $180.000 *(estimación orden de magnitud)* | $180.000 | No verificado (orden de magnitud), 2026-11-26 |
| Cajas IP65 de empalme y soportes altura | Gabinete IP65 + brazo/soporte metálico | 2 | $75.000 *(rango cajas IP65 $40.000–$120.000)* | $150.000 | `mercadolibre.com.co`, 2026-11-26 |
| **Total BOM Opción E (1.ª cancha piloto)** | — | — | — | **$1.965.000 COP** | Desglose propio sumando ítems anteriores |
| *Cancha adicional usando el mismo Mini PC N100* | *2 cámaras PoE + 2 cajas/soportes + cableado extra* | *1* | — | *~$760.000 COP* | *Supuesto: el Mini PC N100 procesa 2–3 canchas en paralelo* |

## 5. Costos ocultos del hardware (para Colombia, si se pasa a piloto físico)

| Concepto | Estimación (COP) | Cómo se calculó |
|---|---|---|
| Diseño de PCB y prototipos (3 iteraciones) | $0 en piloto (protoboard/placa perforada); ~$1.200.000 – $2.500.000 COP si se diseña PCB propio | Estimación diseño sencillo + fabricación/envío lote pequeño 5–10 placas *(no verificado — orden de magnitud)* |
| Firmware y pruebas en campo (sol/lluvia/interferencia Wi-Fi) | 40 horas × $80.000 COP/h = $3.200.000 COP (o tiempo propio del fundador) | Tarifa dev intermedio Colombia `$80.000–$100.000 COP/h` (`andredesignmarketing.com`, 2026-11-26) |
| Certificaciones y regulación en Colombia (CRC) | **$0 COP en trámite** (si usa solo Wi-Fi/BT/433 MHz sin tarjeta SIM ni voz celular, no requiere homologación CRC de terminal móvil; si llevara módulo celular con SIM, el trámite CRC sigue siendo gratuito) | Política pública CRC Colombia (`crcom.gov.co` / `mintic.gov.co`, consulta 2026-11-26). *Queda pendiente validar banda libre 433 MHz / potencia ANE en producción masiva.* |
| Ensamble, empaque y envío nacional | ~$40.000 – $80.000 COP por kit | Estimación mano de obra local + caja/envío interciudad Colombia |
| Importación y aranceles (si se compran lotes fuera de Colombia) | ~25 % – 35 % adicional sobre precio FOB (IVA 19 % + arancel + flete internacional) | Regla práctica importación electrónica a Colombia *(no verificado por partida arancelaria específica)* |
| Garantía y repuestos | 15 % del costo BOM por unidad (~$61.500 COP por kit completo) | Reserva para reemplazo de botones golpeados o fuentes dañadas por picos de voltaje |
| Instalación en sitio y cableado eléctrico | $120.000 – $250.000 COP por cancha | Medio día de técnico local + cable/canaleta hasta tablero o portería |

## 6. Costos de software y operación

| Concepto | Costo único (COP) | Costo mensual (COP) | Fuente o supuesto |
|---|---|---|---|
| Desarrollo software Fase 1 + Fase 2 (reservas 2D/2.5D, caja, Wompi; luego módulo IA WhatsApp) | $0 a $27.900.000 COP según escenario *(base freelance: 120 h × $80.000 = $9.600.000 COP con apoyo del fundador; completo F1+F2: 330 h × $85.000 = $27.900.000 COP aprox.)* | $0 | Tarifa Full-Stack semi-senior Colombia `$80.000–$100.000 COP/h` (`andredesignmarketing.com` / `empleostech.com`, 2026-11-26) |
| Nube e infraestructura (Supabase Pro $25 USD + Vercel Pro $20 USD + Cloudflare R2 $0) | $0 | $45 USD × $3.630,89 = **$163.390 COP/mes** | `supabase.com`, `vercel.com`, `egresscost.com`, 2026-11-26 (más ~$54.463 COP/mes dominio/correo/monitoreo = **~$217.853 COP/mes**) |
| Servicios de terceros (WhatsApp Cloud API + API Modelos IA Fase 2 + Wompi) | $0 | **~$5.000 COP/mes** por complejo en Fase 1; **~$15.000 COP/mes** en Fase 2 (+**~$10.000 COP/mes** en tokens IA: `GPT-4o mini` ~$2.941, `GPT-5 mini` ~$7.080, `Gemini Flash` ~$16.339 para 1.500 chats/mes). Wompi cobra 2,65 % + $700 + IVA al comercio por tx | `getnubo.co`, `litellm.ai`, `google.com`, `kytcode.lat`, `tienwi.com.co`, 2026-11-26 |
| Legal y administrativo (constitución S.A.S. en Bogotá + términos + Ley 1581) | ~$600.000 COP registro/matrícula S.A.S. (base 1 accionista ~$399.600 + matrícula; o ~$93.600 si 2+ accionistas; Ley 1780 exonera matrícula primer año a menores de 35) + ~$1.200.000 COP documentos legales = **$1.800.000 COP** | ~$250.000 – $400.000 COP/mes (contabilidad básica / SaaS facturación electrónica en etapa operativa) | `lilex.tech` / `tuempresaya.co` (tarifas CCB Colombia), 2026-11-26; contabilidad estimada |
| Marketing y ventas de lanzamiento | **$2.500.000 COP** (pauta Meta inicial + demos/material) en escenario Recomendado | **$800.000 COP/mes** en escenario Recomendado | Estimación comercial Colombia (pauta local + visitas presenciales) |

## 7. Capital inicial por fases (en COP)

Se presentan tres escenarios considerando tu **nivel técnico intermedio** y que el proyecto se despliega en **3 fases secuenciales** (primero se lanza y vende Fase 1 sin comprar hardware):

| Fase | Austero — Arranca Fase 1 solo software (COP) | Recomendado — Lanza Fase 1 y prepara Fase 2 IA (COP) | Holgado — Cubre hasta piloto físico Fase 3 (COP) |
|---|---|---|---|
| **0. Validación** (entrevistas, prototipo 2D clickeable; en Holgado incluye laboratorio IA/hardware) | $300.000 | $400.000 | $2.000.000 |
| **1. MVP o piloto** (3 a 5 complejos piloto) | $2.250.000 *(desarrollo propio F1 con apoyo IA + $1.600.000 diseño/UI + $650.000 nube 3 meses, 0 hardware)* | $10.500.000 *(120 h freelance F1+F2 $9.600.000 + nube/APIs prueba $900.000; 0 hardware al arranque)* | $34.355.000 *(330 h dev F1+F2 $27.900.000 + 3 kits RF $1.230.000 + 1 complejo 2 canchas PoE/N100 $2.725.000 + 3D base $2.500.000)* |
| **2. Lanzamiento** (formalización, legal, pauta inicial, stock) | $1.500.000 *(inicio persona natural/RUT + legal básico $600.000 + demos locales $900.000)* | $4.300.000 *(S.A.S. + Habeas Data $1.800.000 + marketing inicial $2.500.000)* | $13.600.000 *(S.A.S. + marca $3.500.000 + marketing $6.000.000 + stock 10 kits RF $4.100.000)* |
| **3. Colchón operativo (6 meses)** | $2.100.000 *(6 × $350.000 nube + transporte, sin sueldo)* | $8.520.000 *(6 × $1.420.000 nube + soporte + ventas, sin sueldo pleno)* | $35.520.000 *(6 × $5.920.000 incluyendo sueldo base $4.500.000/mes)* |
| **Subtotal fases 0 a 3** | **$6.150.000** | **$23.720.000** | **$85.475.000** |
| **Contingencia (20 %)** | $1.230.000 | $4.744.000 | $17.095.000 |
| **Total capital inicial** | **$7.380.000 COP** | **$28.464.000 COP** | **$102.570.000 COP** |

**Qué se sacrifica en el escenario Austero:**
1. Se posponen tanto la **automatización IA (Fase 2)** como el **hardware en cancha (Fase 3)** hasta tener al menos 5–10 complejos pagando la Fase 1.
2. El fundador programa el núcleo esencial de Fase 1 (mapa 2D/2.5D + Wompi) y hace ventas presenciales sin sueldo durante 6 meses.
3. Se posterga la S.A.S. y el registro de marca hasta validar ingresos recurrentes.

**Punto de equilibrio y recuperación de la inversión (conectado con `comprador-y-monetizacion.md`):**
- **Solo con Fase 1 (Plan Base `$149.000 COP/mes`, margen `$119.000 COP/mes`):** se necesitan **12 complejos** para cubrir el costo fijo operativo mínimo (`$1.420.000 COP/mes`). Al llegar a **20 complejos** (utilidad neta sin sueldo `20 × $119.000 − $1.420.000 = $960.000 COP/mes`), el capital Austero (`$7.380.000 COP`) se recupera en **~7,7 meses**.
- **Con mezcla Fase 1 + Fase 2 IA (ARPU `$199.000 COP/mes`, margen `$164.000 COP/mes`):** el punto de equilibrio baja a **9 complejos** (sin sueldo) o **37 complejos** (con sueldo base `$4.500.000 COP/mes`). Con **20 complejos** (utilidad `20 × $164.000 − $1.420.000 = $1.860.000 COP/mes`), el escenario Austero se recupera en **~4,0 meses** y el Recomendado (`$28.464.000 COP`) en **~15,3 meses** (o **~7,8 meses** con 31 complejos, donde utilidad = `$3.664.000 COP/mes`).

## 8. Cifras menos seguras (mayor incertidumbre)

1. **Costo total real de desarrollar e instalar la Fase 3 (detección automática de goles en cancha):** La estimación de `~$1.965.000 COP` para visión por computador (2 cámaras PoE + Mini PC N100) no incluye horas de entrenamiento/calibración del modelo de IA bajo reflectores LED nocturnos, lluvia intensa ni redes rotas; además en tu revisión inicial de MercadoLibre el switch elegido resultó no ser PoE y faltó cotizar el Mini PC y los paneles P10.
2. **Costo de adquisición de clientes (CAC = $450.000 COP) en Fase 1 y tasa de upgrade a Fase 2 IA:** No está verificado qué porcentaje de complejos de barrio migrarán de Excel/WhatsApp al Plan Base de `$149.000 COP/mes` ni cuántos subirán luego al Plan Pro IA de `$249.000 COP/mes`.

## Historial de cambios
| Fecha | Cambio |
|---|---|
| 2026-11-26 | Versión inicial con precios en COP verificados en fuentes locales/internacionales y TRM del 2026-11-26. |
| 2026-11-26 | Se agregan opciones de cortina fotoeléctrica (`E3JK` / `VL53L1X`), LiDAR 2D giratorio (`LD19` / `RPLIDAR A1`) y BOM detallada de Visión por Computador con Mini PC Intel N100 (actualizando escenario Holgado a $99.690.000 COP). |
| 2026-11-26 | Reestructuración por 3 fases (F1 solo software reservas, F2 automatización IA con costos verificados de tokens LLM, F3 hardware en cancha). Escenario Recomendado baja a $28.464.000 COP al dejar el hardware para Fase 3; Holgado pasa a $102.570.000 COP incluyendo integración IA. |
