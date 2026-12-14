"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useStadium } from "@/context/stadium-store";
import { CourtMap2D } from "@/components/stadium/CourtMap2D";
import { ScheduleBar } from "@/components/stadium/ScheduleBar";
import { BookingSheet } from "@/components/stadium/BookingSheet";
import { AdminWorkspace } from "@/components/stadium/AdminWorkspace";
import {
  Building2,
  ChevronDown,
  MapPin,
  RotateCcw,
  Smartphone,
} from "lucide-react";

gsap.registerPlugin(useGSAP);

export function Variant2DTactical({ replayKey }: { replayKey: number }) {
  const {
    complex,
    courts,
    selectedDate,
    selectedHour,
    setVenueGateOpen,
    getCourtStatus,
    resetDemo,
  } = useStadium();
  const [roleView, setRoleView] = useState<"player" | "admin">("player");
  const [editorMode, setEditorMode] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
      }
      gsap.from(".v1-reveal", {
        y: 12,
        opacity: 0,
        duration: 0.45,
        stagger: 0.06,
        ease: "power3.out",
        clearProps: "transform",
      });
    },
    { scope: rootRef, dependencies: [replayKey] }
  );

  const freeCount = courts.filter(
    (c) => getCourtStatus(c.id, selectedDate, selectedHour).status === "disponible"
  ).length;

  return (
    <div
      ref={rootRef}
      className="min-h-dvh stadium-floodlights-bg pb-28 pt-4 px-3 sm:px-6"
    >
      <div className="mx-auto max-w-7xl flex flex-col gap-4">
        {/* Header limpio producto */}
        <header className="v1-reveal flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.09] bg-[#14171c] px-4 py-3">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-semibold text-[#f4f4f6] leading-tight">
                  {complex.name}
                </h1>
                <button
                  type="button"
                  onClick={() => setVenueGateOpen(true)}
                  className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-0.5 text-xs font-medium text-[#f4f4f6] hover:bg-white/[0.1] stadium-press"
                >
                  <MapPin className="size-3 text-emerald-400" />
                  {complex.city} · Cambiar sede
                  <ChevronDown className="size-3 text-[#727883]" />
                </button>
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#a1a6b0]">
                <span>{complex.address}</span>
                <span className="font-mono-num text-[#d4d4d8]">
                  {freeCount}/{courts.length} disponibles
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-white/[0.06] bg-black/35 p-0.5">
              <button
                type="button"
                onClick={() => {
                  setRoleView("player");
                  setEditorMode(false);
                }}
                className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-medium stadium-press ${
                  roleView === "player"
                    ? "bg-[#2a2e36] text-white shadow-sm"
                    : "text-[#a1a6b0] hover:text-white"
                }`}
              >
                <Smartphone className="size-3.5" />
                Reservar
              </button>
              <button
                type="button"
                onClick={() => setRoleView("admin")}
                className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-medium stadium-press ${
                  roleView === "admin"
                    ? "bg-[#2a2e36] text-white shadow-sm"
                    : "text-[#a1a6b0] hover:text-white"
                }`}
              >
                <Building2 className="size-3.5" />
                Recepción y Caja
              </button>
            </div>

            <button
              type="button"
              onClick={resetDemo}
              className="inline-flex items-center gap-1 rounded-xl bg-white/[0.05] px-2.5 py-2 text-xs font-medium text-[#a1a6b0] hover:bg-white/[0.1] hover:text-white stadium-press"
              title="Restablecer datos"
            >
              <RotateCcw className="size-3.5" />
              Restablecer
            </button>
          </div>
        </header>

        {/* Contenedor principal 2D */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="v1-reveal lg:col-span-7 xl:col-span-8 flex flex-col gap-3">
            <ScheduleBar />
            <CourtMap2D editorMode={editorMode} replayKey={replayKey} />
          </div>

          <aside className="v1-reveal lg:col-span-5 xl:col-span-4">
            {roleView === "player" ? (
              <BookingSheet />
            ) : (
              <AdminWorkspace
                key={`admin-2d-${complex.id}`}
                editorActive={editorMode}
                onTabChange={(nextTab) => setEditorMode(nextTab === "layout")}
                onToggleEditor={() => setEditorMode((v) => !v)}
              />
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
