"use client";

import React, { useMemo, useState } from "react";
import { useStadium } from "@/context/stadium-store";
import { AdminReportsPanel } from "@/components/stadium/AdminReportsPanel";
import { PaymentMethod, TIME_SLOTS } from "@/data/mock-complex";
import { formatCOP, formatDateShort } from "@/lib/utils";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BarChart3,
  Bot,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Coffee,
  History,
  Lock,
  MessageSquare,
  Move,
  Plus,
  RotateCw,
  Search,
  ShieldAlert,
  Trash2,
  TrendingUp,
  Undo2,
  Wallet,
  Wrench,
  X,
} from "lucide-react";

export type AdminTab = "reportes" | "agenda" | "caja" | "layout" | "fase2";
export type StaffRoleMode = "employee" | "admin";

const CANCEL_REASONS = [
  "Lluvia o mal clima",
  "Falla técnica / iluminación",
  "Solicitud anticipada del cliente",
  "Inasistencia (No-show)",
] as const;

const BLOCK_REASONS = [
  "Lluvia / cancha mojada",
  "Falla de iluminación o malla",
  "Mantenimiento preventivo",
  "Torneo o evento privado",
] as const;

export function AdminWorkspace({
  roleMode = "admin",
  initialTab = "reportes",
  onTabChange,
  onToggleEditor,
  editorActive = false,
  embedded = false,
}: {
  roleMode?: StaffRoleMode;
  initialTab?: AdminTab;
  onTabChange?: (tab: AdminTab) => void;
  onToggleEditor?: () => void;
  editorActive?: boolean;
  embedded?: boolean;
}) {
  const {
    complex,
    courts,
    reservations,
    selectedDate,
    todayDateId,
    selectedHour,
    selectedCourtId,
    setSelectedCourtId,
    aiRescueTrigger,
    staffEvents,
    recordHourInquiry,
    setWompiPayer,
    setDepositPercent,
    getCourtStatus,
    getCourtPriceForHour,
    isRangeAvailable,
    createManualReservation,
    collectReservationBalance,
    cancelReservation,
    rescheduleReservation,
    toggleBlock,
    moveCourtLayout,
    setCourtPosition,
    resetVenueLayout,
    simulateAiRescue,
    dismissAiRescue,
  } = useStadium();

  const isEmployeeOnly = roleMode === "employee";
  const resolvedInitialTab: AdminTab =
    isEmployeeOnly && (initialTab === "reportes" || initialTab === "layout" || initialTab === "fase2")
      ? "agenda"
      : initialTab;

  const [tab, setTab] = useState<AdminTab>(resolvedInitialTab);
  const activeTab: AdminTab =
    isEmployeeOnly && (tab === "reportes" || tab === "layout" || tab === "fase2")
      ? "agenda"
      : tab;

  const handleSelectTab = (next: AdminTab) => {
    setTab(next);
    onTabChange?.(next);
  };

  // Estado de operación y contingencias (Empleado & Admin)
  const [blockReason, setBlockReason] = useState<string>(BLOCK_REASONS[0]);
  const [resSearch, setResSearch] = useState<string>("");
  const [resFilter, setResFilter] = useState<"activas" | "todas" | "canceladas">("activas");
  const [showAllDates, setShowAllDates] = useState<boolean>(false);

  // Cancelación detallada inline
  const [cancellingResId, setCancellingResId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState<string>(CANCEL_REASONS[0]);
  const [cancelKeepCredit, setCancelKeepCredit] = useState<boolean>(true);

  // Reprogramación inline
  const [reschedulingResId, setReschedulingResId] = useState<string | null>(null);
  const [reschedCourtId, setReschedCourtId] = useState<string>(courts[0]?.id ?? "");
  const [reschedHour, setReschedHour] = useState<number>(20);
  const [reschedFeedback, setReschedFeedback] = useState<string | null>(null);

  // Método de cobro de saldo pendiente
  const [collectMethod, setCollectMethod] = useState<PaymentMethod>("efectivo");

  // Reserva manual en recepción
  const [manualName, setManualName] = useState("");
  const [manualPhone, setManualPhone] = useState("3142009911");
  const [manualMethod, setManualMethod] = useState<PaymentMethod>("efectivo");
  const [manualDeposit, setManualDeposit] = useState<string>("50000");
  const [manualFeedback, setManualFeedback] = useState<string | null>(null);

  const [botMessages, setBotMessages] = useState<
    { from: "user" | "bot"; text: string; time: string }[]
  >([
    {
      from: "bot",
      text: `¡Hola! Soy el Asistente IA de ${complex.name}. Pregúntame por canchas libres hoy o pide link directo de reserva.`,
      time: "7:02 p. m.",
    },
  ]);

  const activeCourt = courts.find((c) => c.id === selectedCourtId) ?? courts[0];
  const scopedReservations = showAllDates
    ? reservations
    : reservations.filter((r) => r.dateId === selectedDate);
  const activeDayRes = scopedReservations.filter((r) => r.status !== "cancelada");

  const filteredReservations = useMemo(() => {
    const q = resSearch.trim().toLowerCase();
    return scopedReservations.filter((r) => {
      if (resFilter === "activas" && r.status === "cancelada") return false;
      if (resFilter === "canceladas" && r.status !== "cancelada") return false;
      if (!q) return true;
      return (
        r.code.toLowerCase().includes(q) ||
        r.playerName.toLowerCase().includes(q) ||
        r.playerPhone.includes(q) ||
        r.courtName.toLowerCase().includes(q)
      );
    });
  }, [resFilter, resSearch, scopedReservations]);

  // Cierre de caja Fase 1: EXCLUSIVO reservas (RF-016)
  const totalsByMethod = activeDayRes.reduce<Record<PaymentMethod, number>>(
    (acc, r) => {
      acc[r.paymentMethod] += r.depositPaid;
      return acc;
    },
    { wompi: 0, efectivo: 0, transferencia: 0, datafono: 0 }
  );
  const totalCollected = Object.values(totalsByMethod).reduce((a, b) => a + b, 0);
  const totalPendingBalance = activeDayRes.reduce((acc, r) => acc + r.balanceDue, 0);

  const slotBlocked =
    getCourtStatus(activeCourt.id, selectedDate, selectedHour).status === "mantenimiento";

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createManualReservation({
      courtId: activeCourt.id,
      dateId: selectedDate,
      startHour: selectedHour,
      durationHours: 1,
      playerName: manualName || "Cliente presencial",
      playerPhone: manualPhone,
      paymentMethod: manualMethod,
      customDeposit: Number(manualDeposit) || 0,
    });
    if (!res.ok) {
      setManualFeedback(res.error ?? "No se pudo crear.");
    } else {
      setManualFeedback(`Reserva ${res.reservation?.code} bloqueada en mapa 2D y 3D.`);
      setManualName("");
    }
  };

  const handleConfirmReschedule = (resId: string) => {
    const ok = rescheduleReservation(resId, reschedCourtId, reschedHour);
    if (!ok) {
      setReschedFeedback("Ese horario o cancha está ocupado/bloqueado.");
      return;
    }
    setReschedFeedback(null);
    setReschedulingResId(null);
  };

  const askAiBot = (questionType: "free_now" | "padel" | "promo") => {
    recordHourInquiry(selectedHour);
    const freeCourtsNow = courts.filter(
      (c) => getCourtStatus(c.id, selectedDate, selectedHour).status === "disponible"
    );
    const slotLabel =
      TIME_SLOTS.find((t) => t.hour === selectedHour)?.label ?? `${selectedHour}:00`;

    if (questionType === "free_now") {
      const list = freeCourtsNow
        .map((c) => `• ${c.shortName}: ${formatCOP(getCourtPriceForHour(c, selectedHour))}`)
        .join("\n");
      setBotMessages((prev) => [
        ...prev,
        { from: "user", text: `¿Qué canchas tienen libre a las ${slotLabel}?`, time: "Ahora" },
        {
          from: "bot",
          text:
            freeCourtsNow.length > 0
              ? `A las ${slotLabel} tenemos ${freeCourtsNow.length} canchas libres:\n${list}\nTe reservo con el ${complex.depositPercent}% por Nequi/PSE en 1 clic.`
              : `A las ${slotLabel} estamos llenos. ¿Te muestro opciones a las 10:00 p. m.?`,
          time: "Ahora",
        },
      ]);
    } else if (questionType === "padel") {
      const padel = courts.find((c) => c.sport === "padel");
      const st = padel ? getCourtStatus(padel.id, selectedDate, selectedHour).status : "ocupada";
      setBotMessages((prev) => [
        ...prev,
        { from: "user", text: "¿La pista de pádel es techada?", time: "Ahora" },
        {
          from: "bot",
          text: `Sí, Pádel cuenta con vidrio templado panorámico. Para las ${slotLabel} está ${st.toUpperCase()} (${formatCOP(padel ? getCourtPriceForHour(padel, selectedHour) : 115000)}).`,
          time: "Ahora",
        },
      ]);
    } else {
      setBotMessages((prev) => [
        ...prev,
        { from: "user", text: "Somos 12 jugadores, ¿tienen promo hoy?", time: "Ahora" },
        {
          from: "bot",
          text: `A las 4:00 p. m. (hora valle) activamos tarifa desde ${formatCOP(activeCourt.valleyPrice)}. ¿Bloqueo tu cupo?`,
          time: "Ahora",
        },
      ]);
    }
  };

  const tabsToRender = isEmployeeOnly
    ? ([
        { id: "agenda", label: "Incidencias y Agenda", icon: ClipboardList },
        { id: "caja", label: "Caja del turno", icon: Wallet },
      ] as const)
    : ([
        { id: "reportes", label: "Reportes", icon: BarChart3 },
        { id: "agenda", label: "Agenda", icon: ClipboardList },
        { id: "caja", label: "Caja", icon: Wallet },
        { id: "layout", label: "Ubicación", icon: Move },
        { id: "fase2", label: "WhatsApp", icon: MessageSquare },
      ] as const);

  return (
    <div
      className={
        embedded
          ? "flex flex-col gap-3"
          : "flex flex-col gap-3 rounded-2xl border border-white/[0.09] bg-[#14171c] p-4 shadow-[0_16px_40px_rgba(0,0,0,0.4)]"
      }
    >
      {/* Encabezado de rol + pestañas internas */}
      <div className="flex flex-col gap-2 border-b border-white/[0.08] pb-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              isEmployeeOnly
                ? "bg-sky-500/15 text-sky-200 border border-sky-400/25"
                : "bg-emerald-500/15 text-emerald-200 border border-emerald-400/25"
            }`}
          >
            {isEmployeeOnly
              ? "Panel Empleado · Cancelaciones y Turno"
              : "Panel Administrador · Reportes y Control"}
          </span>

          {!isEmployeeOnly && onToggleEditor && (
            <button
              type="button"
              onClick={onToggleEditor}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium stadium-press ${
                editorActive
                  ? "bg-white text-zinc-950"
                  : "bg-white/[0.06] text-[#d4d4d8] hover:bg-white/[0.12]"
              }`}
            >
              <Wrench className="size-3.5" />
              {editorActive ? "Cerrar editor" : "Editar mapa"}
            </button>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Secciones de gestión"
          className="inline-flex flex-wrap gap-0.5 rounded-xl bg-black/35 p-0.5 border border-white/[0.06]"
        >
          {tabsToRender.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-[10px] px-2.5 py-1.5 text-xs font-medium stadium-press ${
                  active
                    ? "bg-[#2a2e36] text-white shadow-sm"
                    : "text-[#a1a6b0] hover:text-white"
                }`}
              >
                <Icon className="size-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Lista de espera automática cuando se cancela una reserva */}
      {aiRescueTrigger && (
        <div className="rounded-xl border border-white/[0.1] bg-white/[0.04] p-3 text-xs flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 font-semibold text-white">
              <MessageSquare className="size-4 shrink-0 text-emerald-400" />
              Lista de espera · Cupo liberado
            </div>
            <button
              type="button"
              onClick={dismissAiRescue}
              className="text-[11px] text-lime-200/70 hover:text-white"
            >
              Cerrar
            </button>
          </div>
          {aiRescueTrigger.rescued ? (
            <p className="text-emerald-200">
              ¡Listo! El Bot IA contactó por WhatsApp a{" "}
              <strong>Mateo Silva · FC Chapinero</strong> y recuperó la franja en el mapa.
            </p>
          ) : (
            <>
              <p className="text-emerald-100/80">
                Se liberó{" "}
                <strong>
                  {aiRescueTrigger.cancelledReservation.courtName} ({aiRescueTrigger.cancelledReservation.startHour}:00)
                </strong>
                . En el <strong>Plan Pro IA</strong> el bot escribiría al instante a 3 capitanes afines para recuperar{" "}
                <span className="font-mono-num text-lime-300">
                  {formatCOP(aiRescueTrigger.cancelledReservation.totalPrice)}
                </span>
                .
              </p>
              <button
                type="button"
                onClick={simulateAiRescue}
                className="self-start rounded-lg bg-lime-400 px-3 py-1.5 font-bold text-slate-950 hover:bg-lime-300 stadium-press"
              >
                Simular rescate IA en vivo
              </button>
            </>
          )}
        </div>
      )}

      {activeTab === "reportes" && !isEmployeeOnly && <AdminReportsPanel />}

      {activeTab === "agenda" && (
        <div className="flex flex-col gap-3">
          {/* Bloqueo rápido por contingencia (lluvia, daño eléctrico, torneo) */}
          <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-[#070C09] p-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-semibold text-white">
                  Contingencia en pista · {activeCourt.shortName} ({selectedHour}:00)
                </div>
                <div className="text-[11px] text-emerald-200/65">
                  Bloquea o habilita la hora en tiempo real en 2D y 3D
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  toggleBlock(activeCourt.id, selectedDate, selectedHour, blockReason)
                }
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold stadium-press ${
                  slotBlocked
                    ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-200"
                    : "border-amber-400/40 bg-amber-500/15 text-amber-200"
                }`}
              >
                <ShieldAlert className="size-3.5" />
                {slotBlocked ? "Quitar bloqueo" : "Bloquear hora"}
              </button>
            </div>
            {!slotBlocked && (
              <select
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                aria-label="Motivo del bloqueo"
                className="rounded-lg border border-white/15 bg-[#0C140F] px-2.5 py-1.5 text-xs text-white"
              >
                {BLOCK_REASONS.map((r) => (
                  <option key={r} value={r}>
                    Motivo: {r}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Buscador y filtros de reservaciones */}
          <div className="rounded-xl border border-white/10 bg-[#070C09] p-3 flex flex-col gap-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-white">
                Gestión de reservas ({filteredReservations.length})
              </span>
              <button
                type="button"
                onClick={() => setShowAllDates((v) => !v)}
                className={`rounded-md px-2 py-1 text-[10px] font-medium border stadium-press ${
                  showAllDates
                    ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                    : "border-white/10 bg-white/[0.04] text-[#a1a6b0]"
                }`}
              >
                {showAllDates ? "Viendo todas las fechas" : `Fecha: ${formatDateShort(selectedDate, todayDateId)}`}
              </button>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#727883]" />
              <input
                type="text"
                value={resSearch}
                onChange={(e) => setResSearch(e.target.value)}
                placeholder="Buscar por código (MC-4102), cliente, celular o cancha..."
                aria-label="Buscar reserva"
                className="w-full rounded-lg border border-white/15 bg-[#0C140F] pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-[#727883]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-lg bg-black/40 p-0.5 border border-white/[0.06]">
                {(
                  [
                    { id: "activas", label: "Activas" },
                    { id: "todas", label: "Todas" },
                    { id: "canceladas", label: "Canceladas" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setResFilter(f.id)}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium stadium-press ${
                      resFilter === f.id
                        ? "bg-[#2a2e36] text-white"
                        : "text-[#a1a6b0] hover:text-white"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <select
                value={collectMethod}
                onChange={(e) => setCollectMethod(e.target.value as PaymentMethod)}
                aria-label="Método para cobrar saldo en sede"
                className="rounded-lg border border-white/15 bg-[#0C140F] px-2 py-1 text-[11px] text-white"
              >
                <option value="efectivo">Cobrar: Efectivo</option>
                <option value="transferencia">Cobrar: Transferencia</option>
                <option value="datafono">Cobrar: Datáfono</option>
              </select>
            </div>

            {/* Listado operativo de reservas */}
            <div className="flex flex-col gap-2 max-h-72 sheet-scroll stadium-scroller pr-1 pt-1">
              {filteredReservations.length === 0 ? (
                <div className="rounded-lg border border-dashed border-white/10 p-3 text-center text-[#8e929c]">
                  No hay reservas que coincidan con el filtro actual.
                </div>
              ) : (
                filteredReservations.map((r) => {
                  const isCancelling = cancellingResId === r.id;
                  const isRescheduling = reschedulingResId === r.id;
                  return (
                    <div
                      key={r.id}
                      className="rounded-xl border border-white/10 bg-[#0B120E] p-2.5 flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white truncate">
                          <span className="font-code text-emerald-300">{r.code}</span> · {r.courtName} ({r.startHour}:00)
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            r.status === "cancelada"
                              ? "bg-rose-500/15 text-rose-200"
                              : r.balanceDue === 0
                                ? "bg-emerald-500/20 text-emerald-300"
                                : "bg-amber-500/20 text-amber-200"
                          }`}
                        >
                          {r.status === "cancelada"
                            ? "Cancelada"
                            : r.balanceDue === 0
                              ? "Pagada 100%"
                              : `Saldo ${formatCOP(r.balanceDue)}`}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-emerald-200/75">
                        <span className="truncate">
                          {r.playerName} · {r.playerPhone}
                        </span>
                        <span className="font-mono-num uppercase text-[10px] shrink-0">
                          {formatDateShort(r.dateId, todayDateId)} · {r.paymentMethod}
                        </span>
                      </div>

                      {r.status === "cancelada" && r.cancelledReason && (
                        <div className="rounded-lg bg-rose-500/10 px-2 py-1 text-[10px] text-rose-200">
                          Motivo: {r.cancelledReason}
                          {r.reprogrammableCredit
                            ? ` · Crédito a favor: ${formatCOP(r.reprogrammableCredit)}`
                            : ""}
                        </div>
                      )}

                      {r.status !== "cancelada" && !isCancelling && !isRescheduling && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {r.balanceDue > 0 && (
                            <button
                              type="button"
                              onClick={() => collectReservationBalance(r.id, collectMethod)}
                              className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 px-2 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/30 stadium-press"
                            >
                              <CheckCircle2 className="size-3" />
                              Cobrar saldo
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setCancellingResId(null);
                              setReschedulingResId(r.id);
                              setReschedCourtId(r.courtId);
                              setReschedHour(r.startHour === 22 ? 21 : r.startHour + 1);
                              setReschedFeedback(null);
                            }}
                            className="inline-flex items-center gap-1 rounded-md bg-sky-500/15 px-2 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25 stadium-press"
                          >
                            <CalendarClock className="size-3" />
                            Reprogramar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setReschedulingResId(null);
                              setCancellingResId(r.id);
                              setCancelReason(CANCEL_REASONS[0]);
                              setCancelKeepCredit(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-md bg-rose-500/15 px-2 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/25 stadium-press"
                          >
                            <Trash2 className="size-3" />
                            Cancelar
                          </button>
                        </div>
                      )}

                      {/* Sub-formulario inline de Cancelación con motivo */}
                      {isCancelling && (
                        <div className="mt-1 rounded-lg border border-rose-400/30 bg-rose-950/25 p-2.5 flex flex-col gap-2">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-rose-200">
                              Cancelar reserva {r.code}
                            </span>
                            <button
                              type="button"
                              onClick={() => setCancellingResId(null)}
                              aria-label="Cerrar cancelación"
                              className="text-rose-200/70 hover:text-white"
                            >
                              <X className="size-3.5" />
                            </button>
                          </div>
                          <select
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            aria-label="Motivo de cancelación"
                            className="rounded-lg border border-white/15 bg-[#0C140F] px-2 py-1.5 text-[11px] text-white"
                          >
                            {CANCEL_REASONS.map((reason) => (
                              <option key={reason} value={reason}>
                                {reason}
                              </option>
                            ))}
                          </select>
                          <label className="flex items-center gap-2 text-[11px] text-rose-100/90 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={cancelKeepCredit}
                              onChange={(e) => setCancelKeepCredit(e.target.checked)}
                              className="accent-emerald-400"
                            />
                            Dejar abono ({formatCOP(r.depositPaid)}) como saldo reprogramable
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              cancelReservation(r.id, cancelReason, cancelKeepCredit);
                              setCancellingResId(null);
                            }}
                            className="rounded-lg bg-rose-500 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-rose-400 stadium-press"
                          >
                            Confirmar cancelación y liberar cancha
                          </button>
                        </div>
                      )}

                      {/* Sub-formulario inline de Reprogramación */}
                      {isRescheduling && (
                        <div className="mt-1 rounded-lg border border-sky-400/30 bg-sky-950/25 p-2.5 flex flex-col gap-2">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-sky-200">
                              Reprogramar {r.code}
                            </span>
                            <button
                              type="button"
                              onClick={() => setReschedulingResId(null)}
                              aria-label="Cerrar reprogramación"
                              className="text-sky-200/70 hover:text-white"
                            >
                              <X className="size-3.5" />
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <select
                              value={reschedCourtId}
                              onChange={(e) => {
                                setReschedCourtId(e.target.value);
                                setReschedFeedback(null);
                              }}
                              aria-label="Nueva cancha"
                              className="rounded-lg border border-white/15 bg-[#0C140F] px-2 py-1.5 text-[11px] text-white"
                            >
                              {courts.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.shortName}
                                </option>
                              ))}
                            </select>
                            <select
                              value={reschedHour}
                              onChange={(e) => {
                                setReschedHour(Number(e.target.value));
                                setReschedFeedback(null);
                              }}
                              aria-label="Nueva hora"
                              className="rounded-lg border border-white/15 bg-[#0C140F] px-2 py-1.5 text-[11px] text-white"
                            >
                              {TIME_SLOTS.map((s) => {
                                const targetCourt = courts.find((c) => c.id === reschedCourtId);
                                const free = targetCourt
                                  ? isRangeAvailable(targetCourt, r.dateId, s.hour, 1)
                                  : true;
                                return (
                                  <option key={s.hour} value={s.hour}>
                                    {s.shortLabel} {free ? "" : "(Ocupado)"}
                                  </option>
                                );
                              })}
                            </select>
                          </div>
                          {reschedFeedback && (
                            <p className="text-[10px] text-amber-300">{reschedFeedback}</p>
                          )}
                          <button
                            type="button"
                            onClick={() => handleConfirmReschedule(r.id)}
                            className="rounded-lg bg-sky-400 px-2.5 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-sky-300 stadium-press"
                          >
                            Aplicar cambio de horario/cancha
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Reserva manual en recepción */}
          <form
            onSubmit={handleManualSubmit}
            className="rounded-xl border border-white/10 bg-[#070C09] p-3 flex flex-col gap-2"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
              <Plus className="size-3.5" />
              Reserva manual en recepción ({activeCourt.shortName} · {selectedHour}:00)
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                placeholder="Nombre cliente presencial"
                className="rounded-lg border border-white/15 bg-[#0C140F] px-2.5 py-1.5 text-xs text-white"
              />
              <input
                type="tel"
                value={manualPhone}
                onChange={(e) => setManualPhone(e.target.value)}
                placeholder="WhatsApp"
                className="rounded-lg border border-white/15 bg-[#0C140F] px-2.5 py-1.5 text-xs font-mono-num text-white"
              />
              <select
                value={manualMethod}
                onChange={(e) => setManualMethod(e.target.value as PaymentMethod)}
                className="rounded-lg border border-white/15 bg-[#0C140F] px-2.5 py-1.5 text-xs text-white"
              >
                <option value="efectivo">Efectivo</option>
                <option value="transferencia">Transferencia directa</option>
                <option value="datafono">Datáfono</option>
              </select>
              <input
                type="number"
                value={manualDeposit}
                onChange={(e) => setManualDeposit(e.target.value)}
                placeholder="Abono COP"
                className="rounded-lg border border-white/15 bg-[#0C140F] px-2.5 py-1.5 text-xs font-mono-num text-white"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 stadium-press"
            >
              Guardar en agenda (sincroniza 2D y 3D)
            </button>
            {manualFeedback && (
              <p className="text-[11px] text-emerald-300">{manualFeedback}</p>
            )}
          </form>

          {/* Bitácora de incidencias y movimientos del turno */}
          {staffEvents.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-[#070C09] p-3 flex flex-col gap-1.5 text-xs">
              <div className="inline-flex items-center gap-1.5 font-semibold text-white">
                <History className="size-3.5 text-sky-400" />
                Bitácora del turno ({staffEvents.length})
              </div>
              <div className="flex flex-col gap-1 max-h-28 overflow-y-auto stadium-scroller">
                {staffEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-start justify-between gap-2 text-[11px] text-[#c5c9d3]"
                  >
                    <span className="truncate">{ev.detail}</span>
                    <span className="font-mono-num text-[10px] text-[#727883] shrink-0">
                      {ev.timeLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === "caja" && (
        <div className="flex flex-col gap-3 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-950/30 p-3">
              <div className="text-emerald-200/75">
                Ingresos reservas ({formatDateShort(selectedDate, todayDateId)})
              </div>
              <div className="mt-1 font-mono-num text-xl font-bold text-lime-300">
                {formatCOP(totalCollected)}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#070C09] p-3">
              <div className="text-emerald-200/75">Saldos pendientes en sede</div>
              <div className="mt-1 font-mono-num text-xl font-bold text-amber-200">
                {formatCOP(totalPendingBalance)}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#070C09] p-3 flex flex-col gap-1.5">
            <div className="font-semibold text-white mb-1">
              Desglose por método de pago (solo reservas · RF-016)
            </div>
            {(
              [
                { k: "wompi", label: "Wompi Online (Nequi / PSE / Tarjeta)" },
                { k: "efectivo", label: "Efectivo en sede" },
                { k: "transferencia", label: "Transferencia directa" },
                { k: "datafono", label: "Datáfono" },
              ] as const
            ).map((item) => (
              <div key={item.k} className="flex justify-between">
                <span className="text-emerald-200/75">{item.label}</span>
                <strong className="font-mono-num text-white">
                  {formatCOP(totalsByMethod[item.k])}
                </strong>
              </div>
            ))}
          </div>

          {!isEmployeeOnly && (
            <div className="rounded-xl border border-white/10 bg-[#070C09] p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">
                  Política pasarela Wompi (RF-024)
                </span>
                <select
                  value={complex.depositPercent}
                  onChange={(e) => setDepositPercent(Number(e.target.value))}
                  className="rounded-lg border border-white/15 bg-[#0C140F] px-2 py-1 text-xs text-white"
                  aria-label="Porcentaje de seña"
                >
                  <option value={20}>Seña 20%</option>
                  <option value={30}>Seña 30%</option>
                  <option value={50}>Seña 50%</option>
                  <option value={100}>Pago 100%</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setWompiPayer("complex")}
                  className={`rounded-lg border px-2.5 py-2 text-left stadium-press ${
                    complex.wompiPayer === "complex"
                      ? "border-emerald-400 bg-emerald-500/20 text-white"
                      : "border-white/10 bg-white/[0.02] text-emerald-100/70"
                  }`}
                >
                  <div className="font-semibold">Asume el complejo</div>
                  <div className="text-[10px] opacity-75">Estilo AlquilaTuCancha</div>
                </button>
                <button
                  type="button"
                  onClick={() => setWompiPayer("player")}
                  className={`rounded-lg border px-2.5 py-2 text-left stadium-press ${
                    complex.wompiPayer === "player"
                      ? "border-amber-400 bg-amber-500/15 text-white"
                      : "border-white/10 bg-white/[0.02] text-emerald-100/70"
                  }`}
                >
                  <div className="font-semibold">Cargo al jugador</div>
                  <div className="text-[10px] opacity-75">Estilo EasyCancha / Playtomic</div>
                </button>
              </div>
            </div>
          )}

          {/* Módulo futuro bloqueado explícitamente (RF-025) */}
          <div className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-amber-400/30 bg-amber-500/5 px-3 py-2.5 text-amber-200/80">
            <div className="flex items-center gap-2">
              <Coffee className="size-4 shrink-0" />
              <div>
                <div className="font-semibold">Ventas bebidas, snacks y cafetería</div>
                <div className="text-[10px] opacity-80">
                  Separado de Fase 1 (RF-025 · Próxima fase POS local)
                </div>
              </div>
            </div>
            <Lock className="size-4 shrink-0" />
          </div>
        </div>
      )}

      {activeTab === "layout" && !isEmployeeOnly && (
        <div className="flex flex-col gap-3 text-xs">
          <div className="rounded-xl border border-white/[0.08] bg-black/25 px-3 py-2.5 text-[#a1a6b0]">
            Arrastra cualquier cancha directamente en el mapa 2D o en el estadio 3D, o ajusta su posición exacta desde aquí.
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-medium text-[#a1a6b0]">
              Seleccionar cancha ({courts.length})
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {courts.map((c) => {
                const isSelected = c.id === activeCourt.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCourtId(c.id)}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors stadium-press ${
                      isSelected
                        ? "border-white/25 bg-white text-zinc-950 font-semibold"
                        : "border-white/[0.08] bg-white/[0.03] text-[#d4d4d8] hover:bg-white/[0.07]"
                    }`}
                  >
                    <span className="truncate">{c.shortName}</span>
                    <span
                      className={`font-mono-num text-[10px] shrink-0 ${
                        isSelected ? "text-zinc-600" : "text-[#8e929c]"
                      }`}
                    >
                      {c.x},{c.y}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-black/25 p-3 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-semibold text-white">{activeCourt.name}</div>
                <div className="text-[11px] text-[#8e929c]">
                  {activeCourt.dimensionsLabel} · {activeCourt.w}×{activeCourt.h} px
                </div>
              </div>
              <span className="rounded-md bg-white/[0.07] px-2 py-0.5 font-mono-num text-[11px] text-[#e4e4e7]">
                X {activeCourt.x} · Y {activeCourt.y}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveCourtLayout(activeCourt.id, -16, 0)}
                  aria-label="Mover cancha a la izquierda"
                  className="rounded-lg border border-white/[0.1] bg-white/[0.05] p-2 text-white hover:bg-white/[0.12] stadium-press"
                >
                  <ArrowLeft className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveCourtLayout(activeCourt.id, 0, -16)}
                  aria-label="Mover cancha arriba"
                  className="rounded-lg border border-white/[0.1] bg-white/[0.05] p-2 text-white hover:bg-white/[0.12] stadium-press"
                >
                  <ArrowUp className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveCourtLayout(activeCourt.id, 0, 16)}
                  aria-label="Mover cancha abajo"
                  className="rounded-lg border border-white/[0.1] bg-white/[0.05] p-2 text-white hover:bg-white/[0.12] stadium-press"
                >
                  <ArrowDown className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveCourtLayout(activeCourt.id, 16, 0)}
                  aria-label="Mover cancha a la derecha"
                  className="rounded-lg border border-white/[0.1] bg-white/[0.05] p-2 text-white hover:bg-white/[0.12] stadium-press"
                >
                  <ArrowRight className="size-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => moveCourtLayout(activeCourt.id, 0, 0, true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.06] px-2.5 py-2 font-medium text-white hover:bg-white/[0.12] stadium-press"
              >
                <RotateCw className="size-3.5" />
                Rotar 90°
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 pt-1">
              <label className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px] text-[#a1a6b0]">
                  <span>Posición horizontal (X)</span>
                  <span className="font-mono-num text-white">{activeCourt.x} px</span>
                </div>
                <input
                  type="range"
                  min={24}
                  max={Math.max(24, 956 - activeCourt.w)}
                  step={4}
                  value={activeCourt.x}
                  onChange={(e) =>
                    setCourtPosition(activeCourt.id, Number(e.target.value), activeCourt.y)
                  }
                  className="w-full accent-emerald-400 cursor-pointer"
                />
              </label>
              <label className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px] text-[#a1a6b0]">
                  <span>Posición vertical (Y)</span>
                  <span className="font-mono-num text-white">{activeCourt.y} px</span>
                </div>
                <input
                  type="range"
                  min={18}
                  max={Math.max(18, 604 - activeCourt.h)}
                  step={4}
                  value={activeCourt.y}
                  onChange={(e) =>
                    setCourtPosition(activeCourt.id, activeCourt.x, Number(e.target.value))
                  }
                  className="w-full accent-emerald-400 cursor-pointer"
                />
              </label>
            </div>
          </div>

          <button
            type="button"
            onClick={resetVenueLayout}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 font-medium text-[#d4d4d8] hover:bg-white/[0.09] hover:text-white stadium-press"
          >
            <Undo2 className="size-3.5" />
            Restablecer ubicación original de {complex.name}
          </button>
        </div>
      )}

      {activeTab === "fase2" && !isEmployeeOnly && (
        <div className="flex flex-col gap-3 text-xs">
          <div className="rounded-xl border border-white/[0.09] bg-black/25 p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                <Bot className="size-4 text-emerald-400" />
                Atención automática WhatsApp
              </span>
              <span className="rounded-md bg-white/[0.08] px-2 py-0.5 text-[10px] font-medium text-[#a1a6b0]">
                En línea
              </span>
            </div>

            <div className="flex flex-col gap-1.5 max-h-44 sheet-scroll stadium-scroller rounded-lg border border-white/10 bg-[#060A08] p-2.5">
              {botMessages.map((m, idx) => (
                <div
                  key={idx}
                  className={`max-w-[88%] rounded-xl px-3 py-2 whitespace-pre-line ${
                    m.from === "user"
                      ? "self-end bg-emerald-600/30 text-emerald-50 border border-emerald-400/25"
                      : "self-start bg-[#101C15] text-emerald-100 border border-white/10"
                  }`}
                >
                  {m.text}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => askAiBot("free_now")}
                className="rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1.5 font-medium text-emerald-200 hover:bg-emerald-500/25 stadium-press"
              >
                Preguntar disponibilidad actual
              </button>
              <button
                type="button"
                onClick={() => askAiBot("padel")}
                className="rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1.5 font-medium text-emerald-200 hover:bg-emerald-500/25 stadium-press"
              >
                ¿Pádel es techada?
              </button>
              <button
                type="button"
                onClick={() => askAiBot("promo")}
                className="rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1.5 font-medium text-emerald-200 hover:bg-emerald-500/25 stadium-press"
              >
                Ver promo horas valle
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#070C09] p-3 flex items-start gap-2.5">
            <TrendingUp className="size-4 text-lime-300 mt-0.5 shrink-0" />
            <div>
              <div className="font-semibold text-white">
                Radar de Horas Valle (Copiloto IA · Fase 2)
              </div>
              <p className="text-emerald-200/75 mt-0.5">
                Detección sugerida: <strong>Martes 4:00 p. m. – 5:00 p. m.</strong> tiene 25% de ocupación promedio. Sugerencia automática: lanzar tarifa relámpago{" "}
                <span className="font-mono-num text-lime-300">-20%</span> a 18 capitanes frecuentes.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
