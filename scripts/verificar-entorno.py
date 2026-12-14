#!/usr/bin/env python3
"""Verifica que el workspace cumple las reglas de Google Antigravity.

Comprueba:
  - AGENTS.md existe y pesa menos de 24 KB.
  - Cada regla en .agents/rules/*.md tiene frontmatter con un `trigger` valido
    (y `description` cuando es model_decision, `globs` cuando es glob).
  - Cada skill en .agents/skills/<carpeta>/SKILL.md tiene frontmatter con
    `description`, y `name` (si existe) coincide con la carpeta y no se repite.
  - Los archivos referenciados como references/... dentro de cada SKILL.md existen.
  - Existen ideas/INDEX.md y la carpeta ideas/.

Uso (desde la carpeta idea-lab):  python scripts/verificar-entorno.py
Solo usa la biblioteca estandar de Python 3.8+.
"""
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
VALID_TRIGGERS = {"always_on", "model_decision", "glob", "manual"}
LIMITE_REGLA_BYTES = 24_000

errores, avisos = [], []


def frontmatter(texto):
    """Devuelve (dict, cuerpo) leyendo un bloque YAML simple al inicio."""
    if not texto.startswith("---"):
        return None, texto
    m = re.match(r"^---\r?\n(.*?)\r?\n---\r?\n?(.*)$", texto, re.S)
    if not m:
        return None, texto
    datos, clave = {}, None
    for linea in m.group(1).splitlines():
        kv = re.match(r"^([A-Za-z_][\w-]*):\s*(.*)$", linea)
        if kv and not linea.startswith((" ", "\t")):
            clave = kv.group(1)
            valor = kv.group(2).strip()
            if len(valor) >= 2 and valor[0] == valor[-1] and valor[0] in "\"'":
                valor = valor[1:-1]
            datos[clave] = valor
        elif clave and linea.strip():
            datos[clave] = (datos.get(clave, "") + " " + linea.strip()).strip()
    return datos, m.group(2)


def leer(ruta):
    return ruta.read_text(encoding="utf-8")


# 1. AGENTS.md
agents = RAIZ / "AGENTS.md"
if not agents.exists():
    errores.append("Falta AGENTS.md en la raiz.")
else:
    peso = agents.stat().st_size
    if peso > LIMITE_REGLA_BYTES:
        errores.append(f"AGENTS.md pesa {peso} bytes (limite {LIMITE_REGLA_BYTES}).")
    fm, _ = frontmatter(leer(agents))
    if fm is not None:
        avisos.append("AGENTS.md no debe llevar frontmatter; Antigravity lo trata como texto.")

# 2. Reglas
carpeta_reglas = RAIZ / ".agents" / "rules"
reglas = sorted(carpeta_reglas.glob("*.md")) if carpeta_reglas.exists() else []
for r in reglas:
    nombre = r.relative_to(RAIZ).as_posix()
    if r.stat().st_size > LIMITE_REGLA_BYTES:
        errores.append(f"{nombre}: supera {LIMITE_REGLA_BYTES} bytes y se truncaria.")
    fm, _ = frontmatter(leer(r))
    if fm is None:
        errores.append(f"{nombre}: sin frontmatter; Antigravity descartaria la regla.")
        continue
    trig = fm.get("trigger")
    if trig not in VALID_TRIGGERS:
        errores.append(f"{nombre}: trigger invalido o ausente ({trig!r}). Validos: {sorted(VALID_TRIGGERS)}")
        continue
    if trig == "model_decision" and not fm.get("description"):
        errores.append(f"{nombre}: model_decision requiere description.")
    if trig == "glob" and not (fm.get("globs") or fm.get("glob")):
        errores.append(f"{nombre}: glob requiere globs.")
if carpeta_reglas.exists():
    for sub in carpeta_reglas.iterdir():
        if sub.is_dir():
            avisos.append(f"{sub.relative_to(RAIZ).as_posix()}: Antigravity ignora subcarpetas dentro de rules/.")

# 3. Skills
carpeta_skills = RAIZ / ".agents" / "skills"
skills = sorted(p for p in carpeta_skills.iterdir() if p.is_dir()) if carpeta_skills.exists() else []
nombres = {}
for s in skills:
    md = s / "SKILL.md"
    nombre = s.relative_to(RAIZ).as_posix()
    if not md.exists():
        errores.append(f"{nombre}: falta SKILL.md.")
        continue
    texto = leer(md)
    fm, cuerpo = frontmatter(texto)
    if fm is None:
        errores.append(f"{nombre}/SKILL.md: sin frontmatter YAML.")
        continue
    if not fm.get("description"):
        errores.append(f"{nombre}/SKILL.md: falta description (obligatorio).")
    nom = fm.get("name", s.name)
    if nom != s.name:
        avisos.append(f"{nombre}: name '{nom}' no coincide con la carpeta '{s.name}'.")
    if nom in nombres:
        errores.append(f"Nombre de skill repetido: {nom} ({nombres[nom]} y {nombre}).")
    nombres[nom] = nombre
    # referencias locales a references/...
    for ref in set(re.findall(r"`(references/[^`\s]+\.md)`", cuerpo)):
        if "{" in ref or "<" in ref:
            continue
        if not (s / ref).exists():
            errores.append(f"{nombre}/SKILL.md: referencia rota -> {ref}")
    # referencias entre skills: ../otra-skill/references/x.md
    for ref in set(re.findall(r"`(\.\./[^`\s]+\.md)`", cuerpo)):
        if "{" in ref or "<" in ref:
            continue
        if not (s / ref).resolve().exists():
            errores.append(f"{nombre}/SKILL.md: referencia rota -> {ref}")

# 4. Estructura de ideas
if not (RAIZ / "ideas" / "INDEX.md").exists():
    errores.append("Falta ideas/INDEX.md.")

# Informe
print("=" * 60)
print("Verificacion del entorno Idea Lab")
print("=" * 60)
print(f"AGENTS.md ........ {'OK' if agents.exists() else 'FALTA'}")
print(f"Reglas ........... {len(reglas)}")
print(f"Skills ........... {len(skills)}")
for s in skills:
    print(f"   - {s.name}")
if avisos:
    print("\nAvisos:")
    for a in avisos:
        print(f"   ! {a}")
if errores:
    print("\nERRORES:")
    for e in errores:
        print(f"   x {e}")
    print(f"\nResultado: {len(errores)} error(es). Corrigelos antes de usar el entorno.")
    sys.exit(1)
print("\nResultado: todo correcto. El entorno esta listo para abrirse en Antigravity.")
