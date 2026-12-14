"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useStadium } from "@/context/stadium-store";
import { TIME_SLOTS } from "@/data/mock-complex";
import { formatDateShort } from "@/lib/utils";
import { DateCalendarPicker } from "@/components/stadium/DateCalendarPicker";
import { TimeSlotGrid } from "@/components/stadium/TimeSlotGrid";
import { Calendar, ChevronDown, Clock, MapPin } from "lucide-react";

interface UnifiedStadiumBarProps {
  rightSlot: React.ReactNode;
  mobileRightSlot?: React.ReactNode;
}

export function UnifiedStadiumBar({
  rightSlot,
  mobileRightSlot,
}: UnifiedStadiumBarProps) {
  const {
    complex,
    courts,
    reservations,
    todayDateId,
    selectedDate,
    selectedHour,
    setSelectedDate,
    setSelectedHour,
    setVenueGateOpen,
    getCourtStatus,
  } = useStadium();

  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const [timeMenuOpen, setTimeMenuOpen] = useState(false);
  const [mobileScheduleOpen, setMobileScheduleOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeDateLabel = formatDateShort(selectedDate, todayDateId);
  const activeTime =
    TIME_SLOTS.find((t) => t.hour === selectedHour) ??
    TIME_SLOTS.find((t) => t.hour === 19) ??
    TIME_SLOTS[0];
  const activeFreeCount = courts.filter(
    (c) => getCourtStatus(c.id, selectedDate, activeTime.hour).status === "disponible"
  ).length;
  const activeIsFull = activeFreeCount === 0;
  const activeIsTight = activeFreeCount > 0 && activeFreeCount <= 2;

  const reservationDates = useMemo(
    () =>
      Array.from(
        new Set(reservations.filter((r) => r.status !== "cancelada").map((r) => r.dateId))
      ),
    [reservations]
  );

  useEffect(() => {
    if (!dateMenuOpen && !timeMenuOpen && !mobileScheduleOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDateMenuOpen(false);
        setTimeMenuOpen(false);
        setMobileScheduleOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDateMenuOpen(false);
        setTimeMenuOpen(false);
        setMobileScheduleOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [dateMenuOpen, timeMenuOpen, mobileScheduleOpen]);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 sm:top-3 sm:left-4 sm:right-4 z-20 mx-auto max-w-7xl"
    >
      {/* Escritorio (>= 1024px): una sola fila unificada (Sede | Calendario completo ▾ | Horas 1-clic | Acciones) */}
      <header className="v2-hud pointer-events-auto hidden lg:flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#14161a]/84 px-2.5 py-1.5 backdrop-blur-xl shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
        <div className="flex items-center gap-1.5 min-w-0">
          {/* Sede actual */}
          <button
            type="button"
            onClick={() => {
              setDateMenuOpen(false);
              setVenueGateOpen(true);
            }}
            title={`${complex.city} · Cambiar sede`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/[0.06] px-2.5 py-1.5 text-left hover:bg-white/[0.11] stadium-press min-w-0"
          >
            <MapPin className="size-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
            <span className="text-xs font-medium text-[#a1a6b0] hidden xl:inline">
              {complex.city} ·
            </span>
            <h1 className="font-display text-sm font-semibold text-[#f4f4f6] leading-none truncate">
              {complex.name}
            </h1>
            <ChevronDown className="size-3.5 shrink-0 text-[#727883]" aria-hidden="true" />
          </button>

          <span className="h-4 w-px bg-white/10 shrink-0 mx-0.5" aria-hidden="true" />

          {/* Selector desplegable de calendario completo (cualquier fecha) */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setTimeMenuOpen(false);
                setDateMenuOpen((v) => !v);
              }}
              aria-expanded={dateMenuOpen}
              aria-haspopup="dialog"
              aria-label={`Fecha seleccionada: ${activeDateLabel}`}
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium stadium-press ${
                dateMenuOpen
                  ? "bg-white text-zinc-950 font-semibold"
                  : "text-[#f4f4f6] hover:bg-white/[0.08]"
              }`}
            >
              <Calendar
                className={`size-3.5 ${dateMenuOpen ? "text-zinc-950" : "text-[#a1a6b0]"}`}
                aria-hidden="true"
              />
              <span>{activeDateLabel}</span>
              <ChevronDown
                className={`size-3 transition-transform duration-150 ${
                  dateMenuOpen ? "rotate-180 text-zinc-950" : "text-[#727883]"
                }`}
                aria-hidden="true"
              />
            </button>

            {dateMenuOpen && (
              <div
                role="dialog"
                aria-label="Calendario de fechas"
                className="absolute left-0 top-full mt-2 w-[296px] rounded-2xl border border-white/12 bg-[#16181d]/96 p-3 backdrop-blur-2xl shadow-[0_20px_50px_rgba(0,0,0,0.72)] origin-top-left"
              >
                <DateCalendarPicker
                  value={selectedDate}
                  minDateId={todayDateId}
                  highlightedDateIds={reservationDates}
                  onChange={(nextDate) => {
                    setSelectedDate(nextDate);
                    setDateMenuOpen(false);
                  }}
                />
              </div>
            )}
          </div>

          <span className="h-4 w-px bg-white/10 shrink-0 mx-0.5" aria-hidden="true" />

          {/* 1 hora visible + botón Más para abrir todas las horas del día */}
          <div className="relative shrink-0" role="group" aria-label="Hora del partido">
            <div className="inline-flex items-center gap-1 rounded-xl bg-black/35 p-0.5 border border-white/[0.06]">
              <button
                type="button"
                onClick={() => {
                  setDateMenuOpen(false);
                  setTimeMenuOpen((v) => !v);
                }}
                aria-label={`${activeTime.label} (${activeFreeCount} de ${courts.length} libres)`}
                title={`${activeTime.label}${activeTime.isPeak ? " · Hora pico" : ""} · ${activeFreeCount}/${courts.length} libres`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-[11px] font-mono-num font-semibold text-zinc-950 shadow-sm stadium-press"
              >
                <Clock className="size-3 text-zinc-700" aria-hidden="true" />
                <span
                  className={`size-1.5 rounded-full ${
                    activeIsFull
                      ? "bg-rose-500"
                      : activeIsTight
                        ? "bg-amber-500"
                        : "bg-emerald-600"
                  }`}
                />
                <span>{activeTime.shortLabel}</span>
                <span className="text-[10px] font-medium text-zinc-500">
                  {activeFreeCount}/{courts.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDateMenuOpen(false);
                  setTimeMenuOpen((v) => !v);
                }}
                aria-expanded={timeMenuOpen}
                aria-haspopup="dialog"
                aria-label="Más horas disponibles"
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium stadium-press ${
                  timeMenuOpen
                    ? "bg-white/[0.14] text-white"
                    : "text-[#a1a6b0] hover:bg-white/[0.08] hover:text-white"
                }`}
              >
                <span>Más</span>
                <ChevronDown
                  className={`size-3 transition-transform duration-150 ${
                    timeMenuOpen ? "rotate-180 text-white" : "text-[#727883]"
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>

            {timeMenuOpen && (
              <div
                role="dialog"
                aria-label="Todas las horas del día"
                className="absolute left-0 top-full mt-2 w-[312px] rounded-2xl border border-white/12 bg-[#16181d]/96 p-3 backdrop-blur-2xl shadow-[0_20px_50px_rgba(0,0,0,0.72)] origin-top-left"
              >
                <div className="mb-2 flex items-center justify-between text-[11px] text-[#8e929c]">
                  <span>Horarios de {complex.name}</span>
                  <span className="font-mono-num text-[#d4d4d8]">
                    {activeTime.label}
                  </span>
                </div>
                <TimeSlotGrid
                  onSelectHour={(hour) => {
                    setSelectedHour(hour);
                    setTimeMenuOpen(false);
                  }}
                />
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">{rightSlot}</div>
      </header>

      {/* Móvil y Tablet (< 1024px): una sola fila limpia + popover con calendario completo y horas */}
      <div className="relative lg:hidden">
        <header className="v2-hud pointer-events-auto flex items-center justify-between gap-1.5 rounded-2xl border border-white/10 bg-[#14161a]/86 px-2 py-1.5 backdrop-blur-xl shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={() => {
                setMobileScheduleOpen(false);
                setVenueGateOpen(true);
              }}
              title={`${complex.city} · Cambiar sede`}
              className="inline-flex items-center gap-1 rounded-xl bg-white/[0.06] px-2 py-1.5 text-left hover:bg-white/[0.11] stadium-press min-w-0"
            >
              <MapPin className="size-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
              <span className="font-display text-[11px] sm:text-xs font-semibold text-[#f4f4f6] truncate max-w-[132px] sm:max-w-[160px]">
                {complex.name}
              </span>
              <ChevronDown className="size-3 shrink-0 text-[#727883]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setMobileScheduleOpen((v) => !v)}
              aria-expanded={mobileScheduleOpen}
              aria-label={`Cambiar fecha y hora: ${activeDateLabel} ${activeTime.shortLabel}`}
              className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-mono-num font-medium stadium-press ${
                mobileScheduleOpen
                  ? "bg-white text-zinc-950 font-semibold"
                  : "bg-white/[0.06] text-[#f4f4f6] hover:bg-white/[0.11]"
              }`}
            >
              <Calendar
                className={`size-3 ${mobileScheduleOpen ? "text-zinc-950" : "text-emerald-400"}`}
                aria-hidden="true"
              />
              <span className="truncate max-w-[116px]">
                {activeDateLabel} · {activeTime.shortLabel}
              </span>
              <ChevronDown
                className={`size-3 transition-transform duration-150 ${
                  mobileScheduleOpen ? "rotate-180 text-zinc-950" : "text-[#727883]"
                }`}
                aria-hidden="true"
              />
            </button>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {mobileRightSlot ?? rightSlot}
          </div>
        </header>

        {mobileScheduleOpen && (
          <div
            role="dialog"
            aria-label="Seleccionar fecha y hora"
            className="pointer-events-auto mt-1.5 w-full max-w-sm rounded-2xl border border-white/12 bg-[#16181d]/96 p-3 backdrop-blur-2xl shadow-[0_20px_50px_rgba(0,0,0,0.72)] max-h-[72dvh] overflow-y-auto stadium-scroller"
          >
            {/* Calendario completo */}
            <DateCalendarPicker
              value={selectedDate}
              minDateId={todayDateId}
              highlightedDateIds={reservationDates}
              onChange={(nextDate) => setSelectedDate(nextDate)}
            />

            {/* Horas agrupadas con targets táctiles cómodos */}
            <div className="mt-3 border-t border-white/[0.08] pt-2.5">
              <TimeSlotGrid
                onSelectHour={(hour) => {
                  setSelectedHour(hour);
                  setMobileScheduleOpen(false);
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
