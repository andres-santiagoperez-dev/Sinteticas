# Comprador y monetización: Software de reservas 2D/3D y marcador automático para canchas

| Campo | Valor |
|---|---|
| Idea | canchas-sinteticas-reservas |
| Fecha | 2026-11-26 |
| Versión | 0.2 |
| Estado | borrador |

## 1. A quién se le vende

El producto tiene dos lados visibles (complejo deportivo y jugadores), pero en Colombia el negocio más viable para empezar es **B2B SaaS** vendido al dueño o administrador del complejo, evitando depender desde el día uno del costo de adquirir miles de usuarios finales en un marketplace.

| Segmento candidato | Tipo | Usuario | Comprador (quien paga) | Decisor | Tamaño aproximado en Colombia |
|---|---|---|---|---|---|
| Complejos privados de canchas sintéticas (2 a 6 canchas: fútbol 5/7/8) | Micro y pequeña empresa / empresario independiente | Recepcionista/administrador (agenda, caja, marcador) y capitanes/jugadores (reserva web) | Dueño o socio administrador del complejo | Dueño del complejo | **Estimación (~800 a 1.500 complejos en ciudades principales; no verificada por censo nacional)**. Como hecho de referencia, solo en Bogotá el IDRD opera más de 181 canchas sintéticas públicas (`bogota.gov.co`, 2026-11-26) y existen cientos de complejos privados comerciales. |
| Clubes multideporte o complejos mixtos (fútbol, pádel, tenis, voleibol) | Pyme deportiva / club privado | Coordinador de reservas, entrenadores y socios | Gerencia / administración del club | Junta directiva o gerente general | Estimación menor en número (~150 a 300 clubes/complejos formales en ciudades principales), con ticket más alto pero ciclo de venta más largo. |
| Organizadores de torneos relámpago y ligas amateur | Empresario independiente / operador | Planillero, árbitro y equipos inscritos | Organizador de la liga (traslada costo a inscripción de equipos) | Organizador del torneo | Estimación fragmentada (~300+ ligas locales activas en grandes ciudades); demanda fuerte de marcador/tabla, baja necesidad de reservas propias si alquilan a terceros. |
| Cajas de compensación, universidades y escenarios municipales | Entidad / institución | Coordinador de bienestar / deportes | Área de compras / contratación | Dirección de bienestar o secretaría | Decenas de entidades por ciudad; licitaciones y ciclos de 3 a 9 meses, no recomendado para arrancar. |

**Segmento de arranque elegido:** **Complejos privados de canchas sintéticas de 2 a 6 canchas en Bogotá/Sabana, Medellín/Valle de Aburrá, Cali y Barranquilla** que aún manejan reservas por WhatsApp, Excel o cuaderno y sufren inasistencias (*no-shows*) o errores de doble reserva. Se elige este segmento porque una hora de cancha fútbol 5 en Colombia cuesta entre **$80.000 y $150.000 COP** y fútbol 7/8 entre **$120.000 y $250.000 COP** (`gestabiz.com`, consulta 2026-11-26): recuperar apenas 2 horas perdidas al mes paga la suscripción del software.

**Perfil del primer cliente ideal:** Complejo privado de 3 a 5 canchas en zona urbana o comercial, con al menos 1 persona en recepción atendiendo WhatsApp manualmente, tarifa promedio de $100.000 COP/hora o superior, pagos frecuentes por Nequi/Bancolombia y apertura a probar mejoras digitales si no frenan la operación del viernes/fin de semana.

## 2. Cómo se vende

- **Canales principales:** Venta directa consultiva (visita presencial en horarios valle 10:00 a. m.–3:00 p. m. + WhatsApp directo al administrador), demostración en vivo con el plano real del complejo ya cargado en 2D/2.5D, alianzas con constructores/mantenimiento de grama sintética y árbitros/organizadores de torneos locales, además de pauta geolocalizada (Meta Ads a administradores de negocios deportivos).
- **Ciclo de venta:** Corto en el segmento de arranque (**7 a 21 días**), porque decide el dueño directamente tras ver su propio complejo digitalizado. Se alarga a 2–6 meses en clubes grandes o entidades públicas.
- **Prueba de valor sin fricción:** Configurar gratis el mapa 2D/2.5D real del complejo en 48 horas y ofrecer **30 días piloto sin costo** en el módulo de reservas + link de reserva por WhatsApp/Wompi, midiendo horas recuperadas y reducción de mensajes manuales antes de hablar de hardware.

## 3. Modelos de ingreso evaluados

| Modelo | Cómo funciona | Ventajas | Riesgos | Encaje |
|---|---|---|---|---|
| Suscripción SaaS mensual por complejo (por tramos de canchas) | Tarifa fija mensual según cantidad de canchas (ej. hasta 4 canchas, 5–10 canchas) para reservas visuales, caja y pagos | Ingreso predecible, fácil de entender para el dueño (equivale a 1–2 horas de cancha), bajo costo inicial de despliegue | Sensibilidad al precio en complejos muy pequeños de 1 cancha; exige retención alta | **Alto (modelo principal)** |
| SaaS + Add-on de marcador / hardware (comodato o venta + fee mensual) | Plan base de software + módulo opcional de marcador/clips de gol con hardware en venta o alquiler mensual | Monetiza el diferenciador visual/en cancha sin obligar a todos a comprar hardware; protege margen | Soporte físico en sitio, daños por balonazos/clima, mayor complejidad logística | **Medio-Alto (fase 2)** |
| Comisión por reserva online | Cobrar 3 % a 6 % por cada reserva pagada en la plataforma | Barrera de entrada $0 para el complejo | En Colombia el 60 %–80 % de reservas recurrentes siguen llegando por WhatsApp o clientes fijos en efectivo/Nequi directo; el complejo evita pasar clientes frecuentes por comisión | **Bajo-Medio (complemento, no base)** |
| Venta única de licencia + instalación | Pago único alto al inicio + mantenimiento anual opcional | Caja rápida al comienzo | No financia servidores/soporte continuo; difícil escalar | **Bajo** |

**Recomendación:** Combinar **Suscripción SaaS mensual por sede (Plan Base y Plan Pro)** como motor principal, más un **Add-on modular opcional para marcador/hardware** (venta directa del kit + mantenimiento o suscripción mensual por cancha). No conviene depender de publicidad ni venta de datos personales de jugadores, ya que la Ley 1581 de 2012 en Colombia exige autorizaciones explícitas y erosiona la confianza tanto del complejo como del usuario final.

## 4. Precio y rentabilidad

### Referencias de mercado verificadas (consulta 2026-11-26)
Tasa de conversión usada: **TRM oficial 2026-11-26 = $3.630,89 COP/USD** (`wilkinsonpc.com.co` / `banrep.gov.co`, consulta 2026-11-26).

| Competidor | Modelo | Precio publicado o verificado | Equivalente aprox. en COP | Fuente y fecha |
|---|---|---|---|---|
| MiCancha (`micancha.net`) | Freemium + SaaS | Free ($0 hasta 2 canchas), Pro (~$39 USD/mes), AI Ace (~$65 USD/mes con bot WhatsApp IA) | $0 / ~$141.605 / ~$236.008 COP/mes | `micancha.net`, 2026-11-26 |
| EasyCancha (`easycancha.com`) | Marketplace + Admin B2B | Cotización B2B (suscripción/comisión por reserva); membresía jugador PRIME $2.490–$8.990 COP/mes | Variable según club | `easycancha.com`, 2026-11-26 |
| Playtomic (`playtomic.com`) | SaaS por niveles + comisión | Planes Standard, Professional, Champion, Master + tarifa por reserva | Variable según país/pistas | `playtomic.com` / `kodlify.com`, 2026-11-26 |
| Ubitec / CanchaReserva | SaaS B2B Colombia | Cotización según número de sedes y canchas | No público en web | `ubitec.co` / `canchareserva.com`, 2026-11-26 |

### Estructura de precios propuesta por fases (basada en valor + referencia competitiva)
- **Fase 1 — Plan Base: Reservas Visuales + Caja (`$149.000 COP/mes` por sede de hasta 4 canchas):** Mapa interactivo 2D/2.5D del complejo (configurable a cualquier deporte, con vista 3D/360° opcional en fichas), reservas web/link para WhatsApp, cobro de señas con Wompi/Nequi, bloqueo de horarios y caja diaria. *(Equivale a ~1,3 horas de alquiler de cancha fútbol 5 a $110.000 COP; permite salir a vender y dar a conocer la marca desde el mes 1).*
- **Fase 2 — Plan Pro IA: Automatización Inteligente (`$249.000 COP/mes` por sede de hasta 4 canchas):** Incluye el Plan Base + asistente IA 24/7 por WhatsApp conectado a disponibilidad real, lista de espera automática ante cancelaciones, reactivación de clientes y sugerencia de precios dinámicos en horas valle. *(Compite directo contra MiCancha AI Ace de ~$236.008 COP/mes sumando mapa visual 2D/3D y pasarela local).*
- **Fase 3 — Add-on Marcador Automático / Clips en Cancha (Opcional):** Módulo en vivo con kit botonera RF + LED P10 desde $410.000 COP pago único (o alquiler `+$60.000 COP/mes` por cancha), o kit cámaras IP PoE + Mini PC N100 para detección automática y clips de gol (`+$120.000 COP/mes`/cancha o venta a cotizar).
- *(Las comisiones de pasarela Wompi —2,65 % + $700 COP + 19 % IVA sobre comisión, `kytcode.lat`/`tienwi.com.co`, 2026-11-26— las asume el complejo o se muestran como cargo de servicio al jugador en reservas online).*

### Economía unitaria y escenarios (en COP, combinando Fase 1 y Fase 2 sin subsidiar hardware)

Supuesto de mezcla de clientes una vez lanzada la Fase 2 (escenario base): 50 % Plan Base Fase 1 ($149.000) + 50 % Plan Pro IA Fase 2 ($249.000) → **ARPU = `(0,5 × 149.000) + (0,5 × 249.000)` = $199.000 COP/mes**.

Costo variable directo mensual por complejo (estimado):
- Notificaciones WhatsApp utilidad fuera de franquicia gratuita (`~500 mensajes × $2,95 COP` según tarifa Meta `USD $0,0008` a TRM $3.630,89 = `~$1.475 COP`, redondeado con margen por plantillas extra a **$5.000 COP/mes**; fuente `getnubo.co`, 2026-11-26).
- Consumo API de IA (solo en Plan Pro IA Fase 2): para ~1.500 conversaciones/mes (`~3M tokens entrada + 0,6M tokens salida`), con `GPT-4o mini` (`$0,15/$0,60 USD` por 1M tokens, `litellm.ai`, 2026-11-26) cuesta `~$0,81 USD` (`~$2.941 COP`); con `GPT-5 mini` (`$0,25/$2,00 USD`, `litellm.ai`) cuesta `~$1,95 USD` (`~$7.080 COP`); con `Gemini Flash` (`$0,75/$3,75 USD`, `google.com`, 2026-11-26) cuesta `~$4,50 USD` (`~$16.339 COP`). Se presupuesta un promedio de **$10.000 COP/mes** en clientes Plan Pro IA (es decir, **$5.000 COP/mes** prorrateados en la mezcla 50/50).
- Consumo proporcional de base de datos, almacenamiento y mapas/3D (**$15.000 COP/mes**, estimación).
- Soporte y onboarding fraccionado (**$10.000 COP/mes**, estimación).
- **Total costo variable directo:** **$30.000 COP/mes** en Plan Base (Fase 1), **$40.000 COP/mes** en Plan Pro IA (Fase 2) y **$35.000 COP/mes** en la mezcla base 50/50.

| Indicador | Fórmula | Conservador (Solo Fase 1) | Base (Mezcla F1 + F2 IA) | Optimista (F1 + F2 IA + Add-on F3) |
|---|---|---|---|---|
| ARPU mensual (COP) | Suma ponderada por mezcla de planes | $149.000 (100 % Base) | $199.000 (50 % Base / 50 % Pro IA) | $259.000 (20 % Base / 60 % Pro IA / 20 % Add-on F3) |
| Costo variable por complejo (COP/mes) | WhatsApp + API IA + nube + soporte | $30.000 | $35.000 | $45.000 |
| Margen bruto unitario (COP/mes y %) | `ARPU − Costo variable` | $119.000 (79,9 %) | $164.000 (82,4 %) | $214.000 (82,6 %) |
| CAC supuesto (COP) | Visitas/demos + pauta digital ÷ cierres | $550.000 | $450.000 | $350.000 |
| Recuperación del CAC (meses) | `CAC ÷ (ARPU × Margen bruto)` | `550.000 ÷ 119.000 = 4,6 meses` | `450.000 ÷ 164.000 = 2,7 meses` | `350.000 ÷ 214.000 = 1,6 meses` |
| Tasa de cancelación mensual (churn supuesto) | Bajas mensuales ÷ clientes activos | 6 % (vida ~16,7 meses) | 4 % (vida 25 meses) | 2,5 % (vida 40 meses) |
| LTV estimado (COP) | `(ARPU × Margen bruto) ÷ Churn` | `$119.000 ÷ 0,06 = $1.983.333` | `$164.000 ÷ 0,04 = $4.100.000` | `$214.000 ÷ 0,025 = $8.560.000` |
| Relación LTV / CAC | `LTV ÷ CAC` | `3,6x` | `9,1x` | `24,5x` |
| Costo fijo mensual plataforma + operación mínima (COP) | Nube base ($217.853) + gestión/ventas ($1.200.000) | $1.420.000 | $1.420.000 | $1.420.000 |
| Punto de equilibrio operativo sin sueldo fundador (complejos) | `Costo fijo ÷ Margen bruto unitario` | `1.420.000 ÷ 119.000 = 12` | `1.420.000 ÷ 164.000 = 9` | `1.420.000 ÷ 214.000 = 7` |
| Punto de equilibrio con 1 sueldo base técnico/operador ($4.500.000 + $1.420.000 = $5.920.000) | `$5.920.000 ÷ Margen bruto unitario` | `5.920.000 ÷ 119.000 = 50` | `5.920.000 ÷ 164.000 = 37` | `5.920.000 ÷ 214.000 = 28` |

## 5. Validación barata de disposición a pagar (antes de programar el 3D o comprar sensores)

1. Mostrar a **10 dueños de complejos en Colombia** un prototipo clickeable del mapa 2D/2.5D de su propia sede y preguntar cuánto pierden al mes por reservas canceladas o desorden de WhatsApp, no si "les gusta la idea".
2. Pedir una **carta de intención o pre-registro con precio visible** ($149.000 COP/mes tras 30 días gratis, o seña simbólica de $50.000 COP reembolsable) para separar el primer módulo de reservas + Wompi.
3. Preguntar explícitamente si pagarían **$60.000–$100.000 COP adicionales al mes** por marcador automático sin video vs por clips de video de goles (para confirmar si el hardware debe ir a botón/cámara o descartarse).

## 6. Supuestos y preguntas abiertas

**Supuestos:**
- S1. El mercado colombiano de canchas sintéticas privadas en ciudades principales tiene entre 800 y 1.500 complejos de 2 o más canchas (estimación por analogía con la densidad pública de Bogotá, no hay censo oficial unificado).
- S2. Los complejos asumen o trasladan la comisión de pasarela Wompi al usuario final en pagos online, y los pagos en efectivo/transferencia directa en sede no generan comisión de pasarela.
- S3. El 60 % de los clientes iniciales contratará el Plan Base y el 40 % el Plan Pro en el escenario base.
- S4. El CAC estimado ($450.000 COP) corresponde a venta directa local apoyada en demos presenciales y pauta digital segmentada.

**Preguntas abiertas:**
- P1. ¿Qué porcentaje de reservas de un complejo típico en Colombia aceptaría pagar seña anticipada por Wompi/Nequi si el cliente ya está acostumbrado a reservar por chat sin pagar por adelantado?
- P2. ¿Cuántos complejos están dispuestos a pagar más por un marcador automático de goles si no incluye grabación/repetición en video del gol?

## Historial de cambios
| Fecha | Cambio |
|---|---|
| 2026-11-26 | Versión inicial elaborada con datos de mercado y tarifas consultadas en Colombia. |
| 2026-11-26 | Reestructuración de planes y economía unitaria por fases: Fase 1 (Reservas 2D/3D `$149.000`), Fase 2 (Plan Pro IA WhatsApp/ocupación `$249.000` con costos reales de tokens IA) y Fase 3 (Add-on marcador/sensores en cancha). |
