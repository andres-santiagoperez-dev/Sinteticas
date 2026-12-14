---
name: banco-de-ideas
description: Gestiona el banco de ideas del usuario - captura rápida de una idea en una línea, registro en el índice, listado, cambio de estado, comparación, priorización con puntaje y archivo de ideas descartadas. Úsala cuando el usuario quiera guardar, anotar, listar, ordenar, comparar, priorizar, retomar o archivar ideas.
---

# Banco de ideas

Mantiene el índice `ideas/INDEX.md` y la carpeta de cada idea. Su objetivo es que ninguna idea se pierda y que siempre se sepa en qué punto está cada una.

## Estructura
- `ideas/INDEX.md`: tabla con todas las ideas.
- `ideas/<slug>/brief.md`: la idea tal como la dijo el usuario, más un contexto mínimo.
- Los demás documentos de cada idea los crean las otras skills (`analisis.md`, `requerimientos.md`, `comprador-y-monetizacion.md`, `costos-y-capital.md`).

## Estados
`Semilla` → `En análisis` → `Validando` → `Lista para construir` → `En desarrollo`.
Estados laterales: `Pausada` y `Descartada` (siempre con motivo).

## Operaciones

### Capturar (captura rápida)
Cuando el usuario solo quiere anotar una idea sin analizarla:
1. Crea el slug y la carpeta `ideas/<slug>/`.
2. Crea `brief.md` con la plantilla `references/plantilla-brief.md`, guardando la idea con las palabras del usuario.
3. Agrega la fila al índice con estado `Semilla`.
4. Responde con una línea de confirmación y ofrece correr `idea-a-negocio`.
No analices ni preguntes nada en esta operación.

### Listar
Muestra el índice como tabla, ordenado por puntaje (de mayor a menor) si hay puntajes, o por fecha si no. Permite filtrar por estado o sector.

### Actualizar estado
Cambia el estado en el índice y en `brief.md`, y agrega una línea al historial de la idea. Si el nuevo estado es `Pausada` o `Descartada`, pide o infiere el motivo y guárdalo.

### Priorizar y comparar
Puntúa cada idea de 1 a 5 en estos criterios y calcula el puntaje ponderado:

| Criterio | Peso | Pregunta guía |
|---|---|---|
| Dolor del cliente | 30 % | ¿Qué tan fuerte y frecuente es el problema? |
| Potencial de ingresos | 25 % | ¿Cuánto podría pagar el cliente y cuántos hay? |
| Facilidad de ejecución | 20 % | ¿Qué tan rápido y barato se puede construir un primer piloto? |
| Diferenciación | 15 % | ¿Qué tan difícil es copiarla o reemplazarla? |
| Encaje con el usuario | 10 % | ¿Encaja con sus capacidades, contactos y recursos? |

Puntaje = suma de (puntuación × peso). Muestra el desglose, no solo el total, y señala qué criterio pesa más en el resultado. Si faltan datos para puntuar un criterio, marca "sin datos" en lugar de adivinar. Cuando el usuario pida comparar, presenta una tabla con las ideas en columnas y los criterios en filas, y cierra con una recomendación razonada de cuál empezar primero.

### Archivar
Mueve la idea a estado `Descartada` con el motivo y lo aprendido. No borres su carpeta.

## Formato del índice
Respeta las columnas de `ideas/INDEX.md`: ID, Nombre, Slug, Estado, Fecha, Sector, Cliente objetivo, Hardware (sí/no/por definir), Puntaje, Próximo paso. El ID es incremental (I-001, I-002...). No reutilices IDs.
