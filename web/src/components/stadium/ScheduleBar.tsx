"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useStadium } from "@/context/stadium-store";
import { DATES, TIME_SLOTS } from "@/data/mock-complex";
import { formatDateShort } from "@/lib/utils";
import { DateCalendarPicker } from "@/components/stadium/DateCalendarPicker";
import { TimeSlotGrid } from "@/components/stadium/TimeSlotGrid";
import { Calendar, ChevronDown, Clock } from "lucide-react";

export function ScheduleBar({ compact = false }: { compact?: boolean }) {
  const {
    complex,
    courts,
    reservations,
    todayDateId,
    selectedDate,
    selectedHour,
    setSelectedDate,
    setSelectedHour,
    getCourtStatus,
  } = useStadium();

  const [calendarOpen, setCalendarOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);
  const calendarWrapRef = useRef<HTMLDivElement>(null);
  const timeWrapRef = useRef<HTMLDivElement>(null);

  const reservationDates = useMemo(
    () =>
      Array.from(
        new Set(reservations.filter((r) => r.status !== "cancelada").map((r) => r.dateId))
      ),
    [reservations]
  );

  useEffect(() => {
    if (!calendarOpen && !timeOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (calendarWrapRef.current && !calendarWrapRef.current.contains(target)) {
        setCalendarOpen(false);
      }
      if (timeWrapRef.current && !timeWrapRef.current.contains(target)) {
        setTimeOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCalendarOpen(false);
        setTimeOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [calendarOpen, timeOpen]);

  const isCustomDate = !DATES.some((d) => d.id === selectedDate);
  const selectedLabel = formatDateShort(selectedDate, todayDateId);
  const activeSlot =
    TIME_SLOTS.find((t) => t.hour === selectedHour) ??
    TIME_SLOTS.find((t) => t.hour === 19) ??
    TIME_SLOTS[0];
  const activeFreeCount = courts.filter(
    (c) => getCourtStatus(c.id, selectedDate, activeSlot.hour).status === "disponible"
  ).length;

  const renderSingleHourWithMore = (align: "left" | "right" = "right") => (
    <div ref={timeWrapRef} className="relative inline-flex items-center">
      <div className="inline-flex items-center gap-1 rounded-xl bg-black/35 p-0.5 border border-white/[0.06]">
        <button
          type="button"
          onClick={() => {
            setCalendarOpen(false);
            setTimeOpen((v) => !v);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-xs font-mono-num font-semibold text-zinc-950 shadow-sm stadium-press"
        >
          <span
            className={`size-1.5 rounded-full ${
              activeFreeCount === 0
                ? "bg-rose-500"
                : activeFreeCount <= 2
                  ? "bg-amber-500"
                  : "bg-emerald-600"
            }`}
          />
          <span>{activeSlot.shortLabel}</span>
          <span className="text-[11px] font-medium text-zinc-500">
            {activeFreeCount}/{courts.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setCalendarOpen(false);
            setTimeOpen((v) => !v);
          }}
          aria-expanded={timeOpen}
          aria-haspopup="dialog"
          aria-label="Más horas disponibles"
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium stadium-press ${
            timeOpen
              ? "bg-white/[0.14] text-white"
              : "text-[#a1a6b0] hover:bg-white/[0.08] hover:text-white"
          }`}
        >
          <span>Más</span>
          <ChevronDown
            className={`size-3 transition-transform duration-150 ${
              timeOpen ? "rotate-180 text-white" : "text-[#727883]"
            }`}
          />
        </button>
      </div>

      {timeOpen && (
        <div
          role="dialog"
          aria-label="Todas las horas del día"
          className={`absolute top-full mt-2 z-40 w-[min(312px,calc(100vw-2.25rem))] rounded-2xl border border-white/12 bg-[#16181d]/96 p-3 backdrop-blur-2xl shadow-[0_20px_50px_rgba(0,0,0,0.72)] ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <div className="mb-2 flex items-center justify-between text-[11px] text-[#8e929c]">
            <span>Horarios de {complex.name}</span>
            <span className="font-mono-num text-[#d4d4d8]">
              {activeSlot.label}
            </span>
          </div>
          <TimeSlotGrid
            onSelectHour={(hour) => {
              setSelectedHour(hour);
              setTimeOpen(false);
            }}
          />
        </div>
      )}
    </div>
  );

  if (compact) {
    return (
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-2xl border border-white/10 bg-[#14161a]/82 px-2.5 py-1.5 backdrop-blur-xl shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
        <div ref={calendarWrapRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => {
              setTimeOpen(false);
              setCalendarOpen((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-black/35 px-2.5 py-1 text-[11px] font-medium text-white border border-white/[0.06] stadium-press"
          >
            <Calendar className="size-3.5 text-[#a1a6b0]" />
            <span>{selectedLabel}</span>
            <ChevronDown className="size-3 text-[#727883]" />
          </button>
          {calendarOpen && (
            <div className="absolute left-0 top-full mt-2 z-40 w-[min(288px,calc(100vw-2.25rem))] rounded-2xl border border-white/12 bg-[#16181d]/96 p-3 backdrop-blur-2xl shadow-[0_20px_50px_rgba(0,0,0,0.72)]">
              <DateCalendarPicker
                value={selectedDate}
                minDateId={todayDateId}
                highlightedDateIds={reservationDates}
                onChange={(d) => {
                  setSelectedDate(d);
                  setCalendarOpen(false);
                }}
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <Clock className="size-3.5 shrink-0 text-[#727883]" aria-hidden="true" />
          {renderSingleHourWithMore("left")}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-2xl border border-white/10 bg-[#14171c] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#a1a6b0]">
          <Calendar className="size-3.5 text-[#727883]" />
          <span>Fecha</span>
        </div>

        <div ref={calendarWrapRef} className="relative flex flex-wrap items-center gap-1.5">
          <div className="inline-flex gap-0.5 rounded-xl bg-black/35 p-0.5 border border-white/[0.06]">
            {DATES.map((d) => {
              const active = selectedDate === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedDate(d.id)}
                  className={`chip rounded-lg px-3 py-1 text-xs font-medium stadium-press ${
                    active
                      ? "bg-[#2a2e36] text-white shadow-sm"
                      : "text-[#a1a6b0] hover:text-white"
                  }`}
                >
                  {d.label}
                </button>
              );
            })}
            {isCustomDate && (
              <span className="rounded-lg bg-[#2a2e36] px-3 py-1 text-xs font-medium text-white shadow-sm">
                {selectedLabel}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setCalendarOpen((v) => !v)}
            aria-expanded={calendarOpen}
            aria-label="Abrir calendario completo"
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium stadium-press ${
              calendarOpen || isCustomDate
                ? "border-white/25 bg-white/[0.09] text-white"
                : "border-white/[0.08] bg-[#1a1d24] text-[#a1a6b0] hover:text-white"
            }`}
          >
            <Calendar className="size-3.5" />
            <span>Calendario</span>
            <ChevronDown className="size-3" />
          </button>

          {calendarOpen && (
            <div
              role="dialog"
              aria-label="Seleccionar cualquier fecha"
              className="absolute right-0 top-full mt-2 z-40 w-[min(296px,calc(100vw-2.25rem))] rounded-2xl border border-white/12 bg-[#16181d]/96 p-3 backdrop-blur-2xl shadow-[0_20px_50px_rgba(0,0,0,0.72)]"
            >
              <DateCalendarPicker
                value={selectedDate}
                minDateId={todayDateId}
                highlightedDateIds={reservationDates}
                onChange={(nextDate) => {
                  setSelectedDate(nextDate);
                  setCalendarOpen(false);
                }}
              />
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#a1a6b0]">
          <Clock className="size-3.5 text-[#727883]" />
          <span>Hora</span>
        </div>
        {renderSingleHourWithMore("right")}
      </div>
    </div>
  );
}
