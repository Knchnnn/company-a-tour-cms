// List-like fields are stored as JSON text so one schema works on SQLite and PostgreSQL.
export function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    const v = JSON.parse(raw);
    return (v ?? fallback) as T;
  } catch {
    return fallback;
  }
}

export type ItineraryDay = { day: number; title: string; description: string; meals: string };
export type HotelStay = { name: string; city: string; nights: number; category: string };
export type PriceRow = {
  id?: string;
  season: string;
  monthFrom: number;
  monthTo: number;
  pricePerPerson: number;
  gstPercent: number;
};
