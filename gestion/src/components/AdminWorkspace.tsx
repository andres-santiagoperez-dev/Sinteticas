"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardList,
  Download,
  Lock,
  Settings2,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import {
  Court,
  DATES,
  PaymentMethod,
  Reservation,
  StaffUser,
  WompiFeePayer,
} from "@/data/seed";
import { useGestionStore } from "@/context/gestion-store";
import {
  PAYMENT_METHOD_LABELS,
  computeAnalyticsForVenues,
  getTimeSlotsForComplex,
} from "@/lib/domain";
import { formatCOP } from "@/lib/utils";
import { PortalNavItem, PortalShell } from "@/components/PortalShell";
import { BookingActionDrawer, DrawerSelection } from "@/components/BookingActionDrawer";
import { CourtGridMap2D } from "@/components/CourtGridMap2D";
import { StadiumPreview3DDynamic } from "@/components/StadiumPreview3DWrapper";

type AdminTab = "ingresos" | "demanda" | "cajas" | "auditoria" | "config" | "equipo";
type ScopeMode = "single" | "all";

export function AdminWorkspace() {
  const {
    store,
    user,
    activeVenue,
    accessibleVenues,
    activeShift,
    pendingArqueoShifts,
    selectedDateId,
    setSelectedDateId,
    getCourtStatus,
    openShift,
    closeShift,
    resolveRefund,
    scheduleMaintenance,
    requestPlanUpgrade,
    updateAdminPolicies,
    upsertEmployee,
    toggleEmployeeActive,
    logExportAudit,
  } = useGestionStore();

  const [activeTab, setActiveTab] = useState<AdminTab>("ingresos");
  const [scope, setScope] = useState<ScopeMode>("all");
  const [rangeFactor, setRangeFactor] = useState<1 | 7 | 30>(7);
  const [configSurface, setConfigSurface] = useState<"2d" | "3d">("2d");
  const [mapHour, setMapHour] = useState<number>(19);
  const [inspectedReservation, setInspectedReservation] = useState<Reservation | null>(null);

  // Turno de contingencia del dueño (ADM-17)
  const [contingencyReason, setContingencyReason] = useState("Recepcionista ausente");
  const [contingencyBase, setContingencyBase] = useState("100000");
  const [ownerDrawerSelection, setOwnerDrawerSelection] = useState<DrawerSelection>(null);
  const [ownerCloseCash, setOwnerCloseCash] = useState("");
  const [adminArqueoCash, setAdminArqueoCash] = useState<Record<string, string>>({});

  // Devoluciones Wompi Ref
  const [wompiRefs, setWompiRefs] = useState<Record<string, string>>({});

  // Mantenimiento programado (ADM-13)
  const [maintCourtId, setMaintCourtId] = useState(activeVenue.courts[0]?.id ?? "");
  const [maintStart, setMaintStart] = useState(DATES[0]?.id ?? "");
  const [maintEnd, setMaintEnd] = useState(DATES[1]?.id ?? DATES[0]?.id ?? "");
  const [maintReason, setMaintReason] = useState("Cambio de caucho y cepillado");

  // Filtros auditoría (ADM-08)
  const [auditKindFilter, setAuditKindFilter] = useState("all");

  // Nuevo empleado (EMP-02: 1 sola sede, EMP-01: clave temporal)
  const [empName, setEmpName] = useState("");
  const [empEmail, setEmpEmail] = useState("");
  const [empPassword, setEmpPassword] = useState("temporal123");
  const [empVenueId, setEmpVenueId] = useState<string>(activeVenue.complex.id);
  const [empShift, setEmpShift] = useState("Recepción Turno Tarde");

  const isOwnerContingencyActive = Boolean(activeShift && activeShift.isContingencyOwner);
  const venueSlots = useMemo(
    () => getTimeSlotsForComplex(activeVenue.complex),
    [activeVenue.complex]
  );

  const scopedVenues = useMemo(
    () => (scope === "all" ? accessibleVenues : [activeVenue]),
    [accessibleVenues, activeVenue, scope]
  );

  const venueRefunds = useMemo(
    () =>
      store.refundRequests.filter((r) =>
        accessibleVenues.some((v) => v.complex.id === r.venueId)
      ),
    [accessibleVenues, store.refundRequests]
  );

  const pendingRefundsCount = useMemo(
    () => venueRefunds.filter((r) => r.status === "pendiente").length,
    [venueRefunds]
  );

  const analytics = useMemo(
    () => computeAnalyticsForVenues(scopedVenues, rangeFactor, undefined, venueRefunds),
    [rangeFactor, scopedVenues, venueRefunds]
  );

  const perVenueRows = useMemo(
    () =>
      accessibleVenues.map((venue) => {
        const metrics = computeAnalyticsForVenues([venue], rangeFactor, undefined, venueRefunds);
        const avgOcc =
          metrics.courtStats.length > 0
            ? Math.round(
                metrics.courtStats.reduce((sum, c) => sum + c.occupancyPct, 0) /
                  metrics.courtStats.length
              )
            : 0;
        return { venue, metrics, avgOcc };
      }),
    [accessibleVenues, rangeFactor, venueRefunds]
  );

  const topCourt = analytics.courtStats[0];
  const lowCourt = analytics.courtStats[analytics.courtStats.length - 1];

  const sortedByInquiry = useMemo(
    () => [...analytics.hourDemand].sort((a, b) => b.inquiries - a.inquiries),
    [analytics.hourDemand]
  );
  const peakInquiredHour = sortedByInquiry[0];
  const lowInquiredHour = sortedByInquiry[sortedByInquiry.length - 1];
  const maxInquiries = Math.max(1, ...analytics.hourDemand.map((h) => h.inquiries));

  const filteredAuditLog = useMemo(() => {
    const clientId = user?.clientId;
    return store.auditLog.filter((evt) => {
      if (clientId && evt.clientId && evt.clientId !== clientId) return false;
      if (auditKindFilter !== "all" && evt.kind !== auditKindFilter) return false;
      return true;
    });
  }, [auditKindFilter, store.auditLog, user?.clientId]);

  const isPro3D = activeVenue.complex.plan === "pro_3d";
  const effectiveConfigSurface = configSurface === "3d" && isPro3D ? "3d" : "2d";

  const exportCsv = () => {
    const header = "Codigo,Fecha,Hora,Cancha,Jugador,Metodo,TotalCOP,AbonadoCOP,SaldoCOP,Estado\n";
    const rows = scopedVenues.flatMap((v) =>
      v.reservations.map((r) =>
        [
          r.code,
          r.dateId,
          `${r.startHour}:00`,
          `"${v.complex.name} - ${r.courtName}"`,
          `"${r.playerName}"`,
          PAYMENT_METHOD_LABELS[r.paymentMethod],
          r.totalPrice,
          r.depositPaid,
          r.balanceDue,
          r.status,
        ].join(",")
      )
    );
    const blob = new Blob([header + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `canchaviva-reporte-${scope}-${rangeFactor}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
    void logExportAudit(scope === "all" ? "Todas las sedes" : activeVenue.complex.name);
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empName.trim() || !empEmail.trim()) return;
    const newUser: StaffUser = {
      id: `usr-${Date.now().toString().slice(-6)}`,
      name: empName.trim(),
      email: empEmail.trim().toLowerCase(),
      password: empPassword.trim() || "temporal123",
      role: "empleado",
      clientId: user?.clientId,
      venueIds: [empVenueId],
      active: true,
      mustChangePassword: true,
      shiftLabel: empShift.trim() || "Recepción de sede",
    };
    await upsertEmployee(newUser);
    setEmpName("");
    setEmpEmail("");
  };

  const updateSingleCourt = (courtId: string, patch: Partial<Court>) => {
    const nextCourts = activeVenue.courts.map((c) => (c.id === courtId ? { ...c, ...patch } : c));
    void updateAdminPolicies(activeVenue.complex.id, { courts: nextCourts });
  };

  const userClientId = user?.clientId;
  const clientEmployees = useMemo(
    () =>
      store.employees.filter(
        (e) => e.role !== "superadmin" && (!userClientId || e.clientId === userClientId)
      ),
    [store.employees, userClientId]
  );

  const navItems: PortalNavItem[] = [
    { id: "ingresos", label: "Resumen e Ingresos", icon: BarChart3 },
    { id: "demanda", label: "Canchas y Horas", icon: TrendingUp },
    {
      id: "cajas",
      label: "Cajas y Devoluciones",
      icon: Wallet,
      badge: pendingRefundsCount + pendingArqueoShifts.length,
    },
    { id: "auditoria", label: "Supervisión y Auditoría", icon: ClipboardList, badge: filteredAuditLog.length },
    { id: "config", label: "Canchas, Tarifas y Plan", icon: Settings2 },
    { id: "equipo", label: "Equipo", icon: Users, badge: clientEmployees.length },
  ];

  const drawerKey = ownerDrawerSelection
    ? ownerDrawerSelection.kind === "reservation"
      ? `owner-res-${ownerDrawerSelection.reservation.id}`
      : `owner-slot-${ownerDrawerSelection.court.id}-${ownerDrawerSelection.dateId}-${ownerDrawerSelection.hour}`
    : "none";

  return (
    <PortalShell
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as AdminTab)}
      title={
        activeTab === "ingresos"
          ? "Resumen e Informe de Ingresos"
          : activeTab === "demanda"
            ? "Uso de canchas y demanda horaria"
            : activeTab === "cajas"
              ? "Cajas, arqueos y devoluciones"
              : activeTab === "auditoria"
                ? "Supervisión en vivo y auditoría"
                : activeTab === "config"
                  ? `Configuración · ${activeVenue.complex.name}`
                  : "Equipo y accesos por sede"
      }
      subtitle={`Gerencia multi-sede · ${user?.name ?? ""} · ${accessibleVenues.length} complejos`}
      headerActions={
        <button
          type="button"
          onClick={exportCsv}
          className="h-8 px-3 rounded-lg bg-[#14181f] border border-white/10 hover:border-emerald-500/40 text-xs font-medium text-white inline-flex items-center gap-1.5 portal-press cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-emerald-400" />
          Exportar CSV (Ley 1581)
        </button>
      }
    >
      {isOwnerContingencyActive && activeShift && (
        <div className="mb-5 rounded-xl bg-amber-500/12 border border-amber-500/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs space-y-0.5">
            <span className="font-semibold text-amber-200 block">
              Turno de contingencia-dueño activo en {activeVenue.complex.name} (ADM-17)
            </span>
            <span className="text-amber-100/80 block">
              Motivo: {activeShift.contingencyReason} · Base: {formatCOP(activeShift.openingBase)} · Efectivo en turno:{" "}
              {formatCOP(activeShift.cashCollected)}. Todas tus acciones quedan marcadas en auditoría.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <input
              type="number"
              value={ownerCloseCash}
              onChange={(e) => setOwnerCloseCash(e.target.value)}
              placeholder="Efectivo contado"
              className="w-32 h-8 px-2.5 rounded bg-[#0b0d10] border border-white/15 text-xs font-mono-num text-white"
            />
            <button
              type="button"
              onClick={async () => {
                await closeShift(
                  activeShift.id,
                  Number(ownerCloseCash || activeShift.openingBase + activeShift.cashCollected),
                  false
                );
                setOwnerCloseCash("");
              }}
              className="h-8 px-3 rounded bg-rose-500 hover:bg-rose-400 text-white font-semibold text-xs cursor-pointer"
            >
              Cerrar turno y volver
            </button>
          </div>
        </div>
      )}

      {activeTab === "ingresos" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex rounded-lg bg-[#101318] border border-white/10 p-1">
              <button
                type="button"
                onClick={() => setScope("all")}
                className={`h-8 px-3 rounded-md text-xs font-medium cursor-pointer ${
                  scope === "all" ? "bg-emerald-500 text-[#07110d] font-semibold" : "text-[#a1a6b0] hover:text-white"
                }`}
              >
                Todas mis sedes ({accessibleVenues.length})
              </button>
              <button
                type="button"
                onClick={() => setScope("single")}
                className={`h-8 px-3 rounded-md text-xs font-medium cursor-pointer ${
                  scope === "single" ? "bg-emerald-500 text-[#07110d] font-semibold" : "text-[#a1a6b0] hover:text-white"
                }`}
              >
                Solo {activeVenue.complex.name}
              </button>
            </div>

            <div className="inline-flex rounded-lg bg-[#101318] border border-white/10 p-1">
              {([[1, "Hoy"], [7, "7 días"], [30, "30 días"]] as Array<[1 | 7 | 30, string]>).map(
                ([factor, label]) => (
                  <button
                    key={factor}
                    type="button"
                    onClick={() => setRangeFactor(factor)}
                    className={`h-8 px-3 rounded-md text-xs font-medium cursor-pointer ${
                      rangeFactor === factor ? "bg-white/12 text-white" : "text-[#a1a6b0] hover:text-white"
                    }`}
                  >
                    {label}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-[#101318] border border-white/10 p-5">
              <span className="text-xs text-[#a1a6b0] block">Ingresos recaudados</span>
              <span className="text-2xl font-bold font-mono-num text-emerald-400 mt-1.5 block">
                {formatCOP(analytics.collectedTotal)}
              </span>
              <span className="text-xs text-[#727883] mt-1 block">
                {analytics.activeBookingsCount} activas · {analytics.noShowCount} no-show retenidos
              </span>
            </div>

            <div className="rounded-xl bg-[#101318] border border-white/10 p-5">
              <span className="text-xs text-[#a1a6b0] block">Saldos por cobrar</span>
              <span className="text-2xl font-bold font-mono-num text-amber-300 mt-1.5 block">
                {formatCOP(analytics.pendingBalanceTotal)}
              </span>
              <span className="text-xs text-[#727883] mt-1 block">
                Devoluciones aprobadas: {formatCOP(analytics.refundsApprovedTotal)}
              </span>
            </div>

            <div className="rounded-xl bg-[#101318] border border-white/10 p-5">
              <span className="text-xs text-[#a1a6b0] block">Facturación proyectada</span>
              <span className="text-2xl font-bold font-mono-num text-white mt-1.5 block">
                {formatCOP(analytics.projectedTotal)}
              </span>
              <span className="text-xs text-[#727883] mt-1 block">
                Comisiones Wompi: {formatCOP(analytics.wompiFeesTotal)}
              </span>
            </div>

            <div className="rounded-xl bg-[#101318] border border-white/10 p-5">
              <span className="text-xs text-[#a1a6b0] block">Cancelaciones y saldos a favor</span>
              <span className="text-2xl font-bold font-mono-num text-rose-300 mt-1.5 block">
                {analytics.cancelledCount}
              </span>
              <span className="text-xs text-[#727883] mt-1 block">
                Crédito vigente: {formatCOP(analytics.cancelledCreditsTotal)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 rounded-xl bg-[#101318] border border-white/10 p-5">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-400" />
                  <h2 className="text-base font-semibold text-white">Rendimiento por sede</h2>
                </div>
                <span className="text-xs text-[#727883]">Plan 2D / 3D e ingresos</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/8 text-[#a1a6b0]">
                      <th className="py-2 pr-3 font-medium">Sede</th>
                      <th className="py-2 px-3 font-medium">Plan</th>
                      <th className="py-2 px-3 font-medium text-right">Reservas</th>
                      <th className="py-2 px-3 font-medium text-right">Ocupación</th>
                      <th className="py-2 pl-3 font-medium text-right">Recaudado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {perVenueRows.map(({ venue, metrics, avgOcc }) => (
                      <tr key={venue.complex.id} className="border-b border-white/6 last:border-b-0">
                        <td className="py-3 pr-3">
                          <span className="font-semibold text-white block">{venue.complex.name}</span>
                          <span className="text-[11px] text-[#727883]">{venue.complex.city}</span>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded border ${
                              venue.complex.plan === "pro_3d"
                                ? "bg-emerald-500/12 text-emerald-300 border-emerald-500/30"
                                : "bg-white/5 text-[#a1a6b0] border-white/10"
                            }`}
                          >
                            {venue.complex.plan === "pro_3d" ? "Pro 3D" : "Básico 2D"}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num text-white">
                          {metrics.activeBookingsCount}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num text-[#a1a6b0]">{avgOcc}%</td>
                        <td className="py-3 pl-3 text-right font-mono-num font-semibold text-emerald-400">
                          {formatCOP(metrics.collectedTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-4 rounded-xl bg-[#101318] border border-white/10 p-5">
              <h2 className="text-base font-semibold text-white mb-1">Ingresos por método</h2>
              <p className="text-xs text-[#a1a6b0] mb-4">Distribución del dinero recaudado.</p>
              <div className="space-y-3">
                {(Object.keys(analytics.paymentBreakdown) as PaymentMethod[]).map((method) => {
                  const amount = analytics.paymentBreakdown[method];
                  const pct =
                    analytics.collectedTotal > 0
                      ? Math.round((amount / analytics.collectedTotal) * 100)
                      : 0;
                  return (
                    <div key={method} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-white">{PAYMENT_METHOD_LABELS[method]}</span>
                        <span className="font-mono-num text-[#a1a6b0]">
                          {formatCOP(amount)} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#1b2029] overflow-hidden">
                        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "demanda" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg bg-[#101318] border border-white/10 p-1">
              <button
                type="button"
                onClick={() => setScope("all")}
                className={`h-8 px-3 rounded-md text-xs font-medium cursor-pointer ${
                  scope === "all" ? "bg-emerald-500 text-[#07110d] font-semibold" : "text-[#a1a6b0] hover:text-white"
                }`}
              >
                Todas las sedes
              </button>
              <button
                type="button"
                onClick={() => setScope("single")}
                className={`h-8 px-3 rounded-md text-xs font-medium cursor-pointer ${
                  scope === "single" ? "bg-emerald-500 text-[#07110d] font-semibold" : "text-[#a1a6b0] hover:text-white"
                }`}
              >
                {activeVenue.complex.name}
              </button>
            </div>
            <div className="inline-flex rounded-lg bg-[#101318] border border-white/10 p-1">
              {([1, 7, 30] as Array<1 | 7 | 30>).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setRangeFactor(f)}
                  className={`h-8 px-3 rounded-md text-xs font-medium cursor-pointer ${
                    rangeFactor === f ? "bg-white/12 text-white" : "text-[#a1a6b0] hover:text-white"
                  }`}
                >
                  {f === 1 ? "Hoy" : `${f} días`}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 rounded-xl bg-[#101318] border border-white/10 p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-white">Canchas más usadas vs menos usadas</h2>
                <p className="text-xs text-[#a1a6b0] mt-0.5">Techadas vs descubiertas.</p>
              </div>
              {topCourt && lowCourt && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3">
                    <span className="text-emerald-300 font-medium block">Más solicitada</span>
                    <span className="text-white font-semibold mt-0.5 block truncate">{topCourt.courtName}</span>
                    <span className="font-mono-num text-[#a1a6b0]">
                      {topCourt.hoursCount}h · {topCourt.occupancyPct}% uso
                    </span>
                  </div>
                  <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-3">
                    <span className="text-amber-300 font-medium block">Menor rotación</span>
                    <span className="text-white font-semibold mt-0.5 block truncate">{lowCourt.courtName}</span>
                    <span className="font-mono-num text-[#a1a6b0]">
                      {lowCourt.hoursCount}h · {lowCourt.occupancyPct}% uso
                    </span>
                  </div>
                </div>
              )}
              <div className="space-y-3 max-h-[380px] overflow-y-auto portal-scroll pr-1">
                {analytics.courtStats.map((court, idx) => (
                  <div key={`${court.courtId}-${idx}`} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <span className="font-medium text-white truncate block">{court.courtName}</span>
                        <span className="text-[11px] text-[#727883]">
                          {court.sportLabel} · {court.covered ? "Techada" : "Descubierta"}
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-mono-num font-semibold text-white block">
                          {court.hoursCount}h ({court.occupancyPct}%)
                        </span>
                        <span className="font-mono-num text-[11px] text-emerald-400">
                          {formatCOP(court.revenueTotal)}
                        </span>
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-[#1b2029] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${Math.max(4, court.occupancyPct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 rounded-xl bg-[#101318] border border-white/10 p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-white">Horas más preguntadas vs menos preguntadas</h2>
                <p className="text-xs text-[#a1a6b0] mt-0.5">Consultas sin PII desde :3000 vs reservas.</p>
              </div>
              {peakInquiredHour && lowInquiredHour && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3">
                    <span className="text-emerald-300 font-medium block">Hora más consultada</span>
                    <span className="text-white font-semibold mt-0.5 block">
                      {peakInquiredHour.shortLabel} ({peakInquiredHour.inquiries} cons.)
                    </span>
                    <span className="font-mono-num text-[#a1a6b0]">Conversión: {peakInquiredHour.conversionPct}%</span>
                  </div>
                  <div className="rounded-lg bg-white/5 border border-white/12 p-3">
                    <span className="text-[#a1a6b0] font-medium block">Menor demanda</span>
                    <span className="text-white font-semibold mt-0.5 block">
                      {lowInquiredHour.shortLabel} ({lowInquiredHour.inquiries} cons.)
                    </span>
                    <span className="font-mono-num text-[#727883]">Ideal para tarifa valle</span>
                  </div>
                </div>
              )}
              <div className="space-y-2 max-h-[380px] overflow-y-auto portal-scroll pr-1">
                {analytics.hourDemand.map((slot) => {
                  const pct = Math.round((slot.inquiries / maxInquiries) * 100);
                  return (
                    <div key={slot.hour} className="grid grid-cols-12 items-center gap-2 text-xs">
                      <span className="col-span-2 font-mono-num text-[#a1a6b0]">{slot.shortLabel}</span>
                      <div className="col-span-6 h-2.5 rounded-full bg-[#1b2029] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${slot.isPeak ? "bg-emerald-500" : "bg-sky-500/75"}`}
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                      <span className="col-span-4 text-right font-mono-num text-[11px] text-white">
                        {slot.inquiries} cons. / {slot.bookedHours}h
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "cajas" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Cola de devoluciones (ADM-14) */}
          <div className="lg:col-span-6 rounded-xl bg-[#101318] border border-white/10 p-5 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                Cola de devoluciones y excepciones (ADM-14)
              </h2>
              <p className="text-xs text-[#a1a6b0]">
                RN-05: si el motivo es incidencia de la sede (lluvia/falla), la devolución es obligatoria.
              </p>
            </div>
            <div className="space-y-3 max-h-[460px] overflow-y-auto portal-scroll pr-1">
              {venueRefunds.length === 0 ? (
                <p className="text-xs text-[#727883]">Sin solicitudes registradas.</p>
              ) : (
                venueRefunds.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-lg bg-[#14181f] border border-white/8 p-3.5 text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">
                        {req.reservationCode} · {req.playerName}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                          req.status === "pendiente"
                            ? "bg-amber-500/15 text-amber-300"
                            : req.status === "aprobada"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-rose-500/15 text-rose-300"
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>
                    <p className="text-[#a1a6b0]">
                      Monto: <strong className="text-white font-mono-num">{formatCOP(req.amount)}</strong> ({req.method}) · Motivo: {req.reason}
                    </p>
                    <span className="text-[11px] text-[#727883] block">
                      Solicitó: {req.requestedBy} ({req.requestedAt})
                    </span>

                    {req.status === "pendiente" && (
                      <div className="pt-2 border-t border-white/8 space-y-2">
                        {req.method === "wompi" && (
                          <input
                            type="text"
                            value={wompiRefs[req.id] ?? ""}
                            onChange={(e) =>
                              setWompiRefs((prev) => ({ ...prev, [req.id]: e.target.value }))
                            }
                            placeholder="Referencia reversión Wompi"
                            className="w-full h-8 px-2.5 rounded bg-[#0b0d10] border border-white/10 text-xs text-white font-code"
                          />
                        )}
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              void resolveRefund({
                                refundId: req.id,
                                decision: "aprobada",
                                wompiRefundRef: wompiRefs[req.id],
                              })
                            }
                            className="flex-1 h-8 rounded bg-emerald-500 hover:bg-emerald-400 text-[#07110d] font-semibold cursor-pointer inline-flex items-center justify-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Aprobar devolución
                          </button>
                          {!req.isVenueFault && (
                            <button
                              type="button"
                              onClick={() =>
                                void resolveRefund({
                                  refundId: req.id,
                                  decision: "rechazada",
                                })
                              }
                              className="h-8 px-3 rounded bg-rose-500/15 border border-rose-500/30 text-rose-200 cursor-pointer"
                            >
                              Rechazar
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Cierres de caja y diferencias (ADM-15 + RN-25) */}
          <div className="lg:col-span-6 rounded-xl bg-[#101318] border border-white/10 p-5 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                Control de cajas y arqueos (ADM-15)
              </h2>
              <p className="text-xs text-[#a1a6b0]">
                Alertas automáticas cuando la diferencia supera {formatCOP(activeVenue.complex.cashDiffThreshold)}.
              </p>
            </div>
            <div className="space-y-3 max-h-[460px] overflow-y-auto portal-scroll pr-1">
              {store.shifts.map((shift) => (
                <div
                  key={shift.id}
                  className={`rounded-lg p-3.5 text-xs border space-y-1.5 ${
                    shift.diffAlert
                      ? "bg-rose-500/10 border-rose-500/35"
                      : shift.status === "pendiente_arqueo"
                        ? "bg-amber-500/10 border-amber-500/35"
                        : "bg-[#14181f] border-white/8"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">
                      {shift.openedByName}
                      {shift.isContingencyOwner ? " (contingencia-dueño)" : ""}
                    </span>
                    <span className="font-mono-num text-[#727883]">{shift.status}</span>
                  </div>
                  <p className="text-[#a1a6b0]">
                    {store.venues[shift.venueId]?.complex.name ?? shift.venueId} · Base:{" "}
                    {formatCOP(shift.openingBase)} · Efectivo cobrado: {formatCOP(shift.cashCollected)}
                  </p>
                  {shift.status === "cerrado" && (
                    <p className="font-mono-num text-white">
                      Esperado: {formatCOP(shift.expectedCash ?? 0)} · Contado:{" "}
                      {formatCOP(shift.countedCash ?? 0)} · Dif:{" "}
                      <strong className={shift.diffAlert ? "text-rose-300" : "text-emerald-300"}>
                        {formatCOP(shift.cashDiff ?? 0)}
                      </strong>
                    </p>
                  )}
                  {shift.status === "pendiente_arqueo" && (
                    <div className="flex gap-2 pt-1.5">
                      <input
                        type="number"
                        value={adminArqueoCash[shift.id] ?? ""}
                        onChange={(e) =>
                          setAdminArqueoCash((p) => ({ ...p, [shift.id]: e.target.value }))
                        }
                        placeholder="Conteo físico (RN-25)"
                        className="flex-1 h-8 px-2.5 rounded bg-[#0b0d10] border border-white/15 text-xs font-mono-num text-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void closeShift(shift.id, Number(adminArqueoCash[shift.id] ?? 0), true)
                        }
                        className="h-8 px-3 rounded bg-amber-500 text-[#181004] font-semibold cursor-pointer"
                      >
                        Cerrar arqueo
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "auditoria" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-xl bg-[#101318] border border-white/10 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-white">
                  {isOwnerContingencyActive
                    ? `Modo contingencia-dueño activo · ${activeVenue.complex.name}`
                    : `Supervisión en vivo (Solo lectura · ADM-07) · ${activeVenue.complex.name}`}
                </h2>
                <p className="text-xs text-[#a1a6b0]">
                  {isOwnerContingencyActive
                    ? "Turno abierto bajo contingencia: tus cambios de mostrador quedan marcados en auditoría."
                    : "El Admin no reserva, cancela ni cobra en mostrador salvo en turno de contingencia (ADM-17)."}
                </p>
              </div>
              <div className="flex items-center gap-1 bg-[#14181f] border border-white/10 rounded-lg p-1">
                {DATES.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setSelectedDateId(d.id);
                      setInspectedReservation(null);
                    }}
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
            </div>

            {!activeShift && (
              <div className="rounded-lg bg-[#14181f] border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#a1a6b0]">
                  ¿El recepcionista no llegó? Puedes abrir un turno de contingencia auditado (ADM-17):
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={contingencyReason}
                    onChange={(e) => setContingencyReason(e.target.value)}
                    placeholder="Motivo obligatorio"
                    className="h-8 px-2.5 rounded bg-[#0b0d10] border border-white/10 text-xs text-white w-44"
                  />
                  <input
                    type="number"
                    value={contingencyBase}
                    onChange={(e) => setContingencyBase(e.target.value)}
                    className="h-8 px-2.5 rounded bg-[#0b0d10] border border-white/10 text-xs font-mono-num text-white w-24"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      void openShift(Number(contingencyBase) || 0, contingencyReason || "Contingencia")
                    }
                    className="h-8 px-3 rounded bg-amber-500 text-[#181004] font-semibold cursor-pointer"
                  >
                    Abrir contingencia
                  </button>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/8 text-left text-[#a1a6b0]">
                    <th className="py-2 pr-2 font-medium">Hora</th>
                    {activeVenue.courts.map((c) => (
                      <th key={c.id} className="py-2 px-2 font-medium text-white truncate">
                        {c.shortName}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {venueSlots.map((slot) => (
                    <tr key={slot.hour} className="border-b border-white/6">
                      <td className="py-1.5 pr-2 font-mono-num text-[#a1a6b0]">{slot.shortLabel}</td>
                      {activeVenue.courts.map((court) => {
                        const cell = getCourtStatus(court.id, selectedDateId, slot.hour);
                        const isSelected =
                          inspectedReservation && cell.reservation?.id === inspectedReservation.id;
                        return (
                          <td key={court.id} className="p-1">
                            {isOwnerContingencyActive ? (
                              <button
                                type="button"
                                onClick={() =>
                                  cell.reservation
                                    ? setOwnerDrawerSelection({
                                        kind: "reservation",
                                        reservation: cell.reservation,
                                      })
                                    : setOwnerDrawerSelection({
                                        kind: "slot",
                                        court,
                                        dateId: selectedDateId,
                                        hour: slot.hour,
                                      })
                                }
                                className={`w-full h-8 px-2 rounded text-[11px] truncate border cursor-pointer ${
                                  cell.status === "blocked"
                                    ? "bg-amber-500/15 border-amber-500/35 text-amber-200"
                                    : cell.reservation
                                      ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-100"
                                      : "bg-[#14181f] border-white/8 text-[#727883] hover:text-white"
                                }`}
                              >
                                {cell.status === "blocked"
                                  ? "Bloqueo"
                                  : cell.reservation
                                    ? cell.reservation.playerName.split(" ")[0]
                                    : "Libre"}
                              </button>
                            ) : cell.reservation ? (
                              <button
                                type="button"
                                onClick={() => setInspectedReservation(cell.reservation ?? null)}
                                className={`w-full h-8 px-2 rounded text-[11px] truncate border cursor-pointer ${
                                  isSelected
                                    ? "bg-emerald-500/25 border-emerald-400 text-white"
                                    : "bg-emerald-500/15 border-emerald-500/35 text-emerald-100 hover:bg-emerald-500/20"
                                }`}
                              >
                                {cell.reservation.playerName.split(" ")[0]}
                              </button>
                            ) : (
                              <div
                                className={`w-full h-8 px-2 rounded text-[11px] truncate border flex items-center justify-center ${
                                  cell.status === "blocked"
                                    ? "bg-amber-500/15 border-amber-500/35 text-amber-200"
                                    : "bg-[#14181f] border-white/8 text-[#727883]"
                                }`}
                              >
                                {cell.status === "blocked" ? "Bloqueo" : "Libre"}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {!isOwnerContingencyActive && inspectedReservation && (
              <div className="rounded-lg bg-[#14181f] border border-white/10 p-3.5 text-xs flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-code text-emerald-400">{inspectedReservation.code}</span>
                    <span className="font-semibold text-white">{inspectedReservation.playerName}</span>
                    <span className="font-mono-num text-[#727883]">{inspectedReservation.playerPhone}</span>
                  </div>
                  <p className="text-[#a1a6b0]">
                    {inspectedReservation.courtName} · {inspectedReservation.startHour}:00 (
                    {inspectedReservation.durationHours}h) ·{" "}
                    {PAYMENT_METHOD_LABELS[inspectedReservation.paymentMethod]}
                  </p>
                </div>
                <div className="text-right font-mono-num">
                  <span className="text-emerald-400 font-semibold block">
                    Abonado: {formatCOP(inspectedReservation.depositPaid)}
                  </span>
                  <span className="text-[#a1a6b0]">
                    Saldo: {formatCOP(inspectedReservation.balanceDue)}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-xl bg-[#101318] border border-white/10 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-emerald-400" />
                <h2 className="text-base font-semibold text-white">Auditoría inmutable (ADM-08)</h2>
              </div>
              <select
                value={auditKindFilter}
                onChange={(e) => setAuditKindFilter(e.target.value)}
                className="h-8 px-2 rounded bg-[#14181f] border border-white/10 text-[11px] text-white"
              >
                <option value="all">Todos</option>
                <option value="cancelacion">Cancelaciones</option>
                <option value="no_show">No-shows</option>
                <option value="cobro">Cobros</option>
                <option value="caja">Cajas</option>
                <option value="devolucion">Devoluciones</option>
                <option value="exportacion">Exportaciones</option>
                <option value="soporte">Soporte</option>
              </select>
            </div>
            <p className="text-xs text-[#a1a6b0]">
              Registro append-only de empleados, Admin y accesos de plataforma.
            </p>

            <div className="space-y-2.5 max-h-[520px] overflow-y-auto portal-scroll pr-1">
              {filteredAuditLog.map((evt) => (
                <div
                  key={evt.id}
                  className="rounded-lg bg-[#14181f] border border-white/8 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">
                      {evt.actorName}{" "}
                      <span className="text-[11px] font-normal text-[#727883]">({evt.actorRole})</span>
                      {evt.contingencyTag && (
                        <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300">
                          contingencia-dueño
                        </span>
                      )}
                    </span>
                    <span className="font-mono-num text-[#727883]">{evt.timeLabel}</span>
                  </div>
                  <p className="text-[#a1a6b0]">{evt.detail}</p>
                  <span className="text-[11px] text-emerald-400/80 block">
                    {store.venues[evt.venueId]?.complex.name ?? evt.venueId}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "config" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Plan solo lectura + solicitud de upgrade (ADM-09) */}
            <div className="lg:col-span-5 rounded-xl bg-[#101318] border border-white/10 p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Plan comercial de {activeVenue.complex.name} (ADM-09)
                </h2>
                <p className="text-xs text-[#a1a6b0] mt-0.5">
                  Solo el Superadmin de CanchaViva activa o cambia el plan tras pago SaaS.
                </p>
              </div>
              <div className="rounded-lg bg-[#14181f] border border-white/10 p-4 flex items-center justify-between gap-3">
                <div>
                  <span className="text-sm font-semibold text-white block">
                    {isPro3D ? "Plan Pro 3D activo" : "Plan Básico 2D"}
                  </span>
                  <span className="text-xs text-[#727883]">
                    Estado suscripción: {activeVenue.complex.subscriptionStatus} ·{" "}
                    {formatCOP(activeVenue.complex.monthlyFeeCOP)}/mes
                  </span>
                </div>
                {!isPro3D && (
                  <button
                    type="button"
                    disabled={activeVenue.complex.upgradeRequested}
                    onClick={() => void requestPlanUpgrade(activeVenue.complex.id)}
                    className="h-9 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-[#07110d] font-semibold text-xs cursor-pointer"
                  >
                    {activeVenue.complex.upgradeRequested
                      ? "Solicitud enviada"
                      : "Solicitar Pro 3D"}
                  </button>
                )}
              </div>
            </div>

            {/* Políticas completas de dinero y operación (ADM-11) */}
            <div className="lg:col-span-7 rounded-xl bg-[#101318] border border-white/10 p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Políticas de dinero, cancelación y horario (ADM-11 / ADM-12)
                </h2>
                <p className="text-xs text-[#a1a6b0] mt-0.5">
                  Aplica a reservas nuevas; cada cambio queda auditado.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block text-[#a1a6b0] mb-1">% Abono</label>
                  <select
                    value={activeVenue.complex.depositPercent}
                    onChange={(e) =>
                      void updateAdminPolicies(activeVenue.complex.id, {
                        depositPercent: Number(e.target.value),
                      })
                    }
                    className="w-full h-9 px-2 rounded bg-[#14181f] border border-white/10 text-white"
                  >
                    {[20, 30, 50, 100].map((p) => (
                      <option key={p} value={p}>
                        {p}%
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[#a1a6b0] mb-1">Comisión Wompi</label>
                  <select
                    value={activeVenue.complex.wompiPayer}
                    onChange={(e) =>
                      void updateAdminPolicies(activeVenue.complex.id, {
                        wompiPayer: e.target.value as WompiFeePayer,
                      })
                    }
                    className="w-full h-9 px-2 rounded bg-[#14181f] border border-white/10 text-white"
                  >
                    <option value="complex">Asume sede</option>
                    <option value="player">Asume jugador</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[#a1a6b0] mb-1">Ventana cancel. (h)</label>
                  <input
                    type="number"
                    value={activeVenue.complex.cancelWindowHours}
                    onChange={(e) =>
                      void updateAdminPolicies(activeVenue.complex.id, {
                        cancelWindowHours: Math.max(1, Number(e.target.value) || 24),
                      })
                    }
                    className="w-full h-9 px-2 rounded bg-[#14181f] border border-white/10 font-mono-num text-white"
                  />
                </div>

                <div>
                  <label className="block text-[#a1a6b0] mb-1">Gracia No-show (m)</label>
                  <input
                    type="number"
                    value={activeVenue.complex.graceMinutesNoShow}
                    onChange={(e) =>
                      void updateAdminPolicies(activeVenue.complex.id, {
                        graceMinutesNoShow: Math.max(5, Number(e.target.value) || 15),
                      })
                    }
                    className="w-full h-9 px-2 rounded bg-[#14181f] border border-white/10 font-mono-num text-white"
                  />
                </div>

                <div>
                  <label className="block text-[#a1a6b0] mb-1">Vigencia saldo (días)</label>
                  <input
                    type="number"
                    value={activeVenue.complex.creditValidityDays}
                    onChange={(e) =>
                      void updateAdminPolicies(activeVenue.complex.id, {
                        creditValidityDays: Math.max(7, Number(e.target.value) || 30),
                      })
                    }
                    className="w-full h-9 px-2 rounded bg-[#14181f] border border-white/10 font-mono-num text-white"
                  />
                </div>

                <div>
                  <label className="block text-[#a1a6b0] mb-1">Alerta caja (COP)</label>
                  <input
                    type="number"
                    step={5000}
                    value={activeVenue.complex.cashDiffThreshold}
                    onChange={(e) =>
                      void updateAdminPolicies(activeVenue.complex.id, {
                        cashDiffThreshold: Math.max(0, Number(e.target.value) || 10000),
                      })
                    }
                    className="w-full h-9 px-2 rounded bg-[#14181f] border border-white/10 font-mono-num text-white"
                  />
                </div>

                <div>
                  <label className="block text-[#a1a6b0] mb-1">Apertura (h)</label>
                  <input
                    type="number"
                    min={5}
                    max={12}
                    value={activeVenue.complex.openHour}
                    onChange={(e) =>
                      void updateAdminPolicies(activeVenue.complex.id, {
                        openHour: Math.max(5, Math.min(12, Number(e.target.value) || 6)),
                      })
                    }
                    className="w-full h-9 px-2 rounded bg-[#14181f] border border-white/10 font-mono-num text-white"
                  />
                </div>

                <div>
                  <label className="block text-[#a1a6b0] mb-1">Cierre (h)</label>
                  <input
                    type="number"
                    min={18}
                    max={23}
                    value={activeVenue.complex.closeHour}
                    onChange={(e) =>
                      void updateAdminPolicies(activeVenue.complex.id, {
                        closeHour: Math.max(18, Math.min(23, Number(e.target.value) || 23)),
                      })
                    }
                    className="w-full h-9 px-2 rounded bg-[#14181f] border border-white/10 font-mono-num text-white"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Mantenimiento programado (ADM-13) */}
          <div className="rounded-xl bg-[#101318] border border-white/10 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-amber-300" />
              <h2 className="text-base font-semibold text-white">
                Programar mantenimiento de cancha (ADM-13 / RN-20)
              </h2>
            </div>
            <p className="text-xs text-[#a1a6b0]">
              Si la cancha tiene reservas futuras en el rango, no se inactiva automáticamente: pasa a cola del Empleado para resolverlas.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
              <select
                value={maintCourtId}
                onChange={(e) => setMaintCourtId(e.target.value)}
                className="h-9 px-2.5 rounded-lg bg-[#14181f] border border-white/10 text-white"
              >
                {activeVenue.courts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.shortName}
                  </option>
                ))}
              </select>
              <select
                value={maintStart}
                onChange={(e) => setMaintStart(e.target.value)}
                className="h-9 px-2.5 rounded-lg bg-[#14181f] border border-white/10 text-white"
              >
                {DATES.map((d) => (
                  <option key={d.id} value={d.id}>
                    Desde: {d.label}
                  </option>
                ))}
              </select>
              <select
                value={maintEnd}
                onChange={(e) => setMaintEnd(e.target.value)}
                className="h-9 px-2.5 rounded-lg bg-[#14181f] border border-white/10 text-white"
              >
                {DATES.map((d) => (
                  <option key={d.id} value={d.id}>
                    Hasta: {d.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={maintReason}
                onChange={(e) => setMaintReason(e.target.value)}
                className="h-9 px-3 rounded-lg bg-[#14181f] border border-white/10 text-white"
              />
              <button
                type="button"
                onClick={() =>
                  void scheduleMaintenance({
                    courtId: maintCourtId || activeVenue.courts[0]?.id || "",
                    startDateId: maintStart,
                    endDateId: maintEnd,
                    reason: maintReason,
                  })
                }
                className="h-9 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#181004] font-semibold cursor-pointer"
              >
                Programar
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-[#101318] border border-white/10 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Vista previa de canchas ({isPro3D ? "Plan Pro 3D activo" : "Plan Básico 2D"})
                </h2>
              </div>
              <div className="inline-flex rounded-lg bg-[#14181f] border border-white/10 p-1">
                <button
                  type="button"
                  onClick={() => setConfigSurface("2d")}
                  className={`h-8 px-3 rounded-md text-xs font-medium cursor-pointer ${
                    effectiveConfigSurface === "2d" ? "bg-emerald-500/20 text-emerald-300" : "text-[#a1a6b0]"
                  }`}
                >
                  Plano 2D
                </button>
                <button
                  type="button"
                  disabled={!isPro3D}
                  onClick={() => isPro3D && setConfigSurface("3d")}
                  className={`h-8 px-3 rounded-md text-xs font-medium inline-flex items-center gap-1.5 ${
                    !isPro3D
                      ? "text-[#727883] cursor-not-allowed"
                      : effectiveConfigSurface === "3d"
                        ? "bg-emerald-500/20 text-emerald-300 cursor-pointer"
                        : "text-[#a1a6b0] cursor-pointer"
                  }`}
                >
                  {isPro3D ? <Sparkles className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  Estadio 3D
                </button>
              </div>
            </div>

            {effectiveConfigSurface === "3d" && isPro3D ? (
              <StadiumPreview3DDynamic venue={activeVenue} dateId={selectedDateId} hour={mapHour} />
            ) : (
              <CourtGridMap2D venue={activeVenue} dateId={selectedDateId} hour={mapHour} />
            )}

            <div className="flex items-center gap-1.5 overflow-x-auto">
              {venueSlots.map((slot) => (
                <button
                  key={slot.hour}
                  type="button"
                  onClick={() => setMapHour(slot.hour)}
                  className={`h-7 px-2 rounded text-[11px] font-mono-num shrink-0 border cursor-pointer ${
                    mapHour === slot.hour
                      ? "bg-emerald-500 text-[#07110d] border-emerald-500 font-semibold"
                      : "bg-[#14181f] border-white/8 text-[#a1a6b0]"
                  }`}
                >
                  {slot.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-[#101318] border border-white/10 p-5">
            <h2 className="text-base font-semibold text-white mb-4">Tarifas y estado de canchas</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/8 text-[#a1a6b0]">
                    <th className="py-2 pr-3 font-medium">Cancha</th>
                    <th className="py-2 px-3 font-medium">Tarifa Valle</th>
                    <th className="py-2 px-3 font-medium">Tarifa Pico</th>
                    <th className="py-2 px-3 font-medium">Cobertura</th>
                    <th className="py-2 pl-3 font-medium text-right">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {activeVenue.courts.map((court) => {
                    const hasActiveRes = activeVenue.reservations.some(
                      (r) => r.courtId === court.id && r.status !== "cancelada" && r.status !== "no_show"
                    );
                    return (
                      <tr key={court.id} className="border-b border-white/6 last:border-b-0">
                        <td className="py-3 pr-3">
                          <span className="font-semibold text-white block">{court.name}</span>
                          <span className="text-[11px] text-[#727883]">{court.dimensionsLabel}</span>
                        </td>
                        <td className="py-3 px-3">
                          <input
                            type="number"
                            step={5000}
                            value={court.valleyPrice}
                            onChange={(e) =>
                              updateSingleCourt(court.id, { valleyPrice: Number(e.target.value) || 0 })
                            }
                            className="w-28 h-8 px-2.5 rounded bg-[#14181f] border border-white/10 font-mono-num text-white"
                          />
                        </td>
                        <td className="py-3 px-3">
                          <input
                            type="number"
                            step={5000}
                            value={court.peakPrice}
                            onChange={(e) =>
                              updateSingleCourt(court.id, { peakPrice: Number(e.target.value) || 0 })
                            }
                            className="w-28 h-8 px-2.5 rounded bg-[#14181f] border border-white/10 font-mono-num text-white"
                          />
                        </td>
                        <td className="py-3 px-3">
                          <button
                            type="button"
                            onClick={() => updateSingleCourt(court.id, { covered: !court.covered })}
                            className="h-8 px-2.5 rounded bg-[#14181f] border border-white/10 text-white cursor-pointer"
                          >
                            {court.covered ? "Techada" : "Descubierta"}
                          </button>
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <button
                            type="button"
                            disabled={court.active && hasActiveRes}
                            title={
                              court.active && hasActiveRes
                                ? "Tiene reservas activas: usa Mantenimiento programado (ADM-13)"
                                : undefined
                            }
                            onClick={() => updateSingleCourt(court.id, { active: !court.active })}
                            className={`h-8 px-3 rounded font-medium border cursor-pointer disabled:opacity-50 ${
                              court.active
                                ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300"
                                : "bg-rose-500/15 border-rose-500/35 text-rose-200"
                            }`}
                          >
                            {court.active ? "Activa" : "En mantenimiento"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === "equipo" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-xl bg-[#101318] border border-white/10 p-5 space-y-4">
            <h2 className="text-base font-semibold text-white">Cuentas de empleados (1 sede por empleado)</h2>
            <div className="space-y-2.5">
              {clientEmployees.map((emp) => {
                const isSelf = emp.id === user?.id;
                const venueLabel =
                  emp.role === "admin"
                    ? "Todas sus sedes"
                    : emp.venueIds.map((id) => store.venues[id]?.complex.name ?? id).join(", ");

                return (
                  <div
                    key={emp.id}
                    className="rounded-lg bg-[#14181f] border border-white/8 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-white">{emp.name}</span>
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded ${
                            emp.role === "admin"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-white/8 text-[#a1a6b0]"
                          }`}
                        >
                          {emp.role === "admin" ? "Administrador" : "Empleado"}
                        </span>
                        {emp.mustChangePassword && (
                          <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">
                            Clave temporal
                          </span>
                        )}
                        {!emp.active && (
                          <span className="text-[11px] px-2 py-0.5 rounded bg-rose-500/15 text-rose-300">
                            Suspendido
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#a1a6b0] font-code mt-0.5">{emp.email}</p>
                      <p className="text-xs text-[#727883] mt-0.5">
                        {venueLabel} · {emp.shiftLabel}
                      </p>
                    </div>

                    {!isSelf && emp.role !== "admin" && (
                      <button
                        type="button"
                        onClick={() => void toggleEmployeeActive(emp.id)}
                        className={`h-8 px-3 rounded-lg text-xs font-medium border cursor-pointer shrink-0 ${
                          emp.active
                            ? "bg-rose-500/10 border-rose-500/30 text-rose-200 hover:bg-rose-500/20"
                            : "bg-emerald-500/15 border-emerald-500/35 text-emerald-300"
                        }`}
                      >
                        {emp.active ? "Suspender acceso" : "Reactivar"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl bg-[#101318] border border-white/10 p-5">
            <div className="flex items-center gap-2 mb-3">
              <UserPlus className="w-4 h-4 text-emerald-400" />
              <h2 className="text-base font-semibold text-white">Crear acceso de empleado (ADM-16)</h2>
            </div>
            <p className="text-xs text-[#a1a6b0] mb-4">
              Se crea con clave temporal (cambio obligatorio al ingresar) y una única sede asignada.
            </p>

            <form onSubmit={(e) => void handleCreateEmployee(e)} className="space-y-3.5">
              <div>
                <label className="block text-xs text-[#a1a6b0] mb-1">Nombre completo</label>
                <input
                  type="text"
                  required
                  value={empName}
                  onChange={(e) => setEmpName(e.target.value)}
                  placeholder="Ej. Valentina Ríos"
                  className="w-full h-10 px-3 rounded-lg bg-[#14181f] border border-white/10 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-[#a1a6b0] mb-1">Correo de acceso</label>
                <input
                  type="email"
                  required
                  value={empEmail}
                  onChange={(e) => setEmpEmail(e.target.value)}
                  placeholder="valentina@canchaviva.co"
                  className="w-full h-10 px-3 rounded-lg bg-[#14181f] border border-white/10 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#a1a6b0] mb-1">Clave temporal</label>
                  <input
                    type="text"
                    value={empPassword}
                    onChange={(e) => setEmpPassword(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#14181f] border border-white/10 text-sm text-white font-code"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#a1a6b0] mb-1">Sede única asignada</label>
                  <select
                    value={empVenueId}
                    onChange={(e) => setEmpVenueId(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-lg bg-[#14181f] border border-white/10 text-xs text-white"
                  >
                    {accessibleVenues.map((v) => (
                      <option key={v.complex.id} value={v.complex.id} className="bg-[#101318]">
                        {v.complex.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#a1a6b0] mb-1">Turno / cargo</label>
                <input
                  type="text"
                  value={empShift}
                  onChange={(e) => setEmpShift(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#14181f] border border-white/10 text-sm text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full h-10 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#07110d] font-semibold text-sm portal-press cursor-pointer"
              >
                Registrar empleado
              </button>
            </form>
          </div>
        </div>
      )}

      {isOwnerContingencyActive && (
        <BookingActionDrawer
          key={drawerKey}
          selection={ownerDrawerSelection}
          onClose={() => setOwnerDrawerSelection(null)}
        />
      )}
    </PortalShell>
  );
}
