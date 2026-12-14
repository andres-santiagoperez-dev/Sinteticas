"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useStadium } from "@/context/stadium-store";
import { ArrowRight, MapPin, Search, X } from "lucide-react";

export function VenueSelectorModal() {
  const {
    visibleVenues: venues,
    selectedVenueId,
    venueGateOpen,
    setVenueGateOpen,
    selectVenue,
    complex,
  } = useStadium();

  const [cityFilter, setCityFilter] = useState<string>("all");
  const [query, setQuery] = useState<string>("");
  const inputRef = useRef<HTMLInputElement>(null);

  const cities = useMemo(() => {
    const map = new Map<string, { slug: string; name: string }>();
    for (const v of venues) {
      if (!map.has(v.complex.citySlug)) {
        map.set(v.complex.citySlug, {
          slug: v.complex.citySlug,
          name: v.complex.city,
        });
      }
    }
    return Array.from(map.values());
  }, [venues]);

  const filteredVenues = useMemo(() => {
    const q = query.trim().toLowerCase();
    return venues.filter((v) => {
      if (cityFilter !== "all" && v.complex.citySlug !== cityFilter) return false;
      if (!q) return true;
      return (
        v.complex.name.toLowerCase().includes(q) ||
        v.complex.city.toLowerCase().includes(q) ||
        v.complex.address.toLowerCase().includes(q) ||
        v.sportsSummary.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [venues, cityFilter, query]);

  useEffect(() => {
    if (!venueGateOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setVenueGateOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [venueGateOpen, setVenueGateOpen]);

  if (!venueGateOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Selecciona tu ciudad y sede"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/68 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-lg rounded-2xl border border-white/12 bg-[#16181d]/94 p-5 backdrop-blur-2xl shadow-[0_28px_72px_rgba(0,0,0,0.65)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#f4f4f6] leading-snug">
              Elige ciudad y sede
            </h2>
            <p className="mt-0.5 text-xs text-[#a1a6b0]">
              Selecciona el complejo para ver sus canchas y disponibilidad en vivo.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setVenueGateOpen(false)}
            aria-label={`Continuar en ${complex.name}`}
            className="rounded-lg p-1.5 text-[#a1a6b0] hover:bg-white/[0.08] hover:text-white stadium-press"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Buscador y filtro segmentado de ciudad */}
        <div className="mt-4 flex flex-col gap-2.5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#727883]"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar ciudad o sede..."
              aria-label="Buscar ciudad o sede"
              className="stadium-input w-full rounded-xl border border-white/12 bg-[#0e1014] pl-9 pr-3 py-2 text-sm text-white placeholder:text-[#727883] focus:border-white/30 focus:outline-none"
            />
          </div>

          <div
            className="inline-flex flex-wrap gap-1 rounded-xl bg-black/35 p-1 border border-white/[0.06]"
            role="group"
            aria-label="Filtrar por ciudad"
          >
            <button
              type="button"
              onClick={() => setCityFilter("all")}
              className={`rounded-lg px-3 py-1 text-xs font-medium stadium-press ${
                cityFilter === "all"
                  ? "bg-[#282c34] text-white shadow-sm"
                  : "text-[#a1a6b0] hover:text-white"
              }`}
            >
              Todas
            </button>
            {cities.map((c) => {
              const active = cityFilter === c.slug;
              return (
                <button
                  key={c.slug}
                  type="button"
                  onClick={() => setCityFilter(c.slug)}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-medium stadium-press ${
                    active
                      ? "bg-[#282c34] text-white shadow-sm"
                      : "text-[#a1a6b0] hover:text-white"
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Lista limpia separada por divisores sutiles (sin tarjetas pesadas ni bordes neón) */}
        <div className="mt-3 divide-y divide-white/[0.07] max-h-[50dvh] overflow-y-auto stadium-scroller rounded-xl border border-white/[0.08] bg-[#111317]">
          {filteredVenues.length === 0 ? (
            <div className="p-4 text-center text-xs text-[#a1a6b0]">
              Sin resultados para “{query}”. Prueba otra ciudad.
            </div>
          ) : (
            filteredVenues.map((venue) => {
              const isSelected = venue.complex.id === selectedVenueId;
              return (
                <button
                  key={venue.complex.id}
                  type="button"
                  onClick={() => selectVenue(venue.complex.id)}
                  className={`group flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors stadium-press ${
                    isSelected
                      ? "bg-white/[0.06]"
                      : "hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-[#f4f4f6] truncate">
                        {venue.complex.name}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#a1a6b0]">
                        <MapPin className="size-3 text-[#727883]" />
                        {venue.complex.city}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#727883] truncate">
                      {venue.complex.address} · {venue.sportsSummary.join(" · ")}
                    </p>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                      isSelected
                        ? "bg-emerald-500 text-zinc-950"
                        : "bg-white/[0.08] text-white group-hover:bg-white/[0.14]"
                    }`}
                  >
                    {isSelected ? "Activa" : "Elegir"}
                    <ArrowRight className="size-3.5" />
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
