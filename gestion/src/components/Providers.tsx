"use client";

import React from "react";
import { GestionStoreProvider } from "@/context/gestion-store";

export function Providers({ children }: { children: React.ReactNode }) {
  return <GestionStoreProvider>{children}</GestionStoreProvider>;
}
