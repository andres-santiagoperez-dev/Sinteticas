---
name: sensores-y-costos
description: Determina si una idea necesita hardware, propone los sensores y dispositivos posibles con sus alternativas, busca precios actuales en la web, arma la lista de materiales (BOM) y calcula los costos de desarrollo y el capital inicial para crear el proyecto. Úsala cuando la idea involucre sensores, dispositivos, IoT, equipos, electrónica o cuando el usuario pregunte cuánto cuesta, cuánto capital necesita o qué componentes usar.
---

# Sensores, costos y capital inicial

Responde: **¿hace falta hardware?, ¿cuál?, ¿cuánto cuesta hoy?, ¿cuánto capital se necesita para llegar al resultado?**

## Regla de oro: solo si es necesario
Aplica primero el árbol de decisión. Si la idea no necesita hardware ni inversión inicial relevante, **no inventes sensores ni números**: escribe una línea ("No requiere hardware porque...") y termina. Eso es mejor que rellenar.

## Paso 1: ¿hace falta hardware?
- ¿Hay una magnitud física que medir o un equipo que controlar?
- ¿Ese dato ya existe en una API, en el sistema del cliente o en el celular (cámara, GPS, acelerómetro, Bluetooth, NFC)?
- ¿Se puede lograr el mismo resultado con entrada manual, código QR, importación de archivos o integración con equipos existentes?
Si el dato se puede obtener sin hardware propio, propón esa alternativa primero y compárala con la de hardware dedicado.

## Paso 2: definir los requisitos físicos
Para cada variable a medir o equipo a controlar, fija: precisión necesaria, frecuencia de lectura, rango, entorno (interior o exterior, polvo, humedad, temperatura, nivel de protección IP), alimentación (red o batería y autonomía deseada), conectividad (Wi-Fi, Bluetooth, LoRaWAN, celular LTE-M o NB-IoT, Ethernet, RS-485) y vida útil esperada. Pregunta al usuario solo lo que no se pueda asumir con razón.

## Paso 3: proponer sensores y dispositivos
Para cada variable, propone **2 o 3 opciones concretas** con ventajas y desventajas. Familias de referencia para empezar a buscar (no las uses como lista cerrada):
- Temperatura y humedad: termistores NTC, sensores digitales de un cable, sensores I2C de humedad, termopares, RTD.
- Presencia y movimiento: PIR, radar de milimétrica, ultrasonido, tiempo de vuelo (ToF), cámaras con visión por computador.
- Ubicación y seguimiento: GNSS, balizas Bluetooth, UWB, RFID, NFC, QR.
- Peso y fuerza: celdas de carga con amplificador, sensores de presión.
- Energía y consumo: pinzas de corriente, medidores monofásicos o trifásicos.
- Ambiente: calidad del aire, partículas, CO2, gases, luz, ruido.
- Fluidos y niveles: caudalímetros, sensores de nivel ultrasónicos o capacitivos, humedad de suelo.
- Control y actuación: relés, drivers de motor, válvulas, contactores.
- Cómputo y conectividad: microcontroladores con Wi-Fi o Bluetooth, placas con Linux embebido, pasarelas (gateways).
Incluye siempre la opción **"sin hardware dedicado"** si existe.

## Paso 4: precios actuales (obligatorio buscar)
1. Busca cada componente en la web en distribuidores reconocidos y en tiendas del mercado objetivo del usuario. Prioriza los sitios de los fabricantes y de distribuidores grandes.
2. Registra para cada uno: modelo exacto, enlace, precio unitario, moneda, cantidad a la que aplica y **fecha de consulta**.
3. Da el precio para **1 unidad (prototipo)**, **100 unidades (piloto)** y **1.000 unidades (producción)** cuando haya escalas de precio; si no las encuentras, dilo y estima con método.
4. Si el usuario fijó una moneda en `AGENTS.md`, convierte e indica tasa y fecha.
5. Sin acceso a búsqueda web: marca todo como "no verificado (orden de magnitud)" y explica el origen de la estimación. Nunca presentes un precio de memoria como si fuera actual.

## Paso 5: lista de materiales (BOM) y costos ocultos
Arma la BOM por dispositivo (sensores, microcontrolador, alimentación, carcasa, conectores, antena, batería) y súmale lo que suele olvidarse:
- Diseño de circuito impreso y prototipos (varias iteraciones).
- Firmware y pruebas.
- Certificaciones y cumplimiento regulatorio del país donde se venderá (por ejemplo, de radiofrecuencia y seguridad eléctrica); consulta los requisitos vigentes de ese país.
- Ensamble, empaque, logística, importación y aranceles.
- Garantía, devoluciones y repuestos (reserva un porcentaje).
- Soporte e instalación en sitio.

## Paso 6: costos de software y de operación
- Desarrollo: horas estimadas por módulo × tarifa de mercado (busca rangos con fuente) o costo de un equipo propio.
- Infraestructura en la nube: estima el costo mensual con las calculadoras o tarifas públicas del proveedor.
- Licencias, servicios de terceros (mapas, SMS, correo, IA), dominios y cuentas de tiendas de aplicaciones (verifica tarifas vigentes).
- Legal y administrativo: constitución de empresa, protección de datos, términos y condiciones.
- Marketing y ventas de lanzamiento.

## Paso 7: capital inicial
Arma una tabla por fases y súmala:

| Fase | Qué cubre | Cómo se calcula |
|---|---|---|
| 0. Validación | Entrevistas, prototipo de bajo costo | Prototipo × unidades + horas |
| 1. MVP o piloto | Primeras unidades, desarrollo básico, 3 a 10 clientes piloto | BOM × cantidad + desarrollo |
| 2. Lanzamiento | Producción inicial, certificaciones, marketing | Lote inicial + costos únicos |
| 3. Colchón operativo | Meses de gastos hasta alcanzar equilibrio | Gasto mensual × meses (recomendado 6 a 12) |
| Contingencia | Imprevistos | 15 % a 25 % del total |

Presenta **tres escenarios** (austero, recomendado y holgado) y di qué se sacrifica en cada uno. Indica la **fuente de cada cifra** o el supuesto. Conecta el resultado con el punto de equilibrio de `comprador-y-monetizacion`: cuántos clientes hacen falta para recuperar la inversión y en cuánto tiempo.

Si la idea es solo software y no necesita compras ni inversión inicial relevante, resume en una línea el gasto mensual estimado (infraestructura y herramientas) y **no armes la tabla completa**.

## Salida
Guarda `ideas/<slug>/costos-y-capital.md` usando `references/plantilla-bom-capital.md`. En el chat, resume en máximo 8 líneas: ¿hace falta hardware?, sensores recomendados, costo unitario de prototipo y de producción, capital inicial en los tres escenarios, y las 2 cifras menos seguras.
