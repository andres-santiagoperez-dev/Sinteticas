"use client";

import React from "react";
import { useStadium } from "@/context/stadium-store";
import { TIME_SLOTS, TimeSlotOption } from "@/data/mock-complex";

interface TimeSlotGridProps {
  onSelectHour: (hour: number) => void;
}

const PERIODS: { id: string; label: string; filter: (slot: TimeSlotOption) => boolean }[] = [
  { id: "morning", label: "Mañana", filter: (s) => s.hour < 12 },
  { id: "afternoon", label: "Tarde", filter: (s) => s.hour >= 12 && s.hour < 18 },
  { id: "night", label: "Noche", filter: (s) => s.hour >= 18 },
];

/** Selector agrupado por Mañana, Tarde y Noche con disponibilidad en vivo por franja */
export function TimeSlotGrid({ onSelectHour }: TimeSlotGridProps) {
  const { complex, courts, selectedDate, selectedHour, getCourtStatus } = useStadium();

  return (
    <div className="flex flex-col gap-3">
      {PERIODS.map((period) => {
        const slots = TIME_SLOTS.filter(
          (s) => s.hour >= complex.openHour && s.hour < complex.closeHour && period.filter(s)
        );
        if (slots.length === 0) return null;
        return (
          <div key={period.id} className="flex flex-col gap-1.5">
            <span className="text-[11px] font-medium text-[#8e929c]">
              {period.label}
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {slots.map((slot) => {
                const active = selectedHour === slot.hour;
                const freeCount = courts.filter(
                  (c) => getCourtStatus(c.id, selectedDate, slot.hour).status === "disponible"
                ).length;
                const isFull = freeCount === 0;
                const isTight = freeCount > 0 && freeCount <= 2;

                return (
                  <button
                    key={slot.hour}
                    type="button"
                    onClick={() => onSelectHour(slot.hour)}
                    aria-label={`${slot.label} (${freeCount} de ${courts.length} libres)`}
                    title={`${slot.label}${slot.isPeak ? " · Hora pico" : ""} · ${freeCount}/${courts.length} libres`}
                    className={`flex min-h-[42px] items-center justify-between rounded-xl border px-2.5 py-1.5 text-xs font-mono-num stadium-press ${
                      active
                        ? "border-transparent bg-white text-zinc-950 font-semibold shadow-sm"
                        : "border-white/[0.08] bg-white/[0.04] text-[#f4f4f6] hover:bg-white/[0.09]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className={`size-1.5 rounded-full shrink-0 ${
                          isFull
                            ? "bg-rose-500"
                            : isTight
                              ? "bg-amber-400"
                              : "bg-emerald-500"
                        }`}
                      />
                      <span>{slot.shortLabel}</span>
                    </span>
                    <span className={`text-[10px] ${active ? "text-zinc-600" : "text-[#727883]"}`}>
                      {freeCount}/{courts.length}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
