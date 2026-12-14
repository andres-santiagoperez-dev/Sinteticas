"use client";

import React, { useEffect, useRef } from "react";
import { ArrowLeft, X } from "lucide-react";

interface CourtDetailModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onBackToAll: () => void;
  children: React.ReactNode;
}

export function CourtDetailModal({
  open,
  title,
  subtitle,
  onBackToAll,
  children,
}: CourtDetailModalProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const dragStartY = useRef<number | null>(null);
  const dragStartTime = useRef<number>(0);
  const currentDeltaY = useRef<number>(0);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onBackToAll();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onBackToAll]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (typeof window !== "undefined" && window.innerWidth >= 768) return;
    const el = sheetRef.current;
    if (!el) return;
    dragStartY.current = e.clientY;
    dragStartTime.current = performance.now();
    currentDeltaY.current = 0;
    el.style.transition = "none";
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartY.current === null || !sheetRef.current) return;
    const rawDelta = e.clientY - dragStartY.current;
    const delta = rawDelta < 0 ? rawDelta * 0.2 : rawDelta;
    currentDeltaY.current = delta;
    sheetRef.current.style.transform = `translateY(${delta}px)`;
  };

  const handlePointerUp = () => {
    if (dragStartY.current === null || !sheetRef.current) return;
    const el = sheetRef.current;
    const elapsed = Math.max(1, performance.now() - dragStartTime.current);
    const velocity = currentDeltaY.current / elapsed;
    dragStartY.current = null;
    el.style.transition = "transform 280ms cubic-bezier(0.32, 0.72, 0, 1)";

    if (currentDeltaY.current > 96 || velocity > 0.55) {
      el.style.transform = "translateY(110%)";
      setTimeout(() => {
        if (sheetRef.current) sheetRef.current.style.transform = "";
        onBackToAll();
      }, 180);
    } else {
      el.style.transform = "translateY(0)";
    }
  };

  if (!open) return null;

  return (
    <aside
      ref={sheetRef}
      role="dialog"
      aria-modal="false"
      aria-label={title}
      className="fixed inset-x-2 bottom-[70px] md:inset-x-auto md:top-[74px] md:right-4 md:bottom-auto md:w-[432px] max-h-[68dvh] md:max-h-[calc(100dvh-110px)] z-30 flex flex-col rounded-2xl border border-white/12 bg-[#16181d]/90 backdrop-blur-2xl shadow-[0_24px_60px_rgba(0,0,0,0.65)] transition-[transform,opacity] duration-250 ease-[cubic-bezier(0.32,0.72,0,1)] overflow-hidden"
    >
      {/* Grabber táctil en móvil */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="md:hidden flex justify-center pt-2 pb-1 cursor-grab active:cursor-grabbing"
        style={{ touchAction: "none" }}
      >
        <span className="h-1 w-9 rounded-full bg-white/25" aria-hidden="true" />
      </div>

      {/* Cabecera translúcida Apple: navegación clara para retroceder */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] px-3.5 py-2.5">
        <button
          type="button"
          onClick={onBackToAll}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.07] px-2.5 py-1 text-xs font-medium text-[#f4f4f6] hover:bg-white/[0.12] stadium-press"
        >
          <ArrowLeft className="size-3.5 text-[#a1a6b0]" />
          Ver todas las canchas
        </button>

        <div className="flex items-center gap-1.5 min-w-0">
          {subtitle && (
            <span className="truncate text-[11px] text-[#727883]">
              {subtitle}
            </span>
          )}
          <button
            type="button"
            onClick={onBackToAll}
            aria-label="Cerrar panel y ver todas las canchas"
            className="rounded-lg p-1 text-[#a1a6b0] hover:bg-white/[0.08] hover:text-white stadium-press"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      {/* Contenido scrollable interno sin tarjetas anidadas */}
      <div className="flex-1 sheet-scroll stadium-scroller p-4">
        {children}
      </div>
    </aside>
  );
}
