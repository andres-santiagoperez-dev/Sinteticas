"use client";

import React, { useState } from "react";
import {
  Building2,
  ExternalLink,
  Layers,
  LogOut,
  Menu,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { useGestionStore } from "@/context/gestion-store";

export interface PortalNavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
}

interface PortalShellProps {
  navItems: PortalNavItem[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  title: string;
  subtitle: string;
  hideVenueControls?: boolean;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export function PortalShell({
  navItems,
  activeTab,
  onTabChange,
  title,
  subtitle,
  hideVenueControls = false,
  headerActions,
  children,
}: PortalShellProps) {
  const {
    user,
    activeVenue,
    accessibleVenues,
    selectedVenueId,
    setSelectedVenueId,
    syncStatus,
    refreshNow,
    logout,
  } = useGestionStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!user) return null;
  const isSuper = user.role === "superadmin";
  const isAdmin = user.role === "admin";
  const isPro3D = activeVenue.complex.plan === "pro_3d";

  const sidebarBody = (
    <div className="flex flex-col h-full">
      <div className="px-4 py-4 border-b border-white/8 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-lg bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400 shrink-0">
            {isSuper ? <Layers className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
          </div>
          <div className="min-w-0">
            <span className="text-sm font-semibold text-white block truncate">CanchaViva</span>
            <span className="text-[11px] text-[#727883] block truncate">
              {isSuper
                ? "Portal Plataforma"
                : isAdmin
                  ? "Panel Administrador"
                  : "Portal Empleado"}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-[#a1a6b0] hover:text-white"
          aria-label="Cerrar menú"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {!hideVenueControls && (
        <div className="px-3 pt-4 pb-3 border-b border-white/8">
          <label
            htmlFor="shell-venue-select"
            className="block text-[11px] font-medium text-[#727883] px-1 mb-1.5"
          >
            {isAdmin ? "Sede activa" : "Tu sede asignada"}
          </label>
          {isAdmin ? (
            <div className="relative">
              <Building2 className="w-3.5 h-3.5 text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="shell-venue-select"
                value={selectedVenueId}
                onChange={(e) => setSelectedVenueId(e.target.value)}
                className="w-full h-9 pl-8 pr-2.5 rounded-lg bg-[#14181f] border border-white/10 text-xs font-medium text-white focus:border-emerald-500/60"
              >
                {accessibleVenues.map((venue) => (
                  <option key={venue.complex.id} value={venue.complex.id} className="bg-[#14181f] text-white">
                    {venue.complex.name} · {venue.complex.city}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="px-3 py-2 rounded-lg bg-[#14181f] border border-white/8">
              <span className="text-xs font-medium text-white block truncate">
                {activeVenue.complex.name}
              </span>
              <span className="text-[11px] text-[#727883] block truncate">
                {activeVenue.complex.city} · {activeVenue.courts.length} canchas
              </span>
            </div>
          )}

          <div className="mt-2.5 flex items-center justify-between gap-2 px-1">
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded border ${
                isPro3D
                  ? "bg-emerald-500/12 text-emerald-300 border-emerald-500/30"
                  : "bg-white/5 text-[#a1a6b0] border-white/10"
              }`}
            >
              {isPro3D && <Sparkles className="w-3 h-3" />}
              {isPro3D ? "Plan Pro 3D" : "Plan Básico 2D"}
            </span>

            <a
              href={`http://localhost:3000/?sede=${activeVenue.complex.id}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-[#a1a6b0] hover:text-emerald-300"
            >
              Ver reservas
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}

      <nav aria-label="Secciones del portal" className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onTabChange(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium portal-press cursor-pointer ${
                active
                  ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                  : "text-[#a1a6b0] hover:text-white hover:bg-white/[0.04] border border-transparent"
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && Number(item.badge) > 0 && (
                <span className="text-[11px] font-mono-num px-1.5 py-0.5 rounded bg-white/10 text-white">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/8 space-y-2.5">
        <div className="px-2.5 py-2 rounded-lg bg-[#14181f] border border-white/8 flex items-start gap-2.5">
          <div className="h-7 w-7 rounded-md bg-white/8 flex items-center justify-center text-[#a1a6b0] shrink-0 mt-0.5">
            {isSuper ? (
              <Layers className="w-4 h-4 text-amber-300" />
            ) : isAdmin ? (
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            ) : (
              <UserCheck className="w-4 h-4 text-sky-300" />
            )}
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-white block truncate">{user.name}</span>
            <span className="text-[11px] text-[#727883] block truncate">{user.shiftLabel}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="w-full h-9 px-3 rounded-lg bg-[#14181f] hover:bg-rose-500/12 border border-white/10 hover:border-rose-500/35 text-xs font-medium text-[#a1a6b0] hover:text-rose-200 flex items-center justify-center gap-2 portal-press cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Cerrar sesión
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-[#0b0d10] text-[#f4f4f6] flex">
      <aside className="hidden lg:block w-64 shrink-0 bg-[#101318] border-r border-white/8 sticky top-0 h-dvh">
        {sidebarBody}
      </aside>

      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#101318] border-r border-white/10 h-full">
            {sidebarBody}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-[#0b0d10]/90 backdrop-blur-md border-b border-white/8 px-4 sm:px-6 py-3.5">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden h-9 w-9 rounded-lg bg-[#14181f] border border-white/10 flex items-center justify-center text-[#a1a6b0] hover:text-white"
                aria-label="Abrir navegación"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h1 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                  {title}
                </h1>
                <p className="text-xs text-[#a1a6b0] truncate">{subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => void refreshNow()}
                title="Sincronizar ahora con app de reservas"
                className="h-8 px-2.5 rounded-lg bg-[#14181f] border border-white/10 text-xs text-[#a1a6b0] hover:text-white inline-flex items-center gap-1.5 portal-press cursor-pointer"
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    syncStatus === "live"
                      ? "bg-emerald-400"
                      : syncStatus === "syncing"
                        ? "bg-amber-400 animate-pulse"
                        : "bg-rose-400"
                  }`}
                />
                <span className="hidden sm:inline">
                  {syncStatus === "live" ? "En vivo :3000" : "Sin conexión"}
                </span>
                <RefreshCw className="w-3 h-3" />
              </button>
              {headerActions}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
