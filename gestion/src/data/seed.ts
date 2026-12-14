import { addDaysToDateId, formatDateShort, getTodayDateId } from "@/lib/utils";

export type SportType = "futbol5" | "futbol7" | "futbol_modular" | "padel" | "tenis" | "voley";
export type PaymentMethod = "wompi" | "efectivo" | "transferencia" | "datafono";
export type ReservationStatus = "confirmada" | "pendiente" | "no_show" | "cancelada";
export type WompiFeePayer = "complex" | "player";
export type VenuePlan = "basico_2d" | "pro_3d";
export type SubscriptionStatus = "activa" | "mora" | "suspendida";
export type StaffRole = "superadmin" | "admin" | "empleado";

export type PitchSectorId = "S1" | "S2" | "S3";
export type PitchFormat = "f5" | "f8" | "f11";

export interface ModularOption {
  id: string;
  label: string;
  shortLabel: string;
  format: PitchFormat;
  sectors: PitchSectorId[];
  valleyPrice: number;
  peakPrice: number;
}

export interface Court {
  id: string;
  name: string;
  shortName: string;
  sport: SportType;
  covered: boolean;
  dimensionsLabel: string;
  surfaceLabel: string;
  valleyPrice: number;
  peakPrice: number;
  active: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  features: string[];
  modularOptions?: ModularOption[];
}

export interface ComplexConfig {
  id: string;
  clientId: string;
  name: string;
  city: string;
  citySlug: string;
  department: string;
  address: string;
  whatsapp: string;
  openHour: number;
  closeHour: number;
  depositPercent: number;
  wompiPayer: WompiFeePayer;
  plan: VenuePlan;
  subscriptionStatus: SubscriptionStatus;
  monthlyFeeCOP: number;
  upgradeRequested?: boolean;
  cancelWindowHours: number;
  graceMinutesNoShow: number;
  creditValidityDays: number;
  cashDiffThreshold: number;
}

export interface TimeSlotOption {
  hour: number;
  label: string;
  shortLabel: string;
  isPeak: boolean;
}

export interface DateOption {
  id: string;
  label: string;
  subLabel: string;
}

export interface Reservation {
  id: string;
  code: string;
  courtId: string;
  courtName: string;
  dateId: string;
  startHour: number;
  durationHours: number;
  playerName: string;
  playerPhone: string;
  totalPrice: number;
  depositPaid: number;
  serviceFeePaid: number;
  balanceDue: number;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  status: ReservationStatus;
  checkedIn?: boolean;
  notes?: string;
  createdAt: string;
  cancelledReason?: string;
  cancelledBy?: string;
  cancelledOrigin?: "jugador" | "sede_incidencia" | "sede_cliente";
  reprogrammableCredit?: number;
  playerNotifiedAt?: string;
  rescheduledOnce?: boolean;
  consentVersion?: string;
  consentAcceptedAt?: string;
  origin?: "web" | "mostrador";
  uiSurface?: "2d" | "3d";
  contingencyOwnerTag?: boolean;
  sectors?: PitchSectorId[];
  modularFormat?: PitchFormat;
  modularOptionId?: string;
}

export interface MaintenanceBlock {
  id: string;
  courtId: string;
  dateId: string;
  hour: number;
  reason: string;
  createdBy?: string;
  sectors?: PitchSectorId[];
}

export interface VenueZone {
  id: string;
  label: string;
  sublabel: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: "parking" | "reception" | "cafe" | "food" | "lounge";
}

export interface TenantClient {
  id: string;
  name: string;
  nit: string;
  contactEmail: string;
  active: boolean;
  isDemo: boolean;
  createdAt: string;
}

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  password: string;
  role: StaffRole;
  clientId?: string;
  venueIds: string[];
  active: boolean;
  mustChangePassword?: boolean;
  shiftLabel: string;
}

export type AuditKind =
  | "auth"
  | "cancelacion"
  | "no_show"
  | "reprogramacion"
  | "cobro"
  | "bloqueo"
  | "manual"
  | "caja"
  | "devolucion"
  | "config"
  | "equipo"
  | "exportacion"
  | "plataforma"
  | "soporte";

export interface StaffAuditEvent {
  id: string;
  venueId: string;
  clientId?: string;
  timeLabel: string;
  actorName: string;
  actorRole: StaffRole;
  kind: AuditKind;
  detail: string;
  contingencyTag?: boolean;
}

export interface PlayerCredit {
  id: string;
  venueId: string;
  playerPhone: string;
  playerName: string;
  amount: number;
  remainingAmount: number;
  reason: string;
  expiresAt: string;
  createdAt: string;
}

export interface RefundRequest {
  id: string;
  venueId: string;
  reservationId: string;
  reservationCode: string;
  playerName: string;
  playerPhone: string;
  amount: number;
  method: "efectivo" | "wompi" | "saldo";
  reason: string;
  isVenueFault: boolean;
  status: "pendiente" | "aprobada" | "rechazada";
  requestedBy: string;
  requestedAt: string;
  resolvedBy?: string;
  resolvedAt?: string;
  wompiRefundRef?: string;
  resolutionNote?: string;
}

export interface CashShift {
  id: string;
  venueId: string;
  openedById: string;
  openedByName: string;
  isContingencyOwner: boolean;
  contingencyReason?: string;
  openedAt: string;
  openingBase: number;
  cashCollected: number;
  transferCollected: number;
  datafonoCollected: number;
  wompiCollected: number;
  approvedCashOutflows: number;
  status: "abierto" | "pendiente_arqueo" | "cerrado";
  closedAt?: string;
  closedByName?: string;
  countedCash?: number;
  expectedCash?: number;
  cashDiff?: number;
  diffAlert?: boolean;
}

export interface ScheduledMaintenance {
  id: string;
  venueId: string;
  courtId: string;
  courtName: string;
  startDateId: string;
  endDateId: string;
  reason: string;
  status: "pendiente_reservas" | "activo";
  affectedReservationIds: string[];
  createdBy: string;
  createdAt: string;
}

export interface VenueOperationalState {
  complex: ComplexConfig;
  tagline: string;
  sportsSummary: string[];
  courts: Court[];
  zones: VenueZone[];
  reservations: Reservation[];
  blocks: MaintenanceBlock[];
  hourInquiries: Record<number, number>;
}

export interface SharedPrototypeStore {
  version: number;
  updatedAt: string;
  privacyVersion: string;
  clients: Record<string, TenantClient>;
  venues: Record<string, VenueOperationalState>;
  employees: StaffUser[];
  auditLog: StaffAuditEvent[];
  credits: PlayerCredit[];
  refundRequests: RefundRequest[];
  shifts: CashShift[];
  scheduledMaintenances: ScheduledMaintenance[];
}

export const DEFAULT_TODAY_ID = getTodayDateId();

export const DATES: DateOption[] = [
  { id: DEFAULT_TODAY_ID, label: "Hoy", subLabel: formatDateShort(DEFAULT_TODAY_ID, DEFAULT_TODAY_ID) },
  {
    id: addDaysToDateId(DEFAULT_TODAY_ID, 1),
    label: "Mañana",
    subLabel: formatDateShort(addDaysToDateId(DEFAULT_TODAY_ID, 1), DEFAULT_TODAY_ID),
  },
  {
    id: addDaysToDateId(DEFAULT_TODAY_ID, 2),
    label: formatDateShort(addDaysToDateId(DEFAULT_TODAY_ID, 2), DEFAULT_TODAY_ID),
    subLabel: formatDateShort(addDaysToDateId(DEFAULT_TODAY_ID, 2), DEFAULT_TODAY_ID),
  },
];

export const TIME_SLOTS: TimeSlotOption[] = [
  { hour: 6, label: "6:00 a. m.", shortLabel: "6 AM", isPeak: false },
  { hour: 7, label: "7:00 a. m.", shortLabel: "7 AM", isPeak: false },
  { hour: 8, label: "8:00 a. m.", shortLabel: "8 AM", isPeak: false },
  { hour: 9, label: "9:00 a. m.", shortLabel: "9 AM", isPeak: false },
  { hour: 10, label: "10:00 a. m.", shortLabel: "10 AM", isPeak: false },
  { hour: 11, label: "11:00 a. m.", shortLabel: "11 AM", isPeak: false },
  { hour: 12, label: "12:00 p. m.", shortLabel: "12 PM", isPeak: false },
  { hour: 13, label: "1:00 p. m.", shortLabel: "1 PM", isPeak: false },
  { hour: 14, label: "2:00 p. m.", shortLabel: "2 PM", isPeak: false },
  { hour: 15, label: "3:00 p. m.", shortLabel: "3 PM", isPeak: false },
  { hour: 16, label: "4:00 p. m.", shortLabel: "4 PM", isPeak: false },
  { hour: 17, label: "5:00 p. m.", shortLabel: "5 PM", isPeak: true },
  { hour: 18, label: "6:00 p. m.", shortLabel: "6 PM", isPeak: true },
  { hour: 19, label: "7:00 p. m.", shortLabel: "7 PM", isPeak: true },
  { hour: 20, label: "8:00 p. m.", shortLabel: "8 PM", isPeak: true },
  { hour: 21, label: "9:00 p. m.", shortLabel: "9 PM", isPeak: true },
  { hour: 22, label: "10:00 p. m.", shortLabel: "10 PM", isPeak: false },
];

export const MONACO_MODULAR_OPTIONS: ModularOption[] = [
  {
    id: "f5-s1",
    label: "Fútbol 5 · Sector Norte",
    shortLabel: "F5 Norte",
    format: "f5",
    sectors: ["S1"],
    valleyPrice: 80000,
    peakPrice: 105000,
  },
  {
    id: "f5-s2",
    label: "Fútbol 5 · Sector Centro",
    shortLabel: "F5 Centro",
    format: "f5",
    sectors: ["S2"],
    valleyPrice: 80000,
    peakPrice: 105000,
  },
  {
    id: "f5-s3",
    label: "Fútbol 5 · Sector Sur",
    shortLabel: "F5 Sur",
    format: "f5",
    sectors: ["S3"],
    valleyPrice: 80000,
    peakPrice: 105000,
  },
  {
    id: "f8-norte",
    label: "Fútbol 7/8 · Norte + Centro",
    shortLabel: "F7/F8 Norte",
    format: "f8",
    sectors: ["S1", "S2"],
    valleyPrice: 145000,
    peakPrice: 190000,
  },
  {
    id: "f8-sur",
    label: "Fútbol 7/8 · Centro + Sur",
    shortLabel: "F7/F8 Sur",
    format: "f8",
    sectors: ["S2", "S3"],
    valleyPrice: 145000,
    peakPrice: 190000,
  },
  {
    id: "f11-full",
    label: "Fútbol 10/11 · Cancha Completa",
    shortLabel: "F10/11 Completa",
    format: "f11",
    sectors: ["S1", "S2", "S3"],
    valleyPrice: 210000,
    peakPrice: 270000,
  },
];

export const INITIAL_CLIENTS: Record<string, TenantClient> = {
  "cli-demo-grupo": {
    id: "cli-demo-grupo",
    name: "Grupo Deportivo CanchaViva (Demo)",
    nit: "901.482.310-4",
    contactEmail: "admin@canchaviva.co",
    active: true,
    isDemo: true,
    createdAt: "2026-11-26T09:00:00",
  },
};

export const INITIAL_STAFF_USERS: StaffUser[] = [
  {
    id: "usr-superadmin-1",
    name: "Dirección Plataforma",
    email: "superadmin@canchaviva.co",
    password: "sa123",
    role: "superadmin",
    venueIds: [],
    active: true,
    shiftLabel: "Vendedor SaaS · Plataforma",
  },
  {
    id: "usr-admin-1",
    name: "Andrés Morales",
    email: "admin@canchaviva.co",
    password: "admin123",
    role: "admin",
    clientId: "cli-demo-grupo",
    venueIds: ["monaco-club", "estadio-80-bog", "arena-poblado"],
    active: true,
    shiftLabel: "Gerencia Multi-sede",
  },
  {
    id: "usr-emp-cartago",
    name: "Carlos Ramírez",
    email: "empleado.cartago@canchaviva.co",
    password: "turno123",
    role: "empleado",
    clientId: "cli-demo-grupo",
    venueIds: ["monaco-club"],
    active: true,
    shiftLabel: "Recepción Tarde/Noche · Cartago",
  },
  {
    id: "usr-emp-bogota",
    name: "Laura Gómez",
    email: "empleado.bogota@canchaviva.co",
    password: "turno123",
    role: "empleado",
    clientId: "cli-demo-grupo",
    venueIds: ["estadio-80-bog"],
    active: true,
    shiftLabel: "Recepción Tarde/Noche · Bogotá",
  },
  {
    id: "usr-emp-medellin",
    name: "Mateo Vélez",
    email: "empleado.medellin@canchaviva.co",
    password: "turno123",
    role: "empleado",
    clientId: "cli-demo-grupo",
    venueIds: ["arena-poblado"],
    active: true,
    shiftLabel: "Recepción Tarde/Noche · Medellín",
  },
];

export function createInitialSharedStore(): SharedPrototypeStore {
  const venues: Record<string, VenueOperationalState> = {
    "monaco-club": {
      complex: {
        id: "monaco-club",
        clientId: "cli-demo-grupo",
        name: "Mónaco Club",
        city: "Cartago",
        citySlug: "cartago",
        department: "Valle del Cauca",
        address: "Cra. 5 Norte # 25-26 · Cartago",
        whatsapp: "573043563428",
        openHour: 6,
        closeHour: 23,
        depositPercent: 30,
        wompiPayer: "complex",
        plan: "pro_3d",
        subscriptionStatus: "activa",
        monthlyFeeCOP: 249000,
        cancelWindowHours: 24,
        graceMinutesNoShow: 15,
        creditValidityDays: 30,
        cashDiffThreshold: 10000,
      },
      tagline: "Fútbol modular (F5 / F8 / F10-11), Pádel, Tenis y Vóley",
      sportsSummary: ["Fútbol 5/8/11", "Pádel", "Tenis", "Vóley"],
      courts: [
        {
          id: "mc-futbol-principal",
          name: "Cancha Principal · Modular",
          shortName: "Fút 5 / 8 / 11",
          sport: "futbol_modular",
          covered: false,
          dimensionsLabel: "Divisible en 3 sectores",
          surfaceLabel: "Grama FIFA modular · F5, F8 o F10/11 completa",
          valleyPrice: 80000,
          peakPrice: 105000,
          active: true,
          x: 540,
          y: 74,
          w: 380,
          h: 374,
          rotation: 0,
          features: ["3 módulos F5", "Combinable F8 + F5", "Completa F10/11"],
          modularOptions: MONACO_MODULAR_OPTIONS,
        },
        {
          id: "mc-padel-1",
          name: "Pádel 1 · Cristal Azul",
          shortName: "Pádel 1",
          sport: "padel",
          covered: false,
          dimensionsLabel: "20 × 10 m",
          surfaceLabel: "Césped azul panorámico · Cielo abierto",
          valleyPrice: 75000,
          peakPrice: 95000,
          active: true,
          x: 374,
          y: 74,
          w: 134,
          h: 180,
          rotation: 0,
          features: ["Vidrio templado", "Reflectores LED"],
        },
        {
          id: "mc-padel-2",
          name: "Pádel 2 · Central",
          shortName: "Pádel 2",
          sport: "padel",
          covered: false,
          dimensionsLabel: "20 × 10 m",
          surfaceLabel: "Césped azul WPT · Cielo abierto",
          valleyPrice: 75000,
          peakPrice: 95000,
          active: true,
          x: 374,
          y: 268,
          w: 134,
          h: 180,
          rotation: 0,
          features: ["Malla anti-rebote", "Iluminación LED"],
        },
        {
          id: "mc-tenis-1",
          name: "Tenis 1 · Polvo Ladrillo",
          shortName: "Tenis 1",
          sport: "tenis",
          covered: false,
          dimensionsLabel: "23.7 × 10.9 m",
          surfaceLabel: "Polvo de ladrillo profesional",
          valleyPrice: 65000,
          peakPrice: 85000,
          active: true,
          x: 322,
          y: 464,
          w: 136,
          h: 140,
          rotation: 90,
          features: ["Arcilla compactada", "Iluminación nocturna"],
        },
        {
          id: "mc-tenis-2",
          name: "Tenis 2 · Polvo Ladrillo",
          shortName: "Tenis 2",
          sport: "tenis",
          covered: false,
          dimensionsLabel: "23.7 × 10.9 m",
          surfaceLabel: "Polvo de ladrillo profesional",
          valleyPrice: 65000,
          peakPrice: 85000,
          active: true,
          x: 472,
          y: 464,
          w: 136,
          h: 140,
          rotation: 90,
          features: ["Arcilla compactada", "Bancas laterales"],
        },
        {
          id: "mc-voley-1",
          name: "Vóley 1 · Central",
          shortName: "Vóley 1",
          sport: "voley",
          covered: false,
          dimensionsLabel: "18 × 9 m",
          surfaceLabel: "Superficie sintética amortiguada · Cielo abierto",
          valleyPrice: 55000,
          peakPrice: 75000,
          active: true,
          x: 632,
          y: 464,
          w: 136,
          h: 140,
          rotation: 90,
          features: ["Red reglamentaria", "Antenas y postes"],
        },
        {
          id: "mc-voley-2",
          name: "Vóley 2 · Sur",
          shortName: "Vóley 2",
          sport: "voley",
          covered: false,
          dimensionsLabel: "18 × 9 m",
          surfaceLabel: "Superficie sintética amortiguada · Reflectores LED",
          valleyPrice: 55000,
          peakPrice: 75000,
          active: true,
          x: 784,
          y: 464,
          w: 136,
          h: 140,
          rotation: 90,
          features: ["Red reglamentaria", "Iluminación LED"],
        },
      ],
      zones: [
        { id: "mc-reception", label: "Recepción y Acceso", sublabel: "Check-in QR", x: 322, y: 18, w: 196, h: 48, kind: "reception" },
        { id: "mc-parking", label: "Parqueadero y Acceso Vial", sublabel: "Bahías vigiladas", x: 540, y: 18, w: 380, h: 48, kind: "parking" },
        { id: "mc-food-1", label: "Alimentación Norte", sublabel: "Restaurante", x: 42, y: 78, w: 252, h: 146, kind: "food" },
        { id: "mc-cafe", label: "Palcos y Bebidas", sublabel: "Terraza central", x: 42, y: 234, w: 184, h: 110, kind: "cafe" },
        { id: "mc-food-2", label: "Alimentación Sur", sublabel: "Comidas", x: 42, y: 356, w: 252, h: 146, kind: "food" },
        { id: "mc-lounge", label: "Zona Pantalla y Gradas", sublabel: "Eventos & Mundial", x: 42, y: 514, w: 252, h: 88, kind: "lounge" },
      ],
      reservations: [
        {
          id: "mc-res-1",
          code: "MC-4102",
          courtId: "mc-futbol-principal",
          courtName: "Cancha Principal · F5 Norte",
          dateId: DEFAULT_TODAY_ID,
          startHour: 19,
          durationHours: 1,
          playerName: "Los Tigres Cartago",
          playerPhone: "3126401190",
          totalPrice: 105000,
          depositPaid: 31500,
          serviceFeePaid: 0,
          balanceDue: 73500,
          paymentMethod: "wompi",
          status: "confirmada",
          createdAt: "2026-12-01T14:00:00",
          sectors: ["S1"],
          modularFormat: "f5",
          modularOptionId: "f5-s1",
        },
        {
          id: "mc-res-2",
          code: "MC-4108",
          courtId: "mc-futbol-principal",
          courtName: "Cancha Principal · F8 Norte",
          dateId: DEFAULT_TODAY_ID,
          startHour: 18,
          durationHours: 1,
          playerName: "Atlético Norte Valle",
          playerPhone: "3159028831",
          totalPrice: 190000,
          depositPaid: 57000,
          serviceFeePaid: 0,
          balanceDue: 133000,
          paymentMethod: "transferencia",
          status: "confirmada",
          createdAt: "2026-12-01T13:15:00",
          sectors: ["S1", "S2"],
          modularFormat: "f8",
          modularOptionId: "f8-norte",
        },
        {
          id: "mc-res-3",
          code: "MC-4115",
          courtId: "mc-padel-1",
          courtName: "Pádel 1 · Cristal Azul",
          dateId: DEFAULT_TODAY_ID,
          startHour: 19,
          durationHours: 1,
          playerName: "Sofía & Mateo Pádel",
          playerPhone: "3184452019",
          totalPrice: 95000,
          depositPaid: 95000,
          serviceFeePaid: 0,
          balanceDue: 0,
          paymentMethod: "wompi",
          status: "confirmada",
          createdAt: "2026-12-01T14:40:00",
        },
        {
          id: "mc-res-4",
          code: "MC-4089",
          courtId: "mc-futbol-principal",
          courtName: "Cancha Principal · F10/11 Completa",
          dateId: DEFAULT_TODAY_ID,
          startHour: 20,
          durationHours: 1,
          playerName: "Club Deportivo Cartago",
          playerPhone: "3112094455",
          totalPrice: 270000,
          depositPaid: 270000,
          serviceFeePaid: 0,
          balanceDue: 0,
          paymentMethod: "transferencia",
          status: "confirmada",
          createdAt: "2026-12-01T10:20:00",
          sectors: ["S1", "S2", "S3"],
          modularFormat: "f11",
          modularOptionId: "f11-full",
        },
        {
          id: "mc-res-5",
          code: "MC-4094",
          courtId: "mc-tenis-1",
          courtName: "Tenis 1 · Polvo Ladrillo",
          dateId: DEFAULT_TODAY_ID,
          startHour: 17,
          durationHours: 1,
          playerName: "Laura Restrepo",
          playerPhone: "3167710922",
          totalPrice: 85000,
          depositPaid: 25500,
          serviceFeePaid: 0,
          balanceDue: 59500,
          paymentMethod: "efectivo",
          status: "confirmada",
          createdAt: "2026-12-01T11:05:00",
        },
        {
          id: "mc-res-6",
          code: "MC-4077",
          courtId: "mc-padel-2",
          courtName: "Pádel 2 · Central",
          dateId: DEFAULT_TODAY_ID,
          startHour: 20,
          durationHours: 1,
          playerName: "Andrés & Camilo Pádel",
          playerPhone: "3104439811",
          totalPrice: 95000,
          depositPaid: 95000,
          serviceFeePaid: 0,
          balanceDue: 0,
          paymentMethod: "datafono",
          status: "confirmada",
          createdAt: "2026-12-01T09:50:00",
        },
        {
          id: "mc-res-7",
          code: "MC-4061",
          courtId: "mc-voley-1",
          courtName: "Vóley 1 · Central",
          dateId: addDaysToDateId(DEFAULT_TODAY_ID, 1),
          startHour: 18,
          durationHours: 1,
          playerName: "Selección Juvenil Vóley",
          playerPhone: "3138874410",
          totalPrice: 75000,
          depositPaid: 22500,
          serviceFeePaid: 0,
          balanceDue: 52500,
          paymentMethod: "wompi",
          status: "confirmada",
          createdAt: "2026-12-01T15:12:00",
        },
        {
          id: "mc-res-8",
          code: "MC-4052",
          courtId: "mc-tenis-2",
          courtName: "Tenis 2 · Polvo Ladrillo",
          dateId: DEFAULT_TODAY_ID,
          startHour: 10,
          durationHours: 1,
          playerName: "Juan Pablo Mejía",
          playerPhone: "3173348820",
          totalPrice: 65000,
          depositPaid: 19500,
          serviceFeePaid: 0,
          balanceDue: 0,
          paymentMethod: "efectivo",
          status: "cancelada",
          cancelledReason: "Lluvia matutina",
          cancelledBy: "Carlos Ramírez",
          reprogrammableCredit: 19500,
          createdAt: "2026-12-01T08:15:00",
        },
      ],
      blocks: [
        {
          id: "mc-blk-1",
          courtId: "mc-tenis-2",
          dateId: DEFAULT_TODAY_ID,
          hour: 16,
          reason: "Riego y nivelación de polvo de ladrillo",
          createdBy: "Carlos Ramírez",
        },
      ],
      hourInquiries: {
        6: 4, 7: 7, 8: 11, 9: 9, 10: 6, 11: 5, 12: 4, 13: 3, 14: 3, 15: 6,
        16: 12, 17: 21, 18: 34, 19: 46, 20: 41, 21: 28, 22: 14,
      },
    },
    "estadio-80-bog": {
      complex: {
        id: "estadio-80-bog",
        clientId: "cli-demo-grupo",
        name: "Complejo Nocturno El Estadio",
        city: "Bogotá",
        citySlug: "bogota",
        department: "Cundinamarca",
        address: "Calle 80 # 69-42 · Zona Deportiva",
        whatsapp: "573001234567",
        openHour: 6,
        closeHour: 23,
        depositPercent: 30,
        wompiPayer: "complex",
        plan: "pro_3d",
        subscriptionStatus: "activa",
        monthlyFeeCOP: 249000,
        cancelWindowHours: 24,
        graceMinutesNoShow: 15,
        creditValidityDays: 30,
        cashDiffThreshold: 10000,
      },
      tagline: "Fútbol 7 techada, Fútbol 5 y Pádel panorámica",
      sportsSummary: ["Fútbol 7", "Fútbol 5", "Pádel"],
      courts: [
        {
          id: "cancha-1",
          name: "Cancha 1 · La Monumental",
          shortName: "C1 · Fút 7",
          sport: "futbol7",
          covered: true,
          dimensionsLabel: "40 × 22 m",
          surfaceLabel: "Grama FIFA Quality Pro · Techada",
          valleyPrice: 140000,
          peakPrice: 180000,
          active: true,
          x: 64,
          y: 66,
          w: 420,
          h: 256,
          rotation: 0,
          features: ["Iluminación LED 400 lx", "Cubierta térmica", "Bancas cubiertas"],
        },
        {
          id: "cancha-2",
          name: "Cancha 2 · El Fortín",
          shortName: "C2 · Fút 5",
          sport: "futbol5",
          covered: false,
          dimensionsLabel: "28 × 16 m",
          surfaceLabel: "Grama monofilamento 50 mm · Cielo abierto",
          valleyPrice: 90000,
          peakPrice: 120000,
          active: true,
          x: 526,
          y: 66,
          w: 390,
          h: 214,
          rotation: 0,
          features: ["Torres LED en esquinas", "Malla perimetral 6 m", "Drenaje rápido"],
        },
        {
          id: "cancha-3",
          name: "Cancha 3 · La Bombonera",
          shortName: "C3 · Fút 5",
          sport: "futbol5",
          covered: true,
          dimensionsLabel: "28 × 16 m",
          surfaceLabel: "Grama bicolor + caucho SBR · Techada",
          valleyPrice: 95000,
          peakPrice: 130000,
          active: true,
          x: 526,
          y: 312,
          w: 390,
          h: 214,
          rotation: 0,
          features: ["Techada anti-lluvia", "Gradería lateral", "Balón Golty incluido"],
        },
        {
          id: "cancha-4",
          name: "Pista 4 · Pádel Panorámica",
          shortName: "P4 · Pádel",
          sport: "padel",
          covered: true,
          dimensionsLabel: "20 × 10 m",
          surfaceLabel: "Césped azul WPT + vidrio templado",
          valleyPrice: 85000,
          peakPrice: 115000,
          active: true,
          x: 204,
          y: 358,
          w: 280,
          h: 168,
          rotation: 0,
          features: ["Cristal panorámico 12 mm", "Iluminación sin deslumbre", "Alquiler palas"],
        },
      ],
      zones: [
        { id: "zone-parking", label: "Parqueadero", sublabel: "24 cupos · Vigilado", x: 64, y: 358, w: 118, h: 168, kind: "parking" },
        { id: "zone-reception", label: "Recepción y Caja", sublabel: "Check-in QR · Fase 1", x: 64, y: 548, w: 256, h: 48, kind: "reception" },
        { id: "zone-cafe", label: "Zona Bebidas y Snacks", sublabel: "Terraza social", x: 342, y: 548, w: 286, h: 48, kind: "cafe" },
        { id: "zone-lounge", label: "Graderías y Vestier", sublabel: "Vista panorámica", x: 650, y: 548, w: 266, h: 48, kind: "lounge" },
      ],
      reservations: [
        {
          id: "res-101",
          code: "CV-8412",
          courtId: "cancha-2",
          courtName: "Cancha 2 · El Fortín",
          dateId: DEFAULT_TODAY_ID,
          startHour: 19,
          durationHours: 1,
          playerName: "Julián Martínez (Los Galácticos)",
          playerPhone: "3104829104",
          totalPrice: 120000,
          depositPaid: 36000,
          serviceFeePaid: 0,
          balanceDue: 84000,
          paymentMethod: "wompi",
          status: "confirmada",
          createdAt: "2026-11-29T14:20:00",
        },
        {
          id: "res-102",
          code: "CV-8415",
          courtId: "cancha-1",
          courtName: "Cancha 1 · La Monumental",
          dateId: DEFAULT_TODAY_ID,
          startHour: 20,
          durationHours: 1,
          playerName: "Andrés Felipe Gómez",
          playerPhone: "3209184421",
          totalPrice: 180000,
          depositPaid: 180000,
          serviceFeePaid: 0,
          balanceDue: 0,
          paymentMethod: "transferencia",
          status: "confirmada",
          notes: "Pago total anticipado en sede",
          createdAt: "2026-11-29T16:10:00",
        },
        {
          id: "res-103",
          code: "CV-8419",
          courtId: "cancha-3",
          courtName: "Cancha 3 · La Bombonera",
          dateId: DEFAULT_TODAY_ID,
          startHour: 18,
          durationHours: 1,
          playerName: "Camila Rojas · Torneo Empresa",
          playerPhone: "3157731092",
          totalPrice: 130000,
          depositPaid: 50000,
          serviceFeePaid: 0,
          balanceDue: 80000,
          paymentMethod: "efectivo",
          status: "confirmada",
          createdAt: "2026-11-29T17:05:00",
        },
      ],
      blocks: [
        {
          id: "blk-1",
          courtId: "cancha-2",
          dateId: DEFAULT_TODAY_ID,
          hour: 16,
          reason: "Secado por lluvia y cepillado de caucho",
          createdBy: "Laura Gómez",
        },
        {
          id: "blk-2",
          courtId: "cancha-4",
          dateId: DEFAULT_TODAY_ID,
          hour: 17,
          reason: "Mantenimiento preventivo luminaria LED",
          createdBy: "Laura Gómez",
        },
      ],
      hourInquiries: {
        6: 3, 7: 6, 8: 9, 9: 8, 10: 5, 11: 4, 12: 3, 13: 2, 14: 4, 15: 7,
        16: 14, 17: 23, 18: 38, 19: 51, 20: 44, 21: 31, 22: 16,
      },
    },
    "arena-poblado": {
      complex: {
        id: "arena-poblado",
        clientId: "cli-demo-grupo",
        name: "Arena El Poblado",
        city: "Medellín",
        citySlug: "medellin",
        department: "Antioquia",
        address: "Cra. 43A # 14-80 · El Poblado",
        whatsapp: "573118824010",
        openHour: 7,
        closeHour: 23,
        depositPercent: 30,
        wompiPayer: "complex",
        plan: "basico_2d",
        subscriptionStatus: "activa",
        monthlyFeeCOP: 149000,
        cancelWindowHours: 24,
        graceMinutesNoShow: 15,
        creditValidityDays: 30,
        cashDiffThreshold: 10000,
      },
      tagline: "Canchas rooftop techadas y pádel panorámico",
      sportsSummary: ["Fútbol 7", "Fútbol 5", "Pádel"],
      courts: [
        {
          id: "med-c1",
          name: "Terrace Fútbol 7 · Techada",
          shortName: "T1 · Fút 7",
          sport: "futbol7",
          covered: true,
          dimensionsLabel: "42 × 22 m",
          surfaceLabel: "Grama FIFA Pro · Techada acústica",
          valleyPrice: 155000,
          peakPrice: 195000,
          active: true,
          x: 64,
          y: 66,
          w: 440,
          h: 266,
          rotation: 0,
          features: ["Vista Valle Aburrá", "Techada", "Marcador digital"],
        },
        {
          id: "med-c2",
          name: "Rooftop Fútbol 5",
          shortName: "T2 · Fút 5",
          sport: "futbol5",
          covered: false,
          dimensionsLabel: "28 × 16 m",
          surfaceLabel: "Grama monofilamento · Abierta",
          valleyPrice: 105000,
          peakPrice: 140000,
          active: true,
          x: 534,
          y: 66,
          w: 382,
          h: 224,
          rotation: 0,
          features: ["Brisa nocturna", "Iluminación LED"],
        },
        {
          id: "med-p1",
          name: "Pádel Panorámico Sur",
          shortName: "P1 · Pádel",
          sport: "padel",
          covered: true,
          dimensionsLabel: "20 × 10 m",
          surfaceLabel: "Césped azul WPT · Techada",
          valleyPrice: 95000,
          peakPrice: 125000,
          active: true,
          x: 534,
          y: 312,
          w: 382,
          h: 192,
          rotation: 0,
          features: ["Cristal panorámico", "Alquiler de palas"],
        },
      ],
      zones: [
        { id: "med-food", label: "Zona Bar & Grill", sublabel: "Terraza rooftop", x: 64, y: 356, w: 280, h: 148, kind: "food" },
        { id: "med-reception", label: "Recepción VIP", sublabel: "Ascensor & QR", x: 364, y: 356, w: 140, h: 148, kind: "reception" },
        { id: "med-parking", label: "Parqueadero Sótano", sublabel: "40 celdas", x: 64, y: 534, w: 852, h: 58, kind: "parking" },
      ],
      reservations: [
        {
          id: "med-res-1",
          code: "MD-2041",
          courtId: "med-c2",
          courtName: "Rooftop Fútbol 5",
          dateId: DEFAULT_TODAY_ID,
          startHour: 19,
          durationHours: 1,
          playerName: "Verdolagas FC",
          playerPhone: "3149087712",
          totalPrice: 140000,
          depositPaid: 42000,
          serviceFeePaid: 0,
          balanceDue: 98000,
          paymentMethod: "wompi",
          status: "confirmada",
          createdAt: "2026-12-01T12:10:00",
        },
        {
          id: "med-res-2",
          code: "MD-2048",
          courtId: "med-c1",
          courtName: "Terrace Fútbol 7 · Techada",
          dateId: DEFAULT_TODAY_ID,
          startHour: 20,
          durationHours: 1,
          playerName: "Poblado United",
          playerPhone: "3124409988",
          totalPrice: 195000,
          depositPaid: 195000,
          serviceFeePaid: 0,
          balanceDue: 0,
          paymentMethod: "datafono",
          status: "confirmada",
          createdAt: "2026-12-01T11:30:00",
        },
        {
          id: "med-res-3",
          code: "MD-2039",
          courtId: "med-p1",
          courtName: "Pádel Panorámico Sur",
          dateId: DEFAULT_TODAY_ID,
          startHour: 18,
          durationHours: 1,
          playerName: "Valentina & Lucía",
          playerPhone: "3196602231",
          totalPrice: 125000,
          depositPaid: 37500,
          serviceFeePaid: 0,
          balanceDue: 87500,
          paymentMethod: "transferencia",
          status: "confirmada",
          createdAt: "2026-12-01T10:05:00",
        },
      ],
      blocks: [],
      hourInquiries: {
        6: 2, 7: 5, 8: 8, 9: 7, 10: 5, 11: 4, 12: 3, 13: 2, 14: 3, 15: 6,
        16: 11, 17: 19, 18: 29, 19: 39, 20: 36, 21: 24, 22: 11,
      },
    },
  };

  return {
    version: 2,
    updatedAt: new Date().toISOString(),
    privacyVersion: "v2.0-2026",
    clients: structuredClone(INITIAL_CLIENTS),
    venues,
    employees: structuredClone(INITIAL_STAFF_USERS),
    credits: [
      {
        id: "cred-seed-1",
        venueId: "monaco-club",
        playerPhone: "3173348820",
        playerName: "Juan Pablo Mejía",
        amount: 19500,
        remainingAmount: 19500,
        reason: "Lluvia matutina · MC-40529X",
        expiresAt: addDaysToDateId(DEFAULT_TODAY_ID, 30),
        createdAt: "2026-12-01T08:16:00",
      },
    ],
    refundRequests: [
      {
        id: "ref-seed-1",
        venueId: "monaco-club",
        reservationId: "mc-res-8",
        reservationCode: "MC-40529X",
        playerName: "Juan Pablo Mejía",
        playerPhone: "3173348820",
        amount: 19500,
        method: "efectivo",
        reason: "Lluvia fuerte / tormenta eléctrica",
        isVenueFault: true,
        status: "pendiente",
        requestedBy: "Carlos Ramírez",
        requestedAt: "10:15 a. m.",
      },
    ],
    shifts: [
      {
        id: "shift-seed-1",
        venueId: "monaco-club",
        openedById: "usr-emp-cartago",
        openedByName: "Carlos Ramírez",
        isContingencyOwner: false,
        openedAt: "02:00 p. m.",
        openingBase: 150000,
        cashCollected: 31500,
        transferCollected: 0,
        datafonoCollected: 0,
        wompiCollected: 0,
        approvedCashOutflows: 0,
        status: "abierto",
      },
    ],
    scheduledMaintenances: [],
    auditLog: [
      {
        id: "evt-seed-1",
        venueId: "monaco-club",
        clientId: "cli-demo-grupo",
        timeLabel: "08:16 a. m.",
        actorName: "Carlos Ramírez",
        actorRole: "empleado",
        kind: "cancelacion",
        detail: "MC-40529X cancelada por Lluvia matutina · Crédito $19.500",
      },
      {
        id: "evt-seed-2",
        venueId: "monaco-club",
        clientId: "cli-demo-grupo",
        timeLabel: "03:40 p. m.",
        actorName: "Carlos Ramírez",
        actorRole: "empleado",
        kind: "bloqueo",
        detail: "Tenis 2 (16:00) bloqueada: Riego y nivelación de polvo de ladrillo",
      },
    ],
  };
}
