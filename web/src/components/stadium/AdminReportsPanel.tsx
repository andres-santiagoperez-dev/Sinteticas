"use client";

import React, { useMemo, useState } from "react";
import { useStadium } from "@/context/stadium-store";
import { PaymentMethod, TIME_SLOTS } from "@/data/mock-complex";
import { formatCOP, formatDateShort } from "@/lib/utils";
import {
  Award,
  BarChart3,
  Clock,
  Download,
  Flame,
  Snowflake,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";

type ReportPeriod = "today" | "7d" | "30d";

const PERIOD_META: Record<ReportPeriod, { label: string; factor: number; note: string }> = {
  today: { label: "Hoy (en vivo)", factor: 1, note: "Datos en tiempo real de la operación de hoy" },
  "7d": { label: "7 días", factor: 6.4, note: "Acumulado semanal proyectado sobre operación actual" },
  "30d": { label: "30 días", factor: 26.2, note: "Acumulado mensual proyectado sobre operación actual" },
};

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  wompi: "Wompi Online",
  efectivo: "Efectivo sede",
  transferencia: "Transferencia",
  datafono: "Datáfono",
};

export function AdminReportsPanel() {
  const {
    complex,
    courts,
    reservations,
    hourInquiries,
    todayDateId,
    selectedDate,
  } = useStadium();

  const [period, setPeriod] = useState<ReportPeriod>("today");
  const [downloadedFeedback, setDownloadedFeedback] = useState<string | null>(null);
  const factor = PERIOD_META[period].factor;

  const metrics = useMemo(() => {
    const scopeReservations =
      period === "today"
        ? reservations.filter((r) => r.dateId === selectedDate)
        : reservations;

    const active = scopeReservations.filter((r) => r.status !== "cancelada");
    const cancelled = scopeReservations.filter((r) => r.status === "cancelada");

    const rawCollected = active.reduce((sum, r) => sum + r.depositPaid, 0);
    const rawPending = active.reduce((sum, r) => sum + r.balanceDue, 0);
    const rawTotal = active.reduce((sum, r) => sum + r.totalPrice, 0);
    const rawCancelledValue = cancelled.reduce((sum, r) => sum + r.totalPrice, 0);
    const rawCancelledCredit = cancelled.reduce(
      (sum, r) => sum + (r.reprogrammableCredit ?? 0),
      0
    );

    const collected = Math.round(rawCollected * factor);
    const pending = Math.round(rawPending * factor);
    const projected = Math.round(rawTotal * factor);
    const cancelledValue = Math.round(rawCancelledValue * factor);
    const cancelledCredit = Math.round(rawCancelledCredit * factor);
    const activeCount = Math.max(active.length, Math.round(active.length * factor));
    const cancelledCount =
      period === "today"
        ? cancelled.length
        : Math.max(cancelled.length, Math.round(cancelled.length * factor));
    const avgTicket = active.length > 0 ? Math.round(rawTotal / active.length) : 0;

    // Desglose por método de pago
    const methodTotals = active.reduce<Record<PaymentMethod, number>>(
      (acc, r) => {
        acc[r.paymentMethod] += Math.round(r.depositPaid * factor);
        return acc;
      },
      { wompi: 0, efectivo: 0, transferencia: 0, datafono: 0 }
    );

    // Uso e ingresos por cancha (ordenadas de más usada a menos usada)
    const dailySlotCap = Math.max(1, TIME_SLOTS.length);
    const courtStats = courts
      .map((court) => {
        const courtRes = active.filter((r) => r.courtId === court.id);
        const rawHours = courtRes.reduce((acc, r) => acc + r.durationHours, 0);
        const revenue = Math.round(
          courtRes.reduce((acc, r) => acc + r.totalPrice, 0) * factor
        );
        const bookings =
          period === "today" ? courtRes.length : Math.round(courtRes.length * factor);
        const hours =
          period === "today" ? rawHours : Math.round(rawHours * factor);
        const occupancyPct = Math.min(
          100,
          Math.round((rawHours / dailySlotCap) * 100)
        );
        return {
          court,
          bookings,
          hours,
          revenue,
          occupancyPct,
        };
      })
      .sort((a, b) => b.revenue - a.revenue || b.bookings - a.bookings);

    // Demanda por hora (consultas vs reservas concretadas)
    const hourStats = TIME_SLOTS.map((slot) => {
      const baseInq = hourInquiries[slot.hour] ?? 2;
      const inquiries = Math.max(1, Math.round(baseInq * (period === "today" ? 1 : factor * 0.72)));
      const slotBookings = active.filter(
        (r) => slot.hour >= r.startHour && slot.hour < r.startHour + r.durationHours
      ).length;
      const bookings =
        period === "today" ? slotBookings : Math.round(slotBookings * factor);
      const conversion =
        inquiries > 0 ? Math.min(100, Math.round((bookings / inquiries) * 100)) : 0;
      return {
        hour: slot.hour,
        shortLabel: slot.shortLabel,
        label: slot.label,
        isPeak: slot.isPeak,
        inquiries,
        bookings,
        conversion,
      };
    });

    const sortedByInquiriesDesc = [...hourStats].sort(
      (a, b) => b.inquiries - a.inquiries || b.bookings - a.bookings
    );
    const sortedByInquiriesAsc = [...hourStats].sort(
      (a, b) => a.inquiries - b.inquiries || a.bookings - b.bookings
    );
    const totalInquiries = hourStats.reduce((s, h) => s + h.inquiries, 0);
    const maxInquiries = Math.max(1, ...hourStats.map((h) => h.inquiries));
    const maxCourtRevenue = Math.max(1, ...courtStats.map((c) => c.revenue));

    const totalPossibleHours = courts.length * dailySlotCap;
    const rawUsedHours = active.reduce((s, r) => s + r.durationHours, 0);
    const globalOccupancyPct =
      totalPossibleHours > 0
        ? Math.min(100, Math.round((rawUsedHours / totalPossibleHours) * 100))
        : 0;

    return {
      collected,
      pending,
      projected,
      cancelledValue,
      cancelledCredit,
      activeCount,
      cancelledCount,
      avgTicket,
      methodTotals,
      courtStats,
      hourStats,
      topAskedHours: sortedByInquiriesDesc.slice(0, 3),
      leastAskedHours: sortedByInquiriesAsc.slice(0, 3),
      totalInquiries,
      maxInquiries,
      maxCourtRevenue,
      globalOccupancyPct,
    };
  }, [courts, factor, hourInquiries, period, reservations, selectedDate]);

  const handleExportCsv = () => {
    const lines: string[] = [
      `Reporte Gerencial,${complex.name} (${complex.city})`,
      `Periodo,${PERIOD_META[period].label}`,
      `Fecha referencia,${formatDateShort(selectedDate, todayDateId)}`,
      "",
      "RESUMEN DE INGRESOS",
      `Ingresos cobrados COP,${metrics.collected}`,
      `Saldos pendientes por cobrar COP,${metrics.pending}`,
      `Facturacion proyectada activa COP,${metrics.projected}`,
      `Reservas activas,${metrics.activeCount}`,
      `Reservas canceladas,${metrics.cancelledCount}`,
      `Valor cancelado COP,${metrics.cancelledValue}`,
      `Creditos reprogramables COP,${metrics.cancelledCredit}`,
      `Ticket promedio COP,${metrics.avgTicket}`,
      `Ocupacion promedio %,${metrics.globalOccupancyPct}%`,
      "",
      "INGRESOS POR METODO DE PAGO",
      ...(Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map(
        (m) => `${PAYMENT_LABELS[m]},${metrics.methodTotals[m]}`
      ),
      "",
      "RANKING DE CANCHAS (MAS USADAS A MENOS USADAS)",
      "Cancha,Deporte,Reservas,Horas,Ocupacion %,Ingreso COP",
      ...metrics.courtStats.map(
        (c) =>
          `"${c.court.name}",${c.court.sport},${c.bookings},${c.hours},${c.occupancyPct}%,${c.revenue}`
      ),
      "",
      "DEMANDA Y CONSULTAS POR HORA (MAS PREGUNTADAS VS MENOS PREGUNTADAS)",
      "Hora,Franja,Consultas,Reservas,Conversion %",
      ...metrics.hourStats.map(
        (h) =>
          `${h.label},${h.isPeak ? "Pico" : "Valle"},${h.inquiries},${h.bookings},${h.conversion}%`
      ),
    ];

    const csv = `\uFEFF${lines.join("\n")}`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `reporte-${complex.id}-${period}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloadedFeedback(`Descargado reporte-${complex.id}-${period}.csv`);
  };

  const mostUsedCourt = metrics.courtStats[0];
  const leastUsedCourt = metrics.courtStats[metrics.courtStats.length - 1];

  return (
    <div className="flex flex-col gap-3 text-xs">
      {/* Cabecera de periodo y exportación */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-black/30 p-2.5">
        <div
          role="group"
          aria-label="Periodo del reporte"
          className="inline-flex rounded-lg bg-black/40 p-0.5 border border-white/[0.06]"
        >
          {(["today", "7d", "30d"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                setPeriod(p);
                setDownloadedFeedback(null);
              }}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium stadium-press ${
                period === p
                  ? "bg-white text-zinc-950 font-semibold"
                  : "text-[#a1a6b0] hover:text-white"
              }`}
            >
              {PERIOD_META[p].label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-950 hover:bg-emerald-400 stadium-press"
        >
          <Download className="size-3.5" />
          Exportar CSV
        </button>
      </div>

      <p className="text-[11px] text-[#8e929c] px-0.5">
        {PERIOD_META[period].note}
        {downloadedFeedback ? ` · ${downloadedFeedback}` : ""}
      </p>

      {/* KPIs principales de ingresos y operación */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="rounded-xl border border-emerald-400/25 bg-emerald-950/25 p-3">
          <div className="flex items-center justify-between text-[#a1a6b0]">
            <span>Cobrado real</span>
            <Wallet className="size-3.5 text-emerald-400" />
          </div>
          <div className="mt-1 font-mono-num text-lg font-bold text-emerald-300">
            {formatCOP(metrics.collected)}
          </div>
          <div className="mt-0.5 text-[10px] text-emerald-200/70">
            Proyectado: {formatCOP(metrics.projected)}
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.09] bg-[#090d10] p-3">
          <div className="flex items-center justify-between text-[#a1a6b0]">
            <span>Saldo por cobrar</span>
            <TrendingUp className="size-3.5 text-amber-300" />
          </div>
          <div className="mt-1 font-mono-num text-lg font-bold text-amber-200">
            {formatCOP(metrics.pending)}
          </div>
          <div className="mt-0.5 text-[10px] text-[#8e929c]">
            Ticket prom: {formatCOP(metrics.avgTicket)}
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.09] bg-[#090d10] p-3">
          <div className="flex items-center justify-between text-[#a1a6b0]">
            <span>Reservas y uso</span>
            <BarChart3 className="size-3.5 text-sky-400" />
          </div>
          <div className="mt-1 font-mono-num text-lg font-bold text-white">
            {metrics.activeCount}{" "}
            <span className="text-xs font-medium text-sky-300">
              ({metrics.globalOccupancyPct}% uso)
            </span>
          </div>
          <div className="mt-0.5 text-[10px] text-rose-300/80">
            {metrics.cancelledCount} canceladas ({formatCOP(metrics.cancelledCredit)} crédito)
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.09] bg-[#090d10] p-3">
          <div className="flex items-center justify-between text-[#a1a6b0]">
            <span>Preguntas de horario</span>
            <Clock className="size-3.5 text-emerald-300" />
          </div>
          <div className="mt-1 font-mono-num text-lg font-bold text-white">
            {metrics.totalInquiries}
          </div>
          <div className="mt-0.5 text-[10px] text-[#8e929c]">
            Pico: {metrics.topAskedHours[0]?.shortLabel ?? "7 PM"}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
      {/* Informe de ingresos por método de pago */}
      <div className="rounded-xl border border-white/[0.09] bg-[#090d10] p-3.5 flex flex-col gap-2">
        <div className="font-semibold text-white">Informe de ingresos por método de pago</div>
        {(Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((method) => {
          const amount = metrics.methodTotals[method];
          const pct =
            metrics.collected > 0 ? Math.round((amount / metrics.collected) * 100) : 0;
          return (
            <div key={method} className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#c5c9d3]">{PAYMENT_LABELS[method]}</span>
                <span className="font-mono-num text-white">
                  {formatCOP(amount)}{" "}
                  <span className="text-[#727883]">({pct}%)</span>
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                <div
                  className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Canchas más usadas y menos usadas */}
      <div className="rounded-xl border border-white/[0.09] bg-[#090d10] p-3.5 flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-white">Canchas más usadas vs menos usadas</span>
        </div>

        {mostUsedCourt && leastUsedCourt && (
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-emerald-400/25 bg-emerald-500/10 p-2">
              <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300">
                <Award className="size-3" />
                Más demandada
              </div>
              <div className="mt-0.5 font-semibold text-white truncate">
                {mostUsedCourt.court.shortName}
              </div>
              <div className="font-mono-num text-[10px] text-emerald-200/80">
                {mostUsedCourt.bookings} res · {formatCOP(mostUsedCourt.revenue)}
              </div>
            </div>
            <div className="rounded-lg border border-amber-400/25 bg-amber-500/10 p-2">
              <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-300">
                <TrendingDown className="size-3" />
                Menor uso
              </div>
              <div className="mt-0.5 font-semibold text-white truncate">
                {leastUsedCourt.court.shortName}
              </div>
              <div className="font-mono-num text-[10px] text-amber-200/80">
                {leastUsedCourt.bookings} res · {formatCOP(leastUsedCourt.revenue)}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2 pt-1">
          {metrics.courtStats.map((item, idx) => {
            const barWidth = Math.max(
              4,
              Math.round((item.revenue / metrics.maxCourtRevenue) * 100)
            );
            return (
              <div key={item.court.id} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-[#e4e4e7] truncate">
                    <span className="font-mono-num text-[#727883] mr-1">#{idx + 1}</span>
                    {item.court.shortName}
                  </span>
                  <span className="font-mono-num text-[#a1a6b0] shrink-0">
                    {item.bookings} res · {formatCOP(item.revenue)}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      idx === 0
                        ? "bg-emerald-400"
                        : idx === metrics.courtStats.length - 1
                          ? "bg-amber-400"
                          : "bg-sky-400/80"
                    }`}
                    style={{ width: `${item.revenue > 0 ? barWidth : 2}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      </div>

      {/* Horas más preguntadas vs menos preguntadas */}
      <div className="rounded-xl border border-white/[0.09] bg-[#090d10] p-3 flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-white">
            Horas más preguntadas vs menos preguntadas
          </span>
          <span className="text-[10px] text-[#727883]">6 AM – 10 PM</span>
        </div>

        {/* Gráfico de barras compacto por hora */}
        <div className="flex items-end gap-1 h-20 pt-2 border-b border-white/[0.08] pb-1">
          {metrics.hourStats.map((h) => {
            const pctH = Math.max(10, Math.round((h.inquiries / metrics.maxInquiries) * 100));
            return (
              <div
                key={h.hour}
                title={`${h.label}: ${h.inquiries} consultas · ${h.bookings} reservas`}
                className="flex-1 flex flex-col items-center justify-end h-full gap-1"
              >
                <div
                  className={`w-full rounded-t-sm transition-all ${
                    h.isPeak ? "bg-emerald-400" : "bg-slate-500/75"
                  }`}
                  style={{ height: `${pctH}%` }}
                />
              </div>
            );
          })}
        </div>
        <div className="flex justify-between text-[10px] font-mono-num text-[#727883]">
          <span>6 AM</span>
          <span>12 PM</span>
          <span>5 PM</span>
          <span>8 PM</span>
          <span>10 PM</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          <div className="rounded-lg border border-emerald-400/20 bg-emerald-500/8 p-2.5 flex flex-col gap-1">
            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
              <Flame className="size-3.5" />
              Más preguntadas (Pico)
            </div>
            {metrics.topAskedHours.map((h) => (
              <div key={h.hour} className="flex items-center justify-between text-[11px]">
                <span className="text-white">{h.label}</span>
                <span className="font-mono-num text-emerald-200">
                  {h.inquiries} preg · {h.bookings} res
                </span>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-sky-400/20 bg-sky-500/8 p-2.5 flex flex-col gap-1">
            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300">
              <Snowflake className="size-3.5" />
              Menos preguntadas (Valle)
            </div>
            {metrics.leastAskedHours.map((h) => (
              <div key={h.hour} className="flex items-center justify-between text-[11px]">
                <span className="text-white">{h.label}</span>
                <span className="font-mono-num text-sky-200">
                  {h.inquiries} preg · {h.bookings} res
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
