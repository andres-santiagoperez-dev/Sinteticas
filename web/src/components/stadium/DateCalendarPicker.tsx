"use client";

import React, { useMemo, useState } from "react";
import {
  addDaysToDateId,
  formatMonthYear,
  parseDateId,
  toDateId,
} from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface DateCalendarPickerProps {
  value: string;
  minDateId: string;
  onChange: (dateId: string) => void;
  highlightedDateIds?: string[];
}

const WEEKDAYS = ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sá"];

export function DateCalendarPicker({
  value,
  minDateId,
  onChange,
  highlightedDateIds = [],
}: DateCalendarPickerProps) {
  const initialDate = parseDateId(value);
  const minDate = parseDateId(minDateId);

  const [viewMonth, setViewMonth] = useState<{ year: number; month: number }>({
    year: initialDate.getFullYear(),
    month: initialDate.getMonth(),
  });

  const highlightedSet = useMemo(
    () => new Set(highlightedDateIds),
    [highlightedDateIds]
  );

  const canGoPrevMonth =
    viewMonth.year > minDate.getFullYear() ||
    (viewMonth.year === minDate.getFullYear() && viewMonth.month > minDate.getMonth());

  const handlePrevMonth = () => {
    if (!canGoPrevMonth) return;
    setViewMonth((prev) =>
      prev.month === 0
        ? { year: prev.year - 1, month: 11 }
        : { year: prev.year, month: prev.month - 1 }
    );
  };

  const handleNextMonth = () => {
    setViewMonth((prev) =>
      prev.month === 11
        ? { year: prev.year + 1, month: 0 }
        : { year: prev.year, month: prev.month + 1 }
    );
  };

  const { leadingBlanks, days } = useMemo(() => {
    const firstDay = new Date(viewMonth.year, viewMonth.month, 1, 12, 0, 0);
    const totalDays = new Date(viewMonth.year, viewMonth.month + 1, 0, 12, 0, 0).getDate();
    const blanks = firstDay.getDay();
    const list: { dateId: string; day: number; disabled: boolean }[] = [];
    for (let d = 1; d <= totalDays; d++) {
      const dateId = toDateId(new Date(viewMonth.year, viewMonth.month, d, 12, 0, 0));
      list.push({
        dateId,
        day: d,
        disabled: dateId < minDateId,
      });
    }
    return { leadingBlanks: blanks, days: list };
  }, [viewMonth.year, viewMonth.month, minDateId]);

  const quickOptions = [
    { label: "Hoy", dateId: minDateId },
    { label: "Mañana", dateId: addDaysToDateId(minDateId, 1) },
    { label: "En 7 días", dateId: addDaysToDateId(minDateId, 7) },
  ];

  return (
    <div className="flex flex-col gap-2.5">
      {/* Accesos rápidos */}
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/35 p-0.5 border border-white/[0.06]">
        {quickOptions.map((opt) => {
          const active = value === opt.dateId;
          return (
            <button
              key={opt.label}
              type="button"
              onClick={() => onChange(opt.dateId)}
              className={`rounded-[10px] py-1.5 text-[11px] font-medium stadium-press ${
                active
                  ? "bg-[#2a2e36] text-white shadow-sm"
                  : "text-[#a1a6b0] hover:text-white"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Navegación de mes y año */}
      <div className="flex items-center justify-between px-0.5">
        <button
          type="button"
          onClick={handlePrevMonth}
          disabled={!canGoPrevMonth}
          aria-label="Mes anterior"
          className="rounded-lg p-1.5 text-[#a1a6b0] hover:bg-white/[0.08] hover:text-white disabled:opacity-25 disabled:cursor-not-allowed stadium-press"
        >
          <ChevronLeft className="size-4" />
        </button>
        <span className="text-xs font-semibold text-[#f4f4f6]">
          {formatMonthYear(viewMonth.year, viewMonth.month)}
        </span>
        <button
          type="button"
          onClick={handleNextMonth}
          aria-label="Mes siguiente"
          className="rounded-lg p-1.5 text-[#a1a6b0] hover:bg-white/[0.08] hover:text-white stadium-press"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>

      {/* Grilla mensual completa */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((wd) => (
          <div key={wd} className="py-1 text-[10px] font-medium text-[#727883]">
            {wd}
          </div>
        ))}

        {Array.from({ length: leadingBlanks }).map((_, i) => (
          <div key={`blank-${i}`} aria-hidden="true" />
        ))}

        {days.map((item) => {
          const isSelected = value === item.dateId;
          const isToday = item.dateId === minDateId;
          const hasActivity = highlightedSet.has(item.dateId);
          return (
            <button
              key={item.dateId}
              type="button"
              disabled={item.disabled}
              onClick={() => onChange(item.dateId)}
              aria-label={item.dateId}
              aria-pressed={isSelected}
              className={`relative flex h-8 w-full items-center justify-center rounded-lg text-xs font-mono-num stadium-press disabled:opacity-25 disabled:cursor-not-allowed ${
                isSelected
                  ? "bg-white text-zinc-950 font-semibold shadow-sm"
                  : isToday
                    ? "border border-white/25 text-white hover:bg-white/[0.09]"
                    : "text-[#d4d4d8] hover:bg-white/[0.08]"
              }`}
            >
              <span>{item.day}</span>
              {hasActivity && !isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0.5 size-1 rounded-full bg-emerald-500"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Selector directo nativo para saltar a cualquier fecha lejana en 1 paso */}
      <label className="flex items-center justify-between gap-2 border-t border-white/[0.08] pt-2 text-[11px] text-[#a1a6b0]">
        <span>Otra fecha</span>
        <input
          type="date"
          min={minDateId}
          value={value}
          onChange={(e) => {
            if (e.target.value && e.target.value >= minDateId) {
              const next = parseDateId(e.target.value);
              setViewMonth({ year: next.getFullYear(), month: next.getMonth() });
              onChange(e.target.value);
            }
          }}
          aria-label="Seleccionar fecha exacta"
          className="rounded-lg border border-white/12 bg-[#0e1014] px-2 py-1 text-[11px] font-mono-num text-[#f4f4f6] focus:border-white/30 focus:outline-none"
        />
      </label>
    </div>
  );
}
