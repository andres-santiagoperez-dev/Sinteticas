"use client";

import dynamic from "next/dynamic";
import React from "react";

const DynamicStadiumScene3D = dynamic(() => import("./StadiumScene3D"), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      aria-live="polite"
      className="flex h-full min-h-[420px] w-full flex-col items-center justify-center gap-3 bg-[#0c0e11] px-6 text-center"
    >
      <div className="size-9 rounded-full border-2 border-white/15 border-t-emerald-400 animate-spin" />
      <p className="text-sm font-medium text-[#f4f4f6]">
        Cargando estadio 3D del complejo…
      </p>
      <p className="max-w-xs text-xs text-[#8e929c]">
        Fútbol modular, pádel, tenis y vóley con disponibilidad en vivo.
      </p>
    </div>
  ),
});

export function StadiumScene3DWrapper({
  onSelectCourt,
  heightClass,
  replayKey,
  fullscreen = false,
  focusedCourtId,
  editorMode = false,
}: {
  onSelectCourt?: (courtId: string) => void;
  heightClass?: string;
  replayKey?: number;
  fullscreen?: boolean;
  focusedCourtId?: string | null;
  editorMode?: boolean;
}) {
  return (
    <DynamicStadiumScene3D
      onSelectCourt={onSelectCourt}
      heightClass={heightClass}
      replayKey={replayKey}
      fullscreen={fullscreen}
      focusedCourtId={focusedCourtId}
      editorMode={editorMode}
    />
  );
}
