import fs from "node:fs/promises";
import path from "node:path";
import {
  CashShift,
  Court,
  PaymentMethod,
  RefundRequest,
  Reservation,
  SharedPrototypeStore,
  StaffAuditEvent,
  StaffRole,
  StaffUser,
  SubscriptionStatus,
  TenantClient,
  VenueOperationalState,
  VenuePlan,
  WompiFeePayer,
  createInitialSharedStore,
} from "@/data/seed";
import { isVenueFaultReason } from "@/lib/domain";
import { addDaysToDateId, getTodayDateId, hoursUntilSlot } from "@/lib/utils";

const STORE_FILE = path.join(process.cwd(), ".prototype-state.json");

export type SyncAction =
  | {
      type: "create_reservation";
      venueId: string;
      reservation: Reservation;
      creditUsed?: number;
      actorName?: string;
      actorRole?: StaffRole;
      shiftId?: string;
    }
  | {
      type: "cancel_reservation";
      venueId: string;
      reservationId: string;
      reason: string;
      actorName: string;
      actorRole: StaffRole;
      shiftId?: string;
    }
  | {
      type: "mark_noshow";
      venueId: string;
      reservationId: string;
      actorName: string;
      actorRole: StaffRole;
      shiftId?: string;
    }
  | {
      type: "batch_incident_action";
      venueId: string;
      reservationIds: string[];
      reason: string;
      blockSlots?: Array<{ courtId: string; dateId: string; hour: number }>;
      actorName: string;
      actorRole: StaffRole;
      shiftId?: string;
    }
  | {
      type: "mark_player_notified";
      venueId: string;
      reservationId: string;
      actorName: string;
      actorRole: StaffRole;
    }
  | {
      type: "reschedule_reservation";
      venueId: string;
      reservationId: string;
      newCourtId: string;
      newCourtName: string;
      newHour: number;
      newTotalPrice: number;
      keepModular: boolean;
      actorName: string;
      actorRole: StaffRole;
    }
  | {
      type: "player_self_manage";
      venueId: string;
      reservationId: string;
      operation: "cancel" | "reschedule";
      newCourtId?: string;
      newCourtName?: string;
      newHour?: number;
      newTotalPrice?: number;
    }
  | {
      type: "collect_balance";
      venueId: string;
      reservationId: string;
      method: PaymentMethod;
      paymentReference?: string;
      actorName: string;
      actorRole: StaffRole;
      shiftId?: string;
    }
  | {
      type: "toggle_checkin";
      venueId: string;
      reservationId: string;
      actorName: string;
      actorRole: StaffRole;
    }
  | {
      type: "toggle_block";
      venueId: string;
      courtId: string;
      dateId: string;
      hour: number;
      reason: string;
      actorName: string;
      actorRole: StaffRole;
    }
  | {
      type: "record_inquiry";
      venueId: string;
      hour: number;
    }
  | {
      type: "open_shift";
      venueId: string;
      openedById: string;
      openedByName: string;
      actorRole: StaffRole;
      openingBase: number;
      isContingencyOwner?: boolean;
      contingencyReason?: string;
    }
  | {
      type: "close_shift";
      shiftId: string;
      countedCash: number;
      closedByName: string;
      actorRole: StaffRole;
      isAdminArqueo?: boolean;
    }
  | {
      type: "request_refund";
      venueId: string;
      reservationId: string;
      method: "efectivo" | "wompi" | "saldo";
      reason: string;
      isVenueFault: boolean;
      actorName: string;
      actorRole: StaffRole;
    }
  | {
      type: "resolve_refund";
      refundId: string;
      decision: "aprobada" | "rechazada";
      wompiRefundRef?: string;
      resolutionNote?: string;
      actorName: string;
      actorRole: StaffRole;
    }
  | {
      type: "schedule_maintenance";
      venueId: string;
      courtId: string;
      startDateId: string;
      endDateId: string;
      reason: string;
      actorName: string;
      actorRole: StaffRole;
    }
  | {
      type: "update_venue_settings";
      venueId: string;
      depositPercent?: number;
      wompiPayer?: WompiFeePayer;
      openHour?: number;
      closeHour?: number;
      cancelWindowHours?: number;
      graceMinutesNoShow?: number;
      creditValidityDays?: number;
      cashDiffThreshold?: number;
      courts?: Court[];
      actorName: string;
      actorRole?: StaffRole;
    }
  | {
      type: "request_plan_upgrade";
      venueId: string;
      actorName: string;
    }
  | {
      type: "upsert_employee";
      employee: StaffUser;
      actorName: string;
    }
  | {
      type: "toggle_employee_active";
      employeeId: string;
      actorName: string;
    }
  | {
      type: "change_first_password";
      employeeId: string;
      newPassword: string;
    }
  | {
      type: "log_export_audit";
      venueId: string;
      scopeLabel: string;
      actorName: string;
    }
  | {
      type: "superadmin_upsert_client";
      client: TenantClient;
      adminUser?: StaffUser;
      actorName: string;
    }
  | {
      type: "superadmin_toggle_client";
      clientId: string;
      actorName: string;
    }
  | {
      type: "superadmin_create_venue";
      venue: VenueOperationalState;
      actorName: string;
    }
  | {
      type: "superadmin_update_subscription";
      venueId: string;
      plan: VenuePlan;
      subscriptionStatus: SubscriptionStatus;
      monthlyFeeCOP: number;
      actorName: string;
    }
  | {
      type: "superadmin_log_support_access";
      venueId: string;
      reason: string;
      actorName: string;
    }
  | {
      type: "superadmin_update_privacy";
      privacyVersion: string;
      actorName: string;
    }
  | {
      type: "superadmin_reset_demo_client";
      clientId: string;
      actorName: string;
    };

export async function readSharedStore(): Promise<SharedPrototypeStore> {
  try {
    const raw = await fs.readFile(STORE_FILE, "utf-8");
    const parsed = JSON.parse(raw) as SharedPrototypeStore;
    if (
      parsed &&
      parsed.version >= 2 &&
      parsed.venues &&
      parsed.employees &&
      parsed.clients &&
      parsed.shifts &&
      parsed.credits &&
      parsed.refundRequests
    ) {
      return parsed;
    }
  } catch {
    // Archivo aún no creado o v1: migrar a semilla v2
  }
  const initial = createInitialSharedStore();
  await writeSharedStore(initial);
  return initial;
}

export async function writeSharedStore(store: SharedPrototypeStore): Promise<SharedPrototypeStore> {
  const next: SharedPrototypeStore = {
    ...store,
    version: Math.max(2, (store.version ?? 1) + 1),
    updatedAt: new Date().toISOString(),
  };
  await fs.writeFile(STORE_FILE, JSON.stringify(next, null, 2), "utf-8");
  return next;
}

function nowTimeLabel() {
  return new Date().toLocaleTimeString("es-CO", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function pushAudit(
  store: SharedPrototypeStore,
  entry: Omit<StaffAuditEvent, "id" | "timeLabel">
) {
  const venueClientId = store.venues[entry.venueId]?.complex.clientId;
  store.auditLog = [
    {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timeLabel: nowTimeLabel(),
      clientId: entry.clientId ?? venueClientId,
      ...entry,
    },
    ...store.auditLog,
  ];
}

function hasOperatorTurnOrContingency(
  store: SharedPrototypeStore,
  venueId: string,
  actorRole?: StaffRole
): { ok: boolean; shift?: CashShift; isContingency: boolean } {
  const openShift = store.shifts.find((s) => s.venueId === venueId && s.status === "abierto");
  if (!actorRole || actorRole === "empleado") {
    return { ok: Boolean(openShift && !openShift.isContingencyOwner), shift: openShift, isContingency: false };
  }
  if (actorRole === "admin") {
    const isOwnerTurn = Boolean(openShift && openShift.isContingencyOwner);
    return { ok: isOwnerTurn, shift: openShift, isContingency: isOwnerTurn };
  }
  return { ok: false, isContingency: false };
}

function grantPlayerCredit(
  store: SharedPrototypeStore,
  venueId: string,
  playerPhone: string,
  playerName: string,
  amount: number,
  reason: string
) {
  if (amount <= 0) return;
  const venue = store.venues[venueId];
  const validityDays = venue?.complex.creditValidityDays ?? 30;
  store.credits.unshift({
    id: `cred-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    venueId,
    playerPhone,
    playerName,
    amount,
    remainingAmount: amount,
    reason,
    expiresAt: addDaysToDateId(getTodayDateId(), validityDays),
    createdAt: new Date().toISOString(),
  });
}

function applyCancelWithPolicy(
  store: SharedPrototypeStore,
  venue: VenueOperationalState,
  target: Reservation,
  reason: string,
  actorName: string,
  actorRole: StaffRole,
  contingencyTag: boolean
) {
  const isVenueFault = isVenueFaultReason(reason);
  const hoursLeft = hoursUntilSlot(target.dateId, target.startHour);
  const withinWindow = hoursLeft < (venue.complex.cancelWindowHours ?? 24);
  const keepCredit = isVenueFault || !withinWindow;
  const creditAmount = keepCredit ? target.depositPaid : 0;

  venue.reservations = venue.reservations.map((r) =>
    r.id === target.id
      ? {
          ...r,
          status: "cancelada",
          cancelledReason: reason,
          cancelledBy: actorName,
          cancelledOrigin: isVenueFault ? "sede_incidencia" : "sede_cliente",
          reprogrammableCredit: creditAmount,
          contingencyOwnerTag: contingencyTag || r.contingencyOwnerTag,
        }
      : r
  );

  if (creditAmount > 0) {
    grantPlayerCredit(
      store,
      venue.complex.id,
      target.playerPhone,
      target.playerName,
      creditAmount,
      `${reason} (${target.code})`
    );
  }

  pushAudit(store, {
    venueId: venue.complex.id,
    actorName,
    actorRole,
    kind: "cancelacion",
    contingencyTag,
    detail: `${target.code} (${target.courtName}) cancelada · Motivo: ${reason} · ${
      keepCredit
        ? `Saldo a favor generado: $${creditAmount.toLocaleString("es-CO")}`
        : "Abono retenido por política de ventana"
    }`,
  });
}

export async function applySyncAction(action: SyncAction): Promise<SharedPrototypeStore> {
  const store = await readSharedStore();

  switch (action.type) {
    case "create_reservation": {
      const venue = store.venues[action.venueId];
      if (!venue) break;

      // Si es creación manual en mostrador, exige turno abierto o contingencia dueño
      if (action.actorRole) {
        const check = hasOperatorTurnOrContingency(store, action.venueId, action.actorRole);
        if (!check.ok) break;
        if (check.shift) {
          const collectedNow = action.reservation.depositPaid;
          if (action.reservation.paymentMethod === "efectivo") check.shift.cashCollected += collectedNow;
          else if (action.reservation.paymentMethod === "transferencia") check.shift.transferCollected += collectedNow;
          else if (action.reservation.paymentMethod === "datafono") check.shift.datafonoCollected += collectedNow;
          else if (action.reservation.paymentMethod === "wompi") check.shift.wompiCollected += collectedNow;
        }
        action.reservation.contingencyOwnerTag = check.isContingency;
      }

      // Descontar saldo a favor si el jugador usó crédito web (RES-11)
      if (action.creditUsed && action.creditUsed > 0) {
        let toConsume = action.creditUsed;
        store.credits = store.credits.map((c) => {
          if (toConsume <= 0 || c.venueId !== action.venueId || c.playerPhone !== action.reservation.playerPhone) {
            return c;
          }
          const used = Math.min(c.remainingAmount, toConsume);
          toConsume -= used;
          return { ...c, remainingAmount: c.remainingAmount - used };
        });
      }

      const exists = venue.reservations.some((r) => r.id === action.reservation.id);
      if (!exists) {
        venue.reservations = [action.reservation, ...venue.reservations];
        if (action.actorName) {
          pushAudit(store, {
            venueId: action.venueId,
            actorName: action.actorName,
            actorRole: action.actorRole ?? "empleado",
            kind: "manual",
            contingencyTag: action.reservation.contingencyOwnerTag,
            detail: `${action.reservation.code} creada en mostrador · ${action.reservation.courtName} (${action.reservation.startHour}:00)`,
          });
        }
      }
      break;
    }

    case "cancel_reservation": {
      const venue = store.venues[action.venueId];
      if (!venue) break;
      const check = hasOperatorTurnOrContingency(store, action.venueId, action.actorRole);
      if (!check.ok) break;
      const target = venue.reservations.find((r) => r.id === action.reservationId);
      if (!target || target.status === "cancelada") break;
      applyCancelWithPolicy(
        store,
        venue,
        target,
        action.reason,
        action.actorName,
        action.actorRole,
        check.isContingency
      );
      break;
    }

    case "mark_noshow": {
      const venue = store.venues[action.venueId];
      if (!venue) break;
      const check = hasOperatorTurnOrContingency(store, action.venueId, action.actorRole);
      if (!check.ok) break;
      const target = venue.reservations.find((r) => r.id === action.reservationId);
      if (!target || target.status !== "confirmada" && target.status !== "pendiente") break;
      venue.reservations = venue.reservations.map((r) =>
        r.id === target.id
          ? {
              ...r,
              status: "no_show",
              balanceDue: 0,
              contingencyOwnerTag: check.isContingency || r.contingencyOwnerTag,
            }
          : r
      );
      pushAudit(store, {
        venueId: action.venueId,
        actorName: action.actorName,
        actorRole: action.actorRole,
        kind: "no_show",
        contingencyTag: check.isContingency,
        detail: `${target.code} (${target.playerName}) marcada como No-show · Abono retenido ($${target.depositPaid.toLocaleString("es-CO")})`,
      });
      break;
    }

    case "batch_incident_action": {
      const venue = store.venues[action.venueId];
      if (!venue) break;
      const check = hasOperatorTurnOrContingency(store, action.venueId, action.actorRole);
      if (!check.ok) break;

      for (const resId of action.reservationIds) {
        const target = venue.reservations.find((r) => r.id === resId);
        if (target && target.status !== "cancelada") {
          applyCancelWithPolicy(
            store,
            venue,
            target,
            action.reason,
            action.actorName,
            action.actorRole,
            check.isContingency
          );
        }
      }

      if (action.blockSlots) {
        for (const s of action.blockSlots) {
          const exists = venue.blocks.some(
            (b) => b.courtId === s.courtId && b.dateId === s.dateId && b.hour === s.hour
          );
          if (!exists) {
            venue.blocks.push({
              id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              courtId: s.courtId,
              dateId: s.dateId,
              hour: s.hour,
              reason: action.reason,
              createdBy: action.actorName,
            });
          }
        }
      }
      break;
    }

    case "mark_player_notified": {
      const venue = store.venues[action.venueId];
      if (!venue) break;
      venue.reservations = venue.reservations.map((r) =>
        r.id === action.reservationId ? { ...r, playerNotifiedAt: nowTimeLabel() } : r
      );
      pushAudit(store, {
        venueId: action.venueId,
        actorName: action.actorName,
        actorRole: action.actorRole,
        kind: "bloqueo",
        detail: `Aviso wa.me de incidencia enviado para reserva ${
          venue.reservations.find((r) => r.id === action.reservationId)?.code ?? action.reservationId
        }`,
      });
      break;
    }

    case "reschedule_reservation": {
      const venue = store.venues[action.venueId];
      if (!venue) break;
      const check = hasOperatorTurnOrContingency(store, action.venueId, action.actorRole);
      if (!check.ok) break;
      const target = venue.reservations.find((r) => r.id === action.reservationId);
      if (!target) break;

      const diff = action.newTotalPrice - target.totalPrice;
      if (diff < 0 && target.depositPaid > action.newTotalPrice) {
        const excess = target.depositPaid - action.newTotalPrice;
        grantPlayerCredit(
          store,
          action.venueId,
          target.playerPhone,
          target.playerName,
          excess,
          `Diferencia reprogramación ${target.code}`
        );
      }

      venue.reservations = venue.reservations.map((r) =>
        r.id === action.reservationId
          ? {
              ...r,
              courtId: action.newCourtId,
              courtName: action.newCourtName,
              startHour: action.newHour,
              totalPrice: action.newTotalPrice,
              balanceDue: Math.max(0, action.newTotalPrice - r.depositPaid),
              depositPaid: Math.min(r.depositPaid, action.newTotalPrice),
              sectors: action.keepModular ? r.sectors : undefined,
              modularFormat: action.keepModular ? r.modularFormat : undefined,
              modularOptionId: action.keepModular ? r.modularOptionId : undefined,
            }
          : r
      );
      pushAudit(store, {
        venueId: action.venueId,
        actorName: action.actorName,
        actorRole: action.actorRole,
        kind: "reprogramacion",
        contingencyTag: check.isContingency,
        detail: `${target.code} movida a ${action.newCourtName} (${action.newHour}:00)`,
      });
      break;
    }

    case "player_self_manage": {
      const venue = store.venues[action.venueId];
      if (!venue) break;
      const target = venue.reservations.find((r) => r.id === action.reservationId);
      if (!target || target.status === "cancelada" || target.status === "no_show") break;

      if (action.operation === "cancel") {
        const hoursLeft = hoursUntilSlot(target.dateId, target.startHour);
        const keepCredit = hoursLeft >= (venue.complex.cancelWindowHours ?? 24);
        const creditAmount = keepCredit ? target.depositPaid : 0;
        venue.reservations = venue.reservations.map((r) =>
          r.id === target.id
            ? {
                ...r,
                status: "cancelada",
                cancelledReason: "Cancelación autogestionada por el jugador (OTP)",
                cancelledBy: target.playerName,
                cancelledOrigin: "jugador",
                reprogrammableCredit: creditAmount,
              }
            : r
        );
        if (creditAmount > 0) {
          grantPlayerCredit(
            store,
            action.venueId,
            target.playerPhone,
            target.playerName,
            creditAmount,
            `Cancelación anticipada ${target.code}`
          );
        }
        pushAudit(store, {
          venueId: action.venueId,
          actorName: target.playerName,
          actorRole: "empleado",
          kind: "cancelacion",
          detail: `${target.code} cancelada por jugador vía OTP · ${
            keepCredit ? `Saldo a favor $${creditAmount.toLocaleString("es-CO")}` : "Dentro de ventana (abono retenido)"
          }`,
        });
      } else if (action.operation === "reschedule" && !target.rescheduledOnce && action.newHour !== undefined) {
        const newTotal = action.newTotalPrice ?? target.totalPrice;
        if (target.depositPaid > newTotal) {
          grantPlayerCredit(
            store,
            action.venueId,
            target.playerPhone,
            target.playerName,
            target.depositPaid - newTotal,
            `Diferencia reprogramación OTP ${target.code}`
          );
        }
        venue.reservations = venue.reservations.map((r) =>
          r.id === target.id
            ? {
                ...r,
                courtId: action.newCourtId ?? r.courtId,
                courtName: action.newCourtName ?? r.courtName,
                startHour: action.newHour ?? r.startHour,
                totalPrice: newTotal,
                depositPaid: Math.min(r.depositPaid, newTotal),
                balanceDue: Math.max(0, newTotal - r.depositPaid),
                rescheduledOnce: true,
              }
            : r
        );
        pushAudit(store, {
          venueId: action.venueId,
          actorName: target.playerName,
          actorRole: "empleado",
          kind: "reprogramacion",
          detail: `${target.code} reprogramada por jugador (OTP) a ${action.newHour}:00`,
        });
      }
      break;
    }

    case "collect_balance": {
      const venue = store.venues[action.venueId];
      if (!venue) break;
      const check = hasOperatorTurnOrContingency(store, action.venueId, action.actorRole);
      if (!check.ok || !check.shift) break;
      const target = venue.reservations.find((r) => r.id === action.reservationId);
      if (!target || target.balanceDue <= 0) break;

      const collected = target.balanceDue;
      if (action.method === "efectivo") check.shift.cashCollected += collected;
      else if (action.method === "transferencia") check.shift.transferCollected += collected;
      else if (action.method === "datafono") check.shift.datafonoCollected += collected;
      else if (action.method === "wompi") check.shift.wompiCollected += collected;

      venue.reservations = venue.reservations.map((r) =>
        r.id === action.reservationId
          ? {
              ...r,
              depositPaid: r.totalPrice,
              balanceDue: 0,
              paymentMethod: action.method,
              paymentReference: action.paymentReference ?? r.paymentReference,
              status: "confirmada",
            }
          : r
      );

      pushAudit(store, {
        venueId: action.venueId,
        actorName: action.actorName,
        actorRole: action.actorRole,
        kind: "cobro",
        contingencyTag: check.isContingency,
        detail: `Saldo de ${target.code} cobrado (${action.method}${
          action.paymentReference ? ` · Ref: ${action.paymentReference}` : ""
        })`,
      });
      break;
    }

    case "toggle_checkin": {
      const venue = store.venues[action.venueId];
      if (!venue) break;
      const target = venue.reservations.find((r) => r.id === action.reservationId);
      if (!target) break;
      const nextChecked = !target.checkedIn;
      venue.reservations = venue.reservations.map((r) =>
        r.id === action.reservationId ? { ...r, checkedIn: nextChecked } : r
      );
      pushAudit(store, {
        venueId: action.venueId,
        actorName: action.actorName,
        actorRole: action.actorRole,
        kind: "manual",
        detail: `${target.code} marcada como ${nextChecked ? "En juego (Check-in)" : "Por llegar"}`,
      });
      break;
    }

    case "toggle_block": {
      const venue = store.venues[action.venueId];
      if (!venue) break;
      const existing = venue.blocks.find(
        (b) => b.courtId === action.courtId && b.dateId === action.dateId && b.hour === action.hour
      );
      if (existing) {
        venue.blocks = venue.blocks.filter((b) => b.id !== existing.id);
        pushAudit(store, {
          venueId: action.venueId,
          actorName: action.actorName,
          actorRole: action.actorRole,
          kind: "bloqueo",
          detail: `Franja ${action.hour}:00 reabierta (${action.courtId})`,
        });
      } else {
        venue.blocks.push({
          id: `blk-${Date.now()}`,
          courtId: action.courtId,
          dateId: action.dateId,
          hour: action.hour,
          reason: action.reason,
          createdBy: action.actorName,
        });
        pushAudit(store, {
          venueId: action.venueId,
          actorName: action.actorName,
          actorRole: action.actorRole,
          kind: "bloqueo",
          detail: `Franja ${action.hour}:00 bloqueada (${action.courtId}) · ${action.reason}`,
        });
      }
      break;
    }

    case "record_inquiry": {
      const venue = store.venues[action.venueId];
      if (!venue) break;
      venue.hourInquiries[action.hour] = (venue.hourInquiries[action.hour] ?? 0) + 1;
      break;
    }

    case "open_shift": {
      const alreadyOpen = store.shifts.find((s) => s.venueId === action.venueId && s.status === "abierto");
      if (alreadyOpen) break;
      const isCont = Boolean(action.isContingencyOwner && action.actorRole === "admin");
      const newShift: CashShift = {
        id: `shift-${Date.now()}`,
        venueId: action.venueId,
        openedById: action.openedById,
        openedByName: action.openedByName,
        isContingencyOwner: isCont,
        contingencyReason: action.contingencyReason,
        openedAt: nowTimeLabel(),
        openingBase: Math.max(0, action.openingBase),
        cashCollected: 0,
        transferCollected: 0,
        datafonoCollected: 0,
        wompiCollected: 0,
        approvedCashOutflows: 0,
        status: "abierto",
      };
      store.shifts.unshift(newShift);
      pushAudit(store, {
        venueId: action.venueId,
        actorName: action.openedByName,
        actorRole: action.actorRole,
        kind: "caja",
        contingencyTag: isCont,
        detail: isCont
          ? `Turno de contingencia-dueño abierto (Base: $${newShift.openingBase.toLocaleString("es-CO")}) · Motivo: ${
              action.contingencyReason ?? "Atención directa"
            }`
          : `Apertura de caja · Base declarada: $${newShift.openingBase.toLocaleString("es-CO")}`,
      });
      break;
    }

    case "close_shift": {
      const shift = store.shifts.find((s) => s.id === action.shiftId && s.status !== "cerrado");
      if (!shift) break;
      const venue = store.venues[shift.venueId];
      const threshold = venue?.complex.cashDiffThreshold ?? 10000;
      const expected = shift.openingBase + shift.cashCollected - shift.approvedCashOutflows;
      const diff = action.countedCash - expected;
      const diffAlert = Math.abs(diff) > threshold;

      shift.status = "cerrado";
      shift.closedAt = nowTimeLabel();
      shift.closedByName = action.closedByName;
      shift.countedCash = action.countedCash;
      shift.expectedCash = expected;
      shift.cashDiff = diff;
      shift.diffAlert = diffAlert;

      pushAudit(store, {
        venueId: shift.venueId,
        actorName: action.closedByName,
        actorRole: action.actorRole,
        kind: "caja",
        contingencyTag: shift.isContingencyOwner,
        detail: `${
          action.isAdminArqueo ? "Cierre administrativo (RN-25)" : "Cierre de caja"
        } · Esperado $${expected.toLocaleString("es-CO")} / Contado $${action.countedCash.toLocaleString(
          "es-CO"
        )} / Dif: $${diff.toLocaleString("es-CO")}${diffAlert ? " (ALERTA UMBRAL)" : ""}`,
      });
      break;
    }

    case "request_refund": {
      const venue = store.venues[action.venueId];
      const target = venue?.reservations.find((r) => r.id === action.reservationId);
      if (!venue || !target) break;
      const req: RefundRequest = {
        id: `ref-${Date.now()}`,
        venueId: action.venueId,
        reservationId: target.id,
        reservationCode: target.code,
        playerName: target.playerName,
        playerPhone: target.playerPhone,
        amount: target.depositPaid,
        method: action.method,
        reason: action.reason,
        isVenueFault: action.isVenueFault,
        status: "pendiente",
        requestedBy: action.actorName,
        requestedAt: nowTimeLabel(),
      };
      store.refundRequests.unshift(req);
      pushAudit(store, {
        venueId: action.venueId,
        actorName: action.actorName,
        actorRole: action.actorRole,
        kind: "devolucion",
        detail: `Solicitud devolución ${target.code} ($${target.depositPaid.toLocaleString("es-CO")}) · ${action.reason}`,
      });
      break;
    }

    case "resolve_refund": {
      if (action.actorRole !== "admin") break;
      const req = store.refundRequests.find((r) => r.id === action.refundId && r.status === "pendiente");
      if (!req) break;
      // RN-05: devolución por incidencia de la sede es derecho del jugador (no puede rechazarse)
      const finalDecision = req.isVenueFault ? "aprobada" : action.decision;
      req.status = finalDecision;
      req.resolvedBy = action.actorName;
      req.resolvedAt = nowTimeLabel();
      req.wompiRefundRef = action.wompiRefundRef;
      req.resolutionNote = action.resolutionNote;

      if (finalDecision === "aprobada") {
        if (req.method === "efectivo") {
          const openShift = store.shifts.find((s) => s.venueId === req.venueId && s.status === "abierto");
          if (openShift) {
            openShift.approvedCashOutflows += req.amount;
          }
        } else if (req.method === "saldo") {
          grantPlayerCredit(
            store,
            req.venueId,
            req.playerPhone,
            req.playerName,
            req.amount,
            `Devolución aprobada ${req.reservationCode}`
          );
        }
      }

      pushAudit(store, {
        venueId: req.venueId,
        actorName: action.actorName,
        actorRole: "admin",
        kind: "devolucion",
        detail: `Devolución ${req.reservationCode} ${finalDecision.toUpperCase()} ($${req.amount.toLocaleString(
          "es-CO"
        )} · ${req.method})${action.wompiRefundRef ? ` · Ref Wompi: ${action.wompiRefundRef}` : ""}`,
      });
      break;
    }

    case "schedule_maintenance": {
      if (action.actorRole !== "admin") break;
      const venue = store.venues[action.venueId];
      const court = venue?.courts.find((c) => c.id === action.courtId);
      if (!venue || !court) break;

      const affected = venue.reservations.filter(
        (r) =>
          r.courtId === court.id &&
          r.status !== "cancelada" &&
          r.status !== "no_show" &&
          r.dateId >= action.startDateId &&
          r.dateId <= action.endDateId
      );

      const pending = affected.length > 0;
      store.scheduledMaintenances.unshift({
        id: `mnt-${Date.now()}`,
        venueId: action.venueId,
        courtId: court.id,
        courtName: court.name,
        startDateId: action.startDateId,
        endDateId: action.endDateId,
        reason: action.reason,
        status: pending ? "pendiente_reservas" : "activo",
        affectedReservationIds: affected.map((r) => r.id),
        createdBy: action.actorName,
        createdAt: nowTimeLabel(),
      });

      if (!pending) {
        court.active = false;
      }

      pushAudit(store, {
        venueId: action.venueId,
        actorName: action.actorName,
        actorRole: "admin",
        kind: "config",
        detail: pending
          ? `Mantenimiento programado en ${court.shortName} (${action.startDateId}..${action.endDateId}): ${affected.length} reservas pendientes por resolver en recepción`
          : `Mantenimiento activado inmediatamente en ${court.shortName} (${action.reason})`,
      });
      break;
    }

    case "update_venue_settings": {
      if (action.actorRole && action.actorRole !== "admin") break;
      const venue = store.venues[action.venueId];
      if (!venue) break;
      if (typeof action.depositPercent === "number") venue.complex.depositPercent = action.depositPercent;
      if (action.wompiPayer) venue.complex.wompiPayer = action.wompiPayer;
      if (typeof action.openHour === "number") venue.complex.openHour = action.openHour;
      if (typeof action.closeHour === "number") venue.complex.closeHour = action.closeHour;
      if (typeof action.cancelWindowHours === "number") venue.complex.cancelWindowHours = action.cancelWindowHours;
      if (typeof action.graceMinutesNoShow === "number") venue.complex.graceMinutesNoShow = action.graceMinutesNoShow;
      if (typeof action.creditValidityDays === "number") venue.complex.creditValidityDays = action.creditValidityDays;
      if (typeof action.cashDiffThreshold === "number") venue.complex.cashDiffThreshold = action.cashDiffThreshold;
      if (action.courts) {
        // RN-20: evitar desactivar cancha desde tabla si tiene reservas activas
        venue.courts = action.courts.map((c) => {
          if (!c.active) {
            const hasActive = venue.reservations.some(
              (r) => r.courtId === c.id && r.status !== "cancelada" && r.status !== "no_show"
            );
            if (hasActive) return { ...c, active: true };
          }
          return c;
        });
      }
      pushAudit(store, {
        venueId: action.venueId,
        actorName: action.actorName,
        actorRole: "admin",
        kind: "config",
        detail: `Políticas y tarifas actualizadas en ${venue.complex.name}`,
      });
      break;
    }

    case "request_plan_upgrade": {
      const venue = store.venues[action.venueId];
      if (!venue) break;
      venue.complex.upgradeRequested = true;
      pushAudit(store, {
        venueId: action.venueId,
        actorName: action.actorName,
        actorRole: "admin",
        kind: "config",
        detail: `Solicitud de upgrade a Plan Pro 3D enviada al Superadmin`,
      });
      break;
    }

    case "upsert_employee": {
      const sanitized: StaffUser = {
        ...action.employee,
        venueIds: action.employee.venueIds.slice(0, 1), // EMP-02: una sede por empleado
        mustChangePassword: action.employee.mustChangePassword ?? true,
      };
      const idx = store.employees.findIndex((e) => e.id === sanitized.id);
      if (idx >= 0) store.employees[idx] = sanitized;
      else store.employees.unshift(sanitized);
      pushAudit(store, {
        venueId: sanitized.venueIds[0] ?? "monaco-club",
        actorName: action.actorName,
        actorRole: "admin",
        kind: "equipo",
        detail: `Cuenta de empleado guardada: ${sanitized.name} (${sanitized.email})`,
      });
      break;
    }

    case "toggle_employee_active": {
      let targetUser: StaffUser | undefined;
      store.employees = store.employees.map((e) => {
        if (e.id === action.employeeId) {
          targetUser = { ...e, active: !e.active };
          return targetUser;
        }
        return e;
      });
      if (targetUser && !targetUser.active) {
        // RN-25: si tenía turno abierto, queda pendiente de arqueo administrativo
        store.shifts = store.shifts.map((s) =>
          s.openedById === targetUser?.id && s.status === "abierto"
            ? { ...s, status: "pendiente_arqueo" }
            : s
        );
      }
      if (targetUser) {
        pushAudit(store, {
          venueId: targetUser.venueIds[0] ?? "monaco-club",
          actorName: action.actorName,
          actorRole: "admin",
          kind: "equipo",
          detail: `${targetUser.name} fue ${targetUser.active ? "reactivado" : "suspendido"}`,
        });
      }
      break;
    }

    case "change_first_password": {
      store.employees = store.employees.map((e) =>
        e.id === action.employeeId
          ? { ...e, password: action.newPassword, mustChangePassword: false }
          : e
      );
      break;
    }

    case "log_export_audit": {
      pushAudit(store, {
        venueId: action.venueId,
        actorName: action.actorName,
        actorRole: "admin",
        kind: "exportacion",
        detail: `Exportación CSV (Ley 1581 auditada) · Alcance: ${action.scopeLabel}`,
      });
      break;
    }

    case "superadmin_upsert_client": {
      store.clients[action.client.id] = action.client;
      if (action.adminUser) {
        const exists = store.employees.some((e) => e.id === action.adminUser?.id);
        if (!exists) store.employees.unshift(action.adminUser);
      }
      pushAudit(store, {
        venueId: "monaco-club",
        clientId: action.client.id,
        actorName: action.actorName,
        actorRole: "superadmin",
        kind: "plataforma",
        detail: `Cliente SaaS ${action.client.name} creado/actualizado (NIT: ${action.client.nit})`,
      });
      break;
    }

    case "superadmin_toggle_client": {
      const cli = store.clients[action.clientId];
      if (!cli) break;
      cli.active = !cli.active;
      Object.values(store.venues).forEach((v) => {
        if (v.complex.clientId === cli.id) {
          v.complex.subscriptionStatus = cli.active ? "activa" : "suspendida";
        }
      });
      pushAudit(store, {
        venueId: "monaco-club",
        clientId: cli.id,
        actorName: action.actorName,
        actorRole: "superadmin",
        kind: "plataforma",
        detail: `Cliente ${cli.name} ${cli.active ? "reactivado" : "suspendido"} por Plataforma (sin cancelar reservas)`,
      });
      break;
    }

    case "superadmin_create_venue": {
      store.venues[action.venue.complex.id] = action.venue;
      store.employees = store.employees.map((e) =>
        e.role === "admin" && e.clientId === action.venue.complex.clientId
          ? { ...e, venueIds: Array.from(new Set([...e.venueIds, action.venue.complex.id])) }
          : e
      );
      pushAudit(store, {
        venueId: action.venue.complex.id,
        clientId: action.venue.complex.clientId,
        actorName: action.actorName,
        actorRole: "superadmin",
        kind: "plataforma",
        detail: `Nueva sede registrada: ${action.venue.complex.name} (${action.venue.complex.city})`,
      });
      break;
    }

    case "superadmin_update_subscription": {
      const venue = store.venues[action.venueId];
      if (!venue) break;
      venue.complex.plan = action.plan;
      venue.complex.subscriptionStatus = action.subscriptionStatus;
      venue.complex.monthlyFeeCOP = action.monthlyFeeCOP;
      venue.complex.upgradeRequested = false;
      pushAudit(store, {
        venueId: action.venueId,
        actorName: action.actorName,
        actorRole: "superadmin",
        kind: "plataforma",
        detail: `Plan actualizado por Plataforma a ${
          action.plan === "pro_3d" ? "Pro 3D" : "Básico 2D"
        } (${action.subscriptionStatus}) · $${action.monthlyFeeCOP.toLocaleString("es-CO")}/mes`,
      });
      break;
    }

    case "superadmin_log_support_access": {
      pushAudit(store, {
        venueId: action.venueId,
        actorName: action.actorName,
        actorRole: "superadmin",
        kind: "soporte",
        detail: `Acceso soporte solo lectura · Motivo: ${action.reason}`,
      });
      break;
    }

    case "superadmin_update_privacy": {
      store.privacyVersion = action.privacyVersion;
      pushAudit(store, {
        venueId: "monaco-club",
        actorName: action.actorName,
        actorRole: "superadmin",
        kind: "plataforma",
        detail: `Versión global de privacidad Ley 1581 actualizada a ${action.privacyVersion}`,
      });
      break;
    }

    case "superadmin_reset_demo_client": {
      const cli = store.clients[action.clientId];
      if (!cli || !cli.isDemo) break;
      const fresh = createInitialSharedStore();
      Object.keys(fresh.venues).forEach((vId) => {
        if (fresh.venues[vId]?.complex.clientId === cli.id) {
          store.venues[vId] = fresh.venues[vId];
        }
      });
      store.credits = fresh.credits;
      store.refundRequests = fresh.refundRequests;
      store.shifts = fresh.shifts;
      store.scheduledMaintenances = [];
      pushAudit(store, {
        venueId: "monaco-club",
        clientId: cli.id,
        actorName: action.actorName,
        actorRole: "superadmin",
        kind: "plataforma",
        detail: `Datos demo restaurados en ${cli.name} (auditoría real preservada)`,
      });
      break;
    }
  }

  return writeSharedStore(store);
}
