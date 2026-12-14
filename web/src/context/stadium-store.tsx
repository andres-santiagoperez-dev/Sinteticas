"use client";

import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ComplexConfig,
  Court,
  DEFAULT_TODAY_ID,
  MaintenanceBlock,
  ModularOption,
  PaymentMethod,
  PitchFormat,
  PitchSectorId,
  Reservation,
  TIME_SLOTS,
  VENUES,
  VenueZone,
  WompiFeePayer,
} from "@/data/mock-complex";
import { calculateWompiFee, generateReservationCode, hoursUntilSlot } from "@/lib/utils";

export type CourtSlotStatus = "disponible" | "ocupada" | "mantenimiento";

const ALL_SECTORS: PitchSectorId[] = ["S1", "S2", "S3"];

export interface ActiveHold {
  courtId: string;
  dateId: string;
  startHour: number;
  durationHours: number;
  playerName: string;
  playerPhone: string;
  expiresAt: number;
  depositAmount: number;
  creditApplied: number;
  serviceFee: number;
  totalPrice: number;
  uiSurface?: "2d" | "3d";
  modularOptionId?: string;
  modularFormat?: PitchFormat;
  sectors?: PitchSectorId[];
  courtLabelOverride?: string;
}

export interface PlayerCreditItem {
  id: string;
  venueId: string;
  playerPhone: string;
  playerName: string;
  amount: number;
  remainingAmount: number;
  reason: string;
  expiresAt: string;
}

export interface AiRescueTrigger {
  cancelledReservation: Reservation;
  suggestedCaptains: { name: string; phone: string; affinity: string }[];
  rescued?: boolean;
}

export interface StaffAuditEvent {
  id: string;
  timeLabel: string;
  kind: "cancelacion" | "reprogramacion" | "cobro" | "bloqueo" | "manual";
  detail: string;
}

export interface VenueTransitionState {
  id: number;
  kind: "venue" | "view";
  venueId: string;
  name: string;
  city: string;
  courtsCount: number;
  sportsSummary: string[];
  viewTitle?: string;
  viewSubtitle?: string;
  phase: "loading" | "exiting";
}

interface CreateBookingInput {
  courtId: string;
  dateId: string;
  startHour: number;
  durationHours: number;
  playerName: string;
  playerPhone: string;
  paymentMethod: PaymentMethod;
  payDepositOnly?: boolean;
  modularOptionId?: string;
  uiSurface?: "2d" | "3d";
}

interface StadiumContextValue {
  venues: typeof VENUES;
  visibleVenues: typeof VENUES;
  playerCredits: PlayerCreditItem[];
  privacyVersion: string;
  getAvailableCreditForPhone: (phone: string) => number;
  playerSelfManage: (params: {
    reservationId: string;
    operation: "cancel" | "reschedule";
    newHour?: number;
  }) => { ok: boolean; message: string };
  selectedVenueId: string;
  venueGateOpen: boolean;
  venueTransition: VenueTransitionState | null;
  setVenueGateOpen: (open: boolean) => void;
  selectVenue: (venueId: string) => void;
  triggerViewLoading: (viewTitle: string, viewSubtitle?: string) => void;
  complex: ComplexConfig;
  courts: Court[];
  zones: VenueZone[];
  reservations: Reservation[];
  blocks: MaintenanceBlock[];
  todayDateId: string;
  selectedDate: string;
  selectedHour: number;
  selectedCourtId: string | null;
  activeHold: ActiveHold | null;
  lastReceipt: Reservation | null;
  aiRescueTrigger: AiRescueTrigger | null;
  hourInquiries: Record<number, number>;
  staffEvents: StaffAuditEvent[];
  recordHourInquiry: (hour: number) => void;
  setSelectedDate: (dateId: string) => void;
  setSelectedHour: (hour: number) => void;
  setSelectedCourtId: (courtId: string | null) => void;
  setWompiPayer: (payer: WompiFeePayer) => void;
  setDepositPercent: (percent: number) => void;
  getCourtPriceForHour: (court: Court, hour: number, modularOptionId?: string) => number;
  getOccupiedSectors: (
    courtId: string,
    dateId: string,
    hour: number
  ) => {
    occupiedSectors: PitchSectorId[];
    blockedSectors: PitchSectorId[];
    partialReservations: Reservation[];
    fullBlock?: MaintenanceBlock;
  };
  isModularOptionAvailable: (
    court: Court,
    option: ModularOption,
    dateId: string,
    startHour: number,
    durationHours?: number
  ) => boolean;
  getCourtStatus: (
    courtId: string,
    dateId: string,
    hour: number
  ) => {
    status: CourtSlotStatus;
    reservation?: Reservation;
    block?: MaintenanceBlock;
    occupiedSectors?: PitchSectorId[];
    partialReservations?: Reservation[];
  };
  isRangeAvailable: (
    court: Court,
    dateId: string,
    startHour: number,
    durationHours: number,
    modularOptionId?: string
  ) => boolean;
  startWompiHold: (input: Omit<CreateBookingInput, "paymentMethod">) => {
    ok: boolean;
    error?: string;
    hold?: ActiveHold;
  };
  confirmWompiHold: () => Reservation | null;
  cancelWompiHold: () => void;
  createManualReservation: (input: CreateBookingInput & { customDeposit?: number }) => {
    ok: boolean;
    error?: string;
    reservation?: Reservation;
  };
  collectReservationBalance: (reservationId: string, method: PaymentMethod) => void;
  cancelReservation: (reservationId: string, reason: string, earlyAnticipated?: boolean) => void;
  rescheduleReservation: (reservationId: string, newCourtId: string, newHour: number) => boolean;
  toggleBlock: (courtId: string, dateId: string, hour: number, reason?: string) => void;
  moveCourtLayout: (courtId: string, dx: number, dy: number, rotate?: boolean) => void;
  setCourtPosition: (courtId: string, x: number, y: number) => void;
  resetVenueLayout: () => void;
  simulateAiRescue: () => void;
  dismissAiRescue: () => void;
  setLastReceipt: (res: Reservation | null) => void;
  resetDemo: () => void;
}

interface PersistedVenueSnapshot {
  courts: Court[];
  reservations: Reservation[];
  blocks: MaintenanceBlock[];
  depositPercent: number;
  wompiPayer: WompiFeePayer;
  plan?: ComplexConfig["plan"];
  hourInquiries: Record<number, number>;
  staffEvents: StaffAuditEvent[];
}

const GESTION_SYNC_URL =
  process.env.NEXT_PUBLIC_GESTION_SYNC_URL || "http://localhost:3001/api/sync";

function postGestionSync(payload: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  fetch(GESTION_SYNC_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).catch(() => {
    // Si el software de gestión (:3001) no está encendido, web funciona con localStorage sin fallar
  });
}

function getVenueStorageKey(venueId: string) {
  return `cv_venue_state_v1_${venueId}`;
}

function readVenueSnapshot(venueId: string): Partial<PersistedVenueSnapshot> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(getVenueStorageKey(venueId));
    if (!raw) return null;
    return JSON.parse(raw) as Partial<PersistedVenueSnapshot>;
  } catch {
    return null;
  }
}

const StadiumContext = createContext<StadiumContextValue | null>(null);

export function StadiumProvider({
  children,
  defaultGateOnMissingParam = true,
}: {
  children: React.ReactNode;
  defaultGateOnMissingParam?: boolean;
}) {
  const searchParams = useSearchParams();
  const sedeParam = searchParams.get("sede");
  const initialVenue =
    VENUES.find((v) => v.complex.id === sedeParam) ?? VENUES[0];

  const [selectedVenueId, setSelectedVenueId] = useState<string>(initialVenue.complex.id);
  const [venueGateOpen, setVenueGateOpen] = useState<boolean>(
    () => defaultGateOnMissingParam && !sedeParam
  );
  const [venueTransition, setVenueTransition] = useState<VenueTransitionState | null>(null);
  const transitionTimersRef = useRef<{ exit?: ReturnType<typeof setTimeout>; clear?: ReturnType<typeof setTimeout> }>({});

  useEffect(() => {
    const timers = transitionTimersRef.current;
    return () => {
      if (timers.exit) clearTimeout(timers.exit);
      if (timers.clear) clearTimeout(timers.clear);
    };
  }, []);

  const [complex, setComplex] = useState<ComplexConfig>(initialVenue.complex);
  const [courts, setCourts] = useState<Court[]>(initialVenue.courts);
  const [zones, setZones] = useState<VenueZone[]>(initialVenue.zones);
  const [reservations, setReservations] = useState<Reservation[]>(initialVenue.reservations);
  const [blocks, setBlocks] = useState<MaintenanceBlock[]>(initialVenue.blocks);
  const todayDateId = DEFAULT_TODAY_ID;
  const [selectedDate, setSelectedDate] = useState<string>(todayDateId);
  const [selectedHour, setSelectedHour] = useState<number>(19);
  const [selectedCourtId, setSelectedCourtId] = useState<string | null>(
    initialVenue.courts[0]?.id ?? null
  );
  const [activeHold, setActiveHold] = useState<ActiveHold | null>(null);
  const [lastReceipt, setLastReceipt] = useState<Reservation | null>(null);
  const [aiRescueTrigger, setAiRescueTrigger] = useState<AiRescueTrigger | null>(null);
  const [hourInquiries, setHourInquiries] = useState<Record<number, number>>(
    initialVenue.hourInquiries
  );
  const [staffEvents, setStaffEvents] = useState<StaffAuditEvent[]>([]);
  const [playerCredits, setPlayerCredits] = useState<PlayerCreditItem[]>([]);
  const [privacyVersion, setPrivacyVersion] = useState<string>("v2.0-2026");
  const [suspendedVenueIds, setSuspendedVenueIds] = useState<string[]>([]);
  const hydratedVenueRef = useRef<string | null>(null);
  const lastRemoteVersionRef = useRef<number>(0);

  // Hidrata estado persistido en localStorage y sincroniza en vivo con gestion (:3001)
  useEffect(() => {
    const applySnapshotForVenue = (venueId: string) => {
      const target = VENUES.find((v) => v.complex.id === venueId) ?? VENUES[0];
      const snap = readVenueSnapshot(target.complex.id);
      setSelectedVenueId(target.complex.id);
      setComplex({
        ...target.complex,
        depositPercent: snap?.depositPercent ?? target.complex.depositPercent,
        wompiPayer: snap?.wompiPayer ?? target.complex.wompiPayer,
        plan: snap?.plan ?? target.complex.plan,
      });
      setCourts(snap?.courts ?? target.courts);
      setZones(target.zones);
      setReservations(snap?.reservations ?? target.reservations);
      setBlocks(snap?.blocks ?? target.blocks);
      setHourInquiries(snap?.hourInquiries ?? target.hourInquiries);
      setStaffEvents(snap?.staffEvents ?? []);
      setSelectedCourtId((prev) => prev ?? target.courts[0]?.id ?? null);
      hydratedVenueRef.current = target.complex.id;
    };

    const pullRemoteSync = async () => {
      const activeId = hydratedVenueRef.current;
      if (!activeId) return;
      try {
        const res = await fetch(GESTION_SYNC_URL, { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as {
          store?: {
            version?: number;
            privacyVersion?: string;
            clients?: Record<string, { active?: boolean }>;
            credits?: PlayerCreditItem[];
            venues?: Record<
              string,
              {
                complex?: Partial<ComplexConfig> & { clientId?: string };
                courts?: Court[];
                reservations?: Reservation[];
                blocks?: MaintenanceBlock[];
                hourInquiries?: Record<number, number>;
              }
            >;
          };
        };
        if (data.store?.privacyVersion) setPrivacyVersion(data.store.privacyVersion);
        if (data.store?.credits) setPlayerCredits(data.store.credits);
        if (data.store?.venues) {
          const suspended = Object.values(data.store.venues)
            .filter((v) => {
              const cid = v.complex?.clientId;
              const cliActive = cid ? data.store?.clients?.[cid]?.active !== false : true;
              return !cliActive || v.complex?.subscriptionStatus === "suspendida";
            })
            .map((v) => v.complex?.id)
            .filter((id): id is string => Boolean(id));
          setSuspendedVenueIds(suspended);
        }

        const remoteVenue = data.store?.venues?.[activeId];
        if (!remoteVenue || typeof data.store?.version !== "number") return;
        if (data.store.version === lastRemoteVersionRef.current) return;
        lastRemoteVersionRef.current = data.store.version;

        if (remoteVenue.complex) {
          setComplex((prev) => ({
            ...prev,
            depositPercent: remoteVenue.complex?.depositPercent ?? prev.depositPercent,
            wompiPayer: remoteVenue.complex?.wompiPayer ?? prev.wompiPayer,
            plan: remoteVenue.complex?.plan ?? prev.plan,
            openHour: remoteVenue.complex?.openHour ?? prev.openHour,
            closeHour: remoteVenue.complex?.closeHour ?? prev.closeHour,
            cancelWindowHours: remoteVenue.complex?.cancelWindowHours ?? prev.cancelWindowHours,
            creditValidityDays: remoteVenue.complex?.creditValidityDays ?? prev.creditValidityDays,
            subscriptionStatus: remoteVenue.complex?.subscriptionStatus ?? prev.subscriptionStatus,
          }));
        }
        if (remoteVenue.courts) setCourts(remoteVenue.courts);
        if (remoteVenue.reservations) setReservations(remoteVenue.reservations);
        if (remoteVenue.blocks) setBlocks(remoteVenue.blocks);
        if (remoteVenue.hourInquiries) setHourInquiries(remoteVenue.hourInquiries);
      } catch {
        // Silencioso si gestion (:3001) está apagado
      }
    };

    const timer = setTimeout(() => {
      const savedVenue =
        !sedeParam && typeof window !== "undefined"
          ? window.localStorage.getItem("cv_last_venue")
          : null;
      const targetId =
        VENUES.find((v) => v.complex.id === (sedeParam ?? savedVenue))?.complex.id ??
        initialVenue.complex.id;
      applySnapshotForVenue(targetId);
      void pullRemoteSync();
    }, 0);

    const pollInterval = window.setInterval(() => {
      void pullRemoteSync();
    }, 2500);

    const onStorage = (e: StorageEvent) => {
      const activeId = hydratedVenueRef.current;
      if (!activeId || e.key !== getVenueStorageKey(activeId)) return;
      applySnapshotForVenue(activeId);
    };
    window.addEventListener("storage", onStorage);
    return () => {
      clearTimeout(timer);
      window.clearInterval(pollInterval);
      window.removeEventListener("storage", onStorage);
    };
  }, [initialVenue.complex.id, sedeParam]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (hydratedVenueRef.current !== selectedVenueId) return;
    try {
      const snapshot: PersistedVenueSnapshot = {
        courts,
        reservations,
        blocks,
        depositPercent: complex.depositPercent,
        wompiPayer: complex.wompiPayer,
        plan: complex.plan,
        hourInquiries,
        staffEvents,
      };
      window.localStorage.setItem(getVenueStorageKey(selectedVenueId), JSON.stringify(snapshot));
    } catch {
      // Ignora cuota de almacenamiento
    }
  }, [
    blocks,
    complex.depositPercent,
    complex.plan,
    complex.wompiPayer,
    courts,
    hourInquiries,
    reservations,
    selectedVenueId,
    staffEvents,
  ]);

  const value = useMemo<StadiumContextValue>(() => {
    const pushAudit = (kind: StaffAuditEvent["kind"], detail: string) => {
      const timeLabel = new Date().toLocaleTimeString("es-CO", {
        hour: "2-digit",
        minute: "2-digit",
      });
      setStaffEvents((prev) => [
        { id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, timeLabel, kind, detail },
        ...prev.slice(0, 24),
      ]);
    };

    const recordHourInquiry = (hour: number) => {
      setHourInquiries((prev) => ({
        ...prev,
        [hour]: (prev[hour] ?? 0) + 1,
      }));
      postGestionSync({ type: "record_inquiry", venueId: complex.id, hour });
    };

    const applyVenue = (venueId: string, closeGate = true, ignoreStorage = false) => {
      const target = VENUES.find((v) => v.complex.id === venueId) ?? VENUES[0];
      const snap = ignoreStorage ? null : readVenueSnapshot(target.complex.id);
      hydratedVenueRef.current = target.complex.id;
      lastRemoteVersionRef.current = 0;
      setSelectedVenueId(target.complex.id);
      setComplex({
        ...target.complex,
        depositPercent: snap?.depositPercent ?? target.complex.depositPercent,
        wompiPayer: snap?.wompiPayer ?? target.complex.wompiPayer,
        plan: snap?.plan ?? target.complex.plan,
      });
      setCourts(snap?.courts ?? target.courts);
      setZones(target.zones);
      setReservations(snap?.reservations ?? target.reservations);
      setBlocks(snap?.blocks ?? target.blocks);
      setHourInquiries(snap?.hourInquiries ?? target.hourInquiries);
      setStaffEvents(snap?.staffEvents ?? []);
      setSelectedDate(todayDateId);
      setSelectedHour(19);
      setSelectedCourtId((snap?.courts ?? target.courts)[0]?.id ?? null);
      setActiveHold(null);
      setLastReceipt(null);
      setAiRescueTrigger(null);
      if (closeGate) setVenueGateOpen(false);

      if (typeof window !== "undefined") {
        window.localStorage.setItem("cv_last_venue", target.complex.id);
        const url = new URL(window.location.href);
        url.searchParams.set("ciudad", target.complex.citySlug);
        url.searchParams.set("sede", target.complex.id);
        window.history.replaceState(null, "", url.toString());
      }
    };

    const getCourtPriceForHour = (
      court: Court,
      hour: number,
      modularOptionId?: string
    ) => {
      const slot = TIME_SLOTS.find((t) => t.hour === hour);
      if (modularOptionId && court.modularOptions?.length) {
        const opt = court.modularOptions.find((o) => o.id === modularOptionId);
        if (opt) return slot?.isPeak ? opt.peakPrice : opt.valleyPrice;
      }
      return slot?.isPeak ? court.peakPrice : court.valleyPrice;
    };

    const getOccupiedSectors = (courtId: string, dateId: string, hour: number) => {
      const activeRes = reservations.filter(
        (r) =>
          r.status !== "cancelada" &&
          r.courtId === courtId &&
          r.dateId === dateId &&
          hour >= r.startHour &&
          hour < r.startHour + r.durationHours
      );
      const activeBlocks = blocks.filter(
        (b) => b.courtId === courtId && b.dateId === dateId && b.hour === hour
      );

      const occupied = new Set<PitchSectorId>();
      const blocked = new Set<PitchSectorId>();

      for (const r of activeRes) {
        const sectors = r.sectors && r.sectors.length > 0 ? r.sectors : ALL_SECTORS;
        sectors.forEach((s) => occupied.add(s));
      }
      let fullBlock: MaintenanceBlock | undefined;
      for (const b of activeBlocks) {
        const sectors = b.sectors && b.sectors.length > 0 ? b.sectors : ALL_SECTORS;
        sectors.forEach((s) => {
          blocked.add(s);
          occupied.add(s);
        });
        if (sectors.length === 3) fullBlock = b;
      }

      return {
        occupiedSectors: Array.from(occupied),
        blockedSectors: Array.from(blocked),
        partialReservations: activeRes,
        fullBlock: fullBlock ?? activeBlocks[0],
      };
    };

    const isModularOptionAvailable = (
      court: Court,
      option: ModularOption,
      dateId: string,
      startHour: number,
      durationHours = 1
    ) => {
      for (let i = 0; i < durationHours; i++) {
        const h = startHour + i;
        if (h < complex.openHour || h >= complex.closeHour) return false;
        const { occupiedSectors } = getOccupiedSectors(court.id, dateId, h);
        const occSet = new Set(occupiedSectors);
        if (option.sectors.some((s) => occSet.has(s))) return false;
      }
      return true;
    };

    const getCourtStatus = (courtId: string, dateId: string, hour: number) => {
      const court = courts.find((c) => c.id === courtId);
      if (court?.modularOptions?.length) {
        const { occupiedSectors, blockedSectors, partialReservations, fullBlock } =
          getOccupiedSectors(courtId, dateId, hour);
        if (blockedSectors.length === 3 && fullBlock) {
          return {
            status: "mantenimiento" as const,
            block: fullBlock,
            occupiedSectors,
            partialReservations,
          };
        }
        if (occupiedSectors.length >= 3) {
          return {
            status: "ocupada" as const,
            reservation: partialReservations[0],
            occupiedSectors,
            partialReservations,
          };
        }
        return {
          status: "disponible" as const,
          occupiedSectors,
          partialReservations,
        };
      }

      const block = blocks.find(
        (b) => b.courtId === courtId && b.dateId === dateId && b.hour === hour
      );
      if (block) {
        return { status: "mantenimiento" as const, block };
      }
      const reservation = reservations.find(
        (r) =>
          r.status !== "cancelada" &&
          r.status !== "no_show" &&
          r.courtId === courtId &&
          r.dateId === dateId &&
          hour >= r.startHour &&
          hour < r.startHour + r.durationHours
      );
      if (reservation) {
        return { status: "ocupada" as const, reservation };
      }
      return { status: "disponible" as const };
    };

    const isRangeAvailable = (
      court: Court,
      dateId: string,
      startHour: number,
      durationHours: number,
      modularOptionId?: string
    ) => {
      if (court.modularOptions?.length) {
        const opt =
          court.modularOptions.find((o) => o.id === modularOptionId) ??
          court.modularOptions[0];
        return isModularOptionAvailable(court, opt, dateId, startHour, durationHours);
      }
      for (let i = 0; i < durationHours; i++) {
        const h = startHour + i;
        if (h < complex.openHour || h >= complex.closeHour) return false;
        const state = getCourtStatus(court.id, dateId, h);
        if (state.status !== "disponible") return false;
      }
      return true;
    };

    const getAvailableCreditForPhone = (phone: string) => {
      const clean = phone.replace(/\D/g, "");
      if (clean.length < 10) return 0;
      return playerCredits
        .filter((c) => c.venueId === complex.id && c.playerPhone === clean && c.remainingAmount > 0)
        .reduce((sum, c) => sum + c.remainingAmount, 0);
    };

    const startWompiHold = (input: Omit<CreateBookingInput, "paymentMethod">) => {
      const court = courts.find((c) => c.id === input.courtId && c.active);
      if (!court) return { ok: false, error: "Cancha no encontrada o inactiva." };

      const modularOpt = court.modularOptions?.length
        ? court.modularOptions.find((o) => o.id === input.modularOptionId)
        : undefined;

      if (court.modularOptions?.length && !modularOpt) {
        return { ok: false, error: "Selecciona un formato disponible (F5, F7/F8 o F10/11)." };
      }

      if (
        !isRangeAvailable(
          court,
          input.dateId,
          input.startHour,
          input.durationHours,
          modularOpt?.id
        )
      ) {
        return {
          ok: false,
          error: modularOpt
            ? `El sector ${modularOpt.shortLabel} se cruza con una reserva activa en ese horario.`
            : "Una de las horas seleccionadas acaba de ser tomada o está bloqueada.",
        };
      }

      let totalPrice = 0;
      for (let i = 0; i < input.durationHours; i++) {
        totalPrice += getCourtPriceForHour(court, input.startHour + i, modularOpt?.id);
      }

      const requiredDeposit =
        input.payDepositOnly === false
          ? totalPrice
          : Math.round((totalPrice * complex.depositPercent) / 100);
      const availCredit = getAvailableCreditForPhone(input.playerPhone);
      const creditApplied = Math.min(availCredit, requiredDeposit);
      const netDepositToCharge = Math.max(0, requiredDeposit - creditApplied);
      const serviceFee =
        complex.wompiPayer === "player" && netDepositToCharge > 0
          ? calculateWompiFee(netDepositToCharge)
          : 0;

      const hold: ActiveHold = {
        courtId: input.courtId,
        dateId: input.dateId,
        startHour: input.startHour,
        durationHours: input.durationHours,
        playerName: input.playerName.trim(),
        playerPhone: input.playerPhone.replace(/\D/g, ""),
        expiresAt: Date.now() + 10 * 60 * 1000,
        depositAmount: requiredDeposit,
        creditApplied,
        serviceFee,
        totalPrice,
        uiSurface: input.uiSurface ?? "2d",
        modularOptionId: modularOpt?.id,
        modularFormat: modularOpt?.format,
        sectors: modularOpt?.sectors,
        courtLabelOverride: modularOpt ? `${court.name} · ${modularOpt.shortLabel}` : undefined,
      };
      setActiveHold(hold);
      return { ok: true, hold };
    };

    const confirmWompiHold = () => {
      if (!activeHold) return null;
      const court = courts.find((c) => c.id === activeHold.courtId);
      if (!court) return null;
      const randomCode = generateReservationCode("CV");
      const newRes: Reservation = {
        id: `res-${Date.now()}`,
        code: randomCode,
        courtId: court.id,
        courtName: activeHold.courtLabelOverride ?? court.name,
        dateId: activeHold.dateId,
        startHour: activeHold.startHour,
        durationHours: activeHold.durationHours,
        playerName: activeHold.playerName,
        playerPhone: activeHold.playerPhone,
        totalPrice: activeHold.totalPrice,
        depositPaid: activeHold.depositAmount,
        serviceFeePaid: activeHold.serviceFee,
        balanceDue: Math.max(0, activeHold.totalPrice - activeHold.depositAmount),
        paymentMethod: "wompi",
        status: "confirmada",
        consentVersion: privacyVersion,
        consentAcceptedAt: new Date().toISOString(),
        origin: "web",
        uiSurface: activeHold.uiSurface ?? "2d",
        createdAt: new Date().toISOString(),
        sectors: activeHold.sectors,
        modularFormat: activeHold.modularFormat,
        modularOptionId: activeHold.modularOptionId,
      };
      setReservations((prev) => [newRes, ...prev]);
      if (activeHold.creditApplied > 0) {
        let rem = activeHold.creditApplied;
        setPlayerCredits((prev) =>
          prev.map((c) => {
            if (rem <= 0 || c.venueId !== complex.id || c.playerPhone !== activeHold.playerPhone) return c;
            const used = Math.min(c.remainingAmount, rem);
            rem -= used;
            return { ...c, remainingAmount: c.remainingAmount - used };
          })
        );
      }
      setActiveHold(null);
      setLastReceipt(newRes);
      postGestionSync({
        type: "create_reservation",
        venueId: complex.id,
        reservation: newRes,
        creditUsed: activeHold.creditApplied,
      });
      return newRes;
    };

    const cancelWompiHold = () => {
      setActiveHold(null);
    };

    const createManualReservation = (
      input: CreateBookingInput & { customDeposit?: number }
    ) => {
      const court = courts.find((c) => c.id === input.courtId);
      if (!court) return { ok: false, error: "Cancha inválida." };

      const modularOpt = court.modularOptions?.length
        ? court.modularOptions.find((o) => o.id === input.modularOptionId) ??
          court.modularOptions.find((o) =>
            isModularOptionAvailable(court, o, input.dateId, input.startHour, input.durationHours)
          )
        : undefined;

      if (
        !isRangeAvailable(
          court,
          input.dateId,
          input.startHour,
          input.durationHours,
          modularOpt?.id
        )
      ) {
        return { ok: false, error: "Ese horario ya está ocupado o bloqueado." };
      }

      let totalPrice = 0;
      for (let i = 0; i < input.durationHours; i++) {
        totalPrice += getCourtPriceForHour(court, input.startHour + i, modularOpt?.id);
      }
      const deposit =
        typeof input.customDeposit === "number"
          ? Math.min(totalPrice, Math.max(0, input.customDeposit))
          : Math.round((totalPrice * complex.depositPercent) / 100);

      const created: Reservation = {
        id: `res-${Date.now()}`,
        code: `CV-${Math.floor(1000 + Math.random() * 8999)}`,
        courtId: court.id,
        courtName: modularOpt ? `${court.name} · ${modularOpt.shortLabel}` : court.name,
        dateId: input.dateId,
        startHour: input.startHour,
        durationHours: input.durationHours,
        playerName: input.playerName.trim() || "Cliente presencial",
        playerPhone: input.playerPhone.replace(/\D/g, "") || "3000000000",
        totalPrice,
        depositPaid: deposit,
        serviceFeePaid: 0,
        balanceDue: Math.max(0, totalPrice - deposit),
        paymentMethod: input.paymentMethod,
        status: deposit > 0 ? "confirmada" : "pendiente",
        notes: "Registro directo en recepción",
        createdAt: new Date().toISOString(),
        sectors: modularOpt?.sectors,
        modularFormat: modularOpt?.format,
        modularOptionId: modularOpt?.id,
      };
      setReservations((prev) => [created, ...prev]);
      pushAudit("manual", `${created.code} · ${created.courtName} (${created.startHour}:00)`);
      postGestionSync({ type: "create_reservation", venueId: complex.id, reservation: created });
      return { ok: true, reservation: created };
    };

    const collectReservationBalance = (reservationId: string, method: PaymentMethod) => {
      const target = reservations.find((r) => r.id === reservationId);
      setReservations((prev) =>
        prev.map((r) => {
          if (r.id !== reservationId) return r;
          return {
            ...r,
            depositPaid: r.totalPrice,
            balanceDue: 0,
            paymentMethod: method,
            status: "confirmada",
          };
        })
      );
      if (target) {
        pushAudit("cobro", `Saldo ${target.code} (${method}) · $${target.balanceDue.toLocaleString("es-CO")}`);
      }
    };

    const cancelReservation = (
      reservationId: string,
      reason: string,
      earlyAnticipated = true
    ) => {
      const target = reservations.find((r) => r.id === reservationId);
      setReservations((prev) =>
        prev.map((r) => {
          if (r.id !== reservationId) return r;
          return {
            ...r,
            status: "cancelada",
            cancelledReason: reason || "Cancelada por recepción",
            reprogrammableCredit: earlyAnticipated ? r.depositPaid : 0,
          };
        })
      );
      if (target) {
        pushAudit(
          "cancelacion",
          `${target.code} cancelada · Motivo: ${reason || "Recepción"}`
        );
      }
      if (lastReceipt?.id === reservationId) {
        setLastReceipt((prev) =>
          prev
            ? {
                ...prev,
                status: "cancelada",
                cancelledReason: reason || "Cancelación anticipada",
                reprogrammableCredit: earlyAnticipated ? prev.depositPaid : 0,
              }
            : null
        );
      }
      if (target) {
        setAiRescueTrigger({
          cancelledReservation: target,
          suggestedCaptains: [
            {
              name: "Mateo Silva · FC Norte",
              phone: "312 884 1920",
              affinity: "92% juega noches",
            },
            {
              name: "Carlos Ortiz · Titanes F7",
              phone: "315 229 8841",
              affinity: "Buscó turno ayer",
            },
            {
              name: "Diego Pardo · Relámpago",
              phone: "301 510 7723",
              affinity: "Capitán frecuente",
            },
          ],
          rescued: false,
        });
      }
    };

    const rescheduleReservation = (
      reservationId: string,
      newCourtId: string,
      newHour: number
    ) => {
      const res = reservations.find((r) => r.id === reservationId);
      const court = courts.find((c) => c.id === newCourtId);
      if (!res || !court) return false;
      const keepModular = newCourtId === res.courtId && Boolean(res.modularOptionId);
      if (
        !isRangeAvailable(
          court,
          res.dateId,
          newHour,
          1,
          keepModular ? res.modularOptionId : undefined
        )
      ) {
        return false;
      }

      const newPrice = getCourtPriceForHour(
        court,
        newHour,
        keepModular ? res.modularOptionId : undefined
      );
      const credit = res.reprogrammableCredit ?? res.depositPaid;
      const updated: Reservation = {
        ...res,
        courtId: court.id,
        courtName: keepModular ? res.courtName : court.name,
        startHour: newHour,
        durationHours: 1,
        totalPrice: newPrice,
        depositPaid: Math.min(newPrice, credit),
        balanceDue: Math.max(0, newPrice - credit),
        status: "confirmada",
        cancelledReason: undefined,
        reprogrammableCredit: 0,
        sectors: keepModular ? res.sectors : undefined,
        modularFormat: keepModular ? res.modularFormat : undefined,
        modularOptionId: keepModular ? res.modularOptionId : undefined,
        notes: `Reprogramada desde ${res.startHour}:00`,
      };
      setReservations((prev) => prev.map((r) => (r.id === reservationId ? updated : r)));
      if (lastReceipt?.id === reservationId) setLastReceipt(updated);
      pushAudit("reprogramacion", `${res.code} movida a ${court.shortName} · ${newHour}:00`);
      return true;
    };

    const toggleBlock = (
      courtId: string,
      dateId: string,
      hour: number,
      reason?: string
    ) => {
      const court = courts.find((c) => c.id === courtId);
      const exists = blocks.find(
        (b) => b.courtId === courtId && b.dateId === dateId && b.hour === hour
      );
      if (exists) {
        setBlocks((prev) => prev.filter((b) => b.id !== exists.id));
        pushAudit("bloqueo", `Desbloqueada ${court?.shortName ?? courtId} (${hour}:00)`);
      } else {
        const blockReason = reason || "Mantenimiento / clima";
        setBlocks((prev) => [
          ...prev,
          {
            id: `blk-${Date.now()}`,
            courtId,
            dateId,
            hour,
            reason: blockReason,
          },
        ]);
        pushAudit("bloqueo", `Bloqueada ${court?.shortName ?? courtId} (${hour}:00): ${blockReason}`);
      }
    };

    const moveCourtLayout = (
      courtId: string,
      dx: number,
      dy: number,
      rotate = false
    ) => {
      setCourts((prev) =>
        prev.map((c) => {
          if (c.id !== courtId) return c;
          const nextW = rotate ? c.h : c.w;
          const nextH = rotate ? c.w : c.h;
          const nextX = Math.max(24, Math.min(956 - nextW, Math.round(c.x + dx)));
          const nextY = Math.max(18, Math.min(604 - nextH, Math.round(c.y + dy)));
          if (rotate) {
            return {
              ...c,
              x: nextX,
              y: nextY,
              w: nextW,
              h: nextH,
              rotation: c.rotation === 0 ? 90 : 0,
            };
          }
          return { ...c, x: nextX, y: nextY };
        })
      );
    };

    const setCourtPosition = (courtId: string, x: number, y: number) => {
      setCourts((prev) =>
        prev.map((c) => {
          if (c.id !== courtId) return c;
          const nextX = Math.max(24, Math.min(956 - c.w, Math.round(x)));
          const nextY = Math.max(18, Math.min(604 - c.h, Math.round(y)));
          return { ...c, x: nextX, y: nextY };
        })
      );
    };

    const resetVenueLayout = () => {
      const target = VENUES.find((v) => v.complex.id === selectedVenueId) ?? VENUES[0];
      setCourts(target.courts);
    };

    const simulateAiRescue = () => {
      if (!aiRescueTrigger || aiRescueTrigger.rescued) return;
      const orig = aiRescueTrigger.cancelledReservation;
      const rescuedRes: Reservation = {
        id: `res-ia-${Date.now()}`,
        code: `IA-${Math.floor(1000 + Math.random() * 8999)}`,
        courtId: orig.courtId,
        courtName: orig.courtName,
        dateId: orig.dateId,
        startHour: orig.startHour,
        durationHours: 1,
        playerName: "Mateo Silva · Rescate IA",
        playerPhone: "3128841920",
        totalPrice: orig.totalPrice,
        depositPaid: Math.round((orig.totalPrice * complex.depositPercent) / 100),
        serviceFeePaid: 0,
        balanceDue:
          orig.totalPrice - Math.round((orig.totalPrice * complex.depositPercent) / 100),
        paymentMethod: "wompi",
        status: "confirmada",
        notes: "Recuperada automáticamente desde lista de espera WhatsApp",
        createdAt: new Date().toISOString(),
        sectors: orig.sectors,
        modularFormat: orig.modularFormat,
        modularOptionId: orig.modularOptionId,
      };
      setReservations((prev) => [rescuedRes, ...prev]);
      setAiRescueTrigger((prev) => (prev ? { ...prev, rescued: true } : null));
    };

    const dismissAiRescue = () => setAiRescueTrigger(null);

    const resetDemo = () => {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(getVenueStorageKey(selectedVenueId));
      }
      applyVenue(selectedVenueId, false, true);
    };

    const visibleVenues = VENUES.filter((v) => !suspendedVenueIds.includes(v.complex.id));

    const playerSelfManage: StadiumContextValue["playerSelfManage"] = ({
      reservationId,
      operation,
      newHour,
    }) => {
      const target = reservations.find((r) => r.id === reservationId);
      if (!target) return { ok: false, message: "Reserva no encontrada." };

      if (operation === "cancel") {
        const hoursLeft = hoursUntilSlot(target.dateId, target.startHour);
        const keepCredit = hoursLeft >= (complex.cancelWindowHours ?? 24);
        cancelReservation(
          target.id,
          "Cancelación autogestionada por el jugador (OTP)",
          keepCredit
        );
        postGestionSync({
          type: "player_self_manage",
          venueId: complex.id,
          reservationId: target.id,
          operation: "cancel",
        });
        return {
          ok: true,
          message: keepCredit
            ? `Cancelada antes de ${complex.cancelWindowHours ?? 24}h: tu abono pasó a Saldo a favor.`
            : `Cancelada dentro de la ventana de ${complex.cancelWindowHours ?? 24}h: abono retenido según política.`,
        };
      }

      if (target.rescheduledOnce) {
        return { ok: false, message: "Ya usaste tu única reprogramación permitida (RN-07)." };
      }
      if (typeof newHour !== "number") {
        return { ok: false, message: "Selecciona una nueva hora." };
      }
      const court = courts.find((c) => c.id === target.courtId);
      const ok = rescheduleReservation(target.id, target.courtId, newHour);
      if (!ok || !court) {
        return { ok: false, message: "Ese nuevo horario no está disponible." };
      }
      const newPrice = getCourtPriceForHour(court, newHour, target.modularOptionId);
      postGestionSync({
        type: "player_self_manage",
        venueId: complex.id,
        reservationId: target.id,
        operation: "reschedule",
        newCourtId: target.courtId,
        newCourtName: target.courtName,
        newHour,
        newTotalPrice: newPrice,
      });
      return { ok: true, message: `Reserva reprogramada a las ${newHour}:00.` };
    };

    return {
      venues: VENUES,
      visibleVenues,
      playerCredits,
      privacyVersion,
      getAvailableCreditForPhone,
      playerSelfManage,
      selectedVenueId,
      venueGateOpen,
      venueTransition,
      setVenueGateOpen,
      selectVenue: (venueId: string) => {
        const target = VENUES.find((v) => v.complex.id === venueId) ?? VENUES[0];
        if (transitionTimersRef.current.exit) {
          clearTimeout(transitionTimersRef.current.exit);
        }
        if (transitionTimersRef.current.clear) {
          clearTimeout(transitionTimersRef.current.clear);
        }
        setVenueTransition({
          id: Date.now(),
          kind: "venue",
          venueId: target.complex.id,
          name: target.complex.name,
          city: target.complex.city,
          courtsCount: target.courts.length,
          sportsSummary: target.sportsSummary,
          phase: "loading",
        });
        applyVenue(venueId, true);
        transitionTimersRef.current.exit = setTimeout(() => {
          setVenueTransition((prev) => (prev ? { ...prev, phase: "exiting" } : null));
        }, 900);
        transitionTimersRef.current.clear = setTimeout(() => {
          setVenueTransition(null);
        }, 1220);
      },
      triggerViewLoading: (viewTitle: string, viewSubtitle?: string) => {
        if (transitionTimersRef.current.exit) {
          clearTimeout(transitionTimersRef.current.exit);
        }
        if (transitionTimersRef.current.clear) {
          clearTimeout(transitionTimersRef.current.clear);
        }
        setVenueTransition({
          id: Date.now(),
          kind: "view",
          venueId: complex.id,
          name: complex.name,
          city: complex.city,
          courtsCount: courts.length,
          sportsSummary: [],
          viewTitle,
          viewSubtitle: viewSubtitle ?? "Sincronizando disponibilidad en vivo…",
          phase: "loading",
        });
        transitionTimersRef.current.exit = setTimeout(() => {
          setVenueTransition((prev) => (prev ? { ...prev, phase: "exiting" } : null));
        }, 760);
        transitionTimersRef.current.clear = setTimeout(() => {
          setVenueTransition(null);
        }, 1060);
      },
      complex,
      courts,
      zones,
      reservations,
      blocks,
      todayDateId,
      selectedDate,
      selectedHour,
      selectedCourtId,
      activeHold,
      lastReceipt,
      aiRescueTrigger,
      hourInquiries,
      staffEvents,
      recordHourInquiry,
      setSelectedDate,
      setSelectedHour: (hour: number) => {
        setSelectedHour(hour);
        recordHourInquiry(hour);
      },
      setSelectedCourtId,
      setWompiPayer: (wompiPayer) => setComplex((prev) => ({ ...prev, wompiPayer })),
      setDepositPercent: (depositPercent) =>
        setComplex((prev) => ({ ...prev, depositPercent })),
      getCourtPriceForHour,
      getOccupiedSectors,
      isModularOptionAvailable,
      getCourtStatus,
      isRangeAvailable,
      startWompiHold,
      confirmWompiHold,
      cancelWompiHold,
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
      setLastReceipt,
      resetDemo,
    };
  }, [
    selectedVenueId,
    venueGateOpen,
    venueTransition,
    complex,
    courts,
    zones,
    reservations,
    blocks,
    todayDateId,
    selectedDate,
    selectedHour,
    selectedCourtId,
    activeHold,
    lastReceipt,
    aiRescueTrigger,
    hourInquiries,
    staffEvents,
    playerCredits,
    privacyVersion,
    suspendedVenueIds,
  ]);

  return <StadiumContext.Provider value={value}>{children}</StadiumContext.Provider>;
}

export function useStadium() {
  const ctx = useContext(StadiumContext);
  if (!ctx) throw new Error("useStadium debe usarse dentro de StadiumProvider");
  return ctx;
}
