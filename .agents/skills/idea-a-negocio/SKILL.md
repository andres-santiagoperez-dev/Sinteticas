---
name: idea-a-negocio
description: Convierte una idea cruda en un análisis completo de producto y negocio - versión mejorada, problema, alcance, sector y cliente objetivo, cómo se vende, rutas para lograrlo, sensores o hardware si aplica, costos, capital inicial y rentabilidad. Úsala cuando el usuario comparta, describa o dicte una idea de aplicación, producto, servicio o startup, o pida plantear, mejorar, analizar o evaluar una idea.
---

# Idea a negocio

Orquesta el análisis completo de una idea. Es el punto de entrada por defecto para cualquier idea nueva.

## Cuándo no usar esta skill
- Si el usuario solo quiere requerimientos detallados de una idea ya analizada, usa `requerimientos`.
- Si solo pregunta por precios de sensores o capital, usa `sensores-y-costos`.
- Si pide un plan de negocio completo con investigación en varias fases, ofrece `startup-design` después de este análisis.

## Paso 0: entender y decidir si preguntar
1. Lee lo que el usuario dijo, incluso si es una transcripción dictada con repeticiones o frases sueltas. Reconstruye la intención.
2. Decide si hay contexto suficiente. Si lo hay, **no preguntes**: avanza.
3. Si falta algo que cambiaría el resultado (por ejemplo: el problema real, quién sufre el problema, si hay un componente físico), haz **máximo 3 preguntas** específicas y espera la respuesta.
4. Lo secundario se asume y se anota como supuesto (S1, S2...).

## Paso 1: registrar la idea
1. Crea el slug (minúsculas, guiones, sin tildes) y la carpeta `ideas/<slug>/`.
2. Guarda la idea tal como la dijo el usuario en `ideas/<slug>/brief.md` (usa `../banco-de-ideas/references/plantilla-brief.md`).
3. Agrega o actualiza la fila en `ideas/INDEX.md` siguiendo la skill `banco-de-ideas`.

## Paso 2: producir `ideas/<slug>/analisis.md`
Usa la plantilla en `references/plantilla-analisis.md`. Las secciones, en este orden:

1. **Resumen ejecutivo** (máximo 5 líneas).
2. **Idea original y versión mejorada.** Cita la idea original en una frase fiel. Luego reescríbela mejor en un párrafo y en una propuesta de valor: *"Para [quién] que [necesidad], [nombre] es [categoría] que [beneficio principal]. A diferencia de [alternativa actual], [diferenciador]."*
3. **Problema que resuelve.** Quién lo sufre, con qué frecuencia, cómo lo resuelve hoy y qué le cuesta no resolverlo.
4. **Alcance.** Qué incluye, qué queda fuera, cuál es el MVP y cuál es la visión a 12 meses.
5. **A quién va dirigido.** Sector o sectores, y qué tipo de cliente: empresa, empresario, persona o categoría específica de personas. Distingue usuario, comprador y quien decide. Para el detalle, aplica la skill `comprador-y-monetizacion`.
6. **Cómo se vende y cómo gana dinero.** Canales, ciclo de venta y modelo(s) de ingreso (suscripción, licencia, por uso, comisión, hardware más suscripción, etc.). Si no se va a vender, explica cómo se vuelve sostenible o rentable. Para el detalle, aplica `comprador-y-monetizacion`.
7. **Rutas para llegar al resultado.** Propón 2 o 3 caminos reales (por ejemplo: construir desde cero, herramientas no-code o low-code, adaptar una solución existente, alianza con un proveedor). Compáralos en una tabla: esfuerzo, costo, tiempo, riesgo, escalabilidad. Cierra con una recomendación y por qué.
8. **Hardware y sensores (condicional).** Aplica el criterio de decisión de abajo. Si aplica, usa `sensores-y-costos`. Si no aplica, escribe una línea: "No requiere hardware porque...".
9. **Costos y capital inicial (condicional).** Si hay hardware o inversión inicial relevante, usa `sensores-y-costos`. Si no es necesario, escribe una línea que lo diga y **no inventes números**.
10. **Rentabilidad.** Economía unitaria simple: precio, costo variable, margen, costo de adquirir un cliente (supuesto), punto de equilibrio. Muestra las fórmulas y los supuestos.
11. **Competencia y alternativas.** Búsqueda web breve: 3 a 5 alternativas reales, qué hacen y en qué se diferencia esta idea. Si el usuario quiere profundidad, ofrece `startup-competitors`.
12. **Riesgos y supuestos críticos.** Los 5 principales y cómo validarlos barato.
13. **Mejoras y alternativas que el usuario no pidió.** Nichos, pivotes, funciones o modelos que podrían funcionar mejor. Sé proactivo.
14. **Próximos pasos.** Qué hacer en 7 días y en 30 días.
15. **Supuestos y preguntas abiertas**, e **Historial de cambios**.

## Criterio de decisión: ¿lleva hardware?
Evalúa con estas preguntas. Si alguna respuesta es "sí", aplica `sensores-y-costos`:
- ¿La solución necesita medir algo del mundo físico (temperatura, movimiento, peso, ubicación, consumo, imagen, sonido, etc.)?
- ¿Hay un dispositivo, equipo o máquina que deba conectarse o controlarse?
- ¿El dato que necesita el sistema no existe ya en una API, en el celular o en otro sistema?
Si todas son "no", no uses hardware ni inventes sensores.

## Modo rápido
Si el usuario dice "rápido", "resumen" o "en corto", entrega solo las secciones 1 a 7 y 10, en máximo una página, y ofrece completar el resto.

## Calidad
- Todo número lleva su fuente o su método (ver la regla `precios-y-fuentes`).
- Separa hechos, estimaciones y supuestos.
- Señala sin rodeos los puntos débiles de la idea; luego propone cómo fortalecerla.
- Sé específico: "cadenas de 5 a 30 restaurantes en una ciudad" es mejor que "empresas del sector gastronómico".

## Cierre
En el chat, entrega un resumen de máximo 8 líneas con: la versión mejorada, el cliente objetivo, el modelo de ingreso recomendado, la ruta recomendada, la inversión estimada (si aplica) y el mayor riesgo. Da la ruta del archivo y ofrece los siguientes pasos: generar `requerimientos`, profundizar la competencia o priorizar contra otras ideas con `banco-de-ideas`.
