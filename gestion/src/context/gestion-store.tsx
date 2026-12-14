"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  CashShift,
  Court,
  DATES,
  DEFAULT_TODAY_ID,
  PaymentMethod,
  PitchFormat,
  PitchSectorId,
  Reservation,
  SharedPrototypeStore,
  StaffRole,
  StaffUser,
  SubscriptionStatus,
  TenantClient,
  VenueOperationalState,
  VenuePlan,
  WompiFeePayer,
  createInitialSharedStore,
} from "@/data/seed";
import type { SyncAction } from "@/lib/shared-file-store";
import { calculateWompiFee, generateReservationCode } from "@/lib/utils";
import { CourtStatus, getCourtPriceForHour, getCourtStatusAtSlot, isCourtRangeAvailable } from "@/lib/domain";

const SESSION_STORAGE_KEY = "cv_gestion_session_v1";

export type SyncStatus = "syncing" | "live" | "offline";

interface LoginResult {
  ok: boolean;
  error?: string;
  role?: StaffRole;
  mustChangePassword?: boolean;
}

interface GestionStoreContextValue {
  store: SharedPrototypeStore;
  user: StaffUser | null;
  authReady: boolean;
  syncStatus: SyncStatus;
  selectedVenueId: string;
  setSelectedVenueId: (venueId: string) => void;
  selectedDateId: string;
  setSelectedDateId: (dateId: string) => void;
  activeVenue: VenueOperationalState;
  accessibleVenues: VenueOperationalState[];
  activeShift: CashShift | null;
  pendingArqueoShifts: CashShift[];
  login: (email: string, password: string) => LoginResult;
  logout: () => void;
  changeFirstPassword: (newPassword: string) => Promise<void>;
  getCourtStatus: (
    courtId: string,
    dateId: string,
    hour: number
  ) => { status: CourtStatus; reservation?: Reservation; reservationsCount: number };
  isRangeAvailable: (
    courtId: string,
    dateId: string,
    startHour: number,
    durationHours: number,
    sectors?: PitchSectorId[],
    ignoreReservationId?: string
  ) => boolean;
  openShift: (openingBase: number, contingencyReason?: string) => Promise<void>;
  closeShift: (shiftId: string, countedCash: number, isAdminArqueo?: boolean) => Promise<void>;
  createManualBooking: (params: {
    courtId: string;
    dateId: string;
    startHour: number;
    durationHours: number;
    playerName: string;
    playerPhone: string;
    method: PaymentMethod;
    paymentReference?: string;
    paidFull: boolean;
    notes?: string;
    modularOptionId?: string;
    sectors?: PitchSectorId[];
    modularFormat?: PitchFormat;
  }) => Promise<{ ok: boolean; error?: string; reservation?: Reservation }>;
  cancelBooking: (reservationId: string, reason: string) => Promise<void>;
  markNoShow: (reservationId: string) => Promise<void>;
  batchIncidentAction: (params: {
    reservationIds: string[];
    reason: string;
    blockSlots?: Array<{ courtId: string; dateId: string; hour: number }>;
  }) => Promise<void>;
  markPlayerNotified: (reservationId: string) => Promise<void>;
  rescheduleBooking: (params: {
    reservationId: string;
    newCourtId: string;
    newHour: number;
    keepModular: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  collectBalance: (reservationId: string, method: PaymentMethod, paymentReference?: string) => Promise<void>;
  toggleCheckIn: (reservationId: string) => Promise<void>;
  toggleCourtBlock: (courtId: string, dateId: string, hour: number, reason: string) => Promise<void>;
  requestRefund: (params: {
    reservationId: string;
    method: "efectivo" | "wompi" | "saldo";
    reason: string;
    isVenueFault: boolean;
  }) => Promise<void>;
  resolveRefund: (params: {
    refundId: string;
    decision: "aprobada" | "rechazada";
    wompiRefundRef?: string;
    resolutionNote?: string;
  }) => Promise<void>;
  scheduleMaintenance: (params: {
    courtId: string;
    startDateId: string;
    endDateId: string;
    reason: string;
  }) => Promise<void>;
  requestPlanUpgrade: (venueId: string) => Promise<void>;
  updateAdminPolicies: (
    venueId: string,
    patch: {
      depositPercent?: number;
      wompiPayer?: WompiFeePayer;
      openHour?: number;
      closeHour?: number;
      cancelWindowHours?: number;
      graceMinutesNoShow?: number;
      creditValidityDays?: number;
      cashDiffThreshold?: number;
      courts?: Court[];
    }
  ) => Promise<void>;
  upsertEmployee: (employee: StaffUser) => Promise<void>;
  toggleEmployeeActive: (employeeId: string) => Promise<void>;
  logExportAudit: (scopeLabel: string) => Promise<void>;
  superadminUpsertClient: (client: TenantClient, adminUser?: StaffUser) => Promise<void>;
  superadminToggleClient: (clientId: string) => Promise<void>;
  superadminCreateVenue: (venue: VenueOperationalState) => Promise<void>;
  superadminUpdateSubscription: (params: {
    venueId: string;
    plan: VenuePlan;
    subscriptionStatus: SubscriptionStatus;
    monthlyFeeCOP: number;
  }) => Promise<void>;
  superadminLogSupportAccess: (venueId: string, reason: string) => Promise<void>;
  superadminUpdatePrivacy: (privacyVersion: string) => Promise<void>;
  superadminResetDemoClient: (clientId: string) => Promise<void>;
  refreshNow: () => Promise<void>;
}

const GestionStoreContext = createContext<GestionStoreContextValue | null>(null);

export function GestionStoreProvider({ children }: { children: React.ReactNode }) {
  const [store, setStore] = useState<SharedPrototypeStore>(() => createInitialSharedStore());
  const [user, setUser] = useState<StaffUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("syncing");
  const [selectedVenueId, setSelectedVenueIdState] = useState<string>("monaco-club");
  const [selectedDateId, setSelectedDateId] = useState<string>(DATES[0]?.id ?? DEFAULT_TODAY_ID);
  const mountedRef = useRef(true);

  const fetchLatestStore = useCallback(async () => {
    try {
      const res = await fetch("/api/sync", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { store?: SharedPrototypeStore };
      if (data.store && mountedRef.current) {
        setStore(data.store);
        setSyncStatus("live");
      }
    } catch {
      if (mountedRef.current) {
        setSyncStatus("offline");
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const initTimer = window.setTimeout(() => {
      try {
        const savedUserId = window.localStorage.getItem(SESSION_STORAGE_KEY);
        if (savedUserId) {
          setStore((curr) => {
            const found = curr.employees.find((e) => e.id === savedUserId && e.active);
            const clientActive =
              !found?.clientId || (curr.clients[found.clientId]?.active ?? true);
            if (found && clientActive) {
              setUser(found);
              if (found.venueIds[0] && curr.venues[found.venueIds[0]]) {
                setSelectedVenueIdState(found.venueIds[0]);
              }
            }
            return curr;
          });
        }
      } catch {
        // Ignorar
      } finally {
        setAuthReady(true);
      }
      void fetchLatestStore();
    }, 0);

    const interval = window.setInterval(() => {
      void fetchLatestStore();
    }, 2500);

    return () => {
      mountedRef.current = false;
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, [fetchLatestStore]);

  // Mantener sincronizada la sesión activa si el admin suspende un empleado o el superadmin suspende un cliente
  useEffect(() => {
    if (!user) return;
    const latestUser = store.employees.find((e) => e.id === user.id);
    const clientActive =
      !latestUser?.clientId || (store.clients[latestUser.clientId]?.active ?? true);
    if (!latestUser || !latestUser.active || !clientActive) {
      const timer = window.setTimeout(() => {
        setUser(null);
        try {
          window.localStorage.removeItem(SESSION_STORAGE_KEY);
        } catch {
          // noop
        }
      }, 0);
      return () => window.clearTimeout(timer);
    }
    if (latestUser.mustChangePassword !== user.mustChangePassword) {
      const timer = window.setTimeout(() => setUser(latestUser), 0);
      return () => window.clearTimeout(timer);
    }
  }, [store.clients, store.employees, user]);

  const dispatchAction = useCallback(async (action: SyncAction) => {
    try {
      const res = await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { store?: SharedPrototypeStore };
      if (data.store && mountedRef.current) {
        setStore(data.store);
        setSyncStatus("live");
      }
    } catch {
      if (mountedRef.current) setSyncStatus("offline");
    }
  }, []);

  const accessibleVenues = useMemo(() => {
    const all = Object.values(store.venues);
    if (!user || user.role === "superadmin") return all;
    const byClient = user.clientId
      ? all.filter((v) => v.complex.clientId === user.clientId)
      : all;
    if (user.role === "admin") return byClient;
    // EMP-02: 1 sola sede por empleado
    const singleVenueId = user.venueIds[0];
    return byClient.filter((v) => v.complex.id === singleVenueId);
  }, [store.venues, user]);

  const effectiveVenueId = useMemo(() => {
    if (user && user.role === "empleado") {
      const single = user.venueIds[0];
      if (single && store.venues[single]) return single;
    }
    if (accessibleVenues.some((v) => v.complex.id === selectedVenueId)) {
      return selectedVenueId;
    }
    return accessibleVenues[0]?.complex.id ?? Object.keys(store.venues)[0] ?? "monaco-club";
  }, [accessibleVenues, selectedVenueId, store.venues, user]);

  const activeVenue = store.venues[effectiveVenueId] ?? Object.values(store.venues)[0];

  const activeShift = useMemo(
    () =>
      store.shifts.find((s) => s.venueId === activeVenue.complex.id && s.status === "abierto") ??
      null,
    [activeVenue.complex.id, store.shifts]
  );

  const pendingArqueoShifts = useMemo(
    () => store.shifts.filter((s) => s.status === "pendiente_arqueo"),
    [store.shifts]
  );

  const setSelectedVenueId = useCallback(
    (venueId: string) => {
      if (user && user.role === "empleado" && user.venueIds[0] !== venueId) return;
      if (store.venues[venueId]) setSelectedVenueIdState(venueId);
    },
    [store.venues, user]
  );

  const login = useCallback(
    (email: string, password: string): LoginResult => {
      const normalized = email.trim().toLowerCase();
      const matched = store.employees.find(
        (emp) => emp.email.trim().toLowerCase() === normalized && emp.password === password
      );
      if (!matched) {
        return { ok: false, error: "Correo o contraseña incorrectos." };
      }
      if (!matched.active) {
        return { ok: false, error: "Este usuario está suspendido." };
      }
      if (matched.clientId && store.clients[matched.clientId] && !store.clients[matched.clientId].active) {
        return { ok: false, error: "La cuenta del complejo está suspendida por Plataforma." };
      }
      setUser(matched);
      if (matched.venueIds[0] && store.venues[matched.venueIds[0]]) {
        setSelectedVenueIdState(matched.venueIds[0]);
      }
      try {
        window.localStorage.setItem(SESSION_STORAGE_KEY, matched.id);
      } catch {
        // noop
      }
      return {
        ok: true,
        role: matched.role,
        mustChangePassword: Boolean(matched.mustChangePassword),
      };
    },
    [store.clients, store.employees, store.venues]
  );

  const logout = useCallback(() => {
    setUser(null);
    try {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // noop
    }
  }, []);

  const changeFirstPassword = useCallback(
    async (newPassword: string) => {
      if (!user) return;
      await dispatchAction({
        type: "change_first_password",
        employeeId: user.id,
        newPassword,
      });
    },
    [dispatchAction, user]
  );

  const getCourtStatus = useCallback(
    (courtId: string, dateId: string, hour: number) => {
      const res = getCourtStatusAtSlot(activeVenue, courtId, dateId, hour);
      return {
        status: res.status,
        reservation: res.reservation,
        reservationsCount: res.reservationsCount,
      };
    },
    [activeVenue]
  );

  const isRangeAvailable = useCallback(
    (
      courtId: string,
      dateId: string,
      startHour: number,
      durationHours: number,
      sectors?: PitchSectorId[],
      ignoreReservationId?: string
    ) => isCourtRangeAvailable(activeVenue, courtId, dateId, startHour, durationHours, sectors, ignoreReservationId),
    [activeVenue]
  );

  const openShift = useCallback(
    async (openingBase: number, contingencyReason?: string) => {
      if (!user) return;
      await dispatchAction({
        type: "open_shift",
        venueId: activeVenue.complex.id,
        openedById: user.id,
        openedByName: user.name,
        actorRole: user.role,
        openingBase,
        isContingencyOwner: user.role === "admin",
        contingencyReason,
      });
    },
    [activeVenue.complex.id, dispatchAction, user]
  );

  const closeShift = useCallback(
    async (shiftId: string, countedCash: number, isAdminArqueo = false) => {
      await dispatchAction({
        type: "close_shift",
        shiftId,
        countedCash,
        closedByName: user?.name ?? "Operador",
        actorRole: user?.role ?? "empleado",
        isAdminArqueo,
      });
    },
    [dispatchAction, user]
  );

  const createManualBooking: GestionStoreContextValue["createManualBooking"] = useCallback(
    async ({
      courtId,
      dateId,
      startHour,
      durationHours,
      playerName,
      playerPhone,
      method,
      paymentReference,
      paidFull,
      notes,
      modularOptionId,
      sectors,
      modularFormat,
    }) => {
      if (!activeShift) {
        return { ok: false, error: "Debes abrir tu caja de turno antes de registrar reservas manuales." };
      }
      if ((method === "transferencia" || method === "datafono") && !paymentReference?.trim()) {
        return { ok: false, error: "Ingresa el número de comprobante o voucher (RN-09)." };
      }
      const court = activeVenue.courts.find((c) => c.id === courtId);
      if (!court) return { ok: false, error: "Cancha no encontrada." };
      if (!isCourtRangeAvailable(activeVenue, courtId, dateId, startHour, durationHours, sectors)) {
        return { ok: false, error: "Ese horario o sector ya está ocupado o bloqueado." };
      }

      let totalPrice = 0;
      for (let h = startHour; h < startHour + durationHours; h += 1) {
        totalPrice += getCourtPriceForHour(court, h, modularOptionId);
      }
      const depositPaid = paidFull
        ? totalPrice
        : Math.round((totalPrice * activeVenue.complex.depositPercent) / 100);
      const serviceFeePaid =
        method === "wompi" && activeVenue.complex.wompiPayer === "player"
          ? calculateWompiFee(depositPaid)
          : 0;
      const option = court.modularOptions?.find((o) => o.id === modularOptionId);

      const newReservation: Reservation = {
        id: `res-${Date.now().toString().slice(-6)}`,
        code: generateReservationCode("MC"),
        courtId: court.id,
        courtName: option ? `${court.shortName} · ${option.shortLabel}` : court.name,
        dateId,
        startHour,
        durationHours,
        playerName: playerName.trim(),
        playerPhone: playerPhone.replace(/\D/g, ""),
        totalPrice,
        depositPaid,
        serviceFeePaid,
        balanceDue: Math.max(0, totalPrice - depositPaid),
        paymentMethod: method,
        paymentReference: paymentReference?.trim() || undefined,
        status: depositPaid > 0 ? "confirmada" : "pendiente",
        checkedIn: false,
        notes: notes?.trim() || "Registro manual en recepción",
        consentVersion: store.privacyVersion,
        consentAcceptedAt: new Date().toISOString(),
        origin: "mostrador",
        createdAt: new Date().toISOString(),
        sectors,
        modularFormat,
        modularOptionId,
      };

      await dispatchAction({
        type: "create_reservation",
        venueId: activeVenue.complex.id,
        reservation: newReservation,
        actorName: user?.name ?? "Recepción",
        actorRole: user?.role ?? "empleado",
        shiftId: activeShift.id,
      });

      return { ok: true, reservation: newReservation };
    },
    [activeShift, activeVenue, dispatchAction, store.privacyVersion, user]
  );

  const cancelBooking = useCallback(
    async (reservationId: string, reason: string) => {
      await dispatchAction({
        type: "cancel_reservation",
        venueId: activeVenue.complex.id,
        reservationId,
        reason,
        actorName: user?.name ?? "Operador",
        actorRole: user?.role ?? "empleado",
        shiftId: activeShift?.id,
      });
    },
    [activeShift?.id, activeVenue.complex.id, dispatchAction, user]
  );

  const markNoShow = useCallback(
    async (reservationId: string) => {
      await dispatchAction({
        type: "mark_noshow",
        venueId: activeVenue.complex.id,
        reservationId,
        actorName: user?.name ?? "Operador",
        actorRole: user?.role ?? "empleado",
        shiftId: activeShift?.id,
      });
    },
    [activeShift?.id, activeVenue.complex.id, dispatchAction, user]
  );

  const batchIncidentAction = useCallback(
    async (params: {
      reservationIds: string[];
      reason: string;
      blockSlots?: Array<{ courtId: string; dateId: string; hour: number }>;
    }) => {
      await dispatchAction({
        type: "batch_incident_action",
        venueId: activeVenue.complex.id,
        reservationIds: params.reservationIds,
        reason: params.reason,
        blockSlots: params.blockSlots,
        actorName: user?.name ?? "Operador",
        actorRole: user?.role ?? "empleado",
        shiftId: activeShift?.id,
      });
    },
    [activeShift?.id, activeVenue.complex.id, dispatchAction, user]
  );

  const markPlayerNotified = useCallback(
    async (reservationId: string) => {
      await dispatchAction({
        type: "mark_player_notified",
        venueId: activeVenue.complex.id,
        reservationId,
        actorName: user?.name ?? "Operador",
        actorRole: user?.role ?? "empleado",
      });
    },
    [activeVenue.complex.id, dispatchAction, user]
  );

  const rescheduleBooking: GestionStoreContextValue["rescheduleBooking"] = useCallback(
    async ({ reservationId, newCourtId, newHour, keepModular }) => {
      const target = activeVenue.reservations.find((r) => r.id === reservationId);
      const newCourt = activeVenue.courts.find((c) => c.id === newCourtId);
      if (!target || !newCourt) return { ok: false, error: "Reserva o cancha no encontrada." };

      const targetSectors = keepModular && newCourt.sport === "futbol_modular" ? target.sectors : undefined;
      if (
        !isCourtRangeAvailable(
          activeVenue,
          newCourtId,
          target.dateId,
          newHour,
          target.durationHours,
          targetSectors,
          reservationId
        )
      ) {
        return { ok: false, error: "La nueva franja elegida está ocupada o bloqueada." };
      }

      const modOptId = keepModular && newCourt.sport === "futbol_modular" ? target.modularOptionId : undefined;
      let newTotalPrice = 0;
      for (let h = newHour; h < newHour + target.durationHours; h += 1) {
        newTotalPrice += getCourtPriceForHour(newCourt, h, modOptId);
      }

      const newCourtName =
        modOptId && newCourt.modularOptions
          ? `${newCourt.shortName} · ${newCourt.modularOptions.find((o) => o.id === modOptId)?.shortLabel ?? ""}`
          : newCourt.name;

      await dispatchAction({
        type: "reschedule_reservation",
        venueId: activeVenue.complex.id,
        reservationId,
        newCourtId,
        newCourtName,
        newHour,
        newTotalPrice,
        keepModular,
        actorName: user?.name ?? "Operador",
        actorRole: user?.role ?? "empleado",
      });
      return { ok: true };
    },
    [activeVenue, dispatchAction, user]
  );

  const collectBalance = useCallback(
    async (reservationId: string, method: PaymentMethod, paymentReference?: string) => {
      await dispatchAction({
        type: "collect_balance",
        venueId: activeVenue.complex.id,
        reservationId,
        method,
        paymentReference,
        actorName: user?.name ?? "Operador",
        actorRole: user?.role ?? "empleado",
        shiftId: activeShift?.id,
      });
    },
    [activeShift?.id, activeVenue.complex.id, dispatchAction, user]
  );

  const toggleCheckIn = useCallback(
    async (reservationId: string) => {
      await dispatchAction({
        type: "toggle_checkin",
        venueId: activeVenue.complex.id,
        reservationId,
        actorName: user?.name ?? "Operador",
        actorRole: user?.role ?? "empleado",
      });
    },
    [activeVenue.complex.id, dispatchAction, user]
  );

  const toggleCourtBlock = useCallback(
    async (courtId: string, dateId: string, hour: number, reason: string) => {
      await dispatchAction({
        type: "toggle_block",
        venueId: activeVenue.complex.id,
        courtId,
        dateId,
        hour,
        reason,
        actorName: user?.name ?? "Operador",
        actorRole: user?.role ?? "empleado",
      });
    },
    [activeVenue.complex.id, dispatchAction, user]
  );

  const requestRefund = useCallback(
    async (params: {
      reservationId: string;
      method: "efectivo" | "wompi" | "saldo";
      reason: string;
      isVenueFault: boolean;
    }) => {
      await dispatchAction({
        type: "request_refund",
        venueId: activeVenue.complex.id,
        reservationId: params.reservationId,
        method: params.method,
        reason: params.reason,
        isVenueFault: params.isVenueFault,
        actorName: user?.name ?? "Empleado",
        actorRole: user?.role ?? "empleado",
      });
    },
    [activeVenue.complex.id, dispatchAction, user]
  );

  const resolveRefund = useCallback(
    async (params: {
      refundId: string;
      decision: "aprobada" | "rechazada";
      wompiRefundRef?: string;
      resolutionNote?: string;
    }) => {
      await dispatchAction({
        type: "resolve_refund",
        refundId: params.refundId,
        decision: params.decision,
        wompiRefundRef: params.wompiRefundRef,
        resolutionNote: params.resolutionNote,
        actorName: user?.name ?? "Administrador",
        actorRole: user?.role ?? "admin",
      });
    },
    [dispatchAction, user]
  );

  const scheduleMaintenance = useCallback(
    async (params: { courtId: string; startDateId: string; endDateId: string; reason: string }) => {
      await dispatchAction({
        type: "schedule_maintenance",
        venueId: activeVenue.complex.id,
        courtId: params.courtId,
        startDateId: params.startDateId,
        endDateId: params.endDateId,
        reason: params.reason,
        actorName: user?.name ?? "Administrador",
        actorRole: user?.role ?? "admin",
      });
    },
    [activeVenue.complex.id, dispatchAction, user]
  );

  const requestPlanUpgrade = useCallback(
    async (venueId: string) => {
      await dispatchAction({
        type: "request_plan_upgrade",
        venueId,
        actorName: user?.name ?? "Administrador",
      });
    },
    [dispatchAction, user]
  );

  const updateAdminPolicies: GestionStoreContextValue["updateAdminPolicies"] = useCallback(
    async (venueId, patch) => {
      await dispatchAction({
        type: "update_venue_settings",
        venueId,
        ...patch,
        actorName: user?.name ?? "Administrador",
        actorRole: user?.role ?? "admin",
      });
    },
    [dispatchAction, user]
  );

  const upsertEmployee = useCallback(
    async (employee: StaffUser) => {
      await dispatchAction({
        type: "upsert_employee",
        employee,
        actorName: user?.name ?? "Administrador",
      });
    },
    [dispatchAction, user]
  );

  const toggleEmployeeActive = useCallback(
    async (employeeId: string) => {
      await dispatchAction({
        type: "toggle_employee_active",
        employeeId,
        actorName: user?.name ?? "Administrador",
      });
    },
    [dispatchAction, user]
  );

  const logExportAudit = useCallback(
    async (scopeLabel: string) => {
      await dispatchAction({
        type: "log_export_audit",
        venueId: activeVenue.complex.id,
        scopeLabel,
        actorName: user?.name ?? "Administrador",
      });
    },
    [activeVenue.complex.id, dispatchAction, user]
  );

  const superadminUpsertClient = useCallback(
    async (client: TenantClient, adminUser?: StaffUser) => {
      await dispatchAction({
        type: "superadmin_upsert_client",
        client,
        adminUser,
        actorName: user?.name ?? "Superadmin",
      });
    },
    [dispatchAction, user]
  );

  const superadminToggleClient = useCallback(
    async (clientId: string) => {
      await dispatchAction({
        type: "superadmin_toggle_client",
        clientId,
        actorName: user?.name ?? "Superadmin",
      });
    },
    [dispatchAction, user]
  );

  const superadminCreateVenue = useCallback(
    async (venue: VenueOperationalState) => {
      await dispatchAction({
        type: "superadmin_create_venue",
        venue,
        actorName: user?.name ?? "Superadmin",
      });
    },
    [dispatchAction, user]
  );

  const superadminUpdateSubscription = useCallback(
    async (params: {
      venueId: string;
      plan: VenuePlan;
      subscriptionStatus: SubscriptionStatus;
      monthlyFeeCOP: number;
    }) => {
      await dispatchAction({
        type: "superadmin_update_subscription",
        ...params,
        actorName: user?.name ?? "Superadmin",
      });
    },
    [dispatchAction, user]
  );

  const superadminLogSupportAccess = useCallback(
    async (venueId: string, reason: string) => {
      await dispatchAction({
        type: "superadmin_log_support_access",
        venueId,
        reason,
        actorName: user?.name ?? "Superadmin",
      });
    },
    [dispatchAction, user]
  );

  const superadminUpdatePrivacy = useCallback(
    async (privacyVersion: string) => {
      await dispatchAction({
        type: "superadmin_update_privacy",
        privacyVersion,
        actorName: user?.name ?? "Superadmin",
      });
    },
    [dispatchAction, user]
  );

  const superadminResetDemoClient = useCallback(
    async (clientId: string) => {
      await dispatchAction({
        type: "superadmin_reset_demo_client",
        clientId,
        actorName: user?.name ?? "Superadmin",
      });
    },
    [dispatchAction, user]
  );

  const value = useMemo<GestionStoreContextValue>(
    () => ({
      store,
      user,
      authReady,
      syncStatus,
      selectedVenueId: effectiveVenueId,
      setSelectedVenueId,
      selectedDateId,
      setSelectedDateId,
      activeVenue,
      accessibleVenues,
      activeShift,
      pendingArqueoShifts,
      login,
      logout,
      changeFirstPassword,
      getCourtStatus,
      isRangeAvailable,
      openShift,
      closeShift,
      createManualBooking,
      cancelBooking,
      markNoShow,
      batchIncidentAction,
      markPlayerNotified,
      rescheduleBooking,
      collectBalance,
      toggleCheckIn,
      toggleCourtBlock,
      requestRefund,
      resolveRefund,
      scheduleMaintenance,
      requestPlanUpgrade,
      updateAdminPolicies,
      upsertEmployee,
      toggleEmployeeActive,
      logExportAudit,
      superadminUpsertClient,
      superadminToggleClient,
      superadminCreateVenue,
      superadminUpdateSubscription,
      superadminLogSupportAccess,
      superadminUpdatePrivacy,
      superadminResetDemoClient,
      refreshNow: fetchLatestStore,
    }),
    [
      store,
      user,
      authReady,
      syncStatus,
      effectiveVenueId,
      setSelectedVenueId,
      selectedDateId,
      activeVenue,
      accessibleVenues,
      activeShift,
      pendingArqueoShifts,
      login,
      logout,
      changeFirstPassword,
      getCourtStatus,
      isRangeAvailable,
      openShift,
      closeShift,
      createManualBooking,
      cancelBooking,
      markNoShow,
      batchIncidentAction,
      markPlayerNotified,
      rescheduleBooking,
      collectBalance,
      toggleCheckIn,
      toggleCourtBlock,
      requestRefund,
      resolveRefund,
      scheduleMaintenance,
      requestPlanUpgrade,
      updateAdminPolicies,
      upsertEmployee,
      toggleEmployeeActive,
      logExportAudit,
      superadminUpsertClient,
      superadminToggleClient,
      superadminCreateVenue,
      superadminUpdateSubscription,
      superadminLogSupportAccess,
      superadminUpdatePrivacy,
      superadminResetDemoClient,
      fetchLatestStore,
    ]
  );

  return <GestionStoreContext.Provider value={value}>{children}</GestionStoreContext.Provider>;
}

export function useGestionStore() {
  const ctx = useContext(GestionStoreContext);
  if (!ctx) throw new Error("useGestionStore debe usarse dentro de GestionStoreProvider");
  return ctx;
}
