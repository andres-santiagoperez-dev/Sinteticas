"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  CloudRain,
  Grid3X3,
  ListChecks,
  Lock,
  MessageCircle,
  Search,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import { DATES } from "@/data/seed";
import { useGestionStore } from "@/context/gestion-store";
import {
  CANCELLATION_REASONS,
  PAYMENT_METHOD_LABELS,
  computeAnalyticsForVenues,
  getTimeSlotsForComplex,
} from "@/lib/domain";
import { formatCOP } from "@/lib/utils";
import { PortalNavItem, PortalShell } from "@/components/PortalShell";
import { BookingActionDrawer, DrawerSelection } from "@/components/BookingActionDrawer";
import { CourtGridMap2D } from "@/components/CourtGridMap2D";
import { StadiumPreview3DDynamic } from "@/components/StadiumPreview3DWrapper";

type EmployeeTab = "turno" | "reservas" | "caja";
type ViewSurface = "matrix" | "map2d" | "view3d";
type ResFilter = "all" | "pending_arrival" | "with_balance" | "checked_in" | "no_show" | "cancelled";

export function EmployeeWorkspace() {
  const {
    store,
    user,
    activeVenue,
    activeShift,
    selectedDateId,
    setSelectedDateId,
    getCourtStatus,
    toggleCheckIn,
    openShift,
    closeShift,
    batchIncidentAction,
    markPlayerNotified,
  } = useGestionStore();

  const [activeTab, setActiveTab] = useState<EmployeeTab>("turno");
  const [surface, setSurface] = useState<ViewSurface>("matrix");
  const [mapHour, setMapHour] = useState<number>(19);
  const [searchQuery, setSearchQuery] = useState("");
  const [resFilter, setResFilter] = useState<ResFilter>("all");
  const [selection, setSelection] = useState<DrawerSelection>(null);

  // Apertura y cierre de caja
  const [openingBaseInput, setOpeningBaseInput] = useState("150000");
  const [countedCashInput, setCountedCashInput] = useState("");

  // Lote lluvia / incidencia (EMP-11)
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchStartHour, setBatchStartHour] = useState(18);
  const [batchEndHour, setBatchEndHour] = useState(21);
  const [batchOnlyOpenAir, setBatchOnlyOpenAir] = useState(true);
  const [batchReason, setBatchReason] = useState(CANCELLATION_REASONS[0]);
  const [batchDoneList, setBatchDoneList] = useState<string[]>([]);

  const venueSlots = useMemo(
    () => getTimeSlotsForComplex(activeVenue.complex),
    [activeVenue.complex]
  );

  const isPro3D = activeVenue.complex.plan === "pro_3d";
  const effectiveSurface: ViewSurface = surface === "view3d" && !isPro3D ? "map2d" : surface;

  const dayReservations = useMemo(
    () => activeVenue.reservations.filter((r) => r.dateId === selectedDateId),
    [activeVenue.reservations, selectedDateId]
  );

  const pendingBalancesCount = useMemo(
    () =>
      dayReservations.filter(
        (r) => r.status !== "cancelada" && r.status !== "no_show" && r.balanceDue > 0
      ).length,
    [dayReservations]
  );

  const pendingMaintenances = useMemo(
    () =>
      store.scheduledMaintenances.filter(
        (m) => m.venueId === activeVenue.complex.id && m.status === "pendiente_reservas"
      ),
    [activeVenue.complex.id, store.scheduledMaintenances]
  );

  const filteredReservations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dayReservations.filter((r) => {
      if (
        resFilter === "pending_arrival" &&
        (r.status === "cancelada" || r.status === "no_show" || r.checkedIn)
      )
        return false;
      if (
        resFilter === "with_balance" &&
        (r.status === "cancelada" || r.status === "no_show" || r.balanceDue <= 0)
      )
        return false;
      if (
        resFilter === "checked_in" &&
        (r.status === "cancelada" || r.status === "no_show" || !r.checkedIn)
      )
        return false;
      if (resFilter === "no_show" && r.status !== "no_show") return false;
      if (resFilter === "cancelled" && r.status !== "cancelada") return false;
      if (!q) return true;
      return (
        r.code.toLowerCase().includes(q) ||
        r.playerName.toLowerCase().includes(q) ||
        r.playerPhone.toLowerCase().includes(q) ||
        r.courtName.toLowerCase().includes(q)
      );
    });
  }, [dayReservations, resFilter, searchQuery]);

  // EMP-19: bitácora únicamente de acciones propias del empleado actual
  const ownAuditEvents = useMemo(
    () =>
      store.auditLog
        .filter(
          (evt) => evt.venueId === activeVenue.complex.id && evt.actorName === (user?.name ?? "")
        )
        .slice(0, 20),
    [activeVenue.complex.id, store.auditLog, user?.name]
  );

  const shiftMetrics = useMemo(
    () => computeAnalyticsForVenues([activeVenue], 1, selectedDateId),
    [activeVenue, selectedDateId]
  );

  const batchAffectedCourts = useMemo(
    () =>
      activeVenue.courts.filter((c) => (batchOnlyOpenAir ? !c.covered : true)),
    [activeVenue.courts, batchOnlyOpenAir]
  );

  const batchAffectedReservations = useMemo(() => {
    const courtIds = new Set(batchAffectedCourts.map((c) => c.id));
    return dayReservations.filter(
      (r) =>
        r.status !== "cancelada" &&
        r.status !== "no_show" &&
        courtIds.has(r.courtId) &&
        r.startHour >= batchStartHour &&
        r.startHour <= batchEndHour
    );
  }, [batchAffectedCourts, batchEndHour, batchStartHour, dayReservations]);

  const expectedShiftCash = activeShift
    ? activeShift.openingBase + activeShift.cashCollected - activeShift.approvedCashOutflows
    : 0;

  const navItems: PortalNavItem[] = [
    { id: "turno", label: "Turno en vivo", icon: Grid3X3 },
    { id: "reservas", label: "Reservas del día", icon: ListChecks, badge: pendingBalancesCount },
    { id: "caja", label: "Mi caja del turno", icon: Wallet },
  ];

  const drawerKey = selection
    ? selection.kind === "reservation"
      ? `res-${selection.reservation.id}`
      : `slot-${selection.court.id}-${selection.dateId}-${selection.hour}`
    : "none";

  return (
    <PortalShell
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as EmployeeTab)}
      title={
        activeTab === "turno"
          ? `Turno en vivo · ${activeVenue.complex.name}`
          : activeTab === "reservas"
            ? "Reservas del día"
            : "Mi caja del turno"
      }
      subtitle={`Operador: ${user?.name ?? ""} · ${activeVenue.complex.city} · Sede fija asignada`}
      headerActions={
        <div className="flex items-center gap-1.5 bg-[#14181f] border border-white/10 rounded-lg p-1">
          {DATES.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setSelectedDateId(d.id)}
              className={`h-7 px-2.5 rounded-md text-xs font-medium cursor-pointer ${
                selectedDateId === d.id
                  ? "bg-emerald-500 text-[#07110d]"
                  : "text-[#a1a6b0] hover:text-white"
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      }
    >
      {/* Banner Apertura de Caja (EMP-03) */}
      {!activeShift && (
        <div className="mb-5 rounded-xl bg-amber-500/10 border border-amber-500/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <span className="text-sm font-semibold text-amber-200 block">
              Caja cerrada: abre tu turno para cobrar y registrar reservas manuales (EMP-03)
            </span>
            <span className="text-xs text-amber-100/80 block">
              Declara la base de efectivo inicial en caja. Sin turno abierto el mostrador queda en solo consulta.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <input
              type="number"
              step={10000}
              value={openingBaseInput}
              onChange={(e) => setOpeningBaseInput(e.target.value)}
              aria-label="Base inicial de efectivo"
              className="w-32 h-9 px-3 rounded-lg bg-[#0b0d10] border border-white/15 text-xs font-mono-num text-white"
            />
            <button
              type="button"
              onClick={() => void openShift(Number(openingBaseInput) || 0)}
              className="h-9 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#07110d] font-semibold text-xs cursor-pointer"
            >
              Abrir caja
            </button>
          </div>
        </div>
      )}

      {pendingMaintenances.length > 0 && (
        <div className="mb-5 rounded-xl bg-sky-500/10 border border-sky-500/35 p-4 text-xs text-sky-100 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block">
              Mantenimiento programado pendiente de resolver reservas (ADM-13)
            </span>
            {pendingMaintenances.map((m) => (
              <span key={m.id} className="block text-sky-200/80 mt-0.5">
                {m.courtName} ({m.startDateId} a {m.endDateId}): {m.affectedReservationIds.length} reservas activas por reprogramar o cancelar.
              </span>
            ))}
          </div>
        </div>
      )}

      {activeTab === "turno" && (
        <div className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#727883] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar código CV/MC-XXXXXX, nombre o celular..."
                className="w-full h-10 pl-10 pr-3.5 rounded-lg bg-[#101318] border border-white/10 text-sm text-white placeholder:text-[#727883]"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                disabled={!activeShift}
                onClick={() => {
                  setBatchDoneList([]);
                  setBatchOpen(true);
                }}
                className="h-10 px-3.5 rounded-lg bg-amber-500/12 border border-amber-500/35 hover:bg-amber-500/20 disabled:opacity-50 text-xs font-semibold text-amber-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CloudRain className="w-4 h-4" />
                Lluvia / Lote (EMP-11)
              </button>

              <div className="inline-flex rounded-lg bg-[#101318] border border-white/10 p-1">
                <button
                  type="button"
                  onClick={() => setSurface("matrix")}
                  className={`h-8 px-3 rounded-md text-xs font-medium cursor-pointer ${
                    effectiveSurface === "matrix"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "text-[#a1a6b0] hover:text-white"
                  }`}
                >
                  Grilla horaria
                </button>
                <button
                  type="button"
                  onClick={() => setSurface("map2d")}
                  className={`h-8 px-3 rounded-md text-xs font-medium cursor-pointer ${
                    effectiveSurface === "map2d"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "text-[#a1a6b0] hover:text-white"
                  }`}
                >
                  Mapa 2D
                </button>
                <button
                  type="button"
                  disabled={!isPro3D}
                  onClick={() => isPro3D && setSurface("view3d")}
                  title={
                    isPro3D
                      ? "Vista 3D opcional de consulta (EMP-05)"
                      : "Vista 3D bloqueada: Plan Básico 2D"
                  }
                  className={`h-8 px-3 rounded-md text-xs font-medium inline-flex items-center gap-1.5 ${
                    !isPro3D
                      ? "text-[#727883] cursor-not-allowed"
                      : effectiveSurface === "view3d"
                        ? "bg-emerald-500/20 text-emerald-300 cursor-pointer"
                        : "text-[#a1a6b0] hover:text-white cursor-pointer"
                  }`}
                >
                  {isPro3D ? <Sparkles className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  Estadio 3D
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl bg-[#101318] border border-white/8 p-4">
              <span className="text-xs text-[#a1a6b0] block">Reservas activas hoy</span>
              <span className="text-2xl font-bold font-mono-num text-white mt-1 block">
                {dayReservations.filter((r) => r.status !== "cancelada" && r.status !== "no_show").length}
              </span>
            </div>
            <div className="rounded-xl bg-[#101318] border border-white/8 p-4">
              <span className="text-xs text-[#a1a6b0] block">Por llegar (Check-in)</span>
              <span className="text-2xl font-bold font-mono-num text-sky-300 mt-1 block">
                {
                  dayReservations.filter(
                    (r) => r.status !== "cancelada" && r.status !== "no_show" && !r.checkedIn
                  ).length
                }
              </span>
            </div>
            <div className="rounded-xl bg-[#101318] border border-white/8 p-4">
              <span className="text-xs text-[#a1a6b0] block">Saldos por cobrar</span>
              <span className="text-2xl font-bold font-mono-num text-amber-300 mt-1 block">
                {pendingBalancesCount}
              </span>
            </div>
            <div className="rounded-xl bg-[#101318] border border-white/8 p-4">
              <span className="text-xs text-[#a1a6b0] block">Bloqueos / No-show hoy</span>
              <span className="text-2xl font-bold font-mono-num text-rose-300 mt-1 block">
                {activeVenue.blocks.filter((b) => b.dateId === selectedDateId).length} /{" "}
                {dayReservations.filter((r) => r.status === "no_show").length}
              </span>
            </div>
          </div>

          {effectiveSurface === "matrix" && (
            <div className="rounded-xl bg-[#101318] border border-white/10 overflow-hidden">
              <div className="px-4 py-3 border-b border-white/8 text-xs text-[#a1a6b0]">
                Horario de la sede: {activeVenue.complex.openHour}:00 a {activeVenue.complex.closeHour}:00 · Haz clic en una reserva o franja libre.
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#14181f] border-b border-white/8 text-left">
                      <th className="py-2.5 px-3 font-medium text-[#a1a6b0] w-20 sticky left-0 bg-[#14181f] z-10">
                        Hora
                      </th>
                      {activeVenue.courts.map((court) => (
                        <th key={court.id} className="py-2.5 px-3 font-semibold text-white">
                          <div className="truncate">{court.shortName}</div>
                          <div className="text-[11px] font-normal text-[#727883]">
                            {court.covered ? "Techada" : "Descubierta"}
                            {!court.active ? " · Mant." : ""}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {venueSlots.map((slot) => (
                      <tr key={slot.hour} className="border-b border-white/6 hover:bg-white/[0.015]">
                        <td className="py-2 px-3 font-mono-num text-[#a1a6b0] sticky left-0 bg-[#101318] border-r border-white/6">
                          {slot.shortLabel}
                        </td>
                        {activeVenue.courts.map((court) => {
                          const cell = getCourtStatus(court.id, selectedDateId, slot.hour);
                          const res = cell.reservation;

                          if (cell.status === "maintenance") {
                            return (
                              <td key={court.id} className="p-1.5">
                                <div className="w-full px-2.5 py-2 rounded-md bg-white/[0.03] border border-white/10 text-[#727883] text-center">
                                  Mantenimiento
                                </div>
                              </td>
                            );
                          }

                          if (cell.status === "blocked") {
                            return (
                              <td key={court.id} className="p-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelection({
                                      kind: "slot",
                                      court,
                                      dateId: selectedDateId,
                                      hour: slot.hour,
                                    })
                                  }
                                  className="w-full text-left px-2.5 py-2 rounded-md bg-amber-500/12 border border-amber-500/30 text-amber-200 hover:bg-amber-500/20 cursor-pointer"
                                >
                                  <span className="font-semibold block truncate">Bloqueada</span>
                                  <span className="text-[10px] opacity-80 block truncate">
                                    Reabrir franja
                                  </span>
                                </button>
                              </td>
                            );
                          }

                          if (res) {
                            const matchesSearch =
                              searchQuery.trim() &&
                              (res.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                res.playerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                res.playerPhone.includes(searchQuery));

                            return (
                              <td key={court.id} className="p-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSelection({ kind: "reservation", reservation: res })}
                                  className={`w-full text-left px-2.5 py-2 rounded-md border cursor-pointer ${
                                    matchesSearch
                                      ? "bg-emerald-500/20 border-emerald-400 text-white"
                                      : res.checkedIn
                                        ? "bg-emerald-500/12 border-emerald-500/35 text-emerald-100"
                                        : res.balanceDue > 0
                                          ? "bg-sky-500/12 border-sky-500/35 text-sky-100"
                                          : "bg-white/[0.06] border-white/15 text-white"
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="font-semibold truncate">{res.playerName}</span>
                                    <span className="font-code text-[10px] opacity-75 shrink-0">
                                      {res.code}
                                    </span>
                                  </div>
                                  <div className="text-[10px] mt-0.5 flex items-center justify-between gap-1 text-[#a1a6b0]">
                                    <span>{res.checkedIn ? "En juego" : "Por llegar"}</span>
                                    {res.balanceDue > 0 ? (
                                      <span className="text-amber-300 font-mono-num">
                                        Debe {formatCOP(res.balanceDue)}
                                      </span>
                                    ) : (
                                      <span className="text-emerald-300">Paga</span>
                                    )}
                                  </div>
                                </button>
                              </td>
                            );
                          }

                          return (
                            <td key={court.id} className="p-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setSelection({
                                    kind: "slot",
                                    court,
                                    dateId: selectedDateId,
                                    hour: slot.hour,
                                  })
                                }
                                className="w-full h-11 px-2 rounded-md bg-[#0b0d10] border border-white/6 hover:border-emerald-500/45 text-[#727883] hover:text-emerald-300 text-[11px] text-center cursor-pointer"
                              >
                                Libre
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(effectiveSurface === "map2d" || effectiveSurface === "view3d") && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <span className="text-xs text-[#a1a6b0] inline-flex items-center gap-1 shrink-0 mr-1">
                  <Clock className="w-3.5 h-3.5" />
                  Hora:
                </span>
                {venueSlots.map((slot) => (
                  <button
                    key={slot.hour}
                    type="button"
                    onClick={() => setMapHour(slot.hour)}
                    className={`h-8 px-2.5 rounded-md text-xs font-mono-num shrink-0 border cursor-pointer ${
                      mapHour === slot.hour
                        ? "bg-emerald-500 text-[#07110d] border-emerald-500 font-semibold"
                        : "bg-[#101318] border-white/10 text-[#a1a6b0] hover:text-white"
                    }`}
                  >
                    {slot.shortLabel}
                  </button>
                ))}
              </div>

              {effectiveSurface === "view3d" && isPro3D ? (
                <StadiumPreview3DDynamic
                  venue={activeVenue}
                  dateId={selectedDateId}
                  hour={mapHour}
                  onSelectCourt={(court) => {
                    const slot = getCourtStatus(court.id, selectedDateId, mapHour);
                    if (slot.reservation) {
                      setSelection({ kind: "reservation", reservation: slot.reservation });
                    } else {
                      setSelection({ kind: "slot", court, dateId: selectedDateId, hour: mapHour });
                    }
                  }}
                />
              ) : (
                <CourtGridMap2D
                  venue={activeVenue}
                  dateId={selectedDateId}
                  hour={mapHour}
                  onSelectCourt={(court) => {
                    const slot = getCourtStatus(court.id, selectedDateId, mapHour);
                    if (slot.reservation) {
                      setSelection({ kind: "reservation", reservation: slot.reservation });
                    } else {
                      setSelection({ kind: "slot", court, dateId: selectedDateId, hour: mapHour });
                    }
                  }}
                />
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === "reservas" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  ["all", "Todas"],
                  ["pending_arrival", "Por llegar"],
                  ["with_balance", "Con saldo"],
                  ["checked_in", "En juego"],
                  ["no_show", "No-show"],
                  ["cancelled", "Canceladas"],
                ] as Array<[ResFilter, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setResFilter(id)}
                  className={`h-8 px-3 rounded-lg text-xs font-medium border cursor-pointer ${
                    resFilter === id
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                      : "bg-[#101318] border-white/10 text-[#a1a6b0] hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#727883] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrar reserva..."
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#101318] border border-white/10 text-xs text-white"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredReservations.length === 0 ? (
              <div className="rounded-xl bg-[#101318] border border-white/8 p-8 text-center text-sm text-[#a1a6b0]">
                No hay reservas que coincidan con este filtro.
              </div>
            ) : (
              filteredReservations.map((res) => (
                <div
                  key={res.id}
                  className="rounded-xl bg-[#101318] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-code text-xs text-emerald-400">{res.code}</span>
                      <span className="font-semibold text-white text-sm">{res.playerName}</span>
                      <span className="text-xs text-[#727883] font-mono-num">{res.playerPhone}</span>
                      {res.status === "no_show" && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">
                          No-show
                        </span>
                      )}
                      {res.status === "cancelada" && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-rose-500/15 text-rose-300">
                          Cancelada
                        </span>
                      )}
                      {res.checkedIn && res.status === "confirmada" && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                          En juego
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#a1a6b0]">
                      {res.courtName} · {res.startHour}:00 ({res.durationHours}h) ·{" "}
                      {PAYMENT_METHOD_LABELS[res.paymentMethod]}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 flex-wrap">
                    <div className="text-right mr-2">
                      <span className="text-xs text-[#727883] block">Saldo pendiente</span>
                      <span
                        className={`text-sm font-mono-num font-bold ${
                          res.balanceDue > 0 && res.status !== "cancelada" && res.status !== "no_show"
                            ? "text-amber-300"
                            : "text-emerald-400"
                        }`}
                      >
                        {res.status === "cancelada" || res.status === "no_show"
                          ? formatCOP(0)
                          : formatCOP(res.balanceDue)}
                      </span>
                    </div>

                    {res.status !== "cancelada" && res.status !== "no_show" && (
                      <button
                        type="button"
                        disabled={!activeShift}
                        onClick={() => void toggleCheckIn(res.id)}
                        className="h-9 px-3 rounded-lg bg-[#14181f] border border-white/10 hover:border-emerald-500/45 disabled:opacity-50 text-xs text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        {res.checkedIn ? "En juego" : "Check-in"}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setSelection({ kind: "reservation", reservation: res })}
                      className="h-9 px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-xs font-medium text-emerald-200 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CalendarClock className="w-3.5 h-3.5" />
                      Gestionar
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === "caja" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-xl bg-[#101318] border border-white/10 p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Mi caja del turno (EMP-17 / EMP-18)
                </h2>
                <p className="text-xs text-[#a1a6b0] mt-0.5">
                  Arqueo estricto del turno actual sin históricos ni márgenes del negocio.
                </p>
              </div>

              {activeShift ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-lg bg-[#14181f] border border-white/8 p-3.5">
                      <span className="text-xs text-[#a1a6b0] block">Base inicial</span>
                      <span className="text-lg font-bold font-mono-num text-white mt-0.5 block">
                        {formatCOP(activeShift.openingBase)}
                      </span>
                    </div>
                    <div className="rounded-lg bg-[#14181f] border border-white/8 p-3.5">
                      <span className="text-xs text-[#a1a6b0] block">Efectivo esperado en caja</span>
                      <span className="text-lg font-bold font-mono-num text-emerald-400 mt-0.5 block">
                        {formatCOP(expectedShiftCash)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-white/8 pt-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#a1a6b0]">Cobrado en efectivo en turno</span>
                      <span className="font-mono-num text-white">
                        {formatCOP(activeShift.cashCollected)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a1a6b0]">Nequi / Transferencia</span>
                      <span className="font-mono-num text-white">
                        {formatCOP(activeShift.transferCollected)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a1a6b0]">Datáfono</span>
                      <span className="font-mono-num text-white">
                        {formatCOP(activeShift.datafonoCollected)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a1a6b0]">Wompi (webhook)</span>
                      <span className="font-mono-num text-white">
                        {formatCOP(activeShift.wompiCollected)}
                      </span>
                    </div>
                    <div className="flex justify-between text-rose-300">
                      <span>Egresos aprobados (devoluciones)</span>
                      <span className="font-mono-num">
                        -{formatCOP(activeShift.approvedCashOutflows)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-white/8 text-amber-300">
                      <span>Saldos pendientes hoy por cobrar</span>
                      <span className="font-mono-num">
                        {formatCOP(shiftMetrics.pendingBalanceTotal)}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-lg bg-[#14181f] border border-white/10 p-4 space-y-3">
                    <h3 className="text-xs font-semibold text-white">
                      Cierre de turno y arqueo físico (inmutable)
                    </h3>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        step={1000}
                        value={countedCashInput}
                        onChange={(e) => setCountedCashInput(e.target.value)}
                        placeholder={`Efectivo contado (ej. ${expectedShiftCash})`}
                        className="flex-1 h-9 px-3 rounded-lg bg-[#0b0d10] border border-white/12 text-xs font-mono-num text-white"
                      />
                      <button
                        type="button"
                        disabled={!countedCashInput.trim()}
                        onClick={async () => {
                          await closeShift(activeShift.id, Number(countedCashInput) || 0, false);
                          setCountedCashInput("");
                        }}
                        className="h-9 px-4 rounded-lg bg-rose-500 hover:bg-rose-400 disabled:opacity-50 text-white font-semibold text-xs cursor-pointer"
                      >
                        Cerrar turno
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-xs text-[#a1a6b0]">
                  Abre caja arriba para iniciar el registro de este turno.
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-xl bg-[#101318] border border-white/10 p-5">
              <div className="flex items-center gap-2 mb-1">
                <ClipboardList className="w-4 h-4 text-emerald-400" />
                <h2 className="text-base font-semibold text-white">Bitácora de mi turno (EMP-19)</h2>
              </div>
              <p className="text-xs text-[#a1a6b0] mb-3">
                Solo tus acciones realizadas en este complejo (sin ver movimientos de otros operadores).
              </p>
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto portal-scroll pr-1">
                {ownAuditEvents.length === 0 ? (
                  <p className="text-xs text-[#727883]">Aún no registras acciones en este turno.</p>
                ) : (
                  ownAuditEvents.map((evt) => (
                    <div
                      key={evt.id}
                      className="rounded-lg bg-[#14181f] border border-white/8 p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-emerald-300 uppercase text-[10px]">
                          {evt.kind}
                        </span>
                        <span className="font-mono-num text-[#727883]">{evt.timeLabel}</span>
                      </div>
                      <p className="text-[#a1a6b0]">{evt.detail}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Acción por lote para lluvia o fallas (EMP-11) */}
      {batchOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/75" onClick={() => setBatchOpen(false)} />
          <div className="relative z-10 w-full max-w-xl bg-[#101318] border border-white/12 rounded-xl p-5 sm:p-6 space-y-4 max-h-[90dvh] overflow-y-auto portal-scroll">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Acción en lote por lluvia o incidencia (EMP-11)
                </h2>
                <p className="text-xs text-[#a1a6b0]">
                  Bloquea franjas y cancela reservas afectadas aplicando automáticamente saldo a favor (RN-05).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBatchOpen(false)}
                className="h-8 w-8 rounded-lg bg-[#14181f] border border-white/10 flex items-center justify-center text-[#a1a6b0] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[#a1a6b0] mb-1">Desde hora</label>
                <select
                  value={batchStartHour}
                  onChange={(e) => setBatchStartHour(Number(e.target.value))}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#14181f] border border-white/10 text-white"
                >
                  {venueSlots.map((s) => (
                    <option key={s.hour} value={s.hour}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#a1a6b0] mb-1">Hasta hora</label>
                <select
                  value={batchEndHour}
                  onChange={(e) => setBatchEndHour(Number(e.target.value))}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#14181f] border border-white/10 text-white"
                >
                  {venueSlots.map((s) => (
                    <option key={s.hour} value={s.hour}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#a1a6b0] cursor-pointer">
              <input
                type="checkbox"
                checked={batchOnlyOpenAir}
                onChange={(e) => setBatchOnlyOpenAir(e.target.checked)}
                className="accent-emerald-500"
              />
              <span>Solo canchas descubiertas / cielo abierto ({batchAffectedCourts.length} canchas)</span>
            </label>

            <div>
              <label className="block text-xs text-[#a1a6b0] mb-1">Motivo único de incidencia</label>
              <select
                value={batchReason}
                onChange={(e) => setBatchReason(e.target.value)}
                className="w-full h-9 px-3 rounded-lg bg-[#14181f] border border-white/10 text-xs text-white"
              >
                {CANCELLATION_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-lg bg-[#14181f] border border-white/8 p-3 text-xs space-y-2">
              <span className="font-semibold text-white block">
                Reservas activas afectadas: {batchAffectedReservations.length}
              </span>
              {batchAffectedReservations.map((r) => (
                <div key={r.id} className="flex items-center justify-between text-[#a1a6b0]">
                  <span>
                    {r.code} · {r.playerName} ({r.courtName}, {r.startHour}:00)
                  </span>
                  <span className="font-mono-num text-emerald-300">{formatCOP(r.depositPaid)}</span>
                </div>
              ))}
            </div>

            {batchDoneList.length > 0 && (
              <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3 space-y-2 text-xs">
                <span className="font-semibold text-emerald-300 block">
                  Lote aplicado. Envía aviso por WhatsApp a los capitanes afectados:
                </span>
                {batchDoneList.map((id) => {
                  const res = activeVenue.reservations.find((r) => r.id === id);
                  if (!res) return null;
                  const txt = encodeURIComponent(
                    `Hola ${res.playerName}, te avisamos de ${activeVenue.complex.name} que la reserva ${res.code} (${res.courtName} ${res.startHour}:00) fue cancelada por: ${batchReason}. Tu abono (${formatCOP(res.depositPaid)}) quedó disponible para reprogramar o devolución.`
                  );
                  return (
                    <div key={res.id} className="flex items-center justify-between gap-2">
                      <span className="text-white">
                        {res.playerName} ({res.code})
                      </span>
                      <a
                        href={`https://wa.me/57${res.playerPhone}?text=${txt}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => void markPlayerNotified(res.id)}
                        className="h-7 px-2.5 rounded bg-emerald-500 text-[#07110d] font-semibold inline-flex items-center gap-1"
                      >
                        <MessageCircle className="w-3 h-3" />
                        {res.playerNotifiedAt ? "Avisado" : "Enviar WhatsApp"}
                      </a>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setBatchOpen(false)}
                className="h-9 px-4 rounded-lg bg-[#14181f] border border-white/10 text-xs text-[#a1a6b0] cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={async () => {
                  const ids = batchAffectedReservations.map((r) => r.id);
                  const slotsToBlock: Array<{ courtId: string; dateId: string; hour: number }> = [];
                  for (const c of batchAffectedCourts) {
                    for (let h = batchStartHour; h <= batchEndHour; h += 1) {
                      slotsToBlock.push({ courtId: c.id, dateId: selectedDateId, hour: h });
                    }
                  }
                  await batchIncidentAction({
                    reservationIds: ids,
                    reason: batchReason,
                    blockSlots: slotsToBlock,
                  });
                  setBatchDoneList(ids);
                }}
                className="h-9 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#181004] font-semibold text-xs cursor-pointer"
              >
                Bloquear franjas y cancelar lote
              </button>
            </div>
          </div>
        </div>
      )}

      <BookingActionDrawer key={drawerKey} selection={selection} onClose={() => setSelection(null)} />
    </PortalShell>
  );
}
