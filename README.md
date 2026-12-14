# Idea Lab

Entorno de trabajo para **Google Antigravity** que convierte tus ideas en proyectos: las plantea mejor, define a quién se venden y cómo ganan dinero, propone rutas para lograrlas, sensores y hardware si hacen falta, precios actuales, capital inicial y requerimientos.

Preparado y verificado contra la documentación oficial de Antigravity (skills, reglas y AGENTS.md) el 2026-11-25.

## Instalación (3 pasos)

1. **Descomprime** el zip. Obtendrás la carpeta `idea-lab`.
2. **Ábrela como workspace** en Antigravity (Archivo, Abrir carpeta, selecciona `idea-lab`). Antigravity detecta solo `AGENTS.md` y la carpeta `.agents/`.
3. **Verifica** que cargó: en el panel del agente, menú **...**, **Customizations**. Deberías ver 15 skills y 2 reglas. Si quieres una comprobación extra, ejecuta en una terminal dentro de la carpeta:
   ```
   python scripts/verificar-entorno.py
   ```

## Cómo usarlo

Dile al agente tu idea, dictada o escrita, con tus propias palabras. Por ejemplo:

> "Tengo una idea: una app que avise a los dueños de bodegas cuando se dañe la cadena de frío..."

El agente activa solo la skill adecuada. También puedes invocarla a mano escribiendo `/nombre-de-la-skill` en el mensaje (en la app; en la CLI cada skill se convierte automáticamente en un comando).

| Lo que quieres | Skill |
|---|---|
| Plantear mejor una idea y analizarla completa | `/idea-a-negocio` |
| Saber a quién venderle, quién paga y cómo gana dinero | `/comprador-y-monetizacion` |
| Sensores, hardware, precios actuales y capital inicial | `/sensores-y-costos` |
| Requerimientos, historias de usuario, alcance del MVP | `/requerimientos` |
| Guardar, listar, comparar y priorizar ideas | `/banco-de-ideas` |
| Buscar e instalar más skills | `/find-skills` |

**Profundización (solo cuando la pidas):** `/startup-design` (plan de negocio completo por fases), `/startup-competitors`, `/startup-positioning`, `/foundation-lean-canvas`, `/discover-market-sizing`, `/deliver-prd`, `/deliver-user-stories`, `/deliver-acceptance-criteria`, `/deliver-edge-cases`.

## Qué pasa con cada idea

Cada idea vive en `ideas/<nombre-de-la-idea>/` con estos documentos:

- `brief.md`: tu idea con tus palabras.
- `analisis.md`: el análisis completo (versión mejorada, cliente, venta, rutas, rentabilidad, riesgos, próximos pasos).
- `comprador-y-monetizacion.md`: quién paga y el modelo de ingresos.
- `costos-y-capital.md`: sensores, lista de materiales, precios con fuente y fecha, capital inicial en tres escenarios. Si la idea no necesita hardware, no se genera.
- `requerimientos.md`: requisitos funcionales y no funcionales, historias, criterios y casos borde.

`ideas/INDEX.md` es el índice de todas tus ideas con su estado y puntaje.

## Cómo está organizado

```
idea-lab/
├── AGENTS.md                  Reglas siempre activas y mapa de skills
├── README.md
├── THIRD_PARTY.md             Origen y versión de las skills de terceros
├── .agents/
│   ├── rules/                 Reglas modulares (formato, precios y fuentes)
│   └── skills/                15 skills (5 propias + 10 de terceros)
├── ideas/                     Tu banco de ideas
├── licenses/                  Licencias originales
└── scripts/verificar-entorno.py
```

## Personalizar

- **Moneda, país y nivel técnico:** edita la sección "Preferencias del usuario" al final de `AGENTS.md`.
- **Más skills:** pídele al agente que use `find-skills`, o instala desde la terminal:
  ```
  npx skills add <usuario>/<repositorio> --agent antigravity
  ```
  Eso las instala en `.agents/skills/` de tu proyecto. Revisa el contenido de cualquier skill de terceros antes de activarla.
- **Reglas:** cada archivo de `.agents/rules/` debe empezar con un bloque `trigger` válido (`always_on`, `model_decision`, `glob` o `manual`). Si falta o está mal escrito, Antigravity descarta la regla en silencio. El script de verificación lo comprueba.

## Notas de compatibilidad

- **Carpeta `.agents` (plural):** es la ruta por defecto de Antigravity actual. Si usas una versión antigua que solo lee `.agent` (singular), renombra la carpeta `.agents` a `.agent`.
- **Sin workflows:** Antigravity marcó los workflows como obsoletos y recomienda usar skills. Por eso todos los "comandos" de este entorno son skills.
- **Límites:** cada archivo de reglas se trunca a los 24 KB y las reglas siempre activas comparten un presupuesto de 20.000 tokens. `AGENTS.md` está muy por debajo.

## Qué no incluye

Los plugins **venture**, **Founder OS** y **Product Management** que aparecían en el catálogo de tu organización en Claude no se pueden exportar, así que no están aquí. Sus funciones principales quedan cubiertas por las skills propias y por `startup-design`, `startup-competitors` y las skills `deliver-*` de este entorno.

## Licencias

Las skills de terceros conservan sus licencias originales (MIT y Apache-2.0), incluidas en `licenses/`. Detalle y versiones exactas en `THIRD_PARTY.md`.
