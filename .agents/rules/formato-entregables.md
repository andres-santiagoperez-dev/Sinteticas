---
trigger: model_decision
description: "Aplica al crear o actualizar documentos dentro de la carpeta ideas/: análisis de ideas, requerimientos, costos y capital, modelo de ingresos."
---

# Formato de los entregables

1. **Archivos en Markdown**, en `ideas/<slug>/`, con nombres fijos: `brief.md`, `analisis.md`, `requerimientos.md`, `comprador-y-monetizacion.md`, `costos-y-capital.md`.
2. **Encabezado de estado** al inicio de cada documento:
   - Idea, fecha (formato AAAA-MM-DD), versión y estado (`borrador`, `revisado` o `aprobado`).
3. **Tablas para comparar** (rutas, modelos de ingreso, sensores, escenarios de capital); **prosa para explicar**. No conviertas todo en viñetas.
4. **Supuestos y preguntas abiertas** siempre en su propia sección al final, numerados (S1, S2... y P1, P2...).
5. **Resumen ejecutivo** de máximo 5 líneas al inicio de `analisis.md`.
6. Cuando actualices un documento existente, agrega una línea al "Historial de cambios" al final en lugar de reescribirlo en silencio.
7. Al terminar, resume en el chat lo esencial y da la ruta del archivo; no pegues el documento completo.
