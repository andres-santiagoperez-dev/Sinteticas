"use client";

import React, { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useStadium } from "@/context/stadium-store";
import { CourtMap2D } from "@/components/stadium/CourtMap2D";
import { StadiumScene3DWrapper } from "@/components/stadium/StadiumScene3DWrapper";
import { ScheduleBar } from "@/components/stadium/ScheduleBar";
import { UnifiedStadiumBar } from "@/components/stadium/UnifiedStadiumBar";
import { BookingSheet } from "@/components/stadium/BookingSheet";
import { CourtDetailModal } from "@/components/stadium/CourtDetailModal";
import { MyBookingsModal } from "@/components/stadium/MyBookingsModal";
import {
  Box,
  ChevronDown,
  Lock,
  Map as MapIcon,
  MapPin,
  RotateCcw,
  UserCheck,
} from "lucide-react";

gsap.registerPlugin(useGSAP);

type MapBaseMode = "2d" | "3d";

export function VariantHybridFinal({ replayKey }: { replayKey: number }) {
  const {
    complex,
    courts,
    selectedDate,
    selectedHour,
    setSelectedCourtId,
    setVenueGateOpen,
    getCourtStatus,
    triggerViewLoading,
    resetDemo,
  } = useStadium();

  const [baseMode, setBaseMode] = useState<MapBaseMode>("2d");
  const [modalOpen3D, setModalOpen3D] = useState<boolean>(false);
  const [focusedCourtId3D, setFocusedCourtId3D] = useState<string | null>(null);
  const [myBookingsOpen, setMyBookingsOpen] = useState<boolean>(false);
  const [webglReady] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    try {
      const canvas = document.createElement("canvas");
      return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
    } catch {
      return false;
    }
  });

  const isPro3D = complex.plan !== "basico_2d" && webglReady;
  const effectiveBaseMode: MapBaseMode = isPro3D ? baseMode : "2d";

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const switchPillRef = useRef<HTMLSpanElement>(null);
  const btn2dRef = useRef<HTMLButtonElement>(null);
  const btn3dRef = useRef<HTMLButtonElement>(null);

  useGSAP(
    () => {
      if (
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }
      gsap.from(".v3-reveal", {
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

  // Indicador deslizante suave para el Switch 2D ↔ 3D
  useLayoutEffect(() => {
    const activeBtn = effectiveBaseMode === "2d" ? btn2dRef.current : btn3dRef.current;
    const pill = switchPillRef.current;
    if (!activeBtn || !pill) return;
    pill.style.width = `${activeBtn.offsetWidth}px`;
    pill.style.transform = `translateX(${activeBtn.offsetLeft - 4}px)`;
  }, [effectiveBaseMode]);

  const handleBaseSwitch = (nextMode: MapBaseMode) => {
    if (nextMode === "3d" && !isPro3D) return;
    if (nextMode === effectiveBaseMode) return;
    triggerViewLoading(
      nextMode === "3d" ? "Estadio 3D" : "Plano 2D",
      nextMode === "3d"
        ? "Inicializando escenario WebGL 3D…"
        : "Preparando plano táctico 2D…"
    );
    setBaseMode(nextMode);
    if (nextMode === "3d") {
      setModalOpen3D(false);
      setFocusedCourtId3D(null);
    }
  };

  const handleSelectCourt3D = (courtId: string) => {
    setSelectedCourtId(courtId);
    setFocusedCourtId3D(courtId);
    setModalOpen3D(true);
  };

  const handleOpenBooking3D = () => {
    setFocusedCourtId3D((prev) => prev ?? courts[0]?.id ?? null);
    setModalOpen3D(true);
  };

  const handleBackToAll3D = () => {
    setModalOpen3D(false);
    setFocusedCourtId3D(null);
  };

  const freeCount = courts.filter(
    (c) => getCourtStatus(c.id, selectedDate, selectedHour).status === "disponible"
  ).length;
  const focusedCourt3D = courts.find((c) => c.id === focusedCourtId3D) ?? null;

  const renderBaseSwitch = () => (
    <div
      role="tablist"
      aria-label="Cambiar vista entre plano 2D y estadio 3D"
      onKeyDown={(e) => {
        if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && isPro3D) {
          e.preventDefault();
          handleBaseSwitch(effectiveBaseMode === "2d" ? "3d" : "2d");
        }
      }}
      className="relative inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-black/40 p-1"
    >
      <span
        ref={switchPillRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-1 left-1 h-8 rounded-full bg-white shadow-sm transition-[transform,width] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)]"
      />
      <button
        ref={btn2dRef}
        type="button"
        role="tab"
        aria-selected={effectiveBaseMode === "2d"}
        onClick={() => handleBaseSwitch("2d")}
        className={`relative z-10 inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
          effectiveBaseMode === "2d" ? "text-zinc-950" : "text-[#a1a6b0] hover:text-white"
        }`}
      >
        <MapIcon className="size-3.5" />
        Plano 2D
      </button>
      <button
        ref={btn3dRef}
        type="button"
        role="tab"
        disabled={!isPro3D}
        title={isPro3D ? "Abrir Estadio 3D" : "Disponible en Plan Pro 3D"}
        aria-selected={effectiveBaseMode === "3d"}
        onClick={() => handleBaseSwitch("3d")}
        className={`relative z-10 inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
          !isPro3D
            ? "text-[#727883] cursor-not-allowed opacity-70"
            : effectiveBaseMode === "3d"
              ? "text-zinc-950"
              : "text-[#a1a6b0] hover:text-white"
        }`}
      >
        {isPro3D ? <Box className="size-3.5" /> : <Lock className="size-3.5" />}
        {isPro3D ? "Estadio 3D" : "Solo 2D · Plan Básico"}
      </button>
    </div>
  );

  // Modo inmersivo fullscreen cuando "Estadio 3D" está activo
  if (effectiveBaseMode === "3d") {
    return (
      <div
        ref={rootRef}
        className="relative h-dvh w-full overflow-hidden bg-[#0c0e11]"
      >
        <div
          ref={stageRef}
          style={{ viewTransitionName: "stadium-stage" }}
          className="absolute inset-0"
        >
          <StadiumScene3DWrapper
            fullscreen
            heightClass="h-full w-full"
            replayKey={replayKey}
            focusedCourtId={modalOpen3D ? focusedCourtId3D : null}
            editorMode={false}
            onSelectCourt={handleSelectCourt3D}
          />
        </div>

        {/* Barra única unificada para el cliente sobre el 3D */}
        <UnifiedStadiumBar
          rightSlot={
            <>
              <button
                type="button"
                onClick={() => setMyBookingsOpen(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-white/12 bg-white/[0.06] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/[0.12] stadium-press"
              >
                <UserCheck className="size-3.5 text-emerald-400" />
                Mis reservas
              </button>
              <button
                type="button"
                onClick={handleOpenBooking3D}
                className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 stadium-press"
              >
                Reservar
              </button>
              {renderBaseSwitch()}
              <button
                type="button"
                onClick={() => {
                  resetDemo();
                  handleBackToAll3D();
                }}
                aria-label="Restablecer datos"
                title="Restablecer datos"
                className="rounded-xl bg-white/[0.05] p-1.5 text-[#a1a6b0] hover:bg-white/[0.1] hover:text-white stadium-press"
              >
                <RotateCcw className="size-3.5" />
              </button>
            </>
          }
          mobileRightSlot={
            <>
              <button
                type="button"
                onClick={() => handleBaseSwitch("2d")}
                aria-label="Cambiar a Plano 2D"
                title="Cambiar a Plano 2D"
                className="inline-flex items-center gap-1 rounded-xl bg-white/[0.08] px-2 py-1.5 text-[11px] font-semibold text-white stadium-press"
              >
                <MapIcon className="size-3" />
                <span>2D</span>
              </button>
              <button
                type="button"
                onClick={handleOpenBooking3D}
                aria-label="Reservar cancha"
                className="rounded-xl border border-white/12 bg-white/[0.08] px-2.5 py-1.5 text-[11px] font-medium text-[#f4f4f6] stadium-press"
              >
                Reservar
              </button>
            </>
          }
        />

        {/* Modal lateral / Bottom sheet de reserva de cancha */}
        <CourtDetailModal
          open={modalOpen3D}
          title={focusedCourt3D?.name ?? "Reserva"}
          subtitle={focusedCourt3D?.dimensionsLabel}
          onBackToAll={handleBackToAll3D}
        >
          <BookingSheet embedded uiSurface="3d" />
        </CourtDetailModal>
        <MyBookingsModal open={myBookingsOpen} onClose={() => setMyBookingsOpen(false)} />
      </div>
    );
  }

  // Modo Plano 2D (vista pública exclusiva de reservaciones del cliente)
  return (
    <div
      ref={rootRef}
      className="min-h-dvh stadium-floodlights-bg pb-10 pt-4 px-3 sm:px-6"
    >
      <div className="mx-auto max-w-7xl flex flex-col gap-4">
        <header className="v3-reveal flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.09] bg-[#14171c] p-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setVenueGateOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-0.5 text-xs font-medium text-[#f4f4f6] hover:bg-white/[0.1] stadium-press"
              >
                <MapPin className="size-3 text-emerald-400" />
                {complex.city} · Cambiar sede
                <ChevronDown className="size-3 text-[#727883]" />
              </button>
              <span className="font-mono-num text-xs text-[#a1a6b0]">
                {freeCount}/{courts.length} disponibles
              </span>
            </div>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-[#f4f4f6] leading-tight">
              {complex.name}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMyBookingsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-white hover:bg-white/[0.12] stadium-press"
            >
              <UserCheck className="size-3.5 text-emerald-400" />
              Mis reservas
            </button>
            {renderBaseSwitch()}
            <button
              type="button"
              onClick={resetDemo}
              className="inline-flex items-center gap-1 rounded-xl bg-white/[0.05] px-2.5 py-1.5 text-xs font-medium text-[#a1a6b0] hover:bg-white/[0.1] hover:text-white stadium-press"
            >
              <RotateCcw className="size-3.5" />
              Restablecer
            </button>
          </div>
        </header>

        <div className="v3-reveal grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-3">
            <ScheduleBar />

            <div ref={stageRef} style={{ viewTransitionName: "stadium-stage" }}>
              <CourtMap2D
                editorMode={false}
                replayKey={replayKey}
              />
            </div>
          </div>

          <aside className="lg:col-span-5 xl:col-span-4">
            <BookingSheet uiSurface="2d" />
          </aside>
        </div>
      </div>
      <MyBookingsModal open={myBookingsOpen} onClose={() => setMyBookingsOpen(false)} />
    </div>
  );
}
