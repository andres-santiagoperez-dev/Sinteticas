"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls, useGLTF, useTexture } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { useStadium } from "@/context/stadium-store";
import { Court, PitchSectorId, VenueZone } from "@/data/mock-complex";
import { Compass, Eye, Moon, Pause, Play, Sun } from "lucide-react";

type CameraPreset = "stadium" | "aerial" | "pitch";
type SceneLightingMode = "auto" | "day" | "night";

interface StadiumScene3DProps {
  onSelectCourt?: (courtId: string) => void;
  heightClass?: string;
  replayKey?: number;
  fullscreen?: boolean;
  focusedCourtId?: string | null;
  editorMode?: boolean;
}

/** Convierte coordenadas del plano 2D (980x620) a mundo 3D centrado */
function toWorld(x: number, y: number, w: number, h: number) {
  const scale = 0.042;
  const cx = (x + w / 2 - 490) * scale;
  const cz = (y + h / 2 - 310) * scale;
  const ww = w * scale;
  const wd = h * scale;
  return { cx, cz, ww, wd };
}

/** Convierte centro 3D (wx, wz) a origen (x, y) del plano 2D con snap a grilla de 4px */
function worldToMap(wx: number, wz: number, w: number, h: number) {
  const scale = 0.042;
  const x = Math.round((wx / scale + 490 - w / 2) / 4) * 4;
  const y = Math.round((wz / scale + 310 - h / 2) / 4) * 4;
  return { x, y };
}

/** Genera textura procedural de césped sintético rayado + líneas blancas nítidas */
function createTurfTexture(sport: Court["sport"], status: "disponible" | "ocupada" | "mantenimiento") {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const stripes = 14;
  const stripeW = canvas.width / stripes;

  for (let i = 0; i < stripes; i++) {
    if (sport === "padel") {
      ctx.fillStyle =
        status === "disponible"
          ? i % 2 === 0
            ? "#2563EB"
            : "#1D4ED8"
          : status === "mantenimiento"
            ? "#443A22"
            : "#1E293B";
    } else if (sport === "tenis") {
      ctx.fillStyle =
        status === "disponible"
          ? i % 2 === 0
            ? "#B45309"
            : "#9A3412"
          : status === "mantenimiento"
            ? "#443A22"
            : "#3B1D14";
    } else if (sport === "voley") {
      ctx.fillStyle =
        status === "disponible"
          ? i % 2 === 0
            ? "#5B21B6"
            : "#4C1D95"
          : status === "mantenimiento"
            ? "#443A22"
            : "#231538";
    } else {
      ctx.fillStyle =
        status === "disponible"
          ? i % 2 === 0
            ? "#1DA653"
            : "#168441"
          : status === "mantenimiento"
            ? i % 2 === 0
              ? "#3A311D"
              : "#2C2414"
            : i % 2 === 0
              ? "#1A3225"
              : "#14271D";
    }
    ctx.fillRect(i * stripeW, 0, stripeW + 1, canvas.height);
  }

  // Micro-textura sintética
  ctx.fillStyle = "rgba(255,255,255,0.03)";
  for (let i = 0; i < 1600; i++) {
    const rx = (i * 73) % canvas.width;
    const ry = (i * 137) % canvas.height;
    ctx.fillRect(rx, ry, 2, 2);
  }

  // Líneas de campo
  ctx.strokeStyle =
    status === "disponible" ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.45)";
  ctx.lineWidth = 7;

  const pad = 28;
  const pw = canvas.width - pad * 2;
  const ph = canvas.height - pad * 2;

  ctx.strokeRect(pad, pad, pw, ph);

  if (sport === "padel" || sport === "tenis") {
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, pad);
    ctx.lineTo(canvas.width / 2, pad + ph);
    ctx.stroke();

    const srv = pw * 0.22;
    const alley = sport === "tenis" ? ph * 0.13 : 0;
    if (sport === "tenis") {
      ctx.beginPath();
      ctx.moveTo(pad, pad + alley);
      ctx.lineTo(pad + pw, pad + alley);
      ctx.moveTo(pad, pad + ph - alley);
      ctx.lineTo(pad + pw, pad + ph - alley);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(pad + srv, pad + alley);
    ctx.lineTo(pad + srv, pad + ph - alley);
    ctx.moveTo(pad + pw - srv, pad + alley);
    ctx.lineTo(pad + pw - srv, pad + ph - alley);
    ctx.moveTo(pad + srv, canvas.height / 2);
    ctx.lineTo(pad + pw - srv, canvas.height / 2);
    ctx.stroke();
  } else if (sport === "voley") {
    // Línea central bajo la red + líneas de ataque (3m)
    const attackOffset = pw * 0.17;
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, pad);
    ctx.lineTo(canvas.width / 2, pad + ph);
    ctx.moveTo(canvas.width / 2 - attackOffset, pad);
    ctx.lineTo(canvas.width / 2 - attackOffset, pad + ph);
    ctx.moveTo(canvas.width / 2 + attackOffset, pad);
    ctx.lineTo(canvas.width / 2 + attackOffset, pad + ph);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, pad);
    ctx.lineTo(canvas.width / 2, pad + ph);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height / 2, 72, 0, Math.PI * 2);
    ctx.stroke();

    const boxW = pw * 0.14;
    const boxH = ph * 0.52;
    ctx.strokeRect(pad, canvas.height / 2 - boxH / 2, boxW, boxH);
    ctx.strokeRect(pad + pw - boxW, canvas.height / 2 - boxH / 2, boxW, boxH);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Genera etiqueta 3D auto-ajustada al texto con ancla inferior hacia la cancha */
function createCourtBadgeTexture(
  label: string,
  status: "disponible" | "ocupada" | "mantenimiento",
  selected: boolean
) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;

  ctx.font = "600 32px system-ui, -apple-system, Segoe UI, sans-serif";
  const textWidth = ctx.measureText(label).width;
  const w = Math.min(488, Math.max(200, Math.ceil(textWidth + 82)));
  const h = 76;
  const x = (canvas.width - w) / 2;
  const y = 16;
  const r = h / 2;

  const bg = selected
    ? "#1f242c"
    : status === "disponible"
      ? "#14161a"
      : status === "mantenimiento"
        ? "#1f1a14"
        : "#1c1417";
  const border = selected
    ? "rgba(255,255,255,0.62)"
    : "rgba(255,255,255,0.22)";
  const dot =
    status === "disponible" ? "#10b981" : status === "mantenimiento" ? "#f59e0b" : "#f43f5e";

  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + w / 2 + 10, y + h);
  ctx.lineTo(x + w / 2, y + h + 13);
  ctx.lineTo(x + w / 2 - 10, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();

  ctx.fillStyle = bg;
  ctx.globalAlpha = 0.92;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineWidth = selected ? 3 : 2;
  ctx.strokeStyle = border;
  ctx.stroke();

  // Punto discreto de estado
  ctx.beginPath();
  ctx.arc(x + 32, y + h / 2, 8.5, 0, Math.PI * 2);
  ctx.fillStyle = dot;
  ctx.fill();

  // Texto centrado respecto al área restante
  ctx.fillStyle = "#f4f4f6";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(label, x + 52, y + h / 2 + 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Genera textura rayada oscura para distinguir sectores ocupados sin teñir el césped de marrón */
function createOccupiedSectorTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "rgba(15, 18, 24, 0.72)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(244, 63, 94, 0.28)";
  ctx.lineWidth = 10;
  for (let i = -canvas.height; i < canvas.width + canvas.height; i += 28) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + canvas.height, canvas.height);
    ctx.stroke();
  }

  // Etiqueta central discreta "OCUPADO"
  const bw = 166;
  const bh = 42;
  const bx = (canvas.width - bw) / 2;
  const by = (canvas.height - bh) / 2;
  ctx.fillStyle = "rgba(20, 22, 26, 0.88)";
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 21);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(244, 63, 94, 0.7)";
  ctx.stroke();

  ctx.fillStyle = "#fda4af";
  ctx.font = "700 20px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("OCUPADO", canvas.width / 2, canvas.height / 2 + 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Genera textura arquitectónica de piso urbano, adoquines, áreas verdes, senderos y parqueaderos */
function createComplexFloorTexture(isMonaco: boolean, isDay: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;

  // Mapea coordenadas del mundo 3D (plane 60x44 centrado en [0, 0.5]) al lienzo 1024x1024
  const pxX = (wx: number) => ((wx + 30) / 60) * 1024;
  const pxY = (wz: number) => ((wz + 21.5) / 44) * 1024;
  const fillWorldRect = (x1: number, z1: number, x2: number, z2: number, fill: string) => {
    const x = pxX(x1);
    const y = pxY(z1);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, pxX(x2) - x, pxY(z2) - y);
  };
  const strokeWorldRect = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    stroke: string,
    lineWidth = 2
  ) => {
    const x = pxX(x1);
    const y = pxY(z1);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.strokeRect(x, y, pxX(x2) - x, pxY(z2) - y);
  };
  const drawPavedWalkway = (x1: number, z1: number, x2: number, z2: number, warmPlaza = false) => {
    const x = pxX(x1);
    const y = pxY(z1);
    const w = pxX(x2) - x;
    const h = pxY(z2) - y;
    ctx.fillStyle = isDay
      ? warmPlaza
        ? "#9a8a78"
        : "#94a3b8"
      : warmPlaza
        ? "#3b424c"
        : "#4b5563";
    ctx.fillRect(x, y, w, h);

    // Junta sutil de adoquines
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    const step = 10;
    ctx.fillStyle = isDay
      ? "rgba(255,255,255,0.12)"
      : warmPlaza
        ? "rgba(255,255,255,0.035)"
        : "rgba(255,255,255,0.05)";
    for (let gx = Math.floor(x); gx < x + w; gx += step) {
      for (let gy = Math.floor(y); gy < y + h; gy += step) {
        if (((Math.floor(gx / step) + Math.floor(gy / step)) & 1) === 0) {
          ctx.fillRect(gx + 1, gy + 1, step - 2, step - 2);
        }
      }
    }
    ctx.restore();
    strokeWorldRect(
      x1,
      z1,
      x2,
      z2,
      isDay ? "rgba(226, 232, 240, 0.55)" : "rgba(203, 213, 225, 0.34)",
      2
    );
  };

  // Base exterior del predio (pradera diurna vs parque nocturno)
  ctx.fillStyle = isDay ? "#2f5d38" : "#102119";
  ctx.fillRect(0, 0, 1024, 1024);

  const lawnColor = isDay ? "#3a7d46" : "#183b25";
  const lawnStripe = isDay ? "rgba(187, 247, 208, 0.085)" : "rgba(34, 197, 94, 0.045)";
  const asphaltColor = isDay ? "#334155" : "#19212c";
  const stallLineColor = isDay ? "rgba(255, 255, 255, 0.8)" : "rgba(241, 245, 249, 0.58)";

  if (isMonaco) {
    // 1. Pradera verde cuidada del complejo (con franjas sutiles de corte)
    fillWorldRect(-20.0, -10.5, 25.2, 13.8, lawnColor);
    for (let wx = -20; wx < 25; wx += 1.6) {
      fillWorldRect(wx, -10.5, Math.min(wx + 0.8, 25.2), 13.8, lawnStripe);
    }

    // 2. Zonas de asfalto vial y parqueaderos (Norte y Costado Occidental)
    fillWorldRect(-26.2, -13.9, 19.4, -10.15, asphaltColor);
    fillWorldRect(-26.2, -13.9, -19.25, 13.5, asphaltColor);

    // Líneas blancas de parqueo norte (detrás de recepción y fútbol)
    ctx.strokeStyle = stallLineColor;
    ctx.lineWidth = 2;
    for (let bx = -18.8; bx <= 18.8; bx += 1.95) {
      const lx = pxX(bx);
      ctx.beginPath();
      ctx.moveTo(lx, pxY(-13.45));
      ctx.lineTo(lx, pxY(-10.35));
      ctx.stroke();
    }

    // Líneas blancas de parqueo occidental (espacio amplio para autos, motos y PMR)
    for (let bz = -11.5; bz <= 12.2; bz += 1.95) {
      const ly = pxY(bz);
      ctx.beginPath();
      ctx.moveTo(pxX(-25.4), ly);
      ctx.lineTo(pxX(-20.1), ly);
      ctx.stroke();
    }
    // Bahía azul de accesibilidad (costado inferior izquierdo)
    fillWorldRect(
      -25.35,
      6.45,
      -20.15,
      8.3,
      isDay ? "rgba(37, 99, 235, 0.52)" : "rgba(37, 99, 235, 0.38)"
    );
    strokeWorldRect(-25.35, 6.45, -20.15, 8.3, "rgba(147, 197, 253, 0.85)", 2.5);
    ctx.fillStyle = "rgba(248, 250, 252, 0.92)";
    ctx.beginPath();
    ctx.arc(pxX(-22.75), pxY(7.38), 7, 0, Math.PI * 2);
    ctx.fill();

    // Línea de borde vial
    strokeWorldRect(-26.2, -13.9, -19.25, 13.5, "rgba(226, 232, 240, 0.3)", 2);

    // 3. Red de senderos adoquinados peatonales conectando parqueaderos, edificios y canchas
    drawPavedWalkway(-19.25, -10.5, -18.65, 13.15); // Andén oeste junto a edificios
    drawPavedWalkway(-8.24, -10.5, -6.78, 13.15); // Bulevar peatonal central N-S
    drawPavedWalkway(-8.24, -10.48, 19.28, -9.86); // Sendero norte hacia pádel y fútbol
    drawPavedWalkway(-18.72, -3.65, -8.2, 1.96, true); // Plazoleta cafetería y food truck
    drawPavedWalkway(-18.72, 7.98, -8.2, 8.62); // Paso sur hacia lounge
    drawPavedWalkway(-8.24, 5.76, 19.28, 6.48); // Bulevar transversal central E-O
    drawPavedWalkway(18.08, -10.48, 19.28, 13.15); // Paseo este frente a graderías
    drawPavedWalkway(-8.24, 12.34, 19.28, 13.15); // Paseo perimetral sur
  } else {
    // Sedes secundarias: pradera deportiva + paseo adoquinado perimetral limpio
    fillWorldRect(-21.2, -13.4, 21.2, 13.4, lawnColor);
    for (let wx = -21; wx < 21; wx += 1.8) {
      fillWorldRect(wx, -13.4, Math.min(wx + 0.9, 21.2), 13.4, lawnStripe);
    }
    drawPavedWalkway(-20.4, -12.6, 20.4, -11.4);
    drawPavedWalkway(-20.4, 8.8, 20.4, 12.6);
    drawPavedWalkway(-20.4, -12.6, -18.8, 12.6);
    drawPavedWalkway(18.8, -12.6, 20.4, 12.6);
  }

  // Halo cálido solo de noche en terraza/cafetería
  if (!isDay) {
    const glowCx = pxX(-12.5);
    const glowCy = pxY(-0.8);
    const warmGlow = ctx.createRadialGradient(glowCx, glowCy, 10, glowCx, glowCy, 120);
    warmGlow.addColorStop(0, "rgba(251, 191, 36, 0.2)");
    warmGlow.addColorStop(1, "rgba(251, 191, 36, 0)");
    ctx.fillStyle = warmGlow;
    ctx.fillRect(glowCx - 130, glowCy - 130, 260, 260);
  }

  // Fundido elíptico perimetral hacia el color del horizonte para eliminar bordes vacíos
  const horizonHex = isDay ? "203, 229, 255" : "10, 26, 40";
  const fadeCx = pxX(isMonaco ? -0.5 : 0);
  const fadeCy = pxY(isMonaco ? -0.3 : 0);
  const fadeRx = ((isMonaco ? 30.8 : 26.2) / 60) * 1024;
  const fadeRz = ((isMonaco ? 19.6 : 17.4) / 44) * 1024;
  ctx.save();
  ctx.translate(fadeCx, fadeCy);
  ctx.scale(fadeRx, fadeRz);
  const edgeFade = ctx.createRadialGradient(0, 0, isMonaco ? 0.85 : 0.78, 0, 0, 1.0);
  edgeFade.addColorStop(0, `rgba(${horizonHex}, 0)`);
  edgeFade.addColorStop(0.55, `rgba(${horizonHex}, 0.52)`);
  edgeFade.addColorStop(1, `rgba(${horizonHex}, 1)`);
  ctx.fillStyle = edgeFade;
  ctx.fillRect(-1.5, -1.5, 3, 3);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Cúpula de cielo dinámico (noche crepuscular con estrellas vs cielo despejado de día) */
function TwilightSkyDome({ isDay }: { isDay: boolean }) {
  const skyMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uDayFactor: { value: isDay ? 1.0 : 0.0 },
          uTopColor: { value: new THREE.Color("#071324") },
          uMidColor: { value: new THREE.Color("#10273c") },
          uHorizonColor: { value: new THREE.Color("#0a1a28") },
          uHorizonGlowColor: { value: new THREE.Color("#164038") },
          uDayTopColor: { value: new THREE.Color("#1d64b8") },
          uDayMidColor: { value: new THREE.Color("#60a5fa") },
          uDayHorizonColor: { value: new THREE.Color("#cbe5ff") },
          uDayWarmGlowColor: { value: new THREE.Color("#eef6ff") },
        },
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vWorldPos = worldPos.xyz;
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: `
          uniform float uDayFactor;
          uniform vec3 uTopColor;
          uniform vec3 uMidColor;
          uniform vec3 uHorizonColor;
          uniform vec3 uHorizonGlowColor;
          uniform vec3 uDayTopColor;
          uniform vec3 uDayMidColor;
          uniform vec3 uDayHorizonColor;
          uniform vec3 uDayWarmGlowColor;
          varying vec3 vWorldPos;

          float hash21(vec2 p) {
            p = fract(p * vec2(123.34, 456.21));
            p += dot(p, p + 45.32);
            return fract(p.x * p.y);
          }

          void main() {
            vec3 dir = normalize(vWorldPos);
            float h = clamp(dir.y, -0.3, 1.0);
            vec3 nightCol = mix(uHorizonColor, uMidColor, smoothstep(-0.04, 0.28, h));
            nightCol = mix(nightCol, uTopColor, smoothstep(0.24, 0.85, h));

            float horizonBand = exp(-abs(h - 0.04) * 12.0);
            nightCol = mix(nightCol, uHorizonGlowColor, horizonBand * 0.45 * smoothstep(-0.05, 0.03, h));

            if (h > 0.16 && uDayFactor < 0.99) {
              vec2 starGrid = floor(dir.xz / max(0.22, dir.y) * 55.0);
              float n = hash21(starGrid);
              if (n > 0.992) {
                float twinkle = smoothstep(0.16, 0.55, h) * 0.65 * (1.0 - uDayFactor);
                nightCol += vec3(0.75, 0.88, 1.0) * twinkle;
              }
            }

            vec3 dayCol = mix(uDayHorizonColor, uDayMidColor, smoothstep(-0.04, 0.3, h));
            dayCol = mix(dayCol, uDayTopColor, smoothstep(0.26, 0.88, h));
            dayCol = mix(dayCol, uDayWarmGlowColor, horizonBand * 0.35 * smoothstep(-0.05, 0.03, h));

            gl_FragColor = vec4(mix(nightCol, dayCol, uDayFactor), 1.0);
          }
        `,
      }),
    [isDay]
  );

  useEffect(() => {
    return () => {
      skyMaterial.dispose();
    };
  }, [skyMaterial]);

  return (
    <mesh material={skyMaterial}>
      <sphereGeometry args={[135, 32, 24]} />
    </mesh>
  );
}

/** Niebla atmosférica calibrada por relación de aspecto para mantener nítido el complejo en desktop y móvil */
function DynamicSceneFog({ isDay }: { isDay: boolean }) {
  const { size } = useThree();
  const isPortrait = size.width / Math.max(1, size.height) < 0.85;
  return (
    <fog
      attach="fog"
      args={[isDay ? "#cbe5ff" : "#0a1a28", isPortrait ? 84 : 48, isPortrait ? 142 : 98]}
    />
  );
}

/** Cortina / pared de humo procedural alrededor del perímetro exterior para ocultar el vacío */
function PerimeterSmokeRing({
  isMonaco,
  isDay,
  reducedMotion,
}: {
  isMonaco: boolean;
  isDay: boolean;
  reducedMotion: boolean;
}) {
  const innerRef = useRef<THREE.Mesh>(null);
  const outerRef = useRef<THREE.Mesh>(null);
  const centerX = isMonaco ? -0.5 : 0;
  const centerZ = isMonaco ? -0.3 : 0;

  const createSmokeMaterial = useMemo(
    () => (opacityMax: number, speed: number, baseHex: string, wispHex: string) =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
        uniforms: {
          uTime: { value: 0 },
          uOpacityMax: { value: opacityMax },
          uSpeed: { value: speed },
          uBaseColor: { value: new THREE.Color(baseHex) },
          uWispColor: { value: new THREE.Color(wispHex) },
          uCenter: { value: new THREE.Vector2(centerX, centerZ) },
        },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            vUv = uv;
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vWorldPos = worldPos.xyz;
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uOpacityMax;
          uniform float uSpeed;
          uniform vec3 uBaseColor;
          uniform vec3 uWispColor;
          uniform vec2 uCenter;
          varying vec2 vUv;
          varying vec3 vWorldPos;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }

          float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
              mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
              u.y
            );
          }

          float fbm(vec2 p) {
            float v = 0.0;
            float a = 0.52;
            for (int i = 0; i < 3; i++) {
              v += a * noise(p);
              p = p * 2.04 + vec2(11.3, 7.1);
              a *= 0.5;
            }
            return v;
          }

          void main() {
            float angle = vUv.x * 6.2831853;
            vec2 ringCoord = vec2(cos(angle), sin(angle)) * 3.4;
            float drift = uTime * uSpeed;
            float n1 = fbm(ringCoord + vec2(drift, vUv.y * 2.4));
            float n2 = fbm(ringCoord * 1.65 - vec2(drift * 0.7, vUv.y * 3.1));
            float smoke = clamp(n1 * 0.65 + n2 * 0.45, 0.0, 1.0);

            // Base densa pegada al suelo y bordes suaves en la parte alta
            float verticalMask = smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.28, 0.96, vUv.y));

            // Evita tapar el complejo si la cámara orbita baja justo frente a este tramo del anillo
            vec2 toFrag = normalize(vWorldPos.xz - uCenter);
            vec2 toCam = normalize(cameraPosition.xz - uCenter);
            float frontMask = smoothstep(0.75, 0.05, dot(toFrag, toCam));
            float camDistFade = smoothstep(10.0, 22.0, length(cameraPosition - vWorldPos));

            float alpha = verticalMask * mix(0.45, 1.0, smoke) * uOpacityMax * mix(0.22, 1.0, frontMask) * camDistFade;
            vec3 col = mix(uBaseColor, uWispColor, smoke);
            gl_FragColor = vec4(col, alpha);
          }
        `,
      }),
    [centerX, centerZ]
  );

  const innerMaterial = useMemo(
    () =>
      createSmokeMaterial(
        isDay ? 0.58 : 0.66,
        0.045,
        isDay ? "#d8ebff" : "#0b1f2e",
        isDay ? "#f8fafc" : "#183e40"
      ),
    [createSmokeMaterial, isDay]
  );

  const outerMaterial = useMemo(
    () =>
      createSmokeMaterial(
        isDay ? 0.78 : 0.84,
        -0.032,
        isDay ? "#cbe5ff" : "#0a1a28",
        isDay ? "#ffffff" : "#123036"
      ),
    [createSmokeMaterial, isDay]
  );

  useEffect(() => {
    return () => {
      innerMaterial.dispose();
      outerMaterial.dispose();
    };
  }, [innerMaterial, outerMaterial]);

  useFrame((_, rawDelta) => {
    if (reducedMotion) return;
    const delta = Math.min(rawDelta, 0.05);
    if (innerRef.current) {
      const mat = innerRef.current.material as THREE.ShaderMaterial;
      mat.uniforms.uTime.value += delta;
    }
    if (outerRef.current) {
      const mat = outerRef.current.material as THREE.ShaderMaterial;
      mat.uniforms.uTime.value += delta;
    }
  });

  const innerRx = isMonaco ? 29.6 : 24.6;
  const innerRz = isMonaco ? 17.8 : 15.8;
  const outerRx = isMonaco ? 33.2 : 28.0;
  const outerRz = isMonaco ? 20.6 : 18.6;

  return (
    <group position={[centerX, 0, centerZ]}>
      <mesh ref={innerRef} position={[0, 3.0, 0]} scale={[innerRx, 1, innerRz]} material={innerMaterial}>
        <cylinderGeometry args={[1, 1, 7.2, 64, 1, true]} />
      </mesh>
      <mesh ref={outerRef} position={[0, 4.6, 0]} scale={[outerRx, 1, outerRz]} material={outerMaterial}>
        <cylinderGeometry args={[1, 1, 11.4, 64, 1, true]} />
      </mesh>
    </group>
  );
}

useGLTF.preload("/models/arbol-frondoso.glb");

function ParkTreeFallback({ isDay = false }: { isDay?: boolean }) {
  return (
    <group>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.18, 1.44, 7]} />
        <meshStandardMaterial color={isDay ? "#5c4033" : "#2c241e"} roughness={0.95} />
      </mesh>
      <mesh position={[0, 1.95, 0]} castShadow>
        <dodecahedronGeometry args={[0.92, 1]} />
        <meshStandardMaterial color={isDay ? "#24633a" : "#173828"} roughness={0.9} />
      </mesh>
    </group>
  );
}

function ParkTreeGlb({ rotationY }: { rotationY: number }) {
  const { scene } = useGLTF("/models/arbol-frondoso.glb");
  const model = useMemo(() => {
    const copy = scene.clone(true);
    let idx = 0;
    copy.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = idx % 3 === 0;
        child.receiveShadow = true;
        idx += 1;
      }
    });
    return copy;
  }, [scene]);

  const glbScale = 0.44;
  return (
    <group
      position={[0.23 * glbScale, 0.118 * glbScale, -0.13 * glbScale]}
      rotation={[0, rotationY, 0]}
      scale={glbScale}
    >
      <primitive object={model} />
    </group>
  );
}

/** Árbol frondoso GLB real (/models/arbol-frondoso.glb) con sombra de contacto y fallback instantáneo */
function ParkTree({
  position,
  scale = 1,
  isDay = false,
}: {
  position: [number, number, number];
  scale?: number;
  isDay?: boolean;
}) {
  const rotationY = (position[0] * 1.37 + position[2] * 0.91) % (Math.PI * 2);
  return (
    <group position={position} scale={scale}>
      {/* Sombra de contacto en suelo */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.35, 16]} />
        <meshBasicMaterial color="#05080b" transparent opacity={isDay ? 0.24 : 0.4} />
      </mesh>
      <Suspense fallback={<ParkTreeFallback isDay={isDay} />}>
        <ParkTreeGlb rotationY={rotationY} />
      </Suspense>
    </group>
  );
}

/** Vehículo compacto low-poly estacionado */
function ParkedCar({
  position,
  color,
  rotationY = 0,
  isDay = false,
}: {
  position: [number, number, number];
  color: string;
  rotationY?: number;
  isDay?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.5, 0.42, 0.88]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.45} />
      </mesh>
      <mesh position={[-0.08, 0.68, 0]} castShadow>
        <boxGeometry args={[0.85, 0.3, 0.76]} />
        <meshStandardMaterial color="#0f172a" roughness={0.18} metalness={0.65} />
      </mesh>
      <mesh position={[0.76, 0.38, -0.26]}>
        <boxGeometry args={[0.04, 0.1, 0.16]} />
        <meshStandardMaterial
          color={isDay ? "#e2e8f0" : "#fef08a"}
          emissive="#fef08a"
          emissiveIntensity={isDay ? 0 : 1.6}
        />
      </mesh>
      <mesh position={[0.76, 0.38, 0.26]}>
        <boxGeometry args={[0.04, 0.1, 0.16]} />
        <meshStandardMaterial
          color={isDay ? "#e2e8f0" : "#fef08a"}
          emissive="#fef08a"
          emissiveIntensity={isDay ? 0 : 1.6}
        />
      </mesh>
    </group>
  );
}

/** Textura PBR normal/roughness clonada con repetición por escala sin mutar caché global */
function useTiledPbrMap(url: string, repeatX: number, repeatY: number) {
  const raw = useTexture(url);
  const map = useMemo(() => {
    const copy = raw.clone();
    copy.wrapS = THREE.RepeatWrapping;
    copy.wrapT = THREE.RepeatWrapping;
    copy.repeat.set(repeatX, repeatY);
    copy.needsUpdate = true;
    return copy;
  }, [raw, repeatX, repeatY]);

  useEffect(() => {
    return () => {
      map.dispose();
    };
  }, [map]);

  return map;
}

/** Letrero luminoso arquitectónico (RECEPCIÓN, CAFETERÍA, VESTIERES) con limpieza automática */
function SignPlaque({
  text,
  position,
  rotation = [0, 0, 0],
  width = 2.0,
  height = 0.48,
  isDay = false,
}: {
  text: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  width?: number;
  height?: number;
  isDay?: boolean;
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 84;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#0b1119";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
    ctx.font = "800 34px system-ui, -apple-system, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(254, 240, 138, 0.55)";
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, [text]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <boxGeometry args={[width, height, 0.08]} />
        <meshStandardMaterial color="#0f172a" roughness={0.45} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.045]}>
        <planeGeometry args={[width - 0.06, height - 0.06]} />
        <meshStandardMaterial
          map={texture}
          emissiveMap={texture}
          emissive="#ffffff"
          emissiveIntensity={isDay ? 0.1 : 0.78}
          roughness={0.25}
        />
      </mesh>
    </group>
  );
}

/** Motocicleta compacta estacionada */
function ParkedMotorcycle({
  position,
  rotationY = 0,
  color = "#38bdf8",
  isDay = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  color?: string;
  isDay?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {[-0.28, 0.28].map((ox, i) => (
        <mesh key={i} position={[ox, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.08, 10]} />
          <meshStandardMaterial color="#090d12" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 0.28, 0]} castShadow>
        <boxGeometry args={[0.58, 0.18, 0.18]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.5} />
      </mesh>
      <mesh position={[0.2, 0.42, 0]}>
        <boxGeometry args={[0.08, 0.14, 0.34]} />
        <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0.31, 0.35, 0]}>
        <sphereGeometry args={[0.045, 6, 6]} />
        <meshStandardMaterial
          color={isDay ? "#e2e8f0" : "#fef08a"}
          emissive="#fef08a"
          emissiveIntensity={isDay ? 0 : 1.4}
        />
      </mesh>
    </group>
  );
}

/** Food truck junto a la terraza social */
function FoodTruck({
  position,
  rotationY = 0,
  isDay = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  isDay?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Sombra de contacto */}
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.65, 3.05]} />
        <meshBasicMaterial color="#040608" transparent opacity={0.46} />
      </mesh>
      {/* 4 Ruedas */}
      {(
        [
          [-0.58, 0.2, -0.82],
          [0.58, 0.2, -0.82],
          [-0.58, 0.2, 0.82],
          [0.58, 0.2, 0.82],
        ] as const
      ).map(([wx, wy, wz], idx) => (
        <mesh key={idx} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.2, 0.2, 0.14, 12]} />
          <meshStandardMaterial color="#0b0f16" roughness={0.88} />
        </mesh>
      ))}
      {/* Carrocería principal */}
      <mesh position={[0, 0.82, -0.15]} castShadow receiveShadow>
        <boxGeometry args={[1.24, 1.12, 2.1]} />
        <meshStandardMaterial color="#27323f" roughness={0.55} metalness={0.25} />
      </mesh>
      {/* Cabina frontal */}
      <mesh position={[0, 0.68, 1.08]} castShadow>
        <boxGeometry args={[1.18, 0.84, 0.64]} />
        <meshStandardMaterial color="#1f2833" roughness={0.5} metalness={0.3} />
      </mesh>
      {/* Parabrisas cabina */}
      <mesh position={[0, 0.84, 1.38]}>
        <boxGeometry args={[1.02, 0.34, 0.06]} />
        <meshStandardMaterial color="#0f172a" roughness={0.2} metalness={0.7} />
      </mesh>
      {/* Franja cálida bronce */}
      <mesh position={[0, 0.44, -0.15]}>
        <boxGeometry args={[1.27, 0.18, 2.12]} />
        <meshStandardMaterial color="#b45309" roughness={0.5} />
      </mesh>
      {/* Ventana de despacho iluminada hacia la terraza (+X) */}
      <mesh position={[0.63, 0.94, -0.18]}>
        <boxGeometry args={[0.05, 0.48, 1.28]} />
        <meshStandardMaterial
          color={isDay ? "#334155" : "#fef3c7"}
          emissive="#f59e0b"
          emissiveIntensity={isDay ? 0 : 1.15}
          roughness={isDay ? 0.18 : 0.2}
          metalness={isDay ? 0.35 : 0}
        />
      </mesh>
      {/* Toldo abatible sobre mostrador */}
      <mesh position={[0.88, 1.22, -0.18]} rotation={[0, 0, -0.35]} castShadow>
        <boxGeometry args={[0.56, 0.05, 1.36]} />
        <meshStandardMaterial color="#d97706" roughness={0.55} />
      </mesh>
      {/* Repisa barra */}
      <mesh position={[0.74, 0.66, -0.18]}>
        <boxGeometry args={[0.24, 0.05, 1.32]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.4} />
      </mesh>
      {/* Unidad de ventilación techo */}
      <mesh position={[0, 1.44, -0.3]}>
        <boxGeometry args={[0.56, 0.14, 0.68]} />
        <meshStandardMaterial color="#475569" roughness={0.6} />
      </mesh>
    </group>
  );
}

/** Gradería escalonada de concreto y metal para espectadores */
function BleacherStand({
  position,
  rotationY = 0,
  length = 8.4,
  tiers = 4,
}: {
  position: [number, number, number];
  rotationY?: number;
  length?: number;
  tiers?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {Array.from({ length: tiers }).map((_, idx) => {
        const y = 0.16 + idx * 0.3;
        const z = -0.62 + idx * 0.42;
        return (
          <group key={idx}>
            <mesh position={[0, y * 0.5, z]} castShadow receiveShadow>
              <boxGeometry args={[length, y, 0.4]} />
              <meshStandardMaterial color="#27323f" roughness={0.8} />
            </mesh>
            <mesh position={[0, y + 0.03, z]} receiveShadow>
              <boxGeometry args={[length, 0.06, 0.42]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.55} metalness={0.2} />
            </mesh>
          </group>
        );
      })}
      {/* Baranda trasera superior */}
      <mesh position={[0, 0.16 + tiers * 0.3 + 0.28, -0.62 + (tiers - 1) * 0.42 + 0.18]}>
        <boxGeometry args={[length, 0.04, 0.04]} />
        <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  );
}

/** Banca de madera y acero para jugadores o acompañantes */
function BenchSeat({
  position,
  rotationY = 0,
  length = 1.45,
}: {
  position: [number, number, number];
  rotationY?: number;
  length?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {[-length * 0.36, length * 0.36].map((ox, i) => (
        <mesh key={i} position={[ox, 0.18, 0]}>
          <boxGeometry args={[0.07, 0.36, 0.36]} />
          <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.45} />
        </mesh>
      ))}
      <mesh position={[0, 0.37, 0]} castShadow>
        <boxGeometry args={[length, 0.06, 0.4]} />
        <meshStandardMaterial color="#8c5e35" roughness={0.72} />
      </mesh>
      <mesh position={[0, 0.58, -0.17]}>
        <boxGeometry args={[length, 0.16, 0.05]} />
        <meshStandardMaterial color="#784f2b" roughness={0.75} />
      </mesh>
    </group>
  );
}

/** Cicloparqueadero metálico modular */
function BikeRack({
  position,
  rotationY = 0,
  slots = 5,
}: {
  position: [number, number, number];
  rotationY?: number;
  slots?: number;
}) {
  const width = slots * 0.42 + 0.3;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[width, 0.06, 0.62]} />
        <meshStandardMaterial color="#334155" roughness={0.85} />
      </mesh>
      {Array.from({ length: slots }).map((_, idx) => {
        const ox = -width / 2 + 0.36 + idx * 0.42;
        return (
          <mesh key={idx} position={[ox, 0.28, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.24, 0.025, 6, 12, Math.PI]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.3} />
          </mesh>
        );
      })}
    </group>
  );
}

/** Caneca urbana de reciclaje */
function TrashBin({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.14, 0.6, 10]} />
        <meshStandardMaterial color="#2563eb" roughness={0.48} />
      </mesh>
      <mesh position={[0, 0.62, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 0.08, 10]} />
        <meshStandardMaterial color="#0f172a" roughness={0.5} />
      </mesh>
    </group>
  );
}

/** Bolardo peatonal bajo con aro LED cálido (cero pointLights adicionales) */
function PathBollard({
  position,
  isDay = false,
}: {
  position: [number, number, number];
  isDay?: boolean;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.05, 0.06, 0.56, 8]} />
        <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.56, 0]}>
        <cylinderGeometry args={[0.054, 0.054, 0.09, 8]} />
        <meshStandardMaterial
          color={isDay ? "#e2e8f0" : "#fef3c7"}
          emissive="#fbbf24"
          emissiveIntensity={isDay ? 0 : 1.9}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[0, 0.62, 0]}>
        <cylinderGeometry args={[0.06, 0.055, 0.03, 8]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
    </group>
  );
}

/** Jardinera baja con arbustos orgánicos en senderos */
function ShrubCluster({
  position,
  scale = 1,
  isDay = false,
}: {
  position: [number, number, number];
  scale?: number;
  isDay?: boolean;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <cylinderGeometry args={[0.62, 0.66, 0.1, 10]} />
        <meshStandardMaterial color="#27323f" roughness={0.9} />
      </mesh>
      <mesh position={[-0.14, 0.26, 0.08]}>
        <dodecahedronGeometry args={[0.32, 1]} />
        <meshStandardMaterial color={isDay ? "#22613b" : "#194a2d"} roughness={0.9} />
      </mesh>
      <mesh position={[0.2, 0.22, -0.06]}>
        <dodecahedronGeometry args={[0.26, 1]} />
        <meshStandardMaterial color={isDay ? "#2d7b4b" : "#215e39"} roughness={0.88} />
      </mesh>
      <mesh position={[0.02, 0.32, -0.14]}>
        <dodecahedronGeometry args={[0.24, 1]} />
        <meshStandardMaterial color={isDay ? "#1b4e2f" : "#143b24"} roughness={0.9} />
      </mesh>
    </group>
  );
}

/** Textura ligera de malla eslabonada para cerramiento perimetral de tenis */
function createChainLinkFenceTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = "rgba(203, 213, 225, 0.45)";
  ctx.lineWidth = 2;
  const step = 16;
  for (let i = -128; i <= 256; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, 128);
    ctx.lineTo(i + 128, 0);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Cerramiento perimetral ligero con postes y acceso norte para canchas de tenis */
function TenisPerimeterFence({ ww, wd }: { ww: number; wd: number }) {
  const fenceTexture = useMemo(() => createChainLinkFenceTexture(), []);

  useEffect(() => {
    return () => {
      fenceTexture.dispose();
    };
  }, [fenceTexture]);

  const h = 1.45;
  const y = 0.12 + h / 2;
  const xEdge = ww / 2 - 0.04;
  const zEdge = wd / 2 - 0.04;
  const northSegW = (ww - 1.5) / 2;

  const postPositions: Array<[number, number]> = [
    [-xEdge, -zEdge],
    [0, -zEdge],
    [xEdge, -zEdge],
    [-xEdge, 0],
    [xEdge, 0],
    [-xEdge, zEdge],
    [0, zEdge],
    [xEdge, zEdge],
  ];

  return (
    <group>
      {/* Postes esbeltos oscuros */}
      {postPositions.map(([px, pz], idx) => (
        <mesh key={idx} position={[px, y, pz]}>
          <cylinderGeometry args={[0.032, 0.032, h, 6]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.45} />
        </mesh>
      ))}

      {/* Paños laterales (Oeste y Este) */}
      <mesh position={[-xEdge, y, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[wd - 0.08, h]} />
        <meshBasicMaterial map={fenceTexture} transparent side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[xEdge, y, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[wd - 0.08, h]} />
        <meshBasicMaterial map={fenceTexture} transparent side={THREE.DoubleSide} depthWrite={false} />
      </mesh>

      {/* Paño sur completo */}
      <mesh position={[0, y, zEdge]}>
        <planeGeometry args={[ww - 0.08, h]} />
        <meshBasicMaterial map={fenceTexture} transparent side={THREE.DoubleSide} depthWrite={false} />
      </mesh>

      {/* Paños norte divididos para dejar acceso peatonal central */}
      <mesh position={[-xEdge + northSegW / 2, y, -zEdge]}>
        <planeGeometry args={[northSegW, h]} />
        <meshBasicMaterial map={fenceTexture} transparent side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[xEdge - northSegW / 2, y, -zEdge]}>
        <planeGeometry args={[northSegW, h]} />
        <meshBasicMaterial map={fenceTexture} transparent side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** Suelo principal con relieve normal PBR real */
function ComplexFloorMesh({ floorTexture }: { floorTexture: THREE.CanvasTexture }) {
  const asphaltNormal = useTiledPbrMap("/textures/asphalt-normal.png", 14, 10);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, 0.5]} receiveShadow>
      <planeGeometry args={[60, 44]} />
      <meshStandardMaterial
        map={floorTexture}
        normalMap={asphaltNormal}
        normalScale={new THREE.Vector2(0.45, 0.45)}
        roughness={0.86}
        metalness={0.08}
      />
    </mesh>
  );
}

/** Entorno arquitectónico dinámico de cada sede: suelo texturizado, edificios, cafetería, food truck, parqueadero y mobiliario */
function ComplexSurroundings({
  zones,
  complexId,
  isDay,
}: {
  zones: VenueZone[];
  complexId: string;
  isDay: boolean;
}) {
  const isMonaco = complexId === "monaco-club";
  const floorTexture = useMemo(() => createComplexFloorTexture(isMonaco, isDay), [isMonaco, isDay]);

  useEffect(() => {
    return () => {
      floorTexture.dispose();
    };
  }, [floorTexture]);

  const treePositions: Array<{ pos: [number, number, number]; scale: number }> = isMonaco
    ? [
        { pos: [-20.5, 0, -14.8], scale: 1.15 },
        { pos: [-12.5, 0, -14.9], scale: 0.95 },
        { pos: [-4.5, 0, -14.9], scale: 1.1 },
        { pos: [4.5, 0, -14.9], scale: 1.0 },
        { pos: [12.5, 0, -14.8], scale: 1.15 },
        { pos: [21.5, 0, -13.2], scale: 1.05 },
        { pos: [-27.2, 0, -5.0], scale: 1.05 },
        { pos: [-27.2, 0, 5.2], scale: 0.95 },
        { pos: [23.8, 0, -6.8], scale: 1.15 },
        { pos: [23.8, 0, 5.2], scale: 1.0 },
        { pos: [23.6, 0, 12.2], scale: 1.08 },
        { pos: [-17.5, 0, 14.0], scale: 1.05 },
        { pos: [15.5, 0, 14.2], scale: 1.1 },
      ]
    : [
        { pos: [-20.5, 0, -13.6], scale: 1.15 },
        { pos: [-12.5, 0, -14.2], scale: 0.95 },
        { pos: [-4.5, 0, -14.4], scale: 1.1 },
        { pos: [4.5, 0, -14.4], scale: 1.0 },
        { pos: [12.5, 0, -14.0], scale: 1.15 },
        { pos: [20.5, 0, -13.2], scale: 1.05 },
        { pos: [-22.2, 0, -4.5], scale: 1.1 },
        { pos: [-22.2, 0, 5.5], scale: 0.95 },
        { pos: [22.0, 0, -3.5], scale: 1.15 },
        { pos: [22.0, 0, 6.2], scale: 1.0 },
        { pos: [-17.5, 0, 13.6], scale: 1.05 },
        { pos: [16.5, 0, 13.6], scale: 1.1 },
      ];

  return (
    <group>
      {/* Plataforma principal adoquinada, praderas y parqueaderos con borde disuelto hacia el horizonte */}
      <Suspense
        fallback={
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, 0.5]} receiveShadow>
            <planeGeometry args={[60, 44]} />
            <meshStandardMaterial map={floorTexture} roughness={0.86} metalness={0.08} />
          </mesh>
        }
      >
        <ComplexFloorMesh floorTexture={floorTexture} />
      </Suspense>

      {/* Zonas arquitectónicas paramétricas según la sede activa */}
      {zones.map((zone) => {
        const { cx, cz, ww, wd } = toWorld(zone.x, zone.y, zone.w, zone.h);

        if (zone.kind === "parking") {
          const wide = ww > wd;
          const bayMarks = wide ? [-0.36, -0.18, 0, 0.18, 0.36] : [-0.3, 0, 0.3];
          const carSpecs = wide
            ? [
                { f: -0.34, color: "#cbd5e1" },
                { f: -0.12, color: "#2563eb" },
                { f: 0.14, color: "#dc2626" },
                { f: 0.36, color: "#94a3b8" },
              ]
            : [
                { f: -0.28, color: "#cbd5e1" },
                { f: 0.02, color: "#2563eb" },
                { f: 0.3, color: "#dc2626" },
              ];
          return (
            <group key={zone.id} position={[cx, 0, cz]}>
              <mesh position={[0, 0.05, 0]} receiveShadow>
                <boxGeometry args={[ww, 0.1, wd]} />
                <meshStandardMaterial color={isDay ? "#334155" : "#1a222d"} roughness={0.88} />
              </mesh>
              {bayMarks.map((f, i) => (
                <mesh
                  key={`line-${i}`}
                  position={wide ? [ww * f, 0.105, 0] : [0, 0.105, wd * f]}
                >
                  <boxGeometry args={wide ? [0.05, 0.01, wd * 0.84] : [ww * 0.84, 0.01, 0.05]} />
                  <meshBasicMaterial color="#e2e8f0" transparent opacity={isDay ? 0.72 : 0.5} />
                </mesh>
              ))}
              {carSpecs.map((c, i) => (
                <ParkedCar
                  key={i}
                  position={wide ? [ww * c.f, 0.1, 0] : [0, 0.1, wd * c.f]}
                  color={c.color}
                  rotationY={wide ? Math.PI / 2 : 0}
                  isDay={isDay}
                />
              ))}
            </group>
          );
        }

        if (zone.kind === "food") {
          const leftSign =
            zone.id === "mc-food-1"
              ? "RECEPCIÓN"
              : zone.id === "mc-food-2"
                ? "VESTIERES"
                : "RESTAURANTE";
          const rightSign = zone.id === "mc-food-2" ? "TIENDA CLUB" : "CAFETERÍA";
          return (
            <group key={zone.id} position={[cx, 0, cz]}>
              {/* Sombra de contacto en suelo */}
              <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[ww + 0.75, wd + 0.75]} />
                <meshBasicMaterial color="#040608" transparent opacity={0.48} />
              </mesh>
              {/* Zócalo de concreto perimetral */}
              <mesh position={[0, 0.07, 0]} receiveShadow>
                <boxGeometry args={[ww * 0.98, 0.14, wd * 0.98]} />
                <meshStandardMaterial color="#475569" roughness={0.8} />
              </mesh>
              {/* Cuerpo arquitectónico */}
              <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
                <boxGeometry args={[ww * 0.94, 1.32, wd * 0.94]} />
                <meshStandardMaterial color="#1b222c" roughness={0.68} />
              </mesh>
              {/* Pilastras estructurales esquinadas */}
              {(
                [
                  [-ww * 0.465, -wd * 0.465],
                  [ww * 0.465, -wd * 0.465],
                  [-ww * 0.465, wd * 0.465],
                  [ww * 0.465, wd * 0.465],
                ] as const
              ).map(([px, pz], idx) => (
                <mesh key={idx} position={[px, 0.78, pz]}>
                  <boxGeometry args={[0.16, 1.34, 0.16]} />
                  <meshStandardMaterial color="#334155" roughness={0.55} />
                </mesh>
              ))}
              {/* Techos en grafito mate arquitectónico */}
              <mesh position={[0, 1.66, -wd * 0.23]} rotation={[0.22, 0, 0]} castShadow>
                <boxGeometry args={[ww + 0.14, 0.1, wd * 0.54]} />
                <meshStandardMaterial color="#272e39" roughness={0.6} metalness={0.2} />
              </mesh>
              <mesh position={[0, 1.66, wd * 0.23]} rotation={[-0.22, 0, 0]} castShadow>
                <boxGeometry args={[ww + 0.14, 0.1, wd * 0.54]} />
                <meshStandardMaterial color="#2f3745" roughness={0.6} metalness={0.2} />
              </mesh>
              {/* Cumbrera metálica */}
              <mesh position={[0, 1.84, 0]}>
                <boxGeometry args={[ww + 0.18, 0.05, 0.12]} />
                <meshStandardMaterial color="#64748b" roughness={0.4} metalness={0.55} />
              </mesh>

              {/* Fachada Sur (+Z): acceso central vidriado + 2 ventanales divididos con parteluces */}
              <mesh position={[0, 0.56, wd * 0.474]}>
                <boxGeometry args={[1.05, 0.96, 0.06]} />
                <meshStandardMaterial color="#0f172a" roughness={0.4} />
              </mesh>
              <mesh position={[0, 0.56, wd * 0.478]}>
                <boxGeometry args={[0.82, 0.84, 0.04]} />
                <meshStandardMaterial
                  color={isDay ? "#3b536b" : "#fef3c7"}
                  emissive="#f59e0b"
                  emissiveIntensity={isDay ? 0 : 0.62}
                  roughness={isDay ? 0.16 : 0.22}
                  metalness={isDay ? 0.48 : 0}
                />
              </mesh>
              {[-ww * 0.25, ww * 0.25].map((wx, bIdx) => (
                <group key={`win-s-${bIdx}`} position={[wx, 0.68, wd * 0.474]}>
                  <mesh>
                    <boxGeometry args={[ww * 0.28, 0.56, 0.06]} />
                    <meshStandardMaterial
                      color={isDay ? "#475569" : "#fde68a"}
                      emissive="#f59e0b"
                      emissiveIntensity={isDay ? 0 : 0.92}
                      roughness={isDay ? 0.16 : 0.2}
                      metalness={isDay ? 0.45 : 0}
                    />
                  </mesh>
                  {[-ww * 0.07, 0, ww * 0.07].map((mx, mIdx) => (
                    <mesh key={mIdx} position={[mx, 0, 0.032]}>
                      <boxGeometry args={[0.045, 0.58, 0.02]} />
                      <meshStandardMaterial color="#111827" />
                    </mesh>
                  ))}
                  <mesh position={[0, 0, 0.032]}>
                    <boxGeometry args={[ww * 0.285, 0.045, 0.02]} />
                    <meshStandardMaterial color="#111827" />
                  </mesh>
                </group>
              ))}

              {/* Letreros en fachada sur */}
              <SignPlaque text={leftSign} position={[-ww * 0.24, 1.24, wd * 0.482]} width={2.1} height={0.46} isDay={isDay} />
              <SignPlaque text={rightSign} position={[ww * 0.24, 1.24, wd * 0.482]} width={2.1} height={0.46} isDay={isDay} />

              {/* Fachada Este (+X): ventanales panorámicos con parteluces */}
              <group position={[ww * 0.474, 0.7, 0]}>
                <mesh>
                  <boxGeometry args={[0.06, 0.62, wd * 0.72]} />
                  <meshStandardMaterial
                    color={isDay ? "#475569" : "#fde68a"}
                    emissive="#f59e0b"
                    emissiveIntensity={isDay ? 0 : 0.85}
                    roughness={isDay ? 0.16 : 0.22}
                    metalness={isDay ? 0.45 : 0}
                  />
                </mesh>
                {[-wd * 0.2, 0, wd * 0.2].map((mz, mIdx) => (
                  <mesh key={mIdx} position={[0.032, 0, mz]}>
                    <boxGeometry args={[0.02, 0.64, 0.05]} />
                    <meshStandardMaterial color="#111827" />
                  </mesh>
                ))}
              </group>

              <pointLight position={[ww * 0.52, 1.55, wd * 0.35]} intensity={isDay ? 0 : 10} distance={12} color="#fbbf24" />
            </group>
          );
        }

        if (zone.kind === "cafe") {
          const spacious = wd >= 2.8;
          const deckW = spacious ? ww * 1.16 : ww;
          const deckOffsetX = spacious && isMonaco ? ww * 0.1 : 0;
          const tableCoords: Array<{ x: number; z: number; umbrella: boolean }> = spacious
            ? [
                { x: deckOffsetX - ww * 0.14, z: -wd * 0.21, umbrella: true },
                { x: deckOffsetX + ww * 0.22, z: -wd * 0.23, umbrella: true },
                { x: deckOffsetX - ww * 0.02, z: wd * 0.22, umbrella: true },
                { x: deckOffsetX + ww * 0.3, z: wd * 0.21, umbrella: false },
              ]
            : [
                { x: -ww * 0.28, z: 0, umbrella: true },
                { x: 0, z: 0, umbrella: false },
                { x: ww * 0.28, z: 0, umbrella: true },
              ];
          return (
            <group key={zone.id} position={[cx, 0, cz]}>
              {/* Deck cálido de madera/piedra */}
              <mesh position={[deckOffsetX, 0.06, 0]} receiveShadow>
                <boxGeometry args={[deckW, 0.12, wd]} />
                <meshStandardMaterial color="#4a3522" roughness={0.82} />
              </mesh>
              {/* Food truck estacionado en el borde oeste de la plazoleta */}
              {spacious && <FoodTruck position={[-ww * 0.42, 0, -0.1]} rotationY={0.08} isDay={isDay} />}
              {/* Mesas, sillas y sombrillas */}
              {tableCoords.map((t, idx) => (
                <group key={idx} position={[t.x, 0.12, t.z]}>
                  <mesh position={[0, 0.36, 0]} castShadow>
                    <cylinderGeometry args={[0.38, 0.38, 0.05, 12]} />
                    <meshStandardMaterial color="#e7e5e4" roughness={0.48} />
                  </mesh>
                  <mesh position={[0, 0.18, 0]}>
                    <cylinderGeometry args={[0.04, 0.05, 0.36, 6]} />
                    <meshStandardMaterial color="#334155" />
                  </mesh>
                  {/* 4 Sillas compactas alrededor */}
                  {[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].map((ang, cIdx) => (
                    <mesh
                      key={cIdx}
                      position={[Math.cos(ang) * 0.56, 0.22, Math.sin(ang) * 0.56]}
                    >
                      <cylinderGeometry args={[0.13, 0.11, 0.06, 8]} />
                      <meshStandardMaterial color="#94a3b8" roughness={0.55} />
                    </mesh>
                  ))}
                  {t.umbrella && (
                    <>
                      <mesh position={[0, 0.88, 0]}>
                        <cylinderGeometry args={[0.035, 0.035, 1.48, 6]} />
                        <meshStandardMaterial color="#334155" />
                      </mesh>
                      <mesh position={[0, 1.56, 0]} castShadow>
                        <coneGeometry args={[0.88, 0.4, 8]} />
                        <meshStandardMaterial
                          color={isDay ? "#f8fafc" : "#fef3c7"}
                          emissive="#f59e0b"
                          emissiveIntensity={isDay ? 0 : 0.46}
                          roughness={0.55}
                        />
                      </mesh>
                    </>
                  )}
                </group>
              ))}
              <pointLight position={[deckOffsetX, 2.25, 0]} intensity={isDay ? 0 : 14} distance={15} color="#fbbf24" />
            </group>
          );
        }

        if (zone.kind === "reception") {
          return (
            <group key={zone.id} position={[cx, 0, cz]}>
              <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[ww + 0.65, wd + 0.65]} />
                <meshBasicMaterial color="#040608" transparent opacity={0.45} />
              </mesh>
              <mesh position={[0, 0.06, 0]} receiveShadow>
                <boxGeometry args={[ww * 0.98, 0.12, wd * 0.98]} />
                <meshStandardMaterial color="#475569" roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.82, 0]} castShadow receiveShadow>
                <boxGeometry args={[ww * 0.94, 1.44, wd * 0.9]} />
                <meshStandardMaterial color="#181c22" roughness={0.62} metalness={0.18} />
              </mesh>
              <mesh position={[0, 1.6, 0]} castShadow>
                <boxGeometry args={[ww + 0.1, 0.12, wd + 0.12]} />
                <meshStandardMaterial color="#2b303a" roughness={0.55} metalness={0.2} />
              </mesh>
              <mesh position={[0, 0.8, 0]}>
                <boxGeometry args={[ww * 0.96, 0.56, wd * 0.92]} />
                <meshStandardMaterial
                  color={isDay ? "#475569" : "#fef3c7"}
                  emissive="#f59e0b"
                  emissiveIntensity={isDay ? 0 : 0.58}
                  roughness={isDay ? 0.16 : 0.24}
                  metalness={isDay ? 0.45 : 0}
                />
              </mesh>
              <SignPlaque text="CHECK-IN QR" position={[0, 1.32, wd * 0.48]} width={2.1} height={0.4} isDay={isDay} />
            </group>
          );
        }

        // lounge / pantalla / graderías
        return (
          <group key={zone.id} position={[cx, 0, cz]}>
            <mesh position={[0, 0.08, 0]} receiveShadow>
              <boxGeometry args={[ww * 0.96, 0.16, wd * 0.92]} />
              <meshStandardMaterial color="#27323f" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.34, wd * 0.22]} castShadow>
              <boxGeometry args={[ww * 0.72, 0.24, 0.48]} />
              <meshStandardMaterial color="#64748b" roughness={0.65} />
            </mesh>
            {/* Pantalla deportiva con marco metálico sobrio */}
            <mesh position={[0, 1.02, -wd * 0.28]} castShadow>
              <boxGeometry args={[ww * 0.64, 1.06, 0.14]} />
              <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.5} />
            </mesh>
            <mesh position={[0, 1.02, -wd * 0.28 + 0.08]}>
              <planeGeometry args={[ww * 0.58, 0.88]} />
              <meshStandardMaterial
                color="#0ea5e9"
                emissive="#0284c7"
                emissiveIntensity={isDay ? 0.1 : 0.42}
                roughness={0.25}
              />
            </mesh>
            <SignPlaque text="ZONA FAN" position={[0, 1.62, -wd * 0.25]} width={1.8} height={0.34} isDay={isDay} />
          </group>
        );
      })}

      {/* Elementos de infraestructura urbana y vida de complejo (Mónaco Club detallado) */}
      {isMonaco ? (
        <group>
          {/* Parqueadero occidental ampliado con autos y motocicletas */}
          {[
            { pos: [-22.6, 0, -10.5] as [number, number, number], color: "#cbd5e1", rot: 0 },
            { pos: [-22.6, 0, -6.6] as [number, number, number], color: "#334155", rot: 0 },
            { pos: [-22.6, 0, -2.7] as [number, number, number], color: "#d97706", rot: 0 },
            { pos: [-22.6, 0, 1.2] as [number, number, number], color: "#2563eb", rot: 0 },
            { pos: [-22.6, 0, 5.1] as [number, number, number], color: "#b91c1c", rot: 0 },
            { pos: [-15.8, 0, -11.9] as [number, number, number], color: "#e2e8f0", rot: Math.PI / 2 },
            { pos: [-11.8, 0, -11.9] as [number, number, number], color: "#3b82f6", rot: Math.PI / 2 },
          ].map((car, idx) => (
            <ParkedCar key={`wcar-${idx}`} position={car.pos} color={car.color} rotationY={car.rot} isDay={isDay} />
          ))}
          <ParkedMotorcycle position={[-22.6, 0, -12.6]} rotationY={0.2} color="#38bdf8" isDay={isDay} />
          <ParkedMotorcycle position={[-21.2, 0, -12.6]} rotationY={-0.1} color="#f97316" isDay={isDay} />
          <ParkedMotorcycle position={[-22.8, 0, 10.8]} rotationY={0.15} color="#cbd5e1" isDay={isDay} />

          {/* Graderías para espectadores junto a Fútbol Modular y Vóley */}
          <BleacherStand position={[20.8, 0, -2.2]} rotationY={-Math.PI / 2} length={10.4} tiers={4} />
          <BleacherStand position={[20.6, 0, 9.4]} rotationY={-Math.PI / 2} length={5.2} tiers={4} />

          {/* Bancas laterales para jugadores y espectadores */}
          <BenchSeat position={[-5.65, 0, -6.2]} rotationY={Math.PI / 2} length={1.45} />
          <BenchSeat position={[-5.65, 0, 1.8]} rotationY={Math.PI / 2} length={1.45} />
          <BenchSeat position={[1.42, 0, -5.6]} rotationY={-Math.PI / 2} length={1.35} />
          <BenchSeat position={[1.42, 0, 1.9]} rotationY={-Math.PI / 2} length={1.35} />
          <BenchSeat position={[5.2, 0, 6.1]} rotationY={Math.PI} length={1.5} />
          <BenchSeat position={[10.0, 0, 6.1]} rotationY={Math.PI} length={1.5} />
          <BenchSeat position={[14.8, 0, 6.1]} rotationY={Math.PI} length={1.5} />
          <BenchSeat position={[5.46, 0, 9.4]} rotationY={-Math.PI / 2} length={1.45} />

          {/* Cicloparqueaderos y canecas de reciclaje */}
          <BikeRack position={[19.7, 0, 4.1]} rotationY={Math.PI / 2} slots={5} />
          <BikeRack position={[19.7, 0, 12.8]} rotationY={0} slots={5} />
          {[
            [19.4, 0, 3.1],
            [19.4, 0, 6.2],
            [19.4, 0, 12.2],
            [-7.95, 0, -4.4],
            [-7.95, 0, 2.8],
            [-7.95, 0, 7.2],
          ].map((pos, idx) => (
            <TrashBin key={`bin-${idx}`} position={pos as [number, number, number]} />
          ))}

          {/* Bolardos iluminados a lo largo de senderos peatonales */}
          {[
            [-6.9, 0, -9.2],
            [-6.9, 0, -4.6],
            [-6.9, 0, 0.2],
            [-6.9, 0, 5.1],
            [-6.9, 0, 10.0],
            [-18.95, 0, -7.0],
            [-18.95, 0, -1.2],
            [-18.95, 0, 4.6],
            [-18.95, 0, 10.2],
            [18.6, 0, 5.9],
          ].map((pos, idx) => (
            <PathBollard key={`bol-${idx}`} position={pos as [number, number, number]} isDay={isDay} />
          ))}

          {/* Jardineras con arbustos en franjas verdes */}
          {[
            { pos: [-5.95, 0, -8.3] as [number, number, number], scale: 1.0 },
            { pos: [-5.95, 0, -3.5] as [number, number, number], scale: 1.1 },
            { pos: [-5.95, 0, -0.5] as [number, number, number], scale: 0.95 },
            { pos: [-5.95, 0, 3.9] as [number, number, number], scale: 1.05 },
            { pos: [-8.6, 0, -2.9] as [number, number, number], scale: 0.9 },
            { pos: [-8.6, 0, 1.3] as [number, number, number], scale: 0.9 },
            { pos: [5.46, 0, 7.2] as [number, number, number], scale: 0.82 },
            { pos: [5.46, 0, 11.6] as [number, number, number], scale: 0.82 },
          ].map((s, idx) => (
            <ShrubCluster key={`shrub-${idx}`} position={s.pos} scale={s.scale} isDay={isDay} />
          ))}

          {/* Red separadora entre Vóley 1 y Vóley 2 */}
          <group position={[12.01, 0, 9.41]}>
            {[-2.2, 0, 2.2].map((pz, idx) => (
              <mesh key={idx} position={[0, 0.72, pz]}>
                <cylinderGeometry args={[0.03, 0.03, 1.44, 6]} />
                <meshStandardMaterial color="#1e293b" metalness={0.5} />
              </mesh>
            ))}
            <mesh position={[0, 0.72, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[4.4, 1.35]} />
              <meshBasicMaterial color="#cbd5e1" transparent opacity={0.18} wireframe side={THREE.DoubleSide} />
            </mesh>
          </group>
        </group>
      ) : (
        /* Mobiliario perimetral limpio para sedes secundarias */
        <group>
          <BikeRack position={[-19.5, 0, -8.5]} rotationY={Math.PI / 2} slots={4} />
          <TrashBin position={[-19.4, 0, -6.5]} />
          <TrashBin position={[19.4, 0, 6.5]} />
          <PathBollard position={[-19.2, 0, -11.5]} isDay={isDay} />
          <PathBollard position={[19.2, 0, -11.5]} isDay={isDay} />
          <PathBollard position={[-19.2, 0, 11.5]} isDay={isDay} />
          <PathBollard position={[19.2, 0, 11.5]} isDay={isDay} />
        </group>
      )}

      {/* Arbolado perimetral del parque */}
      {treePositions.map((t, idx) => (
        <ParkTree key={idx} position={t.pos} scale={t.scale} isDay={isDay} />
      ))}
    </group>
  );
}

interface SportGlbSpec {
  url: string;
  baseW: number;
  baseD: number;
  minYOffset: number;
  maxY: number;
  enableCastShadow: boolean;
}

const SPORT_GLB_SPECS: Partial<Record<Court["sport"], SportGlbSpec>> = {
  futbol5: {
    url: "/models/cancha-sintetica-colombiana.glb",
    baseW: 31.2,
    baseD: 19.2,
    minYOffset: 0.25,
    maxY: 9.15,
    enableCastShadow: true,
  },
  futbol7: {
    url: "/models/cancha-sintetica-colombiana.glb",
    baseW: 31.2,
    baseD: 19.2,
    minYOffset: 0.25,
    maxY: 9.15,
    enableCastShadow: true,
  },
  futbol_modular: {
    url: "/models/cancha-sintetica-colombiana.glb",
    baseW: 31.2,
    baseD: 19.2,
    minYOffset: 0.25,
    maxY: 9.15,
    enableCastShadow: true,
  },
  padel: {
    url: "/models/cancha-padel-cristal.glb",
    baseW: 23.4,
    baseD: 13.4,
    minYOffset: 0.25,
    maxY: 6.08,
    enableCastShadow: false,
  },
  voley: {
    url: "/models/cancha-voley-arena.glb",
    baseW: 22.8,
    baseD: 14.8,
    minYOffset: 0.27,
    maxY: 8.5,
    enableCastShadow: false,
  },
  tenis: {
    url: "/models/cancha-tenis-itf.glb",
    baseW: 24.455,
    baseD: 12.322,
    minYOffset: 0,
    maxY: 9.32,
    enableCastShadow: false,
  },
};

/** Modelo GLB unificado con escalado y orientación automática por deporte */
function SportGlbPitchModel({
  spec,
  ww,
  wd,
  isVertical,
  onSelect,
  onHover,
}: {
  spec: SportGlbSpec;
  ww: number;
  wd: number;
  isVertical: boolean;
  onSelect: () => void;
  onHover: (hovering: boolean) => void;
}) {
  const { scene } = useGLTF(spec.url);
  const model = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = spec.enableCastShadow;
        child.receiveShadow = true;
      }
    });
    return copy;
  }, [scene, spec.enableCastShadow]);

  const sx = (isVertical ? wd : ww) / spec.baseW;
  const sz = (isVertical ? ww : wd) / spec.baseD;
  const sy = Math.min(sx, sz);

  return (
    <group
      position={[0, spec.minYOffset * sy + 0.18, 0]}
      rotation={[0, isVertical ? Math.PI / 2 : 0, 0]}
      scale={[sx, sy, sz]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(true);
      }}
      onPointerOut={() => onHover(false)}
    >
      <primitive object={model} />
    </group>
  );
}

/** Torre de reflector GLB real (/models/floodlight-tower.glb) con haz volumétrico animado */
function FloodlightTower({
  position,
  target,
  reducedMotion,
  isDay = false,
}: {
  position: [number, number, number];
  target: [number, number, number];
  reducedMotion: boolean;
  isDay?: boolean;
}) {
  const { scene } = useGLTF("/models/floodlight-tower.glb");
  const model = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
      }
    });
    return copy;
  }, [scene]);

  const beamRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!beamRef.current || reducedMotion || isDay) return;
    const t = state.clock.elapsedTime;
    const mat = beamRef.current.material as THREE.MeshBasicMaterial;
    mat.opacity = 0.065 + Math.sin(t * 1.4 + position[0]) * 0.015;
  });

  const dx = target[0] - position[0];
  const dz = target[2] - position[2];
  const yaw = Math.atan2(dx, dz);

  return (
    <group position={position}>
      {/* Modelo GLB girado para que los focos (+X) miren al centro */}
      <group rotation={[0, yaw - Math.PI / 2, 0]}>
        <primitive object={model} />
      </group>

      {/* Haz volumétrico suave activo únicamente de noche */}
      {!isDay && (
        <group position={[0, 10.7, 0]} rotation={[0, yaw, 0]}>
          <mesh ref={beamRef} position={[0, -4.1, 4.4]} rotation={[-0.78, 0, 0]}>
            <coneGeometry args={[5.5, 11, 20, 1, true]} />
            <meshBasicMaterial
              color="#dcfce7"
              transparent
              opacity={0.07}
              side={THREE.DoubleSide}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}

/** Superficie PBR real por deporte usando normalMap + roughnessMap */
function SportPbrSurface({
  sport,
  turfTexture,
  ww,
  wd,
  hovered,
  selected,
}: {
  sport: Court["sport"];
  turfTexture: THREE.CanvasTexture;
  ww: number;
  wd: number;
  hovered: boolean;
  selected: boolean;
}) {
  const normalUrl =
    sport === "tenis"
      ? "/textures/clay-normal.png"
      : sport === "voley"
        ? "/textures/asphalt-normal.png"
        : "/textures/turf-normal.png";

  const normalMap = useTiledPbrMap(normalUrl, Math.max(2, Math.round(ww * 0.45)), Math.max(2, Math.round(wd * 0.45)));
  const roughnessMap = useTiledPbrMap(
    "/textures/turf-roughness.png",
    Math.max(2, Math.round(ww * 0.45)),
    Math.max(2, Math.round(wd * 0.45))
  );

  return (
    <meshStandardMaterial
      map={turfTexture}
      normalMap={normalMap}
      normalScale={new THREE.Vector2(sport === "tenis" ? 0.55 : 0.4, sport === "tenis" ? 0.55 : 0.4)}
      roughnessMap={sport === "tenis" ? undefined : roughnessMap}
      roughness={sport === "tenis" ? 0.92 : 0.85}
      metalness={0.05}
      emissive={hovered || selected ? "#14532d" : "#000000"}
      emissiveIntensity={hovered ? 0.35 : selected ? 0.25 : 0}
    />
  );
}

function CourtMesh({
  court,
  status,
  price,
  selected,
  occupiedSectors = [],
  hideBadge = false,
  editorMode = false,
  dragging = false,
  onStartDrag,
  onSelect,
  reducedMotion,
}: {
  court: Court;
  status: "disponible" | "ocupada" | "mantenimiento";
  price: number;
  selected: boolean;
  occupiedSectors?: PitchSectorId[];
  hideBadge?: boolean;
  editorMode?: boolean;
  dragging?: boolean;
  onStartDrag?: (point: THREE.Vector3) => void;
  onSelect: () => void;
  reducedMotion: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef<THREE.Group>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  const { cx, cz, ww, wd } = toWorld(court.x, court.y, court.w, court.h);
  const isVertical = wd > ww;

  const shortPrice = `$${Math.round(price / 1000)}k`;
  const turfTexture = useMemo(() => createTurfTexture(court.sport, status), [court.sport, status]);
  const occupiedTexture = useMemo(() => createOccupiedSectorTexture(), []);

  let badgeLabel: string;
  if (court.sport === "futbol_modular") {
    const canF11 = occupiedSectors.length === 0;
    const canF8 =
      !occupiedSectors.includes("S2") &&
      (!occupiedSectors.includes("S1") || !occupiedSectors.includes("S3"));
    const canF5 = occupiedSectors.length < 3;
    badgeLabel = canF11
      ? `Fút 5/8/11 · ${shortPrice}`
      : canF8
        ? `F5 / F8 libre · ${shortPrice}`
        : canF5
          ? `Solo F5 · ${shortPrice}`
          : "Fút · Ocupada";
  } else {
    badgeLabel = `${court.shortName} · ${
      status === "disponible"
        ? shortPrice
        : status === "mantenimiento"
          ? "Mant."
          : "Ocupada"
    }`;
  }

  const badgeTexture = useMemo(
    () => createCourtBadgeTexture(badgeLabel, status, selected),
    [badgeLabel, status, selected]
  );

  useEffect(() => {
    return () => {
      turfTexture.dispose();
    };
  }, [turfTexture]);

  useEffect(() => {
    return () => {
      occupiedTexture.dispose();
    };
  }, [occupiedTexture]);

  useEffect(() => {
    return () => {
      badgeTexture.dispose();
    };
  }, [badgeTexture]);

  useEffect(() => {
    if (hovered) document.body.style.cursor = "pointer";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hovered]);

  useFrame((state, rawDelta) => {
    if (groupRef.current) {
      const targetY = hovered ? 0.14 : selected ? 0.08 : 0;
      const step = reducedMotion ? 1 : Math.min(1, rawDelta * 12);
      groupRef.current.position.y += (targetY - groupRef.current.position.y) * step;
    }
    if (!beaconRef.current || reducedMotion) return;
    if (selected || status === "disponible") {
      const mat = beaconRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity =
        (hovered ? 2.2 : selected ? 1.9 : 1.0) + Math.sin(state.clock.elapsedTime * 2.4) * 0.25;
    }
  });

  const accentColor =
    dragging
      ? "#38bdf8"
      : hovered || selected
        ? "#a3e635"
        : status === "disponible"
          ? "#10b981"
          : status === "mantenimiento"
            ? "#f59e0b"
            : "#ef4444";

  const sectorPositions: { id: PitchSectorId; zOffset: number }[] = [
    { id: "S1", zOffset: -wd * 0.275 },
    { id: "S2", zOffset: 0 },
    { id: "S3", zOffset: wd * 0.275 },
  ];
  const glbSpec = SPORT_GLB_SPECS[court.sport];
  const glbSy = glbSpec
    ? Math.min(
        (isVertical ? wd : ww) / glbSpec.baseW,
        (isVertical ? ww : wd) / glbSpec.baseD
      )
    : 1;
  const glbSurfaceY = glbSpec ? Math.max(0.24, glbSpec.minYOffset * glbSy + 0.22) : 0.23;

  const fallbackTurfSurface = (
    <>
      <mesh
        position={[0, 0.19, 0]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <boxGeometry args={[ww, 0.06, wd]} />
        <meshStandardMaterial color="#0e1b13" roughness={0.9} />
      </mesh>
      <mesh
        position={[0, 0.225, 0]}
        rotation={[-Math.PI / 2, 0, isVertical ? Math.PI / 2 : 0]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <planeGeometry args={[isVertical ? wd : ww, isVertical ? ww : wd]} />
        <Suspense
          fallback={
            <meshStandardMaterial
              map={turfTexture}
              roughness={0.85}
              metalness={0.05}
              emissive={hovered || selected ? "#14532d" : "#000000"}
              emissiveIntensity={hovered ? 0.35 : selected ? 0.25 : 0}
            />
          }
        >
          <SportPbrSurface
            sport={court.sport}
            turfTexture={turfTexture}
            ww={ww}
            wd={wd}
            hovered={hovered}
            selected={selected}
          />
        </Suspense>
      </mesh>
    </>
  );

  return (
    <group position={[cx, 0, cz]}>
      {/* Sombra de contacto (fake AO) fija en el suelo bajo cada cancha */}
      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[ww + 1.0, wd + 1.0]} />
        <meshBasicMaterial color="#030507" transparent opacity={0.5} />
      </mesh>

      <group
        ref={groupRef}
        onPointerDown={(e) => {
          if (editorMode && onStartDrag) {
            e.stopPropagation();
            onStartDrag(e.point);
          }
        }}
      >
      {/* Plataforma base con borde LED de estado */}
      <mesh
        position={[0, 0.08, 0]}
        receiveShadow
        castShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <boxGeometry args={[ww + 0.45, 0.16, wd + 0.45]} />
        <meshStandardMaterial color="#0b130f" roughness={0.7} metalness={0.2} />
      </mesh>

      {/* Borde LED perimetral */}
      <mesh ref={beaconRef} position={[0, 0.14, 0]}>
        <boxGeometry args={[ww + 0.5, 0.06, wd + 0.5]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={selected ? 2 : 0.9}
          roughness={0.3}
        />
      </mesh>

      {/* Modelo GLB completo por deporte (Fútbol, Pádel, Tenis, Vóley) con fallback PBR */}
      {glbSpec ? (
        <>
          <Suspense fallback={fallbackTurfSurface}>
            <SportGlbPitchModel
              spec={glbSpec}
              ww={ww}
              wd={wd}
              isVertical={isVertical}
              onSelect={onSelect}
              onHover={setHovered}
            />
          </Suspense>
          {status !== "disponible" && (
            <mesh position={[0, glbSurfaceY, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[ww * 0.86, wd * 0.82]} />
              <meshBasicMaterial
                color={status === "mantenimiento" ? "#f59e0b" : "#ef4444"}
                transparent
                opacity={0.28}
              />
            </mesh>
          )}
        </>
      ) : (
        fallbackTurfSurface
      )}

      {/* Sectores modulares 3D en vivo para cancha divisible (S1 Norte, S2 Centro, S3 Sur) */}
      {court.sport === "futbol_modular" && (
        <group position={[0, glbSurfaceY + 0.02, 0]}>
          {sectorPositions.map((sec) => {
            const busy = occupiedSectors.includes(sec.id);
            if (!busy) return null;
            return (
              <mesh key={sec.id} position={[0, 0.015, sec.zOffset]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[ww * 0.86, (wd * 0.82) / 3 - 0.14]} />
                <meshBasicMaterial map={occupiedTexture} transparent />
              </mesh>
            );
          })}
          {[-wd * 0.138, wd * 0.138].map((zLine, idx) => (
            <mesh key={idx} position={[0, 0.03, zLine]}>
              <boxGeometry args={[ww * 0.86, 0.04, 0.1]} />
              <meshStandardMaterial color="#f8fafc" emissive="#e2e8f0" emissiveIntensity={0.45} />
            </mesh>
          ))}
        </group>
      )}

      {/* Cerramiento perimetral con malla para canchas de tenis */}
      {court.sport === "tenis" && <TenisPerimeterFence ww={ww} wd={wd} />}

      {/* Cubierta arquitectónica translúcida con pilares esquinados si es techada */}
      {court.covered &&
        (() => {
          const roofH = glbSpec ? Math.max(4.4, glbSpec.maxY * glbSy + 0.35) : 4.3;
          const postH = roofH - 0.16;
          return (
            <group>
              {/* Lámina translúcida superior */}
              <mesh position={[0, roofH, 0]}>
                <boxGeometry args={[ww + 0.24, 0.06, wd + 0.24]} />
                <meshStandardMaterial
                  color="#e2fbe8"
                  transparent
                  opacity={0.11}
                  roughness={0.25}
                  metalness={0.4}
                />
              </mesh>
              {/* 4 pilares esquinados apoyados en la plataforma base */}
              {(
                [
                  [-ww / 2 - 0.06, -wd / 2 - 0.06],
                  [ww / 2 + 0.06, -wd / 2 - 0.06],
                  [-ww / 2 - 0.06, wd / 2 + 0.06],
                  [ww / 2 + 0.06, wd / 2 + 0.06],
                ] as const
              ).map(([px, pz], idx) => (
                <mesh key={idx} position={[px, 0.16 + postH / 2, pz]}>
                  <cylinderGeometry args={[0.06, 0.06, postH, 8]} />
                  <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.35} />
                </mesh>
              ))}
            </group>
          );
        })()}

      {/* Etiqueta flotante WebGL nativa (<sprite> sin portal DOM) */}
      {!hideBadge && (
        <sprite
          position={[
            0,
            glbSpec
              ? Math.max(3.2, glbSpec.maxY * glbSy + 0.65)
              : court.covered
                ? 5.1
                : 2.3,
            0,
          ]}
          scale={ww < 6.5 ? [5.1, 1.28, 1] : [6.0, 1.5, 1]}
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
          }}
          onPointerOut={() => setHovered(false)}
        >
          <spriteMaterial map={badgeTexture} transparent depthTest={false} />
        </sprite>
      )}
      </group>
    </group>
  );
}

function CameraController({
  preset,
  selectedCourt,
  courtsBounds,
  autoOrbit,
  reducedMotion,
  sideModalOpen,
  controlsEnabled = true,
}: {
  preset: CameraPreset;
  selectedCourt: Court | null;
  courtsBounds: { cx: number; cz: number; spanX: number };
  autoOrbit: boolean;
  reducedMotion: boolean;
  sideModalOpen: boolean;
  controlsEnabled?: boolean;
}) {
  const { camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const desiredPos = useRef(new THREE.Vector3(0, 21, 24));
  const desiredTarget = useRef(new THREE.Vector3(0, 0, 0));
  const transitioning = useRef(false);
  const selectedId = selectedCourt?.id ?? null;
  const aspect = size.width / Math.max(1, size.height);
  const isPortrait = aspect < 0.85;
  const portraitDist = Math.min(
    78,
    Math.max(
      48,
      (courtsBounds.spanX + 3.2) / (2 * Math.tan((22 * Math.PI) / 180) * Math.max(0.38, aspect))
    )
  );
  const minZoomDist = isPortrait ? 18 : 15;
  const maxZoomDist = isPortrait ? Math.min(84, Math.max(58, portraitDist * 1.12)) : 52;
  const centerRef = useRef({ cx: 0, cz: 0 });

  useEffect(() => {
    centerRef.current = selectedCourt
      ? toWorld(selectedCourt.x, selectedCourt.y, selectedCourt.w, selectedCourt.h)
      : { cx: 0, cz: 0 };
  });

  useEffect(() => {
    transitioning.current = true;
    const courtCenter = centerRef.current;

    if (preset === "aerial") {
      if (isPortrait) {
        desiredPos.current.set(
          courtsBounds.cx,
          portraitDist * 0.96,
          courtsBounds.cz + portraitDist * 0.24
        );
        desiredTarget.current.set(courtsBounds.cx, 0, courtsBounds.cz);
      } else {
        desiredPos.current.set(0, 34, 9.5);
        desiredTarget.current.set(0, 0, 1.4);
      }
    } else if (preset === "pitch" && selectedId) {
      const desktopOffset =
        sideModalOpen && typeof window !== "undefined" && window.innerWidth >= 768
          ? 3.8
          : 0;
      desiredPos.current.set(
        courtCenter.cx + (isPortrait ? 13.5 : 10.5) + desktopOffset * 0.6,
        isPortrait ? 13.5 : 7.6,
        courtCenter.cz + (isPortrait ? 18 : 12.2)
      );
      desiredTarget.current.set(courtCenter.cx + desktopOffset, 0.4, courtCenter.cz);
    } else if (isPortrait) {
      desiredPos.current.set(
        courtsBounds.cx,
        portraitDist * 0.65,
        courtsBounds.cz + portraitDist * 0.76
      );
      desiredTarget.current.set(courtsBounds.cx, 0, courtsBounds.cz);
    } else {
      desiredPos.current.set(0, 20.5, 26.0);
      desiredTarget.current.set(0, 0, 1.0);
    }
    const timer = setTimeout(() => {
      transitioning.current = false;
    }, 1500);
    return () => clearTimeout(timer);
  }, [preset, selectedId, sideModalOpen, isPortrait, portraitDist, courtsBounds]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (transitioning.current && controlsRef.current) {
      const speed = reducedMotion ? 1 : 6.2 * delta;
      camera.position.lerp(desiredPos.current, speed);
      controlsRef.current.target.lerp(desiredTarget.current, speed);
      controlsRef.current.update();
      if (
        camera.position.distanceTo(desiredPos.current) < 0.15 &&
        controlsRef.current.target.distanceTo(desiredTarget.current) < 0.15
      ) {
        transitioning.current = false;
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={controlsEnabled}
      enablePan={false}
      enableDamping
      dampingFactor={0.07}
      autoRotate={autoOrbit && !reducedMotion}
      autoRotateSpeed={0.55}
      minDistance={minZoomDist}
      maxDistance={maxZoomDist}
      maxPolarAngle={Math.PI / 2.18}
      minPolarAngle={0.18}
      onStart={() => {
        transitioning.current = false;
      }}
    />
  );
}

export default function StadiumScene3D({
  onSelectCourt,
  heightClass = "h-[430px] sm:h-[520px]",
  replayKey = 0,
  fullscreen = false,
  focusedCourtId,
  editorMode = false,
}: StadiumScene3DProps) {
  const {
    complex,
    courts,
    zones,
    selectedDate,
    selectedHour,
    selectedCourtId,
    setSelectedCourtId,
    setCourtPosition,
    getCourtStatus,
    getCourtPriceForHour,
  } = useStadium();

  const [draggingCourtId, setDraggingCourtId] = useState<string | null>(null);
  const dragOffsetRef = useRef<{ dx: number; dz: number }>({ dx: 0, dz: 0 });
  const activeDragCourtId = editorMode ? draggingCourtId : null;

  useEffect(() => {
    if (!draggingCourtId) return;
    const stop = () => setDraggingCourtId(null);
    window.addEventListener("pointerup", stop);
    return () => window.removeEventListener("pointerup", stop);
  }, [draggingCourtId]);

  const [presetOverride, setPresetOverride] = useState<{
    key: string;
    value: CameraPreset;
  } | null>(null);
  const [autoOrbit, setAutoOrbit] = useState(true);
  const [lightingMode, setLightingMode] = useState<SceneLightingMode>("auto");
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );
  const isDay =
    lightingMode === "day" || (lightingMode === "auto" && selectedHour >= 6 && selectedHour < 18);

  const focusKey = `${replayKey}-${focusedCourtId ?? "none"}`;
  const defaultPreset: CameraPreset = focusedCourtId ? "pitch" : "stadium";
  const preset: CameraPreset =
    presetOverride && presetOverride.key === focusKey
      ? presetOverride.value
      : defaultPreset;
  const setPreset = (value: CameraPreset) =>
    setPresetOverride({ key: focusKey, value });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, []);

  const effectiveCourtId =
    focusedCourtId !== undefined ? focusedCourtId : selectedCourtId;
  const selectedCourt = courts.find((c) => c.id === effectiveCourtId) ?? null;
  const courtsBounds = useMemo(() => {
    if (courts.length === 0) return { cx: 0, cz: 0, spanX: 22 };
    const minX = Math.min(...courts.map((c) => c.x));
    const maxX = Math.max(...courts.map((c) => c.x + c.w));
    const minY = Math.min(...courts.map((c) => c.y));
    const maxY = Math.max(...courts.map((c) => c.y + c.h));
    const scale = 0.042;
    return {
      cx: ((minX + maxX) / 2 - 490) * scale,
      cz: ((minY + maxY) / 2 - 310) * scale,
      spanX: (maxX - minX) * scale,
    };
  }, [courts]);

  return (
    <div
      className={`relative w-full ${heightClass} ${
        isDay ? "bg-[#bfdbfe]" : "bg-[#091826]"
      } overflow-hidden transition-colors duration-300 ${
        fullscreen
          ? ""
          : "rounded-2xl border border-emerald-500/25 shadow-[0_24px_64px_rgba(0,0,0,0.75)]"
      }`}
    >
      {/* Controles 3D: cámara (Estadio | Aérea | Órbita) + atmósfera solo 3D (Auto | Día | Noche) */}
      <div
        className={`pointer-events-none absolute left-3 right-3 z-20 flex flex-wrap items-center gap-1.5 ${
          fullscreen ? "bottom-4 sm:bottom-5 sm:left-4 sm:right-auto" : "top-3 justify-between"
        }`}
      >
        <div className="pointer-events-auto inline-flex items-center gap-0.5 rounded-full border border-white/10 bg-[#14161a]/82 p-1 backdrop-blur-xl shadow-lg">
          {(
            [
              { id: "stadium", label: "Estadio", icon: Compass },
              { id: "aerial", label: "Aérea", icon: Eye },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = preset === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setPreset(item.id)}
                title={`Vista ${item.label}`}
                aria-label={`Vista ${item.label}`}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors stadium-press ${
                  active
                    ? "bg-white text-zinc-950 font-semibold"
                    : "text-[#a1a6b0] hover:text-white"
                }`}
              >
                <Icon className="size-3.5" />
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
          <span className="h-3.5 w-px bg-white/10 mx-0.5" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setAutoOrbit((v) => !v)}
            aria-label={autoOrbit ? "Pausar rotación automática" : "Activar rotación automática"}
            title={autoOrbit ? "Pausar órbita" : "Reanudar órbita"}
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium text-[#d4d4d8] hover:text-white stadium-press"
          >
            {autoOrbit ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
            <span className="hidden sm:inline">{autoOrbit ? "Órbita" : "Pausa"}</span>
          </button>
        </div>

        {/* Selector Día / Noche exclusivo del escenario 3D */}
        <div
          role="group"
          aria-label="Iluminación del escenario 3D"
          className="pointer-events-auto inline-flex items-center gap-0.5 rounded-full border border-white/10 bg-[#14161a]/82 p-1 backdrop-blur-xl shadow-lg"
        >
          <button
            type="button"
            onClick={() => setLightingMode("auto")}
            title="Automático según la hora seleccionada (<18h Día / >=18h Noche)"
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors stadium-press ${
              lightingMode === "auto"
                ? "bg-emerald-400 text-zinc-950 font-semibold"
                : "text-[#a1a6b0] hover:text-white"
            }`}
          >
            Auto
          </button>
          <button
            type="button"
            onClick={() => setLightingMode("day")}
            title="Modo Día en 3D"
            aria-label="Modo Día en 3D"
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors stadium-press ${
              lightingMode === "day"
                ? "bg-amber-300 text-zinc-950 font-semibold"
                : "text-[#a1a6b0] hover:text-white"
            }`}
          >
            <Sun className="size-3.5" />
            <span className="hidden sm:inline">Día</span>
          </button>
          <button
            type="button"
            onClick={() => setLightingMode("night")}
            title="Modo Noche en 3D"
            aria-label="Modo Noche en 3D"
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors stadium-press ${
              lightingMode === "night"
                ? "bg-white text-zinc-950 font-semibold"
                : "text-[#a1a6b0] hover:text-white"
            }`}
          >
            <Moon className="size-3.5" />
            <span className="hidden sm:inline">Noche</span>
          </button>
        </div>
      </div>

      {editorMode && (
        <div className="pointer-events-none absolute top-[68px] left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full border border-emerald-400/25 bg-[#12161b]/88 px-3 py-1 text-[11px] font-medium text-emerald-200 backdrop-blur-md shadow-lg">
          {activeDragCourtId
            ? "Moviendo cancha · Suelta para fijar posición"
            : "Modo edición 3D · Arrastra cualquier cancha en el plano"}
        </div>
      )}

      {!fullscreen && !editorMode && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-full border border-white/10 bg-[#08131d]/75 px-2.5 py-1 text-[11px] text-emerald-100/80 backdrop-blur-md">
          Gira · Zoom · Toca cancha
        </div>
      )}

      <Canvas
        shadows="percentage"
        dpr={[1, 2]}
        camera={{ position: [0, 20.5, 25.5], fov: 44 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[isDay ? "#cbe5ff" : "#0a1a28"]} />
        <DynamicSceneFog isDay={isDay} />
        <TwilightSkyDome isDay={isDay} />
        <PerimeterSmokeRing
          isMonaco={complex.id === "monaco-club"}
          isDay={isDay}
          reducedMotion={reducedMotion}
        />

        {/* Iluminación IBL sintética local sin CDN externo para reflejos en cristales y metal */}
        <Environment resolution={128}>
          <Lightformer
            form="rect"
            intensity={isDay ? 2.8 : 2.2}
            color={isDay ? "#ffffff" : "#e0f2fe"}
            position={[0, 18, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[28, 22, 1]}
          />
          <Lightformer
            form="rect"
            intensity={isDay ? 1.6 : 1.4}
            color={isDay ? "#d9f99d" : "#bbf7d0"}
            position={[-20, 8, -12]}
            rotation={[0, Math.PI / 4, 0]}
            scale={[14, 6, 1]}
          />
          <Lightformer
            form="rect"
            intensity={isDay ? 1.3 : 1.1}
            color={isDay ? "#fef9c3" : "#fef3c7"}
            position={[-22, 4, 8]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[16, 4, 1]}
          />
        </Environment>

        {/* Iluminación dinámica Día solar vs Estadio nocturno */}
        <ambientLight intensity={isDay ? 0.92 : 0.44} color={isDay ? "#eff6ff" : "#c7d9e8"} />
        <hemisphereLight args={[isDay ? "#bae6fd" : "#93c5fd", isDay ? "#3f6212" : "#0f2419", isDay ? 0.95 : 0.6]} />
        <directionalLight
          position={isDay ? [22, 32, 18] : [14, 24, 16]}
          intensity={isDay ? 3.25 : 2.45}
          color={isDay ? "#fff7ed" : "#f8fafc"}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <pointLight position={[-18, 12, -12]} intensity={isDay ? 0 : 95} distance={48} color="#d9f99d" />
        <pointLight position={[18, 12, 12]} intensity={isDay ? 0 : 95} distance={48} color="#a7f3d0" />

        <ComplexSurroundings zones={zones} complexId={complex.id} isDay={isDay} />

        {/* 4 Torres de reflectores GLB */}
        <Suspense fallback={null}>
          <FloodlightTower position={[-19, 0, -11.5]} target={[0, 0, 0]} reducedMotion={reducedMotion} isDay={isDay} />
          <FloodlightTower position={[19, 0, -11.5]} target={[0, 0, 0]} reducedMotion={reducedMotion} isDay={isDay} />
          <FloodlightTower position={[-19, 0, 12.5]} target={[0, 0, 0]} reducedMotion={reducedMotion} isDay={isDay} />
          <FloodlightTower position={[19, 0, 12.5]} target={[0, 0, 0]} reducedMotion={reducedMotion} isDay={isDay} />
        </Suspense>

        {/* Plano invisible de captura de arrastre 3D en modo edición */}
        {activeDragCourtId && (
          <mesh
            position={[0, 0.23, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            onPointerMove={(e) => {
              e.stopPropagation();
              const targetCourt = courts.find((c) => c.id === activeDragCourtId);
              if (!targetCourt) return;
              const wx = e.point.x + dragOffsetRef.current.dx;
              const wz = e.point.z + dragOffsetRef.current.dz;
              const { x, y } = worldToMap(wx, wz, targetCourt.w, targetCourt.h);
              setCourtPosition(targetCourt.id, x, y);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              setDraggingCourtId(null);
            }}
          >
            <planeGeometry args={[120, 120]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        )}

        {/* Canchas paramétricas desde el estado compartido */}
        {courts.map((court) => {
          const st = getCourtStatus(court.id, selectedDate, selectedHour);
          const price = getCourtPriceForHour(court, selectedHour);
          return (
            <CourtMesh
              key={court.id}
              court={court}
              status={st.status}
              price={price}
              selected={effectiveCourtId === court.id}
              occupiedSectors={st.occupiedSectors ?? []}
              hideBadge={Boolean(focusedCourtId)}
              editorMode={editorMode}
              dragging={activeDragCourtId === court.id}
              onStartDrag={(point) => {
                const { cx, cz } = toWorld(court.x, court.y, court.w, court.h);
                dragOffsetRef.current = { dx: cx - point.x, dz: cz - point.z };
                setDraggingCourtId(court.id);
                setSelectedCourtId(court.id);
                onSelectCourt?.(court.id);
              }}
              onSelect={() => {
                setSelectedCourtId(court.id);
                if (!editorMode) {
                  setPreset("pitch");
                }
                onSelectCourt?.(court.id);
              }}
              reducedMotion={reducedMotion}
            />
          );
        })}

        <CameraController
          preset={preset}
          selectedCourt={selectedCourt}
          courtsBounds={courtsBounds}
          autoOrbit={autoOrbit && !focusedCourtId && !editorMode}
          reducedMotion={reducedMotion}
          sideModalOpen={Boolean(focusedCourtId)}
          controlsEnabled={!activeDragCourtId}
        />
      </Canvas>
    </div>
  );
}
