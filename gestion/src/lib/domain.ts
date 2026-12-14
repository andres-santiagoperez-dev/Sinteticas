import {
  ComplexConfig,
  Court,
  MaintenanceBlock,
  PaymentMethod,
  PitchSectorId,
  RefundRequest,
  Reservation,
  TIME_SLOTS,
  TimeSlotOption,
  VenueOperationalState,
} from "@/data/seed";

export type CourtStatus = "free" | "occupied" | "blocked" | "partial" | "maintenance";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  wompi: "Wompi / PSE",
  efectivo: "Efectivo",
  transferencia: "Nequi / Transferencia",
  datafono: "Datáfono",
};

export const SPORT_LABELS: Record<string, string> = {
  futbol_modular: "Sintética modular",
  futbol7: "Fútbol 7",
  futbol5: "Fútbol 5",
  padel: "Pádel",
  tenis: "Tenis",
  voley: "Vóley Playa",
};

export const CANCELLATION_REASON_OPTIONS: Array<{ label: string; isVenueFault: boolean }> = [
  { label: "Lluvia fuerte / tormenta eléctrica", isVenueFault: true },
  { label: "Falla en iluminación o tablero eléctrico", isVenueFault: true },
  { label: "Incidencia en el terreno de juego", isVenueFault: true },
  { label: "Error operativo / doble reserva", isVenueFault: true },
  { label: "Solicitud anticipada del cliente", isVenueFault: false },
];

export const CANCELLATION_REASONS = CANCELLATION_REASON_OPTIONS.map((o) => o.label);

export const BLOCK_REASONS = [
  "Lluvia intensa (cancha abierta)",
  "Mantenimiento de iluminación",
  "Marcación y caucho",
  "Torneo privado / evento interno",
];

export function isVenueFaultReason(reason: string): boolean {
  const found = CANCELLATION_REASON_OPTIONS.find((o) => o.label === reason);
  if (found) return found.isVenueFault;
  const lower = reason.toLowerCase();
  return (
    lower.includes("lluvia") ||
    lower.includes("falla") ||
    lower.includes("eléctric") ||
    lower.includes("terreno") ||
    lower.includes("sede") ||
    lower.includes("doble")
  );
}

export function getTimeSlotsForComplex(complex: Pick<ComplexConfig, "openHour" | "closeHour">): TimeSlotOption[] {
  return TIME_SLOTS.filter((t) => t.hour >= complex.openHour && t.hour < complex.closeHour);
}

export function isPeakHour(hour: number): boolean {
  const slot = TIME_SLOTS.find((t) => t.hour === hour);
  return slot ? slot.isPeak : hour >= 17 && hour <= 21;
}

export function getCourtPriceForHour(court: Court, hour: number, modularOptionId?: string): number {
  const peak = isPeakHour(hour);
  if (court.modularOptions && court.modularOptions.length > 0) {
    const opt =
      (modularOptionId && court.modularOptions.find((o) => o.id === modularOptionId)) ||
      court.modularOptions[0];
    return peak ? opt.peakPrice : opt.valleyPrice;
  }
  return peak ? court.peakPrice : court.valleyPrice;
}

export function getOccupiedSectorsForHour(
  venue: VenueOperationalState,
  courtId: string,
  dateId: string,
  hour: number,
  ignoreReservationId?: string
): { blockedSectors: Set<PitchSectorId>; blockingReason?: string; activeReservations: Reservation[] } {
  const court = venue.courts.find((c) => c.id === courtId);
  const allSectors: PitchSectorId[] = ["S1", "S2", "S3"];
  const blockedSectors = new Set<PitchSectorId>();
  let blockingReason: string | undefined;

  const activeReservations = venue.reservations.filter(
    (r) =>
      r.id !== ignoreReservationId &&
      r.status !== "cancelada" &&
      r.status !== "no_show" &&
      r.courtId === courtId &&
      r.dateId === dateId &&
      hour >= r.startHour &&
      hour < r.startHour + r.durationHours
  );

  for (const res of activeReservations) {
    if (res.sectors && res.sectors.length > 0) {
      res.sectors.forEach((s) => blockedSectors.add(s));
    } else if (court?.sport === "futbol_modular") {
      allSectors.forEach((s) => blockedSectors.add(s));
    }
  }

  const slotBlocks = venue.blocks.filter(
    (b) => b.courtId === courtId && b.dateId === dateId && b.hour === hour
  );
  for (const blk of slotBlocks) {
    blockingReason = blk.reason;
    if (blk.sectors && blk.sectors.length > 0) {
      blk.sectors.forEach((s) => blockedSectors.add(s));
    } else {
      allSectors.forEach((s) => blockedSectors.add(s));
    }
  }

  return { blockedSectors, blockingReason, activeReservations };
}

export function getCourtStatusAtSlot(
  venue: VenueOperationalState,
  courtId: string,
  dateId: string,
  hour: number
): { status: CourtStatus; reservation?: Reservation; block?: MaintenanceBlock; reservationsCount: number } {
  const court = venue.courts.find((c) => c.id === courtId);
  if (court && !court.active) {
    return { status: "maintenance", reservationsCount: 0 };
  }

  const block = venue.blocks.find(
    (b) => b.courtId === courtId && b.dateId === dateId && b.hour === hour && (!b.sectors || b.sectors.length === 3)
  );
  if (block) {
    return { status: "blocked", block, reservationsCount: 0 };
  }

  const matchingReservations = venue.reservations.filter(
    (r) =>
      r.status !== "cancelada" &&
      r.status !== "no_show" &&
      r.courtId === courtId &&
      r.dateId === dateId &&
      hour >= r.startHour &&
      hour < r.startHour + r.durationHours
  );

  if (court?.sport === "futbol_modular") {
    const { blockedSectors, blockingReason } = getOccupiedSectorsForHour(venue, courtId, dateId, hour);
    if (blockedSectors.size === 0) {
      return { status: "free", reservationsCount: 0 };
    }
    if (blockedSectors.size >= 3) {
      if (blockingReason && matchingReservations.length === 0) {
        return {
          status: "blocked",
          block: venue.blocks.find((b) => b.courtId === courtId && b.dateId === dateId && b.hour === hour),
          reservationsCount: 0,
        };
      }
      return { status: "occupied", reservation: matchingReservations[0], reservationsCount: matchingReservations.length };
    }
    return { status: "partial", reservation: matchingReservations[0], reservationsCount: matchingReservations.length };
  }

  if (matchingReservations.length > 0) {
    return { status: "occupied", reservation: matchingReservations[0], reservationsCount: matchingReservations.length };
  }

  return { status: "free", reservationsCount: 0 };
}

export function isCourtRangeAvailable(
  venue: VenueOperationalState,
  courtId: string,
  dateId: string,
  startHour: number,
  durationHours: number,
  sectors?: PitchSectorId[],
  ignoreReservationId?: string
): boolean {
  const court = venue.courts.find((c) => c.id === courtId);
  if (!court || !court.active) return false;
  if (startHour < venue.complex.openHour || startHour + durationHours > venue.complex.closeHour) {
    return false;
  }

  const wantedSectors: PitchSectorId[] =
    court.sport === "futbol_modular" ? (sectors && sectors.length > 0 ? sectors : ["S1", "S2", "S3"]) : ["S1", "S2", "S3"];

  for (let h = startHour; h < startHour + durationHours; h += 1) {
    if (court.sport === "futbol_modular") {
      const { blockedSectors } = getOccupiedSectorsForHour(venue, courtId, dateId, h, ignoreReservationId);
      if (wantedSectors.some((s) => blockedSectors.has(s))) return false;
    } else {
      const hasBlock = venue.blocks.some((b) => b.courtId === courtId && b.dateId === dateId && b.hour === h);
      if (hasBlock) return false;
      const hasRes = venue.reservations.some(
        (r) =>
          r.id !== ignoreReservationId &&
          r.status !== "cancelada" &&
          r.status !== "no_show" &&
          r.courtId === courtId &&
          r.dateId === dateId &&
          h >= r.startHour &&
          h < r.startHour + r.durationHours
      );
      if (hasRes) return false;
    }
  }
  return true;
}

export interface VenueFinancialAnalytics {
  collectedTotal: number;
  pendingBalanceTotal: number;
  projectedTotal: number;
  wompiFeesTotal: number;
  refundsApprovedTotal: number;
  cancelledCount: number;
  noShowCount: number;
  cancelledCreditsTotal: number;
  activeBookingsCount: number;
  totalHoursBooked: number;
  paymentBreakdown: Record<PaymentMethod, number>;
  courtStats: Array<{
    courtId: string;
    courtName: string;
    sportLabel: string;
    covered: boolean;
    bookingsCount: number;
    hoursCount: number;
    revenueTotal: number;
    occupancyPct: number;
  }>;
  hourDemand: Array<{
    hour: number;
    shortLabel: string;
    isPeak: boolean;
    inquiries: number;
    bookedHours: number;
    conversionPct: number;
  }>;
}

export function computeAnalyticsForVenues(
  venuesList: VenueOperationalState[],
  rangeFactor: 1 | 7 | 30,
  dateFilterId?: string,
  refundRequests: RefundRequest[] = []
): VenueFinancialAnalytics {
  const paymentBreakdown: Record<PaymentMethod, number> = {
    wompi: 0,
    efectivo: 0,
    transferencia: 0,
    datafono: 0,
  };

  let collectedTotal = 0;
  let pendingBalanceTotal = 0;
  let wompiFeesTotal = 0;
  let cancelledCount = 0;
  let noShowCount = 0;
  let cancelledCreditsTotal = 0;
  let activeBookingsCount = 0;
  let totalHoursBooked = 0;

  const venueIdsSet = new Set(venuesList.map((v) => v.complex.id));
  const refundsApprovedTotal = refundRequests
    .filter((r) => venueIdsSet.has(r.venueId) && r.status === "aprobada")
    .reduce((sum, r) => sum + r.amount, 0);

  const courtAccumulator = new Map<
    string,
    {
      courtId: string;
      courtName: string;
      sportLabel: string;
      covered: boolean;
      bookingsCount: number;
      hoursCount: number;
      revenueTotal: number;
      maxSlots: number;
    }
  >();

  const hourInqAcc = new Map<number, number>();
  const hourBookedAcc = new Map<number, number>();
  TIME_SLOTS.forEach((slot) => {
    hourInqAcc.set(slot.hour, 0);
    hourBookedAcc.set(slot.hour, 0);
  });

  const scale = rangeFactor === 1 ? 1 : rangeFactor === 7 ? 5.8 : 22.5;

  for (const venue of venuesList) {
    const venueSlots = getTimeSlotsForComplex(venue.complex);
    for (const court of venue.courts) {
      const key = `${venue.complex.id}::${court.id}`;
      courtAccumulator.set(key, {
        courtId: court.id,
        courtName: venuesList.length > 1 ? `${court.shortName} · ${venue.complex.city}` : court.name,
        sportLabel: SPORT_LABELS[court.sport] ?? court.sport,
        covered: court.covered,
        bookingsCount: 0,
        hoursCount: 0,
        revenueTotal: 0,
        maxSlots: Math.max(1, venueSlots.length) * rangeFactor,
      });
    }

    for (const slot of venueSlots) {
      const rawInq = venue.hourInquiries[slot.hour] ?? 0;
      hourInqAcc.set(slot.hour, (hourInqAcc.get(slot.hour) ?? 0) + Math.round(rawInq * scale));
    }

    const scopedReservations = dateFilterId
      ? venue.reservations.filter((r) => r.dateId === dateFilterId)
      : venue.reservations;

    for (const res of scopedReservations) {
      if (res.status === "cancelada") {
        cancelledCount += 1;
        cancelledCreditsTotal += res.reprogrammableCredit ?? 0;
        continue;
      }

      if (res.status === "no_show") {
        noShowCount += 1;
        collectedTotal += res.depositPaid;
        paymentBreakdown[res.paymentMethod] += res.depositPaid;
        continue;
      }

      activeBookingsCount += 1;
      totalHoursBooked += res.durationHours;
      collectedTotal += res.depositPaid;
      pendingBalanceTotal += res.balanceDue;
      wompiFeesTotal += res.serviceFeePaid;
      paymentBreakdown[res.paymentMethod] += res.depositPaid;

      const key = `${venue.complex.id}::${res.courtId}`;
      const existingCourt = courtAccumulator.get(key);
      if (existingCourt) {
        existingCourt.bookingsCount += 1;
        existingCourt.hoursCount += res.durationHours;
        existingCourt.revenueTotal += res.totalPrice;
      }

      for (let h = res.startHour; h < res.startHour + res.durationHours; h += 1) {
        hourBookedAcc.set(h, (hourBookedAcc.get(h) ?? 0) + 1);
      }
    }
  }

  if (rangeFactor > 1) {
    collectedTotal = Math.round(collectedTotal * scale);
    pendingBalanceTotal = Math.round(pendingBalanceTotal * (rangeFactor === 7 ? 2.4 : 4.2));
    wompiFeesTotal = Math.round(wompiFeesTotal * scale);
    activeBookingsCount = Math.round(activeBookingsCount * scale);
    totalHoursBooked = Math.round(totalHoursBooked * scale);
    cancelledCount = Math.round(cancelledCount * (rangeFactor === 7 ? 3 : 9));
    noShowCount = Math.round(noShowCount * (rangeFactor === 7 ? 2 : 5));
    cancelledCreditsTotal = Math.round(cancelledCreditsTotal * (rangeFactor === 7 ? 3 : 8));
    (Object.keys(paymentBreakdown) as PaymentMethod[]).forEach((k) => {
      paymentBreakdown[k] = Math.round(paymentBreakdown[k] * scale);
    });
  }

  const courtStats = Array.from(courtAccumulator.values())
    .map((item) => {
      const scaledHours = Math.round(item.hoursCount * (rangeFactor === 1 ? 1 : scale));
      const scaledBookings = Math.round(item.bookingsCount * (rangeFactor === 1 ? 1 : scale));
      const scaledRevenue = Math.round(item.revenueTotal * (rangeFactor === 1 ? 1 : scale));
      const occPct = Math.min(98, Math.round((scaledHours / Math.max(1, item.maxSlots)) * 100));
      return {
        courtId: item.courtId,
        courtName: item.courtName,
        sportLabel: item.sportLabel,
        covered: item.covered,
        bookingsCount: scaledBookings,
        hoursCount: scaledHours,
        revenueTotal: scaledRevenue,
        occupancyPct: occPct,
      };
    })
    .sort((a, b) => b.hoursCount - a.hoursCount || b.revenueTotal - a.revenueTotal);

  const hourDemand = TIME_SLOTS.map((slot) => {
    const inquiries = Math.max(1, hourInqAcc.get(slot.hour) ?? 0);
    const bookedHours = Math.round((hourBookedAcc.get(slot.hour) ?? 0) * (rangeFactor === 1 ? 1 : scale));
    const conversionPct = Math.min(100, Math.round((bookedHours / inquiries) * 100));
    return {
      hour: slot.hour,
      shortLabel: slot.shortLabel,
      isPeak: slot.isPeak,
      inquiries,
      bookedHours,
      conversionPct,
    };
  });

  return {
    collectedTotal,
    pendingBalanceTotal,
    projectedTotal: collectedTotal + pendingBalanceTotal,
    wompiFeesTotal,
    refundsApprovedTotal,
    cancelledCount,
    noShowCount,
    cancelledCreditsTotal,
    activeBookingsCount,
    totalHoursBooked,
    paymentBreakdown,
    courtStats,
    hourDemand,
  };
}
