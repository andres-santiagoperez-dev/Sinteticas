"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useStadium } from "@/context/stadium-store";
import { StadiumScene3DWrapper } from "@/components/stadium/StadiumScene3DWrapper";
import { UnifiedStadiumBar } from "@/components/stadium/UnifiedStadiumBar";
import { BookingSheet } from "@/components/stadium/BookingSheet";
import { AdminTab, AdminWorkspace } from "@/components/stadium/AdminWorkspace";
import { CourtDetailModal } from "@/components/stadium/CourtDetailModal";
import { Building2, CalendarCheck2, RotateCcw } from "lucide-react";

gsap.registerPlugin(useGSAP);

export function Variant3DStadium({ replayKey }: { replayKey: number }) {
  const {
    courts,
    setSelectedCourtId,
    resetDemo,
  } = useStadium();

  const [focusedCourtId, setFocusedCourtId] = useState<string | null>(null);
  const [modalMode, setModalMode] = useState<"closed" | "player" | "admin">("closed");
  const [adminTab, setAdminTab] = useState<AdminTab>("agenda");
  const rootRef = useRef<HTMLDivElement>(null);
  const is3DEditing = modalMode === "admin" && adminTab === "layout";

  useGSAP(
    () => {
      if (
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }
      gsap.from(".v2-hud", {
        y: -10,
        opacity: 0,
        duration: 0.45,
        stagger: 0.07,
        ease: "power3.out",
        clearProps: "transform",
      });
    },
    { scope: rootRef, dependencies: [replayKey] }
  );

  const handleOpenCourt = (courtId: string) => {
    setSelectedCourtId(courtId);
    if (is3DEditing) return;
    setFocusedCourtId(courtId);
    setModalMode("player");
  };

  const handleOpenBooking = () => {
    const target = focusedCourtId ?? courts[0].id;
    setSelectedCourtId(target);
    setFocusedCourtId(target);
    setModalMode("player");
  };

  const handleBackToAll = () => {
    setModalMode("closed");
    setFocusedCourtId(null);
  };

  const focusedCourt = courts.find((c) => c.id === focusedCourtId) ?? null;

  return (
    <div
      ref={rootRef}
      className="relative h-dvh w-full overflow-hidden bg-[#0c0e11]"
    >
      {/* Escenario 3D ocupando toda la pestaña */}
      <div className="absolute inset-0">
        <StadiumScene3DWrapper
          fullscreen
          heightClass="h-full w-full"
          replayKey={replayKey}
          focusedCourtId={modalMode === "player" ? focusedCourtId : null}
          editorMode={is3DEditing}
          onSelectCourt={handleOpenCourt}
        />
      </div>

      {/* Barra única unificada (Sede | Fecha ▾ | Horas 1-clic | Acciones) */}
      <UnifiedStadiumBar
        rightSlot={
          <>
            <button
              type="button"
              onClick={handleOpenBooking}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium stadium-press ${
                modalMode === "player"
                  ? "bg-emerald-500 text-zinc-950 font-semibold"
                  : "border border-white/12 bg-white/[0.07] text-[#f4f4f6] hover:bg-white/[0.13]"
              }`}
            >
              <CalendarCheck2 className="size-3.5 text-emerald-400" />
              <span>Reservar</span>
            </button>
            <button
              type="button"
              onClick={() => setModalMode("admin")}
              aria-label="Panel administrador y caja"
              title="Administración y caja"
              className={`rounded-xl p-1.5 stadium-press ${
                modalMode === "admin"
                  ? "bg-[#2a2e36] text-white"
                  : "bg-white/[0.05] text-[#a1a6b0] hover:bg-white/[0.1] hover:text-white"
              }`}
            >
              <Building2 className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                resetDemo();
                handleBackToAll();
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
              onClick={handleOpenBooking}
              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium stadium-press ${
                modalMode === "player"
                  ? "bg-emerald-500 text-zinc-950 font-semibold"
                  : "border border-white/12 bg-white/[0.08] text-[#f4f4f6]"
              }`}
            >
              <CalendarCheck2 className="size-3.5 text-emerald-400" />
              <span>Reservar</span>
            </button>
            <button
              type="button"
              onClick={() => setModalMode("admin")}
              aria-label="Panel administrador y caja"
              title="Administración y caja"
              className={`rounded-xl p-1.5 stadium-press ${
                modalMode === "admin"
                  ? "bg-[#2a2e36] text-white"
                  : "bg-white/[0.06] text-[#a1a6b0]"
              }`}
            >
              <Building2 className="size-3.5" />
            </button>
          </>
        }
      />

      {/* Modal lateral (desktop) / Bottom Sheet (móvil) */}
      <CourtDetailModal
        open={modalMode !== "closed"}
        title={
          modalMode === "admin"
            ? "Recepción y Caja"
            : focusedCourt?.name ?? "Reserva"
        }
        subtitle={
          modalMode === "admin"
            ? "Panel operativo"
            : focusedCourt?.dimensionsLabel
        }
        onBackToAll={handleBackToAll}
      >
        {modalMode === "admin" ? (
          <AdminWorkspace
            embedded
            initialTab={adminTab}
            onTabChange={setAdminTab}
          />
        ) : (
          <BookingSheet embedded />
        )}
      </CourtDetailModal>
    </div>
  );
}
