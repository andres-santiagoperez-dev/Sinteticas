"use client";

import dynamic from "next/dynamic";

export const StadiumPreview3DDynamic = dynamic(
  () => import("@/components/StadiumPreview3D").then((m) => m.StadiumPreview3D),
  {
    ssr: false,
    loading: () => (
      <div className="h-[360px] sm:h-[420px] rounded-xl bg-[#0d1015] border border-white/10 flex items-center justify-center text-xs text-[#a1a6b0]">
        Cargando vista 3D de la sede...
      </div>
    ),
  }
);
