import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCOP(value: number): string {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

/**
 * Tarifa referencial Wompi Colombia (checkout online): 2,65 % + $700 COP + IVA (19 %) sobre comisión.
 */
export function calculateWompiFee(amountCOP: number): number {
  if (amountCOP <= 0) return 0;
  const baseCommission = amountCOP * 0.0265 + 700;
  return Math.round(baseCommission * 1.19);
}

export function formatPhoneCO(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length !== 10) return phone;
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
}

export function isValidColombianPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, "");
  return /^3\d{9}$/.test(digits);
}

const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/**
 * RN-15: Código alfanumérico de 6 caracteres sin 0/O/1/I.
 * CV-XXXXXX para reservas web; MC-XXXXXX para mostrador.
 */
export function generateReservationCode(prefix: "CV" | "MC"): string {
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return `${prefix}-${code}`;
}

export function hoursUntilSlot(dateId: string, startHour: number): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateId);
  if (!match) return 0;
  const target = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), startHour, 0, 0);
  return (target.getTime() - Date.now()) / (1000 * 60 * 60);
}

export function toDateId(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTodayDateId(): string {
  return toDateId(new Date());
}

export function parseDateId(dateId: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateId);
  if (!match) return new Date();
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0);
}

export function addDaysToDateId(dateId: string, days: number): string {
  const d = parseDateId(dateId);
  d.setDate(d.getDate() + days);
  return toDateId(d);
}

function capitalize(str: string): string {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : str;
}

export function formatDateShort(dateId: string, todayId?: string): string {
  const baseToday = todayId ?? getTodayDateId();
  if (dateId === baseToday) return "Hoy";
  if (dateId === addDaysToDateId(baseToday, 1)) return "Mañana";

  const parsed = parseDateId(dateId);
  const weekday = capitalize(
    new Intl.DateTimeFormat("es-CO", { weekday: "short" })
      .format(parsed)
      .replace(".", "")
  );
  const month = capitalize(
    new Intl.DateTimeFormat("es-CO", { month: "short" })
      .format(parsed)
      .replace(".", "")
  );
  const day = parsed.getDate();
  const sameYear = dateId.slice(0, 4) === baseToday.slice(0, 4);
  return sameYear ? `${weekday} ${day} ${month}` : `${weekday} ${day} ${month} ${parsed.getFullYear()}`;
}

export function formatMonthYear(year: number, monthIndex: number): string {
  const label = new Intl.DateTimeFormat("es-CO", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, monthIndex, 1, 12, 0, 0));
  return capitalize(label.replace(" de ", " "));
}
