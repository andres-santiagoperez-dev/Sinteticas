"use client";

import React, { Suspense } from "react";
import { StadiumProvider } from "@/context/stadium-store";
import { VenueSelectorModal } from "@/components/stadium/VenueSelectorModal";
import { VenueLoadingOverlay } from "@/components/stadium/VenueLoadingOverlay";
import { VariantHybridFinal } from "@/components/variants/VariantHybridFinal";

export default function EstadioPrototypePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#060A08] text-sm text-emerald-200">
          Cargando aplicativo CanchaViva…
        </div>
      }
    >
      <StadiumProvider>
        <main className="relative min-h-dvh">
          <VariantHybridFinal replayKey={0} />
        </main>
        <VenueSelectorModal />
        <VenueLoadingOverlay />
      </StadiumProvider>
    </Suspense>
  );
}
