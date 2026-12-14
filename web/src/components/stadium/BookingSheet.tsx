"use client";

import React, { useEffect, useRef, useState } from "react";
import { useStadium } from "@/context/stadium-store";
import { ModularOption, PitchFormat, PitchSectorId, TIME_SLOTS } from "@/data/mock-complex";
import {
  calculateWompiFee,
  formatCOP,
  formatDateShort,
  formatPhoneCO,
  isValidColombianPhone,
} from "@/lib/utils";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  Home,
  MessageCircle,
  Phone,
  Sun,
  Timer,
  User,
  XCircle,
} from "lucide-react";

export function BookingSheet({
  embedded = false,
  uiSurface = "2d",
}: {
  embedded?: boolean;
  uiSurface?: "2d" | "3d";
}) {
  const {
    complex,
    courts,
    todayDateId,
    selectedDate,
    selectedHour,
    selectedCourtId,
    activeHold,
    lastReceipt,
    privacyVersion,
    getAvailableCreditForPhone,
    getCourtPriceForHour,
    getCourtStatus,
    isModularOptionAvailable,
    startWompiHold,
    confirmWompiHold,
    cancelWompiHold,
    cancelReservation,
    rescheduleReservation,
    setLastReceipt,
  } = useStadium();

  const court = courts.find((c) => c.id === selectedCourtId) ?? courts[0];
  const slotStatus = getCourtStatus(court.id, selectedDate, selectedHour);
  const nextSlotStatus = getCourtStatus(court.id, selectedDate, selectedHour + 1);
  const slotKey = `${court.id}-${selectedDate}-${selectedHour}`;

  const modularOptions: ModularOption[] = court.modularOptions ?? [];
  const isModular = modularOptions.length > 0;
  const occupiedSet = new Set<PitchSectorId>(slotStatus.occupiedSectors ?? []);

  const [modularState, setModularState] = useState<{ key: string; optionId: string }>({
    key: slotKey,
    optionId: modularOptions[0]?.id ?? "",
  });

  const defaultModularOption =
    modularOptions.find((o) => isModularOptionAvailable(court, o, selectedDate, selectedHour, 1)) ??
    modularOptions[0];

  const selectedModularOption: ModularOption | undefined = isModular
    ? (modularState.key === slotKey
        ? modularOptions.find((o) => o.id === modularState.optionId)
        : undefined) ?? defaultModularOption
    : undefined;

  const setSelectedModularOption = (optionId: string) =>
    setModularState({ key: slotKey, optionId });

  const canBookTwoHours =
    selectedHour + 1 < complex.closeHour &&
    slotStatus.status === "disponible" &&
    (isModular && selectedModularOption
      ? isModularOptionAvailable(court, selectedModularOption, selectedDate, selectedHour, 2)
      : nextSlotStatus.status === "disponible");

  const [durationState, setDurationState] = useState<{ key: string; value: 1 | 2 }>({
    key: slotKey,
    value: 1,
  });
  const [payDepositOnly, setPayDepositOnly] = useState(true);
  const [playerName, setPlayerName] = useState("Santiago Vargas");
  const [playerPhone, setPlayerPhone] = useState("3114582910");
  const [ley1581, setLey1581] = useState(true);
  const [formErrorState, setFormErrorState] = useState<{ key: string; msg: string | null }>({
    key: slotKey,
    msg: null,
  });
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [rescheduleHour, setRescheduleHour] = useState<number>(21);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);

  const duration: 1 | 2 =
    durationState.key === slotKey && (durationState.value === 1 || canBookTwoHours)
      ? durationState.value
      : 1;
  const formError = formErrorState.key === slotKey ? formErrorState.msg : null;
  const setDuration = (value: 1 | 2) => setDurationState({ key: slotKey, value });
  const setFormError = (msg: string | null) => setFormErrorState({ key: slotKey, msg });

  useEffect(() => {
    if (!activeHold) return;
    const tick = () => {
      const diff = Math.max(0, Math.floor((activeHold.expiresAt - Date.now()) / 1000));
      setSecondsLeft(diff);
      if (diff === 0) cancelWompiHold();
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [activeHold, cancelWompiHold]);

  const hourlyBase = getCourtPriceForHour(court, selectedHour, selectedModularOption?.id);
  const secondHourBase =
    duration === 2 ? getCourtPriceForHour(court, selectedHour + 1, selectedModularOption?.id) : 0;
  const totalAmount = hourlyBase + secondHourBase;
  const todayCharge = payDepositOnly
    ? Math.round((totalAmount * complex.depositPercent) / 100)
    : totalAmount;
  const serviceFee = complex.wompiPayer === "player" ? calculateWompiFee(todayCharge) : 0;
  const finalWompiCharge = todayCharge + serviceFee;
  const balanceAtVenue = totalAmount - todayCharge;

  const slotLabel =
    TIME_SLOTS.find((t) => t.hour === selectedHour)?.label ?? `${selectedHour}:00`;

  const handleStartCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (playerName.trim().length < 3) {
      setFormError("Ingresa el nombre del capitán o jugador (mínimo 3 caracteres).");
      nameInputRef.current?.focus();
      return;
    }
    if (!isValidColombianPhone(playerPhone)) {
      setFormError("Ingresa un WhatsApp colombiano válido de 10 dígitos (ej. 3101234567).");
      phoneInputRef.current?.focus();
      return;
    }
    if (!ley1581) {
      setFormError("Acepta la autorización de datos personales (Ley 1581).");
      return;
    }
    const res = startWompiHold({
      courtId: court.id,
      dateId: selectedDate,
      startHour: selectedHour,
      durationHours: duration,
      playerName,
      playerPhone,
      payDepositOnly,
      modularOptionId: selectedModularOption?.id,
      uiSurface,
    });
    if (!res.ok) {
      setFormError(res.error ?? "No se pudo iniciar la reserva.");
    }
  };

  const containerClass = embedded
    ? "flex flex-col gap-3"
    : "flex flex-col gap-3 rounded-2xl border border-white/[0.09] bg-[#14171c] p-4 shadow-[0_16px_40px_rgba(0,0,0,0.4)]";

  // Vista de Comprobante único tras confirmar reserva
  if (lastReceipt) {
    const whatsappText = encodeURIComponent(
      `⚽ Reserva confirmada en *${complex.name}*\nCódigo: *${lastReceipt.code}*\nCancha: ${lastReceipt.courtName}\nHora: ${lastReceipt.startHour}:00 (${lastReceipt.durationHours}h)\nAbono pagado: ${formatCOP(lastReceipt.depositPaid)}\nSaldo en sede: ${formatCOP(lastReceipt.balanceDue)}`
    );
    const availableHoursForReschedule = TIME_SLOTS.filter(
      (t) =>
        getCourtStatus(lastReceipt.courtId, lastReceipt.dateId, t.hour).status ===
        "disponible"
    );

    return (
      <div className={containerClass}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
              <CheckCircle2 className="size-3.5" />
              {lastReceipt.status === "cancelada"
                ? "Cancelada · Saldo a favor"
                : "Reserva confirmada"}
            </span>
            <h3 className="mt-1 font-display text-xl font-semibold text-[#f4f4f6]">
              Código <span className="font-code">{lastReceipt.code}</span>
            </h3>
            <p className="text-xs text-[#727883]">{complex.address}</p>
          </div>
          <button
            type="button"
            onClick={() => setLastReceipt(null)}
            className="rounded-lg bg-white/[0.07] px-2.5 py-1 text-xs font-medium text-[#f4f4f6] hover:bg-white/[0.12] stadium-press"
          >
            Nueva reserva
          </button>
        </div>

        <div className="divide-y divide-white/[0.07] rounded-xl border border-white/[0.08] bg-black/25 px-3 py-1 text-xs">
          <div className="flex justify-between py-2">
            <span className="text-[#a1a6b0]">Espacio</span>
            <strong className="font-medium text-white">{lastReceipt.courtName}</strong>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-[#a1a6b0]">Horario</span>
            <strong className="font-mono-num font-medium text-white">
              {formatDateShort(lastReceipt.dateId, todayDateId)} · {lastReceipt.startHour}:00 ({lastReceipt.durationHours}h)
            </strong>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-[#a1a6b0]">Titular</span>
            <span className="text-white">
              {lastReceipt.playerName} · {formatPhoneCO(lastReceipt.playerPhone)}
            </span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-[#a1a6b0]">Abonado online</span>
            <strong className="font-mono-num text-emerald-400">
              {formatCOP(lastReceipt.depositPaid)}
            </strong>
          </div>
          {lastReceipt.serviceFeePaid > 0 && (
            <div className="flex justify-between py-2">
              <span className="text-[#a1a6b0]">Cargo pasarela</span>
              <span className="font-mono-num text-amber-300">
                {formatCOP(lastReceipt.serviceFeePaid)}
              </span>
            </div>
          )}
          <div className="flex justify-between py-2">
            <span className="text-[#a1a6b0]">Saldo en sede</span>
            <strong className="font-mono-num text-white">
              {formatCOP(lastReceipt.balanceDue)}
            </strong>
          </div>
        </div>

        <a
          href={`https://wa.me/${complex.whatsapp}?text=${whatsappText}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 stadium-press"
        >
          <MessageCircle className="size-4" />
          Enviar comprobante por WhatsApp
        </a>

        {lastReceipt.status !== "cancelada" && (
          <div className="flex flex-col gap-2 border-t border-white/[0.08] pt-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-[#a1a6b0]">¿Necesitas cambiar el horario?</span>
              <button
                type="button"
                onClick={() =>
                  cancelReservation(
                    lastReceipt.id,
                    "Cancelación anticipada por el capitán",
                    true
                  )
                }
                className="text-rose-400 hover:underline font-medium"
              >
                Cancelar reserva
              </button>
            </div>
            {availableHoursForReschedule.length > 0 && (
              <div className="flex items-center gap-2">
                <select
                  value={rescheduleHour}
                  onChange={(e) => setRescheduleHour(Number(e.target.value))}
                  className="flex-1 rounded-lg border border-white/12 bg-[#0e1014] px-2.5 py-1.5 text-xs text-white"
                  aria-label="Nueva hora para reprogramar"
                >
                  {availableHoursForReschedule.map((t) => (
                    <option key={t.hour} value={t.hour}>
                      Mover a {t.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    rescheduleReservation(
                      lastReceipt.id,
                      lastReceipt.courtId,
                      rescheduleHour
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-white/[0.08] px-3 py-1.5 text-xs font-medium text-white hover:bg-white/[0.14] stadium-press"
                >
                  <CalendarClock className="size-3.5" />
                  Reprogramar
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // Vista Checkout Wompi mientras el Hold de 10 minutos está activo
  if (activeHold) {
    const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
    const ss = String(secondsLeft % 60).padStart(2, "0");
    const heldCourt = courts.find((c) => c.id === activeHold.courtId);
    const netDepositToPay = Math.max(0, activeHold.depositAmount - activeHold.creditApplied);
    const wompiTotal = netDepositToPay + activeHold.serviceFee;

    return (
      <div className={containerClass}>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300">
            <Timer className="size-3.5" />
            Cupo bloqueado <span className="font-mono-num">{mm}:{ss}</span>
          </span>
          <span className="text-[11px] text-[#727883]">Checkout Wompi</span>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-black/25 p-3 text-xs flex flex-col gap-1.5">
          <div className="font-semibold text-white text-sm">
            {activeHold.courtLabelOverride ?? heldCourt?.name}
          </div>
          <div className="text-[#a1a6b0]">
            {formatDateShort(activeHold.dateId, todayDateId)} · {activeHold.startHour}:00 ({activeHold.durationHours}h) · {activeHold.playerName}
          </div>
          <div className="mt-1 flex justify-between border-t border-white/[0.07] pt-2 text-[#a1a6b0]">
            <span>Abono requerido</span>
            <strong className="font-mono-num text-white">
              {formatCOP(activeHold.depositAmount)}
            </strong>
          </div>
          {activeHold.creditApplied > 0 && (
            <div className="flex justify-between text-emerald-300">
              <span>Saldo a favor aplicado</span>
              <span className="font-mono-num">-{formatCOP(activeHold.creditApplied)}</span>
            </div>
          )}
          {activeHold.serviceFee > 0 && (
            <div className="flex justify-between text-[#a1a6b0]">
              <span>Cargo pasarela</span>
              <strong className="font-mono-num text-amber-300">{formatCOP(activeHold.serviceFee)}</strong>
            </div>
          )}
          <div className="flex justify-between text-sm font-semibold text-white">
            <span>Total a pagar</span>
            <span className="font-mono-num text-emerald-400">{formatCOP(wompiTotal)}</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5 text-center text-xs">
          {["Nequi", "PSE", "Tarjeta"].map((method) => (
            <div
              key={method}
              className="rounded-lg border border-white/[0.08] bg-white/[0.04] py-2 font-medium text-[#d4d4d8]"
            >
              {method}
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => confirmWompiHold()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 stadium-press"
          >
            <CheckCircle2 className="size-4" />
            Confirmar pago · {formatCOP(wompiTotal)}
          </button>
          <button
            type="button"
            onClick={() => cancelWompiHold()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/[0.06] px-4 py-2 text-xs font-medium text-[#a1a6b0] hover:bg-white/[0.1] hover:text-white stadium-press"
          >
            <XCircle className="size-3.5" />
            Cancelar y liberar cupo
          </button>
        </div>
      </div>
    );
  }

  // Vista estándar limpia de reserva (< 90s)
  return (
    <div className={containerClass}>
      {/* Cabecera compacta */}
      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={`size-2 rounded-full shrink-0 ${
                slotStatus.status === "disponible"
                  ? "bg-emerald-500"
                  : slotStatus.status === "mantenimiento"
                    ? "bg-amber-400"
                    : "bg-rose-500"
              }`}
              aria-hidden="true"
            />
            <h3 className="font-display text-lg font-semibold text-[#f4f4f6] leading-tight truncate">
              {court.name}
            </h3>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#a1a6b0]">
            <span className="inline-flex items-center gap-1">
              {court.covered ? (
                <Home className="size-3 text-[#727883]" aria-hidden="true" />
              ) : (
                <Sun className="size-3 text-[#727883]" aria-hidden="true" />
              )}
              {court.covered ? "Techada" : "Abierta"}
            </span>
            <span className="text-white/20" aria-hidden="true">·</span>
            <span>{court.dimensionsLabel}</span>
            <span className="text-white/20" aria-hidden="true">·</span>
            <span className="font-mono-num">{slotLabel}</span>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="font-mono-num text-base font-semibold text-white leading-tight">
            {formatCOP(hourlyBase)}
          </div>
          <div className="text-[11px] text-[#727883]">por hora</div>
        </div>
      </div>

      {/* Estado ocupado / mantenimiento */}
      {slotStatus.status !== "disponible" ? (
        <div className="rounded-xl border border-white/[0.08] bg-amber-500/10 p-3 text-xs text-amber-100 flex flex-col gap-1">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="size-4 shrink-0 text-amber-400" />
            {slotStatus.status === "mantenimiento"
              ? `Mantenimiento: ${slotStatus.block?.reason}`
              : `Ocupada · ${slotStatus.reservation?.playerName}`}
          </div>
          <p className="text-[11px] text-amber-100/75">
            Elige otra cancha disponible o cambia la hora arriba.
          </p>
        </div>
      ) : (
        <form noValidate onSubmit={handleStartCheckout} className="flex flex-col gap-2.5">
          {/* Selector modular en riel segmentado neutro */}
          {isModular && selectedModularOption && (
            <div className="flex flex-col gap-2 pb-2 border-b border-white/[0.08]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#a1a6b0]">
                  Formato de cancha
                </span>
                <div className="flex items-center gap-1" title="Sectores Norte / Centro / Sur">
                  {(["S1", "S2", "S3"] as PitchSectorId[]).map((sec) => {
                    const busy = occupiedSet.has(sec);
                    const picked = selectedModularOption.sectors.includes(sec);
                    return (
                      <span
                        key={sec}
                        className={`inline-flex h-4 w-7 items-center justify-center rounded text-[10px] font-semibold ${
                          busy
                            ? "bg-rose-500/25 text-rose-300"
                            : picked
                              ? "bg-emerald-500 text-zinc-950"
                              : "bg-white/[0.08] text-[#a1a6b0]"
                        }`}
                      >
                        {sec}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-0.5 rounded-xl bg-black/35 p-0.5 border border-white/[0.06]">
                {(
                  [
                    { fmt: "f5" as PitchFormat, label: "Fútbol 5" },
                    { fmt: "f8" as PitchFormat, label: "Fútbol 8" },
                    { fmt: "f11" as PitchFormat, label: "F10 / 11" },
                  ]
                ).map(({ fmt, label }) => {
                  const optsForFmt = modularOptions.filter((o) => o.format === fmt);
                  const firstFree = optsForFmt.find((o) =>
                    isModularOptionAvailable(court, o, selectedDate, selectedHour, 1)
                  );
                  const isFmtActive = selectedModularOption.format === fmt;
                  return (
                    <button
                      key={fmt}
                      type="button"
                      disabled={!firstFree}
                      onClick={() => firstFree && setSelectedModularOption(firstFree.id)}
                      title={!firstFree ? `${label} bloqueada por otra reserva en este horario` : label}
                      className={`rounded-[10px] px-2 py-1.5 text-xs font-medium stadium-press disabled:opacity-35 disabled:cursor-not-allowed ${
                        isFmtActive
                          ? "bg-[#2a2e36] text-white shadow-sm"
                          : "text-[#a1a6b0] hover:text-white"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {modularOptions
                  .filter((o) => o.format === selectedModularOption.format)
                  .map((opt) => {
                    const free = isModularOptionAvailable(
                      court,
                      opt,
                      selectedDate,
                      selectedHour,
                      1
                    );
                    const picked = selectedModularOption.id === opt.id;
                    const optPrice = getCourtPriceForHour(court, selectedHour, opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!free}
                        onClick={() => setSelectedModularOption(opt.id)}
                        className={`flex-1 min-w-[84px] rounded-xl border px-2.5 py-1.5 text-left stadium-press disabled:opacity-35 disabled:cursor-not-allowed ${
                          picked
                            ? "border-white/30 bg-white/[0.09] text-white"
                            : "border-white/[0.07] bg-white/[0.02] text-[#a1a6b0] hover:bg-white/[0.05]"
                        }`}
                      >
                        <div className="text-[11px] font-medium">{opt.shortLabel}</div>
                        <div className="font-mono-num text-[11px] font-semibold text-white">
                          {free ? formatCOP(optPrice) : "Ocupado"}
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Duración en riel segmentado */}
          <div
            className="grid grid-cols-2 gap-0.5 rounded-xl bg-black/35 p-0.5 border border-white/[0.06]"
            role="group"
            aria-label="Duración"
          >
            <button
              type="button"
              onClick={() => setDuration(1)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-[10px] px-2.5 py-1.5 text-xs font-medium stadium-press ${
                duration === 1
                  ? "bg-[#2a2e36] text-white shadow-sm"
                  : "text-[#a1a6b0] hover:text-white"
              }`}
            >
              <Clock className="size-3.5 text-[#a1a6b0]" />
              1 hora
            </button>
            <button
              type="button"
              disabled={!canBookTwoHours}
              onClick={() => setDuration(2)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-[10px] px-2.5 py-1.5 text-xs font-medium stadium-press disabled:opacity-35 disabled:cursor-not-allowed ${
                duration === 2
                  ? "bg-[#2a2e36] text-white shadow-sm"
                  : "text-[#a1a6b0] hover:text-white"
              }`}
            >
              <Clock className="size-3.5 text-[#a1a6b0]" />
              {canBookTwoHours ? "2 horas" : "2h cerrada"}
            </button>
          </div>

          {/* Modalidad de pago */}
          <div
            className="grid grid-cols-2 gap-0.5 rounded-xl bg-black/35 p-0.5 border border-white/[0.06] text-xs"
            role="group"
            aria-label="Modalidad de pago"
          >
            <button
              type="button"
              onClick={() => setPayDepositOnly(true)}
              className={`rounded-[10px] px-2.5 py-1.5 text-left stadium-press ${
                payDepositOnly
                  ? "bg-[#2a2e36] text-white shadow-sm"
                  : "text-[#a1a6b0] hover:text-white"
              }`}
            >
              <div className="text-[11px] text-[#a1a6b0]">Seña {complex.depositPercent}%</div>
              <div className="font-mono-num text-xs font-semibold text-white">
                {formatCOP(Math.round((totalAmount * complex.depositPercent) / 100))}
              </div>
            </button>
            <button
              type="button"
              onClick={() => setPayDepositOnly(false)}
              className={`rounded-[10px] px-2.5 py-1.5 text-left stadium-press ${
                !payDepositOnly
                  ? "bg-[#2a2e36] text-white shadow-sm"
                  : "text-[#a1a6b0] hover:text-white"
              }`}
            >
              <div className="text-[11px] text-[#a1a6b0]">Total 100%</div>
              <div className="font-mono-num text-xs font-semibold text-white">
                {formatCOP(totalAmount)}
              </div>
            </button>
          </div>

          {/* Capitán y WhatsApp */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-xs text-[#a1a6b0]">
              <span className="inline-flex items-center gap-1 font-medium">
                <User className="size-3 text-[#727883]" aria-hidden="true" />
                Capitán
              </span>
              <input
                ref={nameInputRef}
                type="text"
                name="name"
                autoComplete="name"
                required
                minLength={3}
                aria-invalid={formError !== null && playerName.trim().length < 3}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Nombre o equipo"
                className="stadium-input rounded-xl border border-white/12 bg-[#0e1014] px-3 py-2 text-sm text-white placeholder:text-[#727883] focus:border-white/30 focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-[#a1a6b0]">
              <span className="inline-flex items-center gap-1 font-medium">
                <Phone className="size-3 text-[#727883]" aria-hidden="true" />
                WhatsApp
                <span id="phone-hint" className="sr-only">
                  10 dígitos colombianos empezando en 3, por ejemplo 3101234567
                </span>
              </span>
              <input
                ref={phoneInputRef}
                type="tel"
                name="tel"
                autoComplete="tel-national"
                inputMode="numeric"
                required
                pattern="3[0-9]{9}"
                maxLength={10}
                aria-describedby="phone-hint"
                aria-invalid={formError !== null && !isValidColombianPhone(playerPhone)}
                value={playerPhone}
                onChange={(e) => setPlayerPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder="3101234567"
                className="stadium-input rounded-xl border border-white/12 bg-[#0e1014] px-3 py-2 text-sm font-mono-num text-white placeholder:text-[#727883] focus:border-white/30 focus:outline-none"
              />
            </label>
          </div>

          {/* Resumen progresivo discreto */}
          <details className="group rounded-xl border border-white/[0.08] bg-black/25 px-3 py-2 text-xs">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[#d4d4d8] select-none">
              <span className="font-mono-num">
                Hoy <strong className="text-white">{formatCOP(finalWompiCharge)}</strong>
                {balanceAtVenue > 0 && (
                  <span className="text-[#727883]"> · En sede {formatCOP(balanceAtVenue)}</span>
                )}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-[#a1a6b0]">
                Desglose
                <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" />
              </span>
            </summary>
            <div className="mt-2 flex flex-col gap-1 border-t border-white/[0.07] pt-2 text-[11px] text-[#a1a6b0]">
              <div className="flex justify-between">
                <span>Partido ({duration}h)</span>
                <span className="font-mono-num text-white">{formatCOP(totalAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span>Cargo Wompi</span>
                {complex.wompiPayer === "complex" ? (
                  <span className="text-[#d4d4d8]">$0 (cubre sede)</span>
                ) : (
                  <span className="font-mono-num text-amber-300">+{formatCOP(serviceFee)}</span>
                )}
              </div>
              <div className="flex justify-between">
                <span>Saldo en sede</span>
                <span className="font-mono-num text-white">{formatCOP(balanceAtVenue)}</span>
              </div>
            </div>
          </details>

          {getAvailableCreditForPhone(playerPhone) > 0 && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 flex items-center justify-between gap-2">
              <span>Saldo a favor disponible (RES-11)</span>
              <strong className="font-mono-num">
                {formatCOP(getAvailableCreditForPhone(playerPhone))}
              </strong>
            </div>
          )}

          <label className="flex items-center gap-2 text-[11px] text-[#a1a6b0] cursor-pointer">
            <input
              type="checkbox"
              checked={ley1581}
              onChange={(e) => setLey1581(e.target.checked)}
              className="accent-emerald-500"
            />
            <span>Autorizo uso de datos Ley 1581 ({privacyVersion})</span>
          </label>

          <div role="status" aria-live="polite">
            {formError && (
              <p className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-3 py-1.5 text-xs text-rose-200">
                {formError}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 shadow-[0_8px_20px_rgba(16,185,129,0.22)] hover:bg-emerald-400 stadium-press"
          >
            <CreditCard className="size-4" />
            Pagar {formatCOP(finalWompiCharge)} · Wompi
          </button>
        </form>
      )}
    </div>
  );
}
