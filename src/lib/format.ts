const IST = "Asia/Kolkata";

export function formatInr(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return "₹" + Math.round(n).toLocaleString("en-IN");
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function formatDate(d: Date | string | null | undefined, withTime = false): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleString("en-IN", {
    timeZone: IST,
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit", hour12: true } : {}),
  });
}

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
export const monthName = (m: number) => MONTHS[(m - 1 + 12) % 12] ?? "";
export const monthShort = (m: number) => monthName(m).slice(0, 3);

export function dateInputValue(d: Date | null | undefined): string {
  if (!d) return "";
  // yyyy-MM-ddTHH:mm in IST for <input type="datetime-local">
  const ist = new Date(d.getTime() + 330 * 60000);
  return ist.toISOString().slice(0, 16);
}

export function parseDateInput(v: string | null | undefined): Date | null {
  if (!v) return null;
  // value is IST local time
  const d = new Date(v + ":00+05:30");
  return Number.isNaN(d.getTime()) ? null : d;
}
