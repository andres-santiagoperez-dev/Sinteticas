---
name: requerimientos
description: Crea el documento de requerimientos de una idea o aplicación - alcance, actores, requisitos funcionales y no funcionales con prioridad, historias de usuario, criterios de aceptación, casos borde, requisitos de datos e integraciones, trazabilidad y preguntas abiertas. Úsala cuando el usuario pida requerimientos, especificación, historias de usuario, alcance de un MVP, PRD o convertir una idea en algo construible.
---

# Requerimientos

Convierte una idea en requisitos claros, atómicos y verificables, listos para que alguien los construya.

## Entrada
1. Busca `ideas/<slug>/analisis.md`. Si existe, úsalo como fuente: el alcance, el cliente y las rutas ya están definidos ahí.
2. Si no existe análisis, trabaja con lo que dijo el usuario. Si la idea es muy vaga, sugiere correr primero `idea-a-negocio`, pero no bloquees al usuario si insiste en seguir.
3. Pregunta como máximo 3 cosas, solo si cambian el resultado (por ejemplo: plataforma, roles de usuario, integraciones obligatorias). Lo demás, supuesto.

## Proceso
1. **Alcance y objetivos.** Qué problema resuelve, qué resultado se espera, qué queda fuera y qué métricas indicarán éxito.
2. **Actores y roles.** Quién usa el sistema, quién lo administra, qué sistemas externos intervienen.
3. **Requisitos funcionales (RF).** Un requisito por fila, con ID estable (RF-001), descripción, prioridad MoSCoW (Debe, Debería, Podría, No por ahora) y criterio de aceptación breve.
4. **Requisitos no funcionales (RNF).** Rendimiento, disponibilidad, seguridad, privacidad y protección de datos personales, accesibilidad, idiomas, compatibilidad de dispositivos, escalabilidad. Cada uno con un valor medible (por ejemplo: "responde en menos de 2 segundos para el 95 % de las consultas").
5. **Datos e integraciones.** Qué datos se capturan, de dónde vienen, quién los ve, cuánto tiempo se guardan, y qué APIs o sistemas externos se conectan.
6. **Requisitos de hardware (solo si aplica).** Variables a medir, precisión, conectividad, alimentación y entorno. El detalle de componentes y costos vive en `sensores-y-costos`.
7. **Historias de usuario.** Usa la skill `deliver-user-stories` como base (formato persona, acción, beneficio) y respóndelas en español.
8. **Criterios de aceptación.** Para las historias de prioridad "Debe", usa `deliver-acceptance-criteria` (Dado, Cuando, Entonces).
9. **Casos borde y errores.** Para los flujos críticos, usa `deliver-edge-cases`.
10. **Trazabilidad.** Tabla que enlaza cada objetivo con los RF/RNF que lo cumplen, para detectar huecos y requisitos sin propósito.
11. **Supuestos, riesgos y preguntas abiertas.**
12. Si el usuario pide un documento formal de producto, genera un PRD con `deliver-prd` y reutiliza lo anterior en lugar de repetirlo.

## Reglas de calidad de un requisito
- **Atómico:** una sola cosa por requisito. Si contiene "y" o "o" que esconden dos obligaciones, divídelo.
- **Verificable:** alguien debe poder probar si se cumple. Evita palabras vagas como "rápido", "fácil", "intuitivo", "robusto" sin un número o criterio.
- **Sin solución escondida:** describe el qué, no el cómo (salvo restricciones reales de tecnología).
- **Con prioridad e ID estable:** los IDs no se reutilizan ni se renumeran.
- **Consistente:** que no haya dos requisitos que se contradigan.

## Salida
Guarda el resultado en `ideas/<slug>/requerimientos.md` usando `references/plantilla-requerimientos.md`. Actualiza el estado de la idea en el índice si corresponde (`banco-de-ideas`). En el chat, resume: cantidad de requisitos por prioridad, los 3 más críticos y las preguntas abiertas que bloquean el desarrollo.
