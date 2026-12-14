---
name: comprador-y-monetizacion
description: Define a quién se le puede vender una idea (sector, empresa, empresario, persona o categoría de personas), quién usa, quién compra y quién decide, cómo se vende, qué modelo de ingresos conviene (suscripción, licencia, uso, comisión, hardware más servicio, etc.) y cómo hacerla rentable o sostenible si no se vende. Úsala cuando el usuario pregunte a quién venderle, quién pagaría, cómo cobrar, qué precio poner o cómo gana dinero un proyecto.
---

# Comprador y monetización

Responde dos preguntas con rigor: **¿quién paga por esto?** y **¿cómo se vuelve rentable o sostenible?**

## Entrada
Usa `ideas/<slug>/analisis.md` si existe. Si no, trabaja con la descripción del usuario. Pregunta como máximo 2 cosas, solo si cambian la respuesta (por ejemplo: mercado geográfico o si el cliente es empresa o persona).

## Parte 1: a quién se le vende
1. **Segmentos candidatos.** Lista 2 a 4 y descríbelos con precisión:
   - Empresas: tamaño (micro, pyme, mediana, grande), sector, ubicación, madurez tecnológica.
   - Empresarios o independientes: oficio, tamaño del negocio, cómo trabajan hoy.
   - Personas: categoría específica (por ejemplo: "padres de niños de 6 a 12 años", no "familias").
   - Entidades públicas, gremios, asociaciones o ONG, si aplica.
2. **Tres roles por segmento.** Quién **usa**, quién **paga** y quién **decide**. Pueden ser personas distintas, y eso cambia cómo se vende.
3. **Segmento de arranque.** Elige uno y justifícalo: el que siente el dolor más fuerte, tiene presupuesto y es más fácil de alcanzar. Describe cómo sería el primer cliente ideal.
4. **Tamaño aproximado.** Estima cuántos clientes potenciales hay en el segmento de arranque, con método y fuente. Si el usuario quiere TAM/SAM/SOM formal, usa `discover-market-sizing`.

## Parte 2: cómo se vende
- **Canales:** venta directa, contenido y búsqueda (inbound), alianzas o distribuidores, marketplaces, referidos, prueba gratuita y adopción bottom-up.
- **Ciclo de venta:** cuánto tarda y cuántas personas intervienen. Un ciclo largo exige capital para aguantar.
- **Prueba de valor:** qué demo, piloto o garantía reduce el riesgo para el comprador.

## Parte 3: modelo de ingresos
Evalúa los modelos que encajen y compáralos en una tabla (cómo funciona, cuándo encaja, ventajas, riesgos):

| Modelo | Encaja cuando... |
|---|---|
| Suscripción (por usuario, por activo, por sede o por plan) | El valor es continuo y se usa a diario o mensualmente |
| Pago por uso o transacción | El valor está ligado a eventos medibles |
| Licencia con mantenimiento | El cliente prefiere pagar una vez o instalar en su sitio |
| Hardware más suscripción | Hay dispositivo y el dato o el servicio es el valor recurrente |
| Comisión o marketplace | Conectas oferta y demanda |
| Freemium | Hay efecto de red o conversión clara a un plan de pago |
| Servicios de implementación o consultoría | Hay complejidad de integración |
| Marca blanca o licenciamiento a terceros | Otros pueden revender tu tecnología |
| Contratos con el sector público | Hay licitaciones o programas que financien el problema |

Recomienda uno o dos modelos y explica por qué. Sobre publicidad o venta de datos: menciónalos solo con la advertencia de riesgos legales, de privacidad y de confianza.

### Si la idea no se va a vender
Si es una herramienta interna, un proyecto abierto, social o académico, explica cómo se sostiene: ahorro de costos medible, retorno interno, subvenciones, patrocinio, donaciones, membresías o servicios complementarios. Define cómo se medirá que vale la pena (el "retorno" no siempre es dinero).

## Parte 4: precio y rentabilidad
1. **Método de precio:** basado en valor (cuánto ahorra o gana el cliente), en competencia, o en costo más margen. Justifica el elegido.
2. **Referencias de mercado:** busca en la web los precios de 3 a 5 alternativas y cítalos con fuente y fecha (regla `precios-y-fuentes`).
3. **Economía unitaria**, mostrando fórmulas y supuestos:
   - ARPU (ingreso medio por cliente) = ingreso del periodo ÷ clientes.
   - Margen bruto = (ingreso − costo directo por cliente) ÷ ingreso.
   - CAC (costo de adquirir un cliente) = inversión en ventas y marketing ÷ clientes nuevos.
   - Valor de vida del cliente (LTV) ≈ ARPU × margen bruto ÷ tasa de cancelación.
   - Recuperación del CAC (meses) = CAC ÷ (ARPU mensual × margen bruto).
   - Punto de equilibrio (clientes) = costos fijos mensuales ÷ (ARPU mensual × margen bruto).
4. **Escenarios:** conservador, base y optimista, con los supuestos que cambian entre uno y otro.
5. **Validación barata:** cómo comprobar la disposición a pagar antes de construir (entrevistas con preguntas sobre gasto actual, preventa, carta de intención, página de lista de espera con precio visible).

## Salida
Guarda `ideas/<slug>/comprador-y-monetizacion.md` (o incorpora el contenido en las secciones 5, 6 y 10 de `analisis.md` si el usuario pidió algo breve). En el chat, resume en máximo 6 líneas: segmento de arranque, quién paga, canal principal, modelo de ingreso recomendado, precio orientativo y punto de equilibrio.
