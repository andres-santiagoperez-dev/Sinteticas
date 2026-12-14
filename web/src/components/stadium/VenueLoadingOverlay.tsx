"use client";

import React from "react";
import { useStadium } from "@/context/stadium-store";

/** Pantalla de carga personalizada: cancha dibujándose al elegir sede, y planos isométricos al cambiar 2D ↔ 3D */
export function VenueLoadingOverlay() {
  const { venueTransition } = useStadium();

  if (!venueTransition) return null;

  const isExiting = venueTransition.phase === "exiting";
  const isViewChange = venueTransition.kind === "view";
  const ariaTitle = isViewChange
    ? `${venueTransition.viewTitle ?? "Vista"} · ${venueTransition.name}`
    : `${venueTransition.name} en ${venueTransition.city}`;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={!isExiting}
      aria-label={`Cargando ${ariaTitle}`}
      className={`fixed inset-0 z-[2147483647] flex items-center justify-center bg-[#0c0e11] px-6 cv-loading-overlay-enter transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
        isExiting ? "pointer-events-none opacity-0 scale-[1.015]" : "opacity-100 scale-100"
      }`}
      style={{
        backgroundImage:
          "radial-gradient(60% 45% at 50% 45%, rgba(16, 185, 129, 0.09) 0%, transparent 72%)",
      }}
    >
      <div
        key={venueTransition.id}
        className="flex w-full max-w-sm flex-col items-center text-center"
      >
        <div className="mb-5 flex items-center justify-center rounded-2xl border border-white/[0.08] bg-[#14171c]/90 px-6 py-5 shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
          {isViewChange ? (
            /* Emblema propio CanchaViva: 3 planos isométricos de estadio en elevación 2D ↔ 3D */
            <div className="flex h-[84px] w-[128px] items-center justify-center" aria-hidden="true">
              <svg viewBox="0 0 120 84" className="h-full w-full overflow-visible" fill="none">
                {/* Plano base (verde esmeralda translúcido) */}
                <g className="cv-stack-1">
                  <path
                    d="M60 28 L104 46 L60 64 L16 46 Z"
                    fill="rgba(16, 185, 129, 0.14)"
                    stroke="#10b981"
                    strokeWidth="1.4"
                  />
                </g>

                {/* Plano medio (cancha táctica en perspectiva) */}
                <g className="cv-stack-2">
                  <path
                    d="M60 22 L104 40 L60 58 L16 40 Z"
                    fill="#14171c"
                    stroke="#e4e4e7"
                    strokeWidth="1.6"
                  />
                  {/* Línea media */}
                  <line x1="38" y1="31" x2="82" y2="49" stroke="#727883" strokeWidth="1.2" />
                  {/* Círculo central isométrico */}
                  <ellipse cx="60" cy="40" rx="11" ry="5.5" stroke="#10b981" strokeWidth="1.4" />
                </g>

                {/* Marco superior de cubierta / reflectores */}
                <g className="cv-stack-3">
                  <path
                    d="M60 16 L96 31 L60 46 L24 31 Z"
                    stroke="#34d399"
                    strokeWidth="1.3"
                    strokeDasharray="4 3"
                  />
                  <circle cx="60" cy="31" r="2.4" fill="#34d399" />
                </g>
              </svg>
            </div>
          ) : (
            /* Emblema geométrico de cancha minimalista dibujándose */
            <svg
              width="128"
              height="84"
              viewBox="0 0 128 84"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="6"
                y="6"
                width="116"
                height="72"
                rx="6"
                pathLength={1}
                stroke="#e4e4e7"
                strokeWidth="1.75"
                className="cv-pitch-stroke"
              />
              <line
                x1="64"
                y1="6"
                x2="64"
                y2="78"
                pathLength={1}
                stroke="#a1a6b0"
                strokeWidth="1.35"
                className="cv-pitch-stroke cv-pitch-stroke-delay-1"
              />
              <rect
                x="6"
                y="22"
                width="18"
                height="40"
                rx="2"
                pathLength={1}
                stroke="#a1a6b0"
                strokeWidth="1.35"
                className="cv-pitch-stroke cv-pitch-stroke-delay-1"
              />
              <rect
                x="104"
                y="22"
                width="18"
                height="40"
                rx="2"
                pathLength={1}
                stroke="#a1a6b0"
                strokeWidth="1.35"
                className="cv-pitch-stroke cv-pitch-stroke-delay-1"
              />
              <circle
                cx="64"
                cy="42"
                r="14"
                pathLength={1}
                stroke="#10b981"
                strokeWidth="1.75"
                className="cv-pitch-stroke cv-pitch-stroke-delay-2"
              />
              <circle
                cx="64"
                cy="42"
                r="6.5"
                fill="none"
                stroke="#34d399"
                strokeWidth="1.25"
                className="cv-center-ring"
              />
              <circle cx="64" cy="42" r="3.2" fill="#10b981" />
            </svg>
          )}
        </div>

        {/* Al elegir sede se muestra ciudad y complejo; al cambiar de vista 2D ↔ 3D se omite ese texto */}
        {!isViewChange && (
          <>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-400">
              {venueTransition.city}
            </span>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#f4f4f6] leading-tight">
              {venueTransition.name}
            </h2>
            <p className="mt-1.5 text-xs text-[#a1a6b0]">
              {venueTransition.courtsCount} canchas · {venueTransition.sportsSummary.join(" · ")}
            </p>
          </>
        )}

        {/* Barra fina de progreso (composited scaleX) */}
        <div className={`${isViewChange ? "mt-1" : "mt-5"} h-[2px] w-44 overflow-hidden rounded-full bg-white/[0.1]`}>
          <div
            className={`h-full w-full rounded-full bg-emerald-400 ${
              isViewChange ? "cv-progress-fill-fast" : "cv-progress-fill"
            }`}
          />
        </div>
        {!isViewChange && (
          <p className="mt-2.5 text-[11px] text-[#727883]">
            Preparando disponibilidad en vivo…
          </p>
        )}
      </div>
    </div>
  );
}
