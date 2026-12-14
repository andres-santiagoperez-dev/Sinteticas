"use client";

import React from "react";
import { Court, VenueOperationalState } from "@/data/seed";
import { CourtStatus, getCourtStatusAtSlot } from "@/lib/domain";

interface CourtGridMap2DProps {
  venue: VenueOperationalState;
  dateId: string;
  hour: number;
  selectedCourtId?: string | null;
  onSelectCourt?: (court: Court) => void;
}

export function CourtGridMap2D({
  venue,
  dateId,
  hour,
  selectedCourtId,
  onSelectCourt,
}: CourtGridMap2DProps) {
  const getColors = (court: Court, status: CourtStatus) => {
    if (status === "maintenance" || !court.active) {
      return { fill: "#1f242d", stroke: "#94a3b8", badge: "Mantenimiento" };
    }
    if (status === "blocked") {
      return { fill: "#2a2015", stroke: "#f59e0b", badge: "Bloqueada" };
    }
    if (status === "occupied") {
      return { fill: "#2b161d", stroke: "#f43f5e", badge: "Ocupada" };
    }
    if (status === "partial") {
      return { fill: "#132927", stroke: "#38bdf8", badge: "Parcial" };
    }
    if (court.sport === "padel") {
      return { fill: "#102344", stroke: "#3b82f6", badge: "Libre" };
    }
    if (court.sport === "tenis") {
      return { fill: "#361e12", stroke: "#ea580c", badge: "Libre" };
    }
    if (court.sport === "voley") {
      return { fill: "#23173c", stroke: "#a855f7", badge: "Libre" };
    }
    return { fill: "#102b1f", stroke: "#10b981", badge: "Libre" };
  };

  return (
    <div className="w-full rounded-xl bg-[#0d1015] border border-white/10 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs text-[#a1a6b0]">
        <span>Plano operativo 2D · {venue.complex.name}</span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Libre
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-400" />
            Ocupada
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            Bloqueo
          </span>
        </div>
      </div>

      <svg
        viewBox="0 0 960 630"
        className="w-full h-auto max-h-[420px] rounded-lg bg-[#090b0f] border border-white/6"
        role="img"
        aria-label={`Plano 2D de ${venue.complex.name}`}
      >
        {venue.zones.map((zone) => (
          <g key={zone.id}>
            <rect
              x={zone.x}
              y={zone.y}
              width={zone.w}
              height={zone.h}
              rx={8}
              fill="#131720"
              stroke="rgba(255,255,255,0.08)"
              strokeDasharray="4 4"
            />
            <text
              x={zone.x + zone.w / 2}
              y={zone.y + zone.h / 2 - 4}
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="12"
              fontWeight="600"
            >
              {zone.label}
            </text>
            <text
              x={zone.x + zone.w / 2}
              y={zone.y + zone.h / 2 + 12}
              textAnchor="middle"
              fill="#64748b"
              fontSize="10"
            >
              {zone.sublabel}
            </text>
          </g>
        ))}

        {venue.courts.map((court) => {
          const slot = getCourtStatusAtSlot(venue, court.id, dateId, hour);
          const palette = getColors(court, slot.status);
          const isSelected = selectedCourtId === court.id;
          const cx = court.x + court.w / 2;
          const cy = court.y + court.h / 2;

          return (
            <g
              key={court.id}
              onClick={() => onSelectCourt?.(court)}
              className={onSelectCourt ? "cursor-pointer" : undefined}
            >
              <rect
                x={court.x}
                y={court.y}
                width={court.w}
                height={court.h}
                rx={10}
                fill={palette.fill}
                stroke={isSelected ? "#ffffff" : palette.stroke}
                strokeWidth={isSelected ? 3 : 1.75}
              />
              {/* Líneas de cancha */}
              <rect
                x={court.x + 10}
                y={court.y + 10}
                width={court.w - 20}
                height={court.h - 20}
                rx={4}
                fill="none"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth={1}
              />
              {court.h >= court.w ? (
                <line
                  x1={court.x + 10}
                  y1={cy}
                  x2={court.x + court.w - 10}
                  y2={cy}
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth={1}
                />
              ) : (
                <line
                  x1={cx}
                  y1={court.y + 10}
                  x2={cx}
                  y2={court.y + court.h - 10}
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth={1}
                />
              )}
              {court.sport === "futbol_modular" && (
                <>
                  <line
                    x1={court.x + 10}
                    y1={court.y + court.h * 0.34}
                    x2={court.x + court.w - 10}
                    y2={court.y + court.h * 0.34}
                    stroke="rgba(255,255,255,0.22)"
                    strokeDasharray="5 4"
                  />
                  <line
                    x1={court.x + 10}
                    y1={court.y + court.h * 0.67}
                    x2={court.x + court.w - 10}
                    y2={court.y + court.h * 0.67}
                    stroke="rgba(255,255,255,0.22)"
                    strokeDasharray="5 4"
                  />
                </>
              )}

              <text
                x={cx}
                y={cy - 6}
                textAnchor="middle"
                fill="#f8fafc"
                fontSize="13"
                fontWeight="700"
              >
                {court.shortName}
              </text>
              <text
                x={cx}
                y={cy + 12}
                textAnchor="middle"
                fill={palette.stroke}
                fontSize="11"
                fontWeight="600"
              >
                {slot.reservation ? slot.reservation.playerName.split(" ")[0] : palette.badge}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
