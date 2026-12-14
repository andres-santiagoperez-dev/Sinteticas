"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useGestionStore } from "@/context/gestion-store";
import { PlatformWorkspace } from "@/components/PlatformWorkspace";

export default function PlatformPage() {
  const router = useRouter();
  const { user, authReady } = useGestionStore();

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      router.replace("/login");
    } else if (user.role !== "superadmin") {
      router.replace("/panel");
    }
  }, [authReady, router, user]);

  if (!authReady || !user || user.role !== "superadmin") {
    return (
      <main className="min-h-dvh bg-[#0b0d10] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm text-[#a1a6b0]">
          <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
          Validando credenciales de Plataforma...
        </div>
      </main>
    );
  }

  return <PlatformWorkspace />;
}
