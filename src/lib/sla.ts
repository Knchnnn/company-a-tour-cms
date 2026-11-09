// Response-time rules. Working hours: Mon-Sat 09:00-18:00 IST. Target: first human reply within 60 minutes.
const IST_OFFSET_MS = 330 * 60000;
const OPEN_HOUR = 9;
const CLOSE_HOUR = 18;

type Shifted = Date; // a Date whose UTC fields represent IST wall-clock time
const toIst = (d: Date): Shifted => new Date(d.getTime() + IST_OFFSET_MS);
const fromIst = (d: Shifted): Date => new Date(d.getTime() - IST_OFFSET_MS);

function istAt(shifted: Shifted, hour: number): Shifted {
  const s = new Date(shifted);
  s.setUTCHours(hour, 0, 0, 0);
  return s;
}

export function isWorkingTime(d: Date): boolean {
  const s = toIst(d);
  if (s.getUTCDay() === 0) return false; // Sunday closed
  const h = s.getUTCHours() + s.getUTCMinutes() / 60;
  return h >= OPEN_HOUR && h < CLOSE_HOUR;
}

export function nextOpening(d: Date): Date {
  let s = toIst(d);
  for (let i = 0; i < 8; i++) {
    const open = istAt(s, OPEN_HOUR);
    const close = istAt(s, CLOSE_HOUR);
    if (s.getUTCDay() !== 0) {
      if (s < open) return fromIst(open);
      if (s < close) return fromIst(s);
    }
    s = istAt(new Date(s.getTime() + 24 * 3600000), OPEN_HOUR);
  }
  return d;
}

/** Deadline for the first human reply, counting only working hours. */
export function computeDueAt(created: Date, slaMinutes = 60): Date {
  let remaining = slaMinutes;
  let cursor = nextOpening(created);
  for (let i = 0; i < 10; i++) {
    const closeToday = fromIst(istAt(toIst(cursor), CLOSE_HOUR));
    const available = Math.floor((closeToday.getTime() - cursor.getTime()) / 60000);
    if (remaining <= available) return new Date(cursor.getTime() + remaining * 60000);
    remaining -= available;
    cursor = nextOpening(new Date(closeToday.getTime() + 60000));
  }
  return cursor;
}

export type SlaState = "MET" | "LATE" | "OVERDUE" | "DUE_SOON" | "ON_TRACK" | "CLOSED";

export function slaState(
  e: { dueAt: Date; firstResponseAt: Date | null; status: string },
  now = new Date(),
): { state: SlaState; minutes: number } {
  if (e.firstResponseAt) {
    const late = e.firstResponseAt > e.dueAt;
    return { state: late ? "LATE" : "MET", minutes: 0 };
  }
  if (e.status === "WON" || e.status === "LOST") return { state: "CLOSED", minutes: 0 };
  const minutes = Math.round((e.dueAt.getTime() - now.getTime()) / 60000);
  if (minutes < 0) return { state: "OVERDUE", minutes };
  return { state: minutes <= 15 ? "DUE_SOON" : "ON_TRACK", minutes };
}
