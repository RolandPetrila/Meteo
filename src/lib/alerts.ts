import type { CurrentWeather, HourlyForecast } from "@/lib/types";
import { bucharestTimestamp } from "@/lib/utils";

const HOUR_MS = 60 * 60 * 1000;

export interface Alert {
  level: "info" | "warning" | "danger";
  message: string;
  icon: string;
}

/**
 * Prognozele de dupa momentul `now`, pana la `hours` ore distanta.
 *
 * Se alege dupa ora, nu dupa pozitia in lista: lista incepe la 00:00, iar la
 * OpenWeather are pasi de 3 ore. Ora in curs e exclusa, pentru ca ploaia de la
 * 15:00 inseamna intervalul 14:00-15:00, deci a trecut deja.
 */
export function hoursAhead(
  hourly: HourlyForecast[],
  hours: number,
  now: number,
): HourlyForecast[] {
  const from = bucharestTimestamp(now);
  const until = bucharestTimestamp(now + hours * HOUR_MS);
  return hourly.filter((h) => h.timestamp > from && h.timestamp <= until);
}

/** 24 de ore pentru grafic. Aici ora in curs se pastreaza, ca punct de pornire. */
export function chartHours(
  hourly: HourlyForecast[],
  now: number,
): HourlyForecast[] {
  return hoursAhead(hourly, 24, now - HOUR_MS);
}

export function detectAlerts(
  hourly: HourlyForecast[],
  current: CurrentWeather,
  now: number,
): Alert[] {
  const alerts: Alert[] = [];
  const next12h = hoursAhead(hourly, 12, now);
  const next6h = hoursAhead(hourly, 6, now);

  // Furtuna iminenta (include si furtuna cu grindina)
  const stormHour = next6h.find((h) => h.condition.includes("furtuna"));
  if (stormHour) {
    alerts.push({
      level: "danger",
      message: `Furtună prognozată la ora ${stormHour.hour}`,
      icon: "⛈️",
    });
  }

  // Ploaie semnificativa urmatoarele 12h. Ninsoarea are alerta ei, dar sursele
  // o includ in precipitatii: fara filtru ar aparea „Ia umbrela" cand ninge.
  const rainSum = next12h
    .filter((h) => !h.condition.includes("ninsoare"))
    .reduce((s, h) => s + (h.precipitation || 0), 0);
  if (rainSum > 15) {
    alerts.push({
      level: "warning",
      message: `Ploaie abundentă: ${rainSum.toFixed(0)}mm în următoarele 12h`,
      icon: "🌧️",
    });
  } else if (rainSum > 5) {
    alerts.push({
      level: "info",
      message: `Ploaie ușoară: ${rainSum.toFixed(0)}mm în următoarele 12h. Ia umbrela.`,
      icon: "🌦️",
    });
  }

  // Ninsoare in urmatoarele 6h
  const snowHour = next6h.find((h) => h.condition.includes("ninsoare"));
  if (snowHour) {
    alerts.push({
      level: "warning",
      message: `Ninsoare la ora ${snowHour.hour} — atenție la drumuri`,
      icon: "❄️",
    });
  }

  // Temperaturi extreme (curent)
  if (current.temperature >= 35) {
    alerts.push({
      level: "danger",
      message: `Caniculă: ${current.temperature.toFixed(0)}°C. Hidratează-te!`,
      icon: "🥵",
    });
  } else if (current.temperature >= 30) {
    alerts.push({
      level: "warning",
      message: `Foarte cald: ${current.temperature.toFixed(0)}°C`,
      icon: "☀️",
    });
  } else if (current.temperature <= -10) {
    alerts.push({
      level: "danger",
      message: `Ger sever: ${current.temperature.toFixed(0)}°C. Îmbracă-te gros!`,
      icon: "🥶",
    });
  } else if (current.temperature <= -5) {
    alerts.push({
      level: "warning",
      message: `Frig: ${current.temperature.toFixed(0)}°C`,
      icon: "❄️",
    });
  }

  // Vant puternic
  if (current.wind_speed >= 60) {
    alerts.push({
      level: "danger",
      message: `Vânt puternic: ${current.wind_speed.toFixed(0)} km/h`,
      icon: "💨",
    });
  } else if (current.wind_speed >= 40) {
    alerts.push({
      level: "warning",
      message: `Vânt: ${current.wind_speed.toFixed(0)} km/h`,
      icon: "💨",
    });
  }

  // Schimbare brusca de temperatura in urmatoarele 6h
  const last = next6h[next6h.length - 1];
  if (last) {
    const tempDelta = last.temperature - current.temperature;
    if (Math.abs(tempDelta) >= 8) {
      alerts.push({
        level: "info",
        message: `Schimbare bruscă: ${tempDelta > 0 ? "+" : ""}${tempDelta.toFixed(0)}°C până la ora ${last.hour}`,
        icon: tempDelta > 0 ? "📈" : "📉",
      });
    }
  }

  return alerts;
}
