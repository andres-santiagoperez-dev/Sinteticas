"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useStadium } from "@/context/stadium-store";
import { Court, PitchSectorId } from "@/data/mock-complex";
import { formatCOP } from "@/lib/utils";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Move, RotateCcw, RotateCw } from "lucide-react";

gsap.registerPlugin(useGSAP);

interface CourtMap2DProps {
  editorMode?: boolean;
  onSelectCourt?: (courtId: string) => void;
  replayKey?: number;
}

function SoccerPitchMarkings({ w, h }: { w: number; h: number }) {
  const isVertical = h > w;
  const dw = isVertical ? h : w;
  const dh = isVertical ? w : h;
  const pad = 12;
  const pw = dw - pad * 2;
  const ph = dh - pad * 2;
  const cx = dw / 2;
  const cy = dh / 2;
  const boxW = Math.max(24, pw * 0.14);
  const boxH = Math.max(48, ph * 0.52);
  const goalW = Math.max(10, pw * 0.05);
  const goalH = Math.max(26, ph * 0.28);
  const r = Math.min(pw, ph) * 0.15;

  return (
    <g
      transform={isVertical ? `translate(${w}, 0) rotate(90)` : undefined}
      stroke="rgba(248, 250, 252, 0.88)"
      strokeWidth={1.7}
      fill="none"
      pointerEvents="none"
    >
      {/* Perimetro */}
      <rect x={pad} y={pad} width={pw} height={ph} rx={2} />
      {/* Media cancha y circulo */}
      <line x1={cx} y1={pad} x2={cx} y2={pad + ph} />
      <circle cx={cx} cy={cy} r={r} />
      <circle cx={cx} cy={cy} r={2.5} fill="rgba(248,250,252,0.9)" />
      {/* Area izquierda */}
      <rect x={pad} y={cy - boxH / 2} width={boxW} height={boxH} />
      <rect x={pad} y={cy - goalH / 2} width={goalW} height={goalH} />
      <path
        d={`M ${pad + boxW} ${cy - r * 0.65} A ${r * 0.72} ${r * 0.72} 0 0 1 ${pad + boxW} ${cy + r * 0.65}`}
      />
      {/* Area derecha */}
      <rect x={pad + pw - boxW} y={cy - boxH / 2} width={boxW} height={boxH} />
      <rect x={pad + pw - goalW} y={cy - goalH / 2} width={goalW} height={goalH} />
      <path
        d={`M ${pad + pw - boxW} ${cy - r * 0.65} A ${r * 0.72} ${r * 0.72} 0 0 0 ${pad + pw - boxW} ${cy + r * 0.65}`}
      />
      {/* Arcos de esquina */}
      <path d={`M ${pad} ${pad + 10} A 10 10 0 0 0 ${pad + 10} ${pad}`} />
      <path d={`M ${pad + pw - 10} ${pad} A 10 10 0 0 0 ${pad + pw} ${pad + 10}`} />
      <path d={`M ${pad} ${pad + ph - 10} A 10 10 0 0 1 ${pad + 10} ${pad + ph}`} />
      <path d={`M ${pad + pw - 10} ${pad + ph} A 10 10 0 0 1 ${pad + pw} ${pad + ph - 10}`} />
    </g>
  );
}

function PadelPitchMarkings({ w, h }: { w: number; h: number }) {
  const isVertical = h > w;
  const dw = isVertical ? h : w;
  const dh = isVertical ? w : h;
  const pad = 12;
  const pw = dw - pad * 2;
  const ph = dh - pad * 2;
  const cx = dw / 2;
  const cy = dh / 2;
  const serviceOffset = pw * 0.22;

  return (
    <g
      transform={isVertical ? `translate(${w}, 0) rotate(90)` : undefined}
      stroke="rgba(241, 245, 249, 0.9)"
      strokeWidth={1.6}
      fill="none"
      pointerEvents="none"
    >
      <rect x={pad} y={pad} width={pw} height={ph} rx={3} />
      {/* Red central */}
      <line
        x1={cx}
        y1={pad - 3}
        x2={cx}
        y2={pad + ph + 3}
        stroke="#E2E8F0"
        strokeWidth={2.5}
        strokeDasharray="4 2"
      />
      {/* Lineas de saque */}
      <line x1={pad + serviceOffset} y1={pad} x2={pad + serviceOffset} y2={pad + ph} />
      <line
        x1={pad + pw - serviceOffset}
        y1={pad}
        x2={pad + pw - serviceOffset}
        y2={pad + ph}
      />
      <line x1={pad + serviceOffset} y1={cy} x2={pad + pw - serviceOffset} y2={cy} />
    </g>
  );
}

function TennisPitchMarkings({ w, h }: { w: number; h: number }) {
  const isVertical = h > w;
  const dw = isVertical ? h : w;
  const dh = isVertical ? w : h;
  const pad = 10;
  const pw = dw - pad * 2;
  const ph = dh - pad * 2;
  const cx = dw / 2;
  const cy = dh / 2;
  const alley = ph * 0.13;
  const srv = pw * 0.23;

  return (
    <g
      transform={isVertical ? `translate(${w}, 0) rotate(90)` : undefined}
      stroke="rgba(255, 247, 237, 0.88)"
      strokeWidth={1.4}
      fill="none"
      pointerEvents="none"
    >
      <rect x={pad} y={pad} width={pw} height={ph} rx={2} />
      <line x1={pad} y1={pad + alley} x2={pad + pw} y2={pad + alley} />
      <line x1={pad} y1={pad + ph - alley} x2={pad + pw} y2={pad + ph - alley} />
      <line x1={pad + srv} y1={pad + alley} x2={pad + srv} y2={pad + ph - alley} />
      <line x1={pad + pw - srv} y1={pad + alley} x2={pad + pw - srv} y2={pad + ph - alley} />
      <line x1={pad + srv} y1={cy} x2={pad + pw - srv} y2={cy} />
      <line x1={cx} y1={pad - 2} x2={cx} y2={pad + ph + 2} stroke="#F8FAFC" strokeWidth={2.2} strokeDasharray="3 2" />
    </g>
  );
}

function VolleyPitchMarkings({ w, h }: { w: number; h: number }) {
  const isVertical = h > w;
  const dw = isVertical ? h : w;
  const dh = isVertical ? w : h;
  const pad = 10;
  const pw = dw - pad * 2;
  const ph = dh - pad * 2;
  const cx = dw / 2;
  const attackOffset = pw * 0.17;

  return (
    <g
      transform={isVertical ? `translate(${w}, 0) rotate(90)` : undefined}
      stroke="rgba(245, 243, 255, 0.9)"
      strokeWidth={1.6}
      fill="none"
      pointerEvents="none"
    >
      <rect x={pad} y={pad} width={pw} height={ph} rx={2} />
      {/* Líneas de ataque 3m */}
      <line
        x1={cx - attackOffset}
        y1={pad}
        x2={cx - attackOffset}
        y2={pad + ph}
        strokeOpacity={0.78}
      />
      <line
        x1={cx + attackOffset}
        y1={pad}
        x2={cx + attackOffset}
        y2={pad + ph}
        strokeOpacity={0.78}
      />
      {/* Red central reglamentaria */}
      <line
        x1={cx}
        y1={pad - 3}
        x2={cx}
        y2={pad + ph + 3}
        stroke="#FFFFFF"
        strokeWidth={2.6}
        strokeDasharray="4 2"
      />
    </g>
  );
}

export function CourtMap2D({
  editorMode = false,
  onSelectCourt,
  replayKey = 0,
}: CourtMap2DProps) {
  const {
    courts,
    zones,
    selectedDate,
    selectedHour,
    selectedCourtId,
    setSelectedCourtId,
    getCourtStatus,
    getCourtPriceForHour,
    moveCourtLayout,
    setCourtPosition,
    resetVenueLayout,
  } = useStadium();

  const svgWrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{
    courtId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  useGSAP(
    () => {
      if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
      }
      gsap.from(".map-floodlight-beam", {
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: "power3.out",
      });
      gsap.from(".map-court-inner", {
        opacity: 0,
        y: 8,
        duration: 0.5,
        stagger: 0.07,
        ease: "power3.out",
        clearProps: "transform",
      });
    },
    { scope: svgWrapRef, dependencies: [replayKey] }
  );

  const handleCourtClick = (court: Court) => {
    setSelectedCourtId(court.id);
    onSelectCourt?.(court.id);
  };

  const selectedCourt = courts.find((c) => c.id === selectedCourtId) ?? null;

  return (
    <div
      ref={svgWrapRef}
      className="relative w-full rounded-2xl border border-white/[0.09] bg-[#14171c] p-2.5 sm:p-4 shadow-[0_16px_40px_rgba(0,0,0,0.4)] overflow-hidden"
    >
      {/* Leyenda compacta */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-[#d4d4d8]">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-emerald-500" />
            Disponible
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#a1a6b0]">
            <span className="size-2 rounded-full bg-rose-500" />
            Ocupada
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#a1a6b0]">
            <span className="size-2 rounded-full bg-amber-400" />
            Mantenimiento
          </span>
        </div>
        <span className="text-[11px] text-[#727883]">
          Vista aérea en planta
        </span>
      </div>

      {/* Plano SVG interactivo */}
      <svg
        ref={svgRef}
        viewBox="0 0 980 620"
        className="w-full h-auto rounded-xl bg-[#0d1014] border border-white/[0.07] select-none"
        role="img"
        aria-label="Mapa interactivo 2D del complejo deportivo"
      >
        <defs>
          {/* Patrón césped rayado vertical FIFA */}
          <pattern id="turf-stripes" width="36" height="36" patternUnits="userSpaceOnUse">
            <rect width="18" height="36" fill="#18934A" />
            <rect x="18" width="18" height="36" fill="#13793C" />
          </pattern>
          <pattern id="turf-stripes-busy" width="36" height="36" patternUnits="userSpaceOnUse">
            <rect width="18" height="36" fill="#1B3227" />
            <rect x="18" width="18" height="36" fill="#15281F" />
          </pattern>
          <pattern id="turf-padel" width="32" height="32" patternUnits="userSpaceOnUse">
            <rect width="16" height="32" fill="#1D4ED8" />
            <rect x="16" width="16" height="32" fill="#1E40AF" />
          </pattern>
          <pattern id="turf-clay" width="32" height="32" patternUnits="userSpaceOnUse">
            <rect width="16" height="32" fill="#9A3412" />
            <rect x="16" width="16" height="32" fill="#7C2D12" />
          </pattern>
          <pattern id="turf-voley" width="32" height="32" patternUnits="userSpaceOnUse">
            <rect width="16" height="32" fill="#5B21B6" />
            <rect x="16" width="16" height="32" fill="#4C1D95" />
          </pattern>
          <pattern
            id="maintenance-hatch"
            width="16"
            height="16"
            patternTransform="rotate(45)"
            patternUnits="userSpaceOnUse"
          >
            <rect width="16" height="16" fill="#1B1912" />
            <rect width="6" height="16" fill="rgba(245, 158, 11, 0.25)" />
          </pattern>

          {/* Haz radial reflectores estadio */}
          <radialGradient id="floodlight-cone" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ECFEFF" stopOpacity="0.28" />
            <stop offset="42%" stopColor="#86EFAC" stopOpacity="0.11" />
            <stop offset="100%" stopColor="#060A08" stopOpacity="0" />
          </radialGradient>

          {/* Brillo sutil césped bajo reflector */}
          <radialGradient id="pitch-spotlight" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.18" />
            <stop offset="70%" stopColor="#FFFFFF" stopOpacity="0.02" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
          </radialGradient>

          <pattern id="bg-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path
              d="M 32 0 L 0 0 0 32"
              fill="none"
              stroke="rgba(167, 243, 208, 0.04)"
              strokeWidth="1"
            />
          </pattern>
        </defs>

        {/* Fondo con grilla técnica nocturna */}
        <rect width="980" height="620" fill="#070C09" />
        <rect width="980" height="620" fill="url(#bg-grid)" />

        {/* Haces luminosos de las 4 torres de iluminación del estadio */}
        {[
          { cx: 52, cy: 52 },
          { cx: 928, cy: 52 },
          { cx: 52, cy: 528 },
          { cx: 928, cy: 528 },
        ].map((tower, idx) => (
          <g key={idx} className="map-floodlight-beam">
            <circle
              cx={tower.cx}
              cy={tower.cy}
              r={170}
              fill="url(#floodlight-cone)"
              className="animate-floodlight-breathe"
            />
            <rect
              x={tower.cx - 7}
              y={tower.cy - 7}
              width={14}
              height={14}
              rx={4}
              fill="#1E293B"
              stroke="#D1FAE5"
              strokeWidth={1.5}
            />
            <circle cx={tower.cx} cy={tower.cy} r={3.5} fill="#E2FBE8" />
          </g>
        ))}

        {/* Zonas de referencia del complejo */}
        {zones.map((zone) => {
          const isCafe = zone.kind === "cafe";
          const isFood = zone.kind === "food";
          const fill = isFood
            ? "rgba(248, 250, 252, 0.08)"
            : isCafe
              ? "rgba(245, 158, 11, 0.08)"
              : "rgba(255, 255, 255, 0.03)";
          const stroke = isFood
            ? "rgba(248, 250, 252, 0.38)"
            : isCafe
              ? "rgba(245, 158, 11, 0.32)"
              : "rgba(255, 255, 255, 0.12)";
          return (
            <g key={zone.id}>
              <rect
                x={zone.x}
                y={zone.y}
                width={zone.w}
                height={zone.h}
                rx={10}
                fill={fill}
                stroke={stroke}
                strokeDasharray={isCafe ? "5 4" : undefined}
              />
              <text
                x={zone.x + zone.w / 2}
                y={zone.y + zone.h / 2 - 4}
                textAnchor="middle"
                fill={isFood ? "#F8FAFC" : isCafe ? "#FDE68A" : "#D1FAE5"}
                fontSize={12}
                fontWeight={600}
              >
                {zone.label}
              </text>
              <text
                x={zone.x + zone.w / 2}
                y={zone.y + zone.h / 2 + 13}
                textAnchor="middle"
                fill={isFood ? "rgba(253, 224, 71, 0.85)" : isCafe ? "#FCD34D" : "rgba(209, 250, 229, 0.55)"}
                fontSize={10}
              >
                {zone.sublabel}
              </text>
            </g>
          );
        })}

        {/* Canchas interactivas */}
        {courts.map((court) => {
          const slotState = getCourtStatus(court.id, selectedDate, selectedHour);
          const price = getCourtPriceForHour(court, selectedHour);
          const isSelected = selectedCourtId === court.id;
          const isAvailable = slotState.status === "disponible";
          const isMaintenance = slotState.status === "mantenimiento";
          const occupiedSectors = new Set<PitchSectorId>(slotState.occupiedSectors ?? []);

          let fillPattern = "url(#turf-stripes)";
          if (court.sport === "padel" && isAvailable) fillPattern = "url(#turf-padel)";
          if (court.sport === "tenis" && isAvailable) fillPattern = "url(#turf-clay)";
          if (court.sport === "voley" && isAvailable) fillPattern = "url(#turf-voley)";
          if (!isAvailable && !isMaintenance) fillPattern = "url(#turf-stripes-busy)";
          if (isMaintenance) fillPattern = "url(#maintenance-hatch)";

          const borderStroke = isSelected
            ? "#A3E635"
            : isAvailable
              ? "#34D399"
              : isMaintenance
                ? "#F59E0B"
                : "#F43F5E";

          const sectorBands: { id: PitchSectorId; label: string; yRatio: number }[] = [
            { id: "S1", label: "S1 · F5 Norte", yRatio: 0 },
            { id: "S2", label: "S2 · F5 Centro", yRatio: 1 / 3 },
            { id: "S3", label: "S3 · F5 Sur", yRatio: 2 / 3 },
          ];

          return (
            <g
              key={court.id}
              transform={`translate(${court.x}, ${court.y})`}
              className={editorMode ? "cursor-grab active:cursor-grabbing group" : "cursor-pointer group"}
              style={editorMode ? { touchAction: "none" } : undefined}
              onClick={() => handleCourtClick(court)}
              onPointerDown={(e) => {
                if (!editorMode) return;
                e.stopPropagation();
                setSelectedCourtId(court.id);
                dragRef.current = {
                  courtId: court.id,
                  startClientX: e.clientX,
                  startClientY: e.clientY,
                  origX: court.x,
                  origY: court.y,
                };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const drag = dragRef.current;
                const svg = svgRef.current;
                if (!drag || drag.courtId !== court.id || !svg) return;
                const rect = svg.getBoundingClientRect();
                const scaleX = 980 / Math.max(1, rect.width);
                const scaleY = 620 / Math.max(1, rect.height);
                const rawX = drag.origX + (e.clientX - drag.startClientX) * scaleX;
                const rawY = drag.origY + (e.clientY - drag.startClientY) * scaleY;
                setCourtPosition(
                  court.id,
                  Math.round(rawX / 4) * 4,
                  Math.round(rawY / 4) * 4
                );
              }}
              onPointerUp={() => {
                dragRef.current = null;
              }}
              onPointerCancel={() => {
                dragRef.current = null;
              }}
              role="button"
              tabIndex={0}
              aria-label={`${court.name} - ${slotState.status} - ${formatCOP(price)}`}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleCourtClick(court);
                }
              }}
            >
              <g className="map-court-inner">
              {/* Aura de seleccion o reflector activo */}
              {isSelected && (
                <rect
                  x={-6}
                  y={-6}
                  width={court.w + 12}
                  height={court.h + 12}
                  rx={16}
                  fill="none"
                  stroke="#A3E635"
                  strokeWidth={2.5}
                  strokeOpacity={0.9}
                />
              )}

              {/* Base cancha */}
              <rect
                width={court.w}
                height={court.h}
                rx={12}
                fill={fillPattern}
                stroke={borderStroke}
                strokeWidth={isSelected ? 2.8 : 1.6}
              />

              {/* Spotlight sobre la grama */}
              <rect
                width={court.w}
                height={court.h}
                rx={12}
                fill="url(#pitch-spotlight)"
                pointerEvents="none"
              />

              {/* Trazado deportivo */}
              {court.sport === "padel" ? (
                <PadelPitchMarkings w={court.w} h={court.h} />
              ) : court.sport === "tenis" ? (
                <TennisPitchMarkings w={court.w} h={court.h} />
              ) : court.sport === "voley" ? (
                <VolleyPitchMarkings w={court.w} h={court.h} />
              ) : (
                <SoccerPitchMarkings w={court.w} h={court.h} />
              )}

              {/* Sectores modulares en vivo (S1 / S2 / S3 -> F5 / F8 / F10-11) */}
              {court.sport === "futbol_modular" && (
                <g pointerEvents="none">
                  {sectorBands.map((band, bIdx) => {
                    const bandY = band.yRatio * court.h;
                    const bandH = court.h / 3;
                    const busy = occupiedSectors.has(band.id);
                    return (
                      <g key={band.id}>
                        <rect
                          x={3}
                          y={bandY + 2}
                          width={court.w - 6}
                          height={bandH - 4}
                          rx={6}
                          fill={
                            busy
                              ? "rgba(244, 63, 94, 0.34)"
                              : "rgba(16, 185, 129, 0.08)"
                          }
                          stroke={
                            busy
                              ? "rgba(251, 113, 133, 0.65)"
                              : "rgba(167, 243, 208, 0.25)"
                          }
                          strokeDasharray="6 4"
                          strokeWidth={1.2}
                        />
                        {bIdx > 0 && (
                          <line
                            x1={8}
                            y1={bandY}
                            x2={court.w - 8}
                            y2={bandY}
                            stroke="rgba(250, 204, 21, 0.65)"
                            strokeWidth={1.5}
                            strokeDasharray="6 4"
                          />
                        )}
                        <text
                          x={court.w - 16}
                          y={bandY + bandH / 2 + 4}
                          textAnchor="end"
                          fill={busy ? "#FECDD3" : "rgba(236, 253, 245, 0.85)"}
                          fontSize={10}
                          fontWeight={700}
                        >
                          {band.label} · {busy ? "Ocupada" : "Libre"}
                        </text>
                      </g>
                    );
                  })}
                </g>
              )}

              {/* Cubierta sutil si es techada */}
              {court.covered && (
                <rect
                  x={4}
                  y={4}
                  width={court.w - 8}
                  height={court.h - 8}
                  rx={10}
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeDasharray="6 6"
                  strokeWidth={1}
                  pointerEvents="none"
                />
              )}

              {/* Badge superior izquierdo (adaptado a canchas estrechas sin desbordar) */}
              {(() => {
                const isNarrow = court.w < 160;
                const badgeX = isNarrow ? 8 : 14;
                const badgeY = isNarrow ? 8 : 14;
                const badgeW = isNarrow ? court.w - 16 : Math.min(court.w - 28, 224);
                const pillW = isNarrow ? court.w - 16 : 130;
                const pillX = isNarrow ? 8 : court.w - 144;
                const pillY = isNarrow ? court.h - 38 : court.h - 42;
                const shortPrice = `$${Math.round(price / 1000)}k`;

                return (
                  <>
                    <g transform={`translate(${badgeX}, ${badgeY})`}>
                      <rect
                        width={badgeW}
                        height={28}
                        rx={8}
                        fill="rgba(6, 10, 8, 0.86)"
                        stroke="rgba(255, 255, 255, 0.14)"
                      />
                      <circle
                        cx={13}
                        cy={14}
                        r={4.2}
                        fill={isAvailable ? "#34D399" : isMaintenance ? "#F59E0B" : "#F43F5E"}
                      />
                      {isAvailable && (
                        <circle
                          cx={13}
                          cy={14}
                          r={6.2}
                          fill="none"
                          stroke="#34D399"
                          strokeWidth={1.5}
                          className="animate-beacon-ring"
                          style={{ transformOrigin: "13px 14px" }}
                        />
                      )}
                      <text
                        x={24}
                        y={18.5}
                        fill="#F8FAFC"
                        fontSize={isNarrow ? 13 : 11.5}
                        fontWeight={700}
                      >
                        {court.w < 230
                          ? court.shortName
                          : `${court.shortName} · ${court.covered ? "Techada" : "Abierta"}`}
                      </text>
                    </g>

                    {/* Pill inferior (Tarifa / Estado dentro del ancho exacto de la cancha) */}
                    <g transform={`translate(${pillX}, ${pillY})`}>
                      <rect
                        width={pillW}
                        height={28}
                        rx={8}
                        fill={
                          isAvailable
                            ? "rgba(6, 78, 59, 0.92)"
                            : isMaintenance
                              ? "rgba(120, 53, 15, 0.92)"
                              : "rgba(127, 29, 29, 0.92)"
                        }
                        stroke={borderStroke}
                        strokeWidth={1}
                      />
                      <text
                        x={pillW / 2}
                        y={18.5}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize={isNarrow ? 13 : 11.5}
                        fontWeight={700}
                      >
                        {isAvailable
                          ? court.sport === "futbol_modular"
                            ? `${occupiedSectors.size > 0 ? "Parcial · " : "Desde "}${formatCOP(price)}`
                            : isNarrow
                              ? shortPrice
                              : formatCOP(price)
                          : isMaintenance
                            ? isNarrow
                              ? "Mant."
                              : "En mantenimiento"
                            : "Ocupada"}
                      </text>
                    </g>
                  </>
                );
              })()}
              </g>
            </g>
          );
        })}
      </svg>

      {/* Selector rápido táctil en celular para canchas pequeñas sin hacer zoom */}
      <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:hidden" role="group" aria-label="Canchas del complejo">
        {courts.map((court) => {
          const st = getCourtStatus(court.id, selectedDate, selectedHour);
          const price = getCourtPriceForHour(court, selectedHour);
          const isSel = selectedCourtId === court.id;
          const isAvail = st.status === "disponible";
          const isMaint = st.status === "mantenimiento";
          return (
            <button
              key={court.id}
              type="button"
              onClick={() => handleCourtClick(court)}
              className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left text-xs stadium-press ${
                isSel
                  ? "border-emerald-400/50 bg-white/[0.11] text-white font-semibold"
                  : "border-white/[0.08] bg-white/[0.03] text-[#d4d4d8]"
              }`}
            >
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <span
                  className={`size-2 shrink-0 rounded-full ${
                    isAvail ? "bg-emerald-400" : isMaint ? "bg-amber-400" : "bg-rose-500"
                  }`}
                />
                <span className="truncate">{court.shortName}</span>
              </span>
              <span className="font-mono-num text-[11px] text-[#a1a6b0] shrink-0">
                {isAvail ? `$${Math.round(price / 1000)}k` : isMaint ? "Mant." : "Ocup."}
              </span>
            </button>
          );
        })}
      </div>

      {/* Controles del editor si estamos en Modo Editor */}
      {editorMode && selectedCourt && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/12 bg-[#1a1d24] px-3 py-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#f4f4f6]">
            <Move className="size-3.5 text-emerald-400" />
            Arrastra o mueve: <strong className="text-white">{selectedCourt.name}</strong>
            <span className="font-mono-num text-[11px] text-[#727883]">
              ({selectedCourt.x}, {selectedCourt.y})
            </span>
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => moveCourtLayout(selectedCourt.id, -16, 0)}
              className="rounded-lg border border-white/10 bg-white/[0.05] p-1.5 hover:bg-white/[0.12] stadium-press"
              title="Mover izquierda"
              aria-label="Mover izquierda"
            >
              <ArrowLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => moveCourtLayout(selectedCourt.id, 16, 0)}
              className="rounded-lg border border-white/10 bg-white/[0.05] p-1.5 hover:bg-white/[0.12] stadium-press"
              title="Mover derecha"
              aria-label="Mover derecha"
            >
              <ArrowRight className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => moveCourtLayout(selectedCourt.id, 0, -16)}
              className="rounded-lg border border-white/10 bg-white/[0.05] p-1.5 hover:bg-white/[0.12] stadium-press"
              title="Mover arriba"
              aria-label="Mover arriba"
            >
              <ArrowUp className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => moveCourtLayout(selectedCourt.id, 0, 16)}
              className="rounded-lg border border-white/10 bg-white/[0.05] p-1.5 hover:bg-white/[0.12] stadium-press"
              title="Mover abajo"
              aria-label="Mover abajo"
            >
              <ArrowDown className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => moveCourtLayout(selectedCourt.id, 0, 0, true)}
              className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.08] px-2.5 py-1.5 font-medium text-white hover:bg-white/[0.14] stadium-press"
            >
              <RotateCw className="size-3.5" />
              Rotar 90°
            </button>
            <button
              type="button"
              onClick={resetVenueLayout}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1.5 text-[#a1a6b0] hover:text-white stadium-press"
              title="Restablecer mapa original"
            >
              <RotateCcw className="size-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
