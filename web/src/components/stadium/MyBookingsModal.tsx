"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  KeyRound,
  MessageCircle,
  Phone,
  Wallet,
  X,
} from "lucide-react";
import { useStadium } from "@/context/stadium-store";
import { TIME_SLOTS } from "@/data/mock-complex";
import { formatCOP, formatDateShort, isValidColombianPhone } from "@/lib/utils";

interface MyBookingsModalProps {
  open: boolean;
  onClose: () => void;
}

const DEMO_OTP = "482910";

export function MyBookingsModal({ open, onClose }: MyBookingsModalProps) {
  const {
    complex,
    reservations,
    todayDateId,
    getCourtStatus,
    getAvailableCreditForPhone,
    playerSelfManage,
  } = useStadium();

  const [phoneInput, setPhoneInput] = useState("3173348820");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [verifiedPhone, setVerifiedPhone] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [reschedHours, setReschedHours] = useState<Record<string, number>>({});

  const matchingReservations = useMemo(() => {
    if (!verifiedPhone) return [];
    return reservations.filter((r) => r.playerPhone === verifiedPhone);
  }, [reservations, verifiedPhone]);

  const availableCredit = verifiedPhone ? getAvailableCreditForPhone(verifiedPhone) : 0;

  if (!open) return null;

  const handleRequestOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!isValidColombianPhone(phoneInput)) {
      setErrorMsg("Ingresa un celular colombiano de 10 dígitos iniciando en 3.");
      return;
    }
    setOtpSent(true);
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (otpCode.trim() !== DEMO_OTP) {
      setErrorMsg(`Código OTP inválido. En este prototipo usa ${DEMO_OTP}.`);
      return;
    }
    setVerifiedPhone(phoneInput.replace(/\D/g, ""));
  };

  const venueSlots = TIME_SLOTS.filter(
    (s) => s.hour >= complex.openHour && s.hour < complex.closeHour
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mis reservas y saldo a favor"
        className="relative z-10 w-full max-w-xl rounded-2xl border border-white/12 bg-[#14171c] p-5 sm:p-6 text-[#f4f4f6] shadow-2xl max-h-[88dvh] flex flex-col"
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/[0.08]">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Mis reservas y saldo a favor
            </h2>
            <p className="text-xs text-[#a1a6b0]">
              {complex.name} · Acceso verificado por celular + OTP (RES-10 / RES-11)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="h-8 w-8 rounded-lg bg-white/[0.06] flex items-center justify-center text-[#a1a6b0] hover:text-white cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pt-4 space-y-4">
          {!verifiedPhone ? (
            <div className="space-y-4">
              <form onSubmit={handleRequestOtp} className="space-y-3">
                <label className="block text-xs text-[#a1a6b0]">
                  Celular de tu reserva (ej. 3173348820 o 3126401190)
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Phone className="size-3.5 text-[#727883] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => {
                        setPhoneInput(e.target.value.replace(/\D/g, "").slice(0, 10));
                        setOtpSent(false);
                      }}
                      placeholder="3101234567"
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#0e1014] border border-white/12 text-sm font-mono-num text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-10 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs cursor-pointer"
                  >
                    Enviar OTP
                  </button>
                </div>
              </form>

              {otpSent && (
                <form
                  onSubmit={handleVerifyOtp}
                  className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-3"
                >
                  <div className="flex items-center gap-2 text-xs text-emerald-200">
                    <KeyRound className="size-4 shrink-0" />
                    <span>
                      SMS simulado enviado. Código OTP de prueba:{" "}
                      <strong className="font-code text-white">{DEMO_OTP}</strong>
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="Ingresa 482910"
                      className="flex-1 h-10 px-3 rounded-xl bg-[#0e1014] border border-white/15 text-sm font-code text-white"
                    />
                    <button
                      type="submit"
                      className="h-10 px-4 rounded-xl bg-white text-zinc-950 font-semibold text-xs cursor-pointer"
                    >
                      Verificar
                    </button>
                  </div>
                </form>
              )}

              {errorMsg && (
                <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg p-2.5">
                  {errorMsg}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/25 p-3 text-xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-400" />
                  <span>
                    Celular verificado: <strong className="font-mono-num text-white">{verifiedPhone}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 text-emerald-300 font-mono-num font-semibold">
                    <Wallet className="size-3.5" />
                    Saldo a favor: {formatCOP(availableCredit)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setVerifiedPhone(null);
                      setOtpSent(false);
                      setOtpCode("");
                      setFeedbackMsg(null);
                    }}
                    className="text-[#a1a6b0] hover:text-white underline cursor-pointer"
                  >
                    Cambiar
                  </button>
                </div>
              </div>

              {feedbackMsg && (
                <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/12 p-3 text-xs text-emerald-200">
                  {feedbackMsg}
                </div>
              )}

              {matchingReservations.length === 0 ? (
                <div className="rounded-xl border border-white/8 bg-black/20 p-6 text-center text-xs text-[#a1a6b0]">
                  No encontramos reservas registradas para este número en {complex.name}.
                </div>
              ) : (
                <div className="space-y-3">
                  {matchingReservations.map((res) => {
                    const isVenueIncident =
                      res.status === "cancelada" && res.cancelledOrigin === "sede_incidencia";
                    const freeHours = venueSlots.filter(
                      (s) =>
                        s.hour !== res.startHour &&
                        getCourtStatus(res.courtId, res.dateId, s.hour).status === "disponible"
                    );
                    const pickedHour = reschedHours[res.id] ?? freeHours[0]?.hour;

                    return (
                      <div
                        key={res.id}
                        className="rounded-xl border border-white/10 bg-[#0e1014] p-4 space-y-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-code text-emerald-400">{res.code}</span>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                              res.status === "cancelada"
                                ? "bg-rose-500/15 text-rose-300"
                                : res.status === "no_show"
                                  ? "bg-amber-500/15 text-amber-300"
                                  : "bg-emerald-500/15 text-emerald-300"
                            }`}
                          >
                            {res.status}
                          </span>
                        </div>

                        <div>
                          <span className="font-semibold text-white text-sm block">{res.courtName}</span>
                          <span className="text-[#a1a6b0] font-mono-num">
                            {formatDateShort(res.dateId, todayDateId)} · {res.startHour}:00 (
                            {res.durationHours}h) · Abonado {formatCOP(res.depositPaid)} / Saldo{" "}
                            {formatCOP(res.balanceDue)}
                          </span>
                        </div>

                        {isVenueIncident && (
                          <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 space-y-2 text-amber-100">
                            <div className="flex items-start gap-2">
                              <AlertTriangle className="size-4 text-amber-300 shrink-0 mt-0.5" />
                              <div>
                                <span className="font-semibold block">
                                  Aviso de incidencia en la sede (RES-12)
                                </span>
                                <span className="text-[11px] text-amber-100/80">
                                  Motivo: {res.cancelledReason}. Tienes derecho a reprogramar sin costo o pedir devolución por WhatsApp.
                                </span>
                              </div>
                            </div>
                            <a
                              href={`https://wa.me/${complex.whatsapp}?text=${encodeURIComponent(
                                `Hola, mi reserva ${res.code} fue cancelada por incidencia de la sede (${res.cancelledReason}) y solicito devolución/reprogramación.`
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-emerald-500 text-zinc-950 font-semibold"
                            >
                              <MessageCircle className="size-3.5" />
                              Solicitar devolución / reprogramación
                            </a>
                          </div>
                        )}

                        {res.status !== "cancelada" && res.status !== "no_show" && (
                          <div className="pt-2 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
                            {!res.rescheduledOnce && freeHours.length > 0 ? (
                              <div className="flex items-center gap-1.5">
                                <select
                                  value={pickedHour}
                                  onChange={(e) =>
                                    setReschedHours((p) => ({
                                      ...p,
                                      [res.id]: Number(e.target.value),
                                    }))
                                  }
                                  className="h-8 px-2 rounded-lg bg-[#14171c] border border-white/12 text-white"
                                >
                                  {freeHours.map((s) => (
                                    <option key={s.hour} value={s.hour}>
                                      {s.shortLabel}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const result = playerSelfManage({
                                      reservationId: res.id,
                                      operation: "reschedule",
                                      newHour: pickedHour,
                                    });
                                    setFeedbackMsg(result.message);
                                  }}
                                  className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <CalendarClock className="size-3.5" />
                                  Reprogramar
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] text-[#727883]">
                                {res.rescheduledOnce ? "Reprogramación única usada" : "Sin horas libres"}
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                const result = playerSelfManage({
                                  reservationId: res.id,
                                  operation: "cancel",
                                });
                                setFeedbackMsg(result.message);
                              }}
                              className="h-8 px-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-200 hover:bg-rose-500/25 cursor-pointer"
                            >
                              Cancelar reserva
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
