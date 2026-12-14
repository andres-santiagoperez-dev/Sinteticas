"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Lock,
  MessageCircle,
  PlusCircle,
  RotateCcw,
  Unlock,
  UserX,
  X,
} from "lucide-react";
import { Court, PaymentMethod, PitchSectorId, Reservation } from "@/data/seed";
import { useGestionStore } from "@/context/gestion-store";
import {
  BLOCK_REASONS,
  CANCELLATION_REASONS,
  PAYMENT_METHOD_LABELS,
  getCourtPriceForHour,
  getTimeSlotsForComplex,
  isVenueFaultReason,
} from "@/lib/domain";
import { formatCOP, hoursUntilSlot, isValidColombianPhone } from "@/lib/utils";

export type DrawerSelection =
  | { kind: "reservation"; reservation: Reservation }
  | { kind: "slot"; court: Court; dateId: string; hour: number }
  | null;

interface BookingActionDrawerProps {
  selection: DrawerSelection;
  onClose: () => void;
}

export function BookingActionDrawer({ selection, onClose }: BookingActionDrawerProps) {
  const {
    activeVenue,
    activeShift,
    createManualBooking,
    cancelBooking,
    markNoShow,
    markPlayerNotified,
    rescheduleBooking,
    collectBalance,
    toggleCheckIn,
    toggleCourtBlock,
    requestRefund,
    isRangeAvailable,
  } = useGestionStore();

  const [subMode, setSubMode] = useState<"details" | "cancel" | "reschedule" | "refund">("details");
  const [collectMethod, setCollectMethod] = useState<PaymentMethod>("efectivo");
  const [collectRef, setCollectRef] = useState("");
  const [cancelReason, setCancelReason] = useState(CANCELLATION_REASONS[0]);

  const [reschedCourtId, setReschedCourtId] = useState<string>("");
  const [reschedHour, setReschedHour] = useState<number>(18);

  const [refundMethod, setRefundMethod] = useState<"efectivo" | "wompi" | "saldo">("efectivo");
  const [refundReason, setRefundReason] = useState("Incidencia en la sede / lluvia");

  const [slotTab, setSlotTab] = useState<"booking" | "block">("booking");
  const [playerName, setPlayerName] = useState("");
  const [playerPhone, setPlayerPhone] = useState("3");
  const [durationHours, setDurationHours] = useState(1);
  const [manualMethod, setManualMethod] = useState<PaymentMethod>("efectivo");
  const [manualRef, setManualRef] = useState("");
  const [paidFull, setPaidFull] = useState(false);
  const [consentChecked, setConsentChecked] = useState(true);
  const [modularOptionId, setModularOptionId] = useState<string>("");
  const [blockReason, setBlockReason] = useState(BLOCK_REASONS[0]);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!selection) return null;

  const venueSlots = getTimeSlotsForComplex(activeVenue.complex);

  if (selection.kind === "reservation") {
    const liveRes =
      activeVenue.reservations.find((r) => r.id === selection.reservation.id) ??
      selection.reservation;

    const currentCourtId = reschedCourtId || liveRes.courtId;
    const isClosed = liveRes.status === "cancelada" || liveRes.status === "no_show";

    // Política RN-04 / RN-05 para explicar al Empleado el efecto automático
    const selectedIsVenueFault = isVenueFaultReason(cancelReason);
    const hoursLeft = hoursUntilSlot(liveRes.dateId, liveRes.startHour);
    const autoGeneratesCredit =
      selectedIsVenueFault || hoursLeft >= activeVenue.complex.cancelWindowHours;

    const waCancelMsg = encodeURIComponent(
      `Hola ${liveRes.playerName}, te escribimos de ${activeVenue.complex.name}. Tu reserva ${liveRes.code} (${liveRes.courtName}, ${liveRes.dateId} a las ${liveRes.startHour}:00) fue cancelada por: ${
        liveRes.cancelledReason ?? "Incidencia operativa"
      }. Puedes reprogramar sin costo o solicitar la devolución de tu abono (${formatCOP(
        liveRes.depositPaid
      )}).`
    );

    const needsCollectRef = collectMethod === "transferencia" || collectMethod === "datafono";

    return (
      <div className="fixed inset-0 z-50 flex justify-end">
        <div className="fixed inset-0 bg-black/70" onClick={onClose} />
        <aside className="relative z-10 w-full max-w-md bg-[#101318] border-l border-white/12 h-full flex flex-col">
          <div className="px-5 py-4 border-b border-white/8 flex items-center justify-between gap-3">
            <div>
              <span className="font-code text-xs text-emerald-400 block">{liveRes.code}</span>
              <h2 className="font-display text-lg font-bold text-white">{liveRes.playerName}</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar panel"
              className="h-8 w-8 rounded-lg bg-[#14181f] border border-white/10 flex items-center justify-center text-[#a1a6b0] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4 portal-scroll">
            {!activeShift && (
              <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-200">
                Turno de caja cerrado: solo puedes consultar datos hasta abrir caja (EMP-03).
              </div>
            )}

            <div className="rounded-xl bg-[#14181f] border border-white/8 p-4 space-y-2 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-[#a1a6b0]">Cancha</span>
                <span className="text-white font-medium text-right">{liveRes.courtName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#a1a6b0]">Fecha y hora</span>
                <span className="text-white font-mono-num">
                  {liveRes.dateId} · {liveRes.startHour}:00 ({liveRes.durationHours}h)
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#a1a6b0]">Teléfono</span>
                <span className="text-white font-mono-num">{liveRes.playerPhone}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#a1a6b0]">Método / Ref</span>
                <span className="text-white">
                  {PAYMENT_METHOD_LABELS[liveRes.paymentMethod]}
                  {liveRes.paymentReference ? ` (${liveRes.paymentReference})` : ""}
                </span>
              </div>
              <div className="pt-2 border-t border-white/8 flex justify-between gap-2">
                <span className="text-[#a1a6b0]">Total / Abonado</span>
                <span className="text-white font-mono-num font-semibold">
                  {formatCOP(liveRes.totalPrice)} / {formatCOP(liveRes.depositPaid)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#a1a6b0]">Saldo pendiente</span>
                <span
                  className={`font-mono-num font-bold ${
                    liveRes.balanceDue > 0 && !isClosed ? "text-amber-300" : "text-emerald-400"
                  }`}
                >
                  {isClosed ? formatCOP(0) : formatCOP(liveRes.balanceDue)}
                </span>
              </div>
            </div>

            {liveRes.status === "no_show" ? (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-4 text-xs text-amber-100 space-y-1.5">
                <span className="font-semibold text-amber-300 block">Marcada como No-show (EMP-12)</span>
                <p>
                  El abono de {formatCOP(liveRes.depositPaid)} quedó retenido según política ({activeVenue.complex.graceMinutesNoShow} min de gracia). Solo el Administrador puede condonarlo (ADM-14).
                </p>
              </div>
            ) : liveRes.status === "cancelada" ? (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-4 text-xs text-rose-200 space-y-2.5">
                <span className="font-semibold text-rose-300 block">Reserva cancelada</span>
                <p>Motivo: {liveRes.cancelledReason ?? "Incidencia operativa"}</p>
                {liveRes.cancelledBy && <p>Registrado por: {liveRes.cancelledBy}</p>}
                {(liveRes.reprogrammableCredit ?? 0) > 0 && (
                  <p className="text-emerald-300 font-medium">
                    Saldo a favor generado: {formatCOP(liveRes.reprogrammableCredit ?? 0)}
                  </p>
                )}
                <div className="pt-2 border-t border-rose-500/25 flex flex-col gap-2">
                  <a
                    href={`https://wa.me/57${liveRes.playerPhone}?text=${waCancelMsg}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => void markPlayerNotified(liveRes.id)}
                    className="h-9 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#07110d] font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    {liveRes.playerNotifiedAt
                      ? `Reenviar aviso WhatsApp (${liveRes.playerNotifiedAt})`
                      : "Avisar por WhatsApp (EMP-11)"}
                  </a>
                  {liveRes.depositPaid > 0 && subMode !== "refund" && (
                    <button
                      type="button"
                      onClick={() => setSubMode("refund")}
                      className="h-8 px-3 rounded-lg bg-[#14181f] border border-white/10 text-xs text-white cursor-pointer"
                    >
                      Solicitar devolución al Admin (EMP-16)
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                {subMode === "details" && (
                  <div className="space-y-3">
                    <button
                      type="button"
                      disabled={busy || !activeShift}
                      onClick={async () => {
                        setBusy(true);
                        await toggleCheckIn(liveRes.id);
                        setBusy(false);
                      }}
                      className={`w-full h-10 rounded-lg border text-sm font-medium flex items-center justify-center gap-2 portal-press cursor-pointer disabled:opacity-50 ${
                        liveRes.checkedIn
                          ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                          : "bg-[#14181f] border-white/12 text-white hover:border-emerald-500/45"
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {liveRes.checkedIn ? "En juego (Check-in listo)" : "Marcar Check-in / Llegada"}
                    </button>

                    {liveRes.balanceDue > 0 && (
                      <div className="rounded-xl bg-[#14181f] border border-amber-500/25 p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-amber-200">
                            Cobrar saldo en recepción (EMP-08)
                          </span>
                          <span className="text-sm font-mono-num font-bold text-white">
                            {formatCOP(liveRes.balanceDue)}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {(["efectivo", "transferencia", "datafono", "wompi"] as PaymentMethod[]).map(
                            (m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() => {
                                  setCollectMethod(m);
                                  setFeedbackError(null);
                                }}
                                className={`h-8 px-2 rounded-md text-xs border cursor-pointer ${
                                  collectMethod === m
                                    ? "bg-emerald-500/15 border-emerald-500/45 text-emerald-300"
                                    : "bg-[#0d1015] border-white/8 text-[#a1a6b0]"
                                }`}
                              >
                                {PAYMENT_METHOD_LABELS[m]}
                              </button>
                            )
                          )}
                        </div>

                        {needsCollectRef && (
                          <div>
                            <label className="block text-[11px] text-[#a1a6b0] mb-1">
                              N.º comprobante / voucher obligatorio (RN-09)
                            </label>
                            <input
                              type="text"
                              value={collectRef}
                              onChange={(e) => setCollectRef(e.target.value)}
                              placeholder="Ej. NQ-884920 o Voucher #412"
                              className="w-full h-9 px-3 rounded-lg bg-[#0b0d10] border border-white/12 text-xs text-white font-code"
                            />
                          </div>
                        )}

                        {collectMethod === "wompi" && (
                          <div className="rounded-lg bg-[#0b0d10] border border-white/10 p-2.5 text-[11px] text-[#a1a6b0]">
                            RN-10: En mostrador Wompi genera QR/link y se confirma por webhook (no se marca pagado a mano).
                          </div>
                        )}

                        {feedbackError && (
                          <p className="text-xs text-rose-300">{feedbackError}</p>
                        )}

                        <button
                          type="button"
                          disabled={busy || !activeShift}
                          onClick={async () => {
                            if (needsCollectRef && !collectRef.trim()) {
                              setFeedbackError("Ingresa la referencia o número de voucher.");
                              return;
                            }
                            setFeedbackError(null);
                            setBusy(true);
                            await collectBalance(
                              liveRes.id,
                              collectMethod,
                              collectMethod === "wompi"
                                ? `WMP-WH-${Math.floor(1000 + Math.random() * 8999)}`
                                : collectRef.trim() || undefined
                            );
                            setBusy(false);
                          }}
                          className="w-full h-9 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-[#07110d] font-semibold text-xs flex items-center justify-center gap-2 portal-press cursor-pointer"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          {collectMethod === "wompi"
                            ? "Generar link/QR y simular webhook Wompi"
                            : "Registrar cobro en caja"}
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        disabled={!activeShift}
                        onClick={() => {
                          setReschedCourtId(liveRes.courtId);
                          setReschedHour(liveRes.startHour);
                          setFeedbackError(null);
                          setSubMode("reschedule");
                        }}
                        className="h-9 rounded-lg bg-[#14181f] border border-white/10 hover:border-white/25 disabled:opacity-50 text-xs font-medium text-white flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CalendarClock className="w-3.5 h-3.5 text-sky-300" />
                        Reprogramar
                      </button>

                      <button
                        type="button"
                        disabled={!activeShift}
                        onClick={() => {
                          setFeedbackError(null);
                          setSubMode("cancel");
                        }}
                        className="h-9 rounded-lg bg-rose-500/10 border border-rose-500/30 hover:bg-rose-500/20 disabled:opacity-50 text-xs font-medium text-rose-200 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                        Cancelar
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {!liveRes.checkedIn && (
                        <button
                          type="button"
                          disabled={busy || !activeShift}
                          onClick={async () => {
                            setBusy(true);
                            await markNoShow(liveRes.id);
                            setBusy(false);
                          }}
                          className="h-9 rounded-lg bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 disabled:opacity-50 text-xs font-medium text-amber-200 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <UserX className="w-3.5 h-3.5" />
                          Marcar No-show
                        </button>
                      )}
                      {liveRes.depositPaid > 0 && (
                        <button
                          type="button"
                          onClick={() => setSubMode("refund")}
                          className="h-9 rounded-lg bg-[#14181f] border border-white/10 hover:border-white/25 text-xs font-medium text-[#a1a6b0] hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Pedir devolución
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {subMode === "cancel" && (
                  <div className="rounded-xl bg-[#14181f] border border-rose-500/30 p-4 space-y-3">
                    <h3 className="text-sm font-semibold text-white">
                      Cancelar reserva (EMP-10)
                    </h3>
                    <div>
                      <label className="block text-xs text-[#a1a6b0] mb-1.5">
                        Motivo obligatorio (sin opción discrecional sobre dinero)
                      </label>
                      <select
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg bg-[#0b0d10] border border-white/12 text-xs text-white"
                      >
                        {CANCELLATION_REASONS.map((reason) => (
                          <option key={reason} value={reason} className="bg-[#101318]">
                            {reason}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="rounded-lg bg-[#0b0d10] border border-white/8 p-3 text-xs text-[#a1a6b0]">
                      <span className="font-semibold text-white block mb-0.5">
                        Regla aplicada automáticamente (RN-04 / RN-05):
                      </span>
                      {autoGeneratesCredit
                        ? `El abono (${formatCOP(liveRes.depositPaid)}) pasa automáticamente a Saldo a favor del jugador.`
                        : `Dentro de la ventana de ${activeVenue.complex.cancelWindowHours}h por solicitud del cliente: el abono queda retenido.`}
                    </div>

                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setSubMode("details")}
                        className="flex-1 h-9 rounded-lg bg-[#0b0d10] border border-white/10 text-xs text-[#a1a6b0] cursor-pointer"
                      >
                        Volver
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          await cancelBooking(liveRes.id, cancelReason);
                          setBusy(false);
                          setSubMode("details");
                        }}
                        className="flex-1 h-9 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-semibold text-xs cursor-pointer"
                      >
                        Confirmar cancelación
                      </button>
                    </div>
                  </div>
                )}

                {subMode === "reschedule" && (
                  <div className="rounded-xl bg-[#14181f] border border-sky-500/30 p-4 space-y-3">
                    <h3 className="text-sm font-semibold text-white">Mover reserva (EMP-13)</h3>
                    <div>
                      <label className="block text-xs text-[#a1a6b0] mb-1">Nueva cancha</label>
                      <select
                        value={currentCourtId}
                        onChange={(e) => setReschedCourtId(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg bg-[#0b0d10] border border-white/12 text-xs text-white"
                      >
                        {activeVenue.courts.map((c) => (
                          <option key={c.id} value={c.id} className="bg-[#101318]">
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-[#a1a6b0] mb-1">Nueva hora</label>
                      <select
                        value={reschedHour}
                        onChange={(e) => setReschedHour(Number(e.target.value))}
                        className="w-full h-10 px-3 rounded-lg bg-[#0b0d10] border border-white/12 text-xs text-white"
                      >
                        {venueSlots.map((slot) => (
                          <option key={slot.hour} value={slot.hour} className="bg-[#101318]">
                            {slot.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <p className="text-[11px] text-[#a1a6b0]">
                      RN-07: Si sube la tarifa se suma al saldo; si baja y ya estaba abonado en exceso, genera saldo a favor.
                    </p>
                    {feedbackError && (
                      <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg p-2.5">
                        {feedbackError}
                      </p>
                    )}
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setSubMode("details")}
                        className="flex-1 h-9 rounded-lg bg-[#0b0d10] border border-white/10 text-xs text-[#a1a6b0] cursor-pointer"
                      >
                        Volver
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          setFeedbackError(null);
                          const res = await rescheduleBooking({
                            reservationId: liveRes.id,
                            newCourtId: currentCourtId,
                            newHour: reschedHour,
                            keepModular: true,
                          });
                          setBusy(false);
                          if (!res.ok) setFeedbackError(res.error ?? "No se pudo mover la reserva.");
                          else setSubMode("details");
                        }}
                        className="flex-1 h-9 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#07111a] font-semibold text-xs cursor-pointer"
                      >
                        Guardar cambio
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {subMode === "refund" && (
              <div className="rounded-xl bg-[#14181f] border border-amber-500/30 p-4 space-y-3">
                <h3 className="text-sm font-semibold text-white">
                  Solicitar devolución al Admin (EMP-16)
                </h3>
                <p className="text-xs text-[#a1a6b0]">
                  Monto a devolver: <strong className="text-white">{formatCOP(liveRes.depositPaid)}</strong>. El Empleado solicita y el Administrador aprueba/ejecuta.
                </p>
                <div>
                  <label className="block text-xs text-[#a1a6b0] mb-1">Medio de devolución</label>
                  <select
                    value={refundMethod}
                    onChange={(e) => setRefundMethod(e.target.value as "efectivo" | "wompi" | "saldo")}
                    className="w-full h-9 px-3 rounded-lg bg-[#0b0d10] border border-white/12 text-xs text-white"
                  >
                    <option value="efectivo">Efectivo en caja (descuenta de turno al aprobar)</option>
                    <option value="wompi">Reembolso Wompi (Admin ingresa referencia)</option>
                    <option value="saldo">Convertir a Saldo a favor del celular</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#a1a6b0] mb-1">Motivo</label>
                  <input
                    type="text"
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#0b0d10] border border-white/12 text-xs text-white"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSubMode("details")}
                    className="flex-1 h-9 rounded-lg bg-[#0b0d10] border border-white/10 text-xs text-[#a1a6b0] cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      await requestRefund({
                        reservationId: liveRes.id,
                        method: refundMethod,
                        reason: refundReason,
                        isVenueFault: isVenueFaultReason(refundReason),
                      });
                      setBusy(false);
                      setSubMode("details");
                    }}
                    className="flex-1 h-9 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#181004] font-semibold text-xs cursor-pointer"
                  >
                    Enviar solicitud
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    );
  }

  // Modo slot vacío o bloqueado
  const { court, dateId, hour } = selection;
  const activeBlock = activeVenue.blocks.find(
    (b) => b.courtId === court.id && b.dateId === dateId && b.hour === hour
  );
  const selectedOpt =
    court.modularOptions?.find((o) => o.id === modularOptionId) ?? court.modularOptions?.[0];

  let estimatedTotal = 0;
  for (let h = hour; h < hour + durationHours; h += 1) {
    estimatedTotal += getCourtPriceForHour(court, h, selectedOpt?.id);
  }

  const slotAvailable = isRangeAvailable(
    court.id,
    dateId,
    hour,
    durationHours,
    selectedOpt?.sectors as PitchSectorId[] | undefined
  );
  const needsManualRef = manualMethod === "transferencia" || manualMethod === "datafono";

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/70" onClick={onClose} />
      <aside className="relative z-10 w-full max-w-md bg-[#101318] border-l border-white/12 h-full flex flex-col">
        <div className="px-5 py-4 border-b border-white/8 flex items-center justify-between gap-3">
          <div>
            <span className="text-xs text-[#a1a6b0] block">
              {dateId} · {hour}:00
            </span>
            <h2 className="font-display text-lg font-bold text-white">{court.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
            className="h-8 w-8 rounded-lg bg-[#14181f] border border-white/10 flex items-center justify-center text-[#a1a6b0] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setSlotTab("booking")}
            className={`flex-1 h-9 rounded-lg text-xs font-medium border cursor-pointer ${
              slotTab === "booking"
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                : "bg-[#14181f] border-white/8 text-[#a1a6b0]"
            }`}
          >
            Reserva presencial
          </button>
          <button
            type="button"
            onClick={() => setSlotTab("block")}
            className={`flex-1 h-9 rounded-lg text-xs font-medium border cursor-pointer ${
              slotTab === "block"
                ? "bg-amber-500/15 border-amber-500/40 text-amber-200"
                : "bg-[#14181f] border-white/8 text-[#a1a6b0]"
            }`}
          >
            {activeBlock ? "Desbloquear franja" : "Bloquear cancha"}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 portal-scroll">
          {slotTab === "booking" ? (
            <form
              className="space-y-4"
              onSubmit={async (e) => {
                e.preventDefault();
                setFeedbackError(null);
                if (!activeShift) {
                  setFeedbackError("Debes abrir caja antes de crear reservas manuales.");
                  return;
                }
                if (!playerName.trim()) {
                  setFeedbackError("Ingresa el nombre del jugador.");
                  return;
                }
                if (!isValidColombianPhone(playerPhone)) {
                  setFeedbackError("Celular colombiano obligatorio (10 dígitos iniciando en 3).");
                  return;
                }
                if (!consentChecked) {
                  setFeedbackError("Confirma autorización de datos Ley 1581.");
                  return;
                }
                if (needsManualRef && !manualRef.trim()) {
                  setFeedbackError("Ingresa el comprobante o voucher (RN-09).");
                  return;
                }
                setBusy(true);
                const res = await createManualBooking({
                  courtId: court.id,
                  dateId,
                  startHour: hour,
                  durationHours,
                  playerName,
                  playerPhone,
                  method: manualMethod,
                  paymentReference:
                    manualMethod === "wompi"
                      ? `WMP-WH-${Math.floor(1000 + Math.random() * 8999)}`
                      : manualRef.trim() || undefined,
                  paidFull,
                  modularOptionId: selectedOpt?.id,
                  sectors: selectedOpt?.sectors,
                  modularFormat: selectedOpt?.format,
                });
                setBusy(false);
                if (!res.ok) {
                  setFeedbackError(res.error ?? "No se pudo registrar la reserva.");
                  return;
                }
                onClose();
              }}
            >
              {court.modularOptions && court.modularOptions.length > 0 && (
                <div>
                  <label className="block text-xs text-[#a1a6b0] mb-1">Formato modular</label>
                  <select
                    value={selectedOpt?.id ?? ""}
                    onChange={(e) => setModularOptionId(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#14181f] border border-white/10 text-xs text-white"
                  >
                    {court.modularOptions.map((opt) => (
                      <option key={opt.id} value={opt.id} className="bg-[#101318]">
                        {opt.label} ({formatCOP(opt.valleyPrice)} / {formatCOP(opt.peakPrice)})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs text-[#a1a6b0] mb-1">Nombre del jugador</label>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Ej. Julián Vargas"
                  className="w-full h-10 px-3 rounded-lg bg-[#14181f] border border-white/10 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#a1a6b0] mb-1">Celular obligatorio</label>
                  <input
                    type="tel"
                    value={playerPhone}
                    onChange={(e) => setPlayerPhone(e.target.value)}
                    placeholder="300 000 0000"
                    className="w-full h-10 px-3 rounded-lg bg-[#14181f] border border-white/10 text-sm text-white font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#a1a6b0] mb-1">Duración</label>
                  <select
                    value={durationHours}
                    onChange={(e) => setDurationHours(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg bg-[#14181f] border border-white/10 text-sm text-white"
                  >
                    <option value={1}>1 hora</option>
                    <option value={2}>2 horas</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#a1a6b0] mb-1">Método de pago</label>
                <div className="grid grid-cols-2 gap-2">
                  {(["efectivo", "transferencia", "datafono", "wompi"] as PaymentMethod[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setManualMethod(m)}
                      className={`h-9 px-2 rounded-lg text-xs border cursor-pointer ${
                        manualMethod === m
                          ? "bg-emerald-500/15 border-emerald-500/45 text-emerald-300"
                          : "bg-[#14181f] border-white/8 text-[#a1a6b0]"
                      }`}
                    >
                      {PAYMENT_METHOD_LABELS[m]}
                    </button>
                  ))}
                </div>
              </div>

              {needsManualRef && (
                <div>
                  <label className="block text-xs text-[#a1a6b0] mb-1">
                    N.º comprobante / voucher (RN-09)
                  </label>
                  <input
                    type="text"
                    value={manualRef}
                    onChange={(e) => setManualRef(e.target.value)}
                    placeholder="Referencia obligatoria"
                    className="w-full h-9 px-3 rounded-lg bg-[#14181f] border border-white/10 text-xs text-white font-code"
                  />
                </div>
              )}

              <label className="flex items-center gap-2.5 text-xs text-[#a1a6b0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={paidFull}
                  onChange={(e) => setPaidFull(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span>
                  Pago 100% ahora (si no, abono obligatorio del {activeVenue.complex.depositPercent}%)
                </span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-[#a1a6b0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span>Jugador autoriza tratamiento de datos Ley 1581</span>
              </label>

              <div className="rounded-lg bg-[#14181f] border border-white/8 p-3 flex items-center justify-between text-xs">
                <span className="text-[#a1a6b0]">Tarifa calculada por sistema (sin descuentos)</span>
                <span className="font-mono-num font-bold text-white text-sm">
                  {formatCOP(estimatedTotal)}
                </span>
              </div>

              {(!slotAvailable || feedbackError) && (
                <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg p-2.5">
                  {feedbackError ?? "Esta franja no está disponible para esa duración o sector."}
                </p>
              )}

              <button
                type="submit"
                disabled={busy || !slotAvailable || !activeShift}
                className="w-full h-10 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-[#07110d] font-semibold text-sm flex items-center justify-center gap-2 portal-press cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                Crear reserva manual
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              {activeBlock ? (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-4 space-y-3 text-xs text-amber-100">
                  <span className="font-semibold block">Franja bloqueada actualmente</span>
                  <p>Motivo: {activeBlock.reason}</p>
                  {activeBlock.createdBy && <p>Registrado por: {activeBlock.createdBy}</p>}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      await toggleCourtBlock(court.id, dateId, hour, activeBlock.reason);
                      setBusy(false);
                      onClose();
                    }}
                    className="w-full h-9 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#07110d] font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    Reabrir cancha al público
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-[#a1a6b0]">
                    Bloquear esta hora impide nuevas reservas desde :3000. Para varias canchas afectadas por lluvia usa &ldquo;Lluvia / Lote&rdquo; en Turno en vivo.
                  </p>
                  <div>
                    <label className="block text-xs text-[#a1a6b0] mb-1">Motivo del bloqueo</label>
                    <select
                      value={blockReason}
                      onChange={(e) => setBlockReason(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-[#14181f] border border-white/10 text-xs text-white"
                    >
                      {BLOCK_REASONS.map((r) => (
                        <option key={r} value={r} className="bg-[#101318]">
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      await toggleCourtBlock(court.id, dateId, hour, blockReason);
                      setBusy(false);
                      onClose();
                    }}
                    className="w-full h-10 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#181004] font-semibold text-xs flex items-center justify-center gap-2 portal-press cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Confirmar bloqueo de franja
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
