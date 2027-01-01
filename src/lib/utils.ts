import { CONDITION_LABELS } from "./constants";

export function formatTime(isoString: string): string {
  try {
    const date = new Date(isoString);
    return date.toLocaleTimeString("ro-RO", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Europe/Bucharest",
    });
  } catch {
    return isoString;
  }
}

export function formatDate(isoString: string): string {
  try {
    const date = new Date(isoString);
    return date.toLocaleDateString("ro-RO", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "Europe/Bucharest",
    });
  } catch {
    return isoString;
  }
}

/**
 * Ora Romaniei ca "2027-01-01T15:00", formatul tuturor prognozelor orare.
 * Textele in acest format se compara direct intre ele, fara new Date(), care
 * le-ar citi in fusul orar al telefonului.
 */
export function bucharestTimestamp(ms: number): string {
  return new Date(ms)
    .toLocaleString("sv-SE", { timeZone: "Europe/Bucharest" })
    .replace(" ", "T")
    .slice(0, 16);
}

export function translateCondition(condition: string): string {
  return CONDITION_LABELS[condition] || condition.replace(/_/g, " ");
}

export function getAgreementColor(color: string): string {
  switch (color) {
    case "green":
      return "text-emerald-500";
    case "yellow":
      return "text-amber-500";
    case "red":
      return "text-red-500";
    default:
      return "text-gray-500";
  }
}

export function getAgreementBg(color: string): string {
  switch (color) {
    case "green":
      return "bg-emerald-500/20";
    case "yellow":
      return "bg-amber-500/20";
    case "red":
      return "bg-red-500/20";
    default:
      return "bg-gray-500/20";
  }
}

export function getConfidenceColor(score: number): string {
  if (score >= 80) return "bg-emerald-500";
  if (score >= 60) return "bg-amber-500";
  return "bg-red-500";
}

export function getConfidenceTextColor(score: number): string {
  if (score >= 80) return "text-emerald-500";
  if (score >= 60) return "text-amber-500";
  return "text-red-500";
}

export function getWindDirection(degrees: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SV", "V", "NV"];
  const index = Math.round(degrees / 45) % 8;
  return dirs[index];
}

/**
 * Valideaza coordonate geografice. Returneaza obiect cu lat/lon validate
 * sau null daca sunt invalide (NaN, Infinity, sau in afara range-ului).
 */
export function validateCoords(
  latStr: string,
  lonStr: string,
): { lat: number; lon: number } | null {
  const lat = Number(latStr);
  const lon = Number(lonStr);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
  return { lat, lon };
}

export function timeAgo(isoString: string): string {
  const now = new Date();
  const then = new Date(isoString);
  const diffMs = now.getTime() - then.getTime();
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return "chiar acum";
  if (diffMin === 1) return "acum 1 minut";
  if (diffMin < 60) return `acum ${diffMin} minute`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH === 1) return "acum 1 oră";
  return `acum ${diffH} ore`;
}
