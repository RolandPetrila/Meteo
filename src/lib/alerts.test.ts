import { describe, it, expect, vi, afterEach } from "vitest";
import { chartHours, detectAlerts, hoursAhead } from "./alerts";
import { bucharestTimestamp } from "./utils";
import { wmoToCondition } from "./sources/base";
import { OpenWeatherSource } from "./sources/openweather";
import { WeatherAPISource } from "./sources/weatherapi";
import type { CurrentWeather, HourlyForecast } from "./types";

const HOUR = 60 * 60 * 1000;
const NOW = Date.UTC(2027, 0, 1, 13, 29); // 15:29 in Romania (iarna, UTC+2)

const CURRENT: CurrentWeather = {
  temperature: 8,
  humidity: 72,
  wind_speed: 5,
  wind_direction: 234,
  precipitation: 0,
  condition: "senin",
  condition_icon: "☀️",
};

/** 48 de ore de la 1 ianuarie 00:00, ca la Open-Meteo; `over` schimba ore anume. */
function forecast(
  over: Record<string, Partial<HourlyForecast>> = {},
): HourlyForecast[] {
  return Array.from({ length: 48 }, (_, i) => {
    const day = i < 24 ? "01" : "02";
    const hour = `${String(i % 24).padStart(2, "0")}:00`;
    const timestamp = `2027-01-${day}T${hour}`;
    return {
      hour,
      timestamp,
      temperature: 8,
      humidity: 70,
      wind_speed: 5,
      precipitation: 0,
      condition: "noros",
      ...over[timestamp],
    };
  });
}

const messages = (hourly: HourlyForecast[], now = NOW) =>
  detectAlerts(hourly, CURRENT, now).map((a) => a.message);

describe("bucharestTimestamp", () => {
  it("da ora Romaniei iarna si vara", () => {
    expect(bucharestTimestamp(NOW)).toBe("2027-01-01T15:29");
    expect(bucharestTimestamp(Date.UTC(2027, 6, 1, 13, 29))).toBe(
      "2027-07-01T16:29",
    );
  });

  it("scrie miezul noptii ca 00:00, in ziua noua", () => {
    expect(bucharestTimestamp(Date.UTC(2027, 0, 1, 22, 0))).toBe(
      "2027-01-02T00:00",
    );
  });
});

describe("hoursAhead / chartHours", () => {
  it("incepe cu ora urmatoare si trece peste miezul noptii", () => {
    const next = hoursAhead(forecast(), 12, NOW);
    expect(next).toHaveLength(12);
    expect(next[0].timestamp).toBe("2027-01-01T16:00");
    expect(next[11].timestamp).toBe("2027-01-02T03:00");
  });

  it("graficul are 24 de ore si porneste de la ora in curs", () => {
    const hours = chartHours(forecast(), NOW);
    expect(hours).toHaveLength(24);
    expect(hours[0].timestamp).toBe("2027-01-01T15:00");
    expect(hours[23].timestamp).toBe("2027-01-02T14:00");
  });

  it("date complet expirate: lista goala, fara alerte", () => {
    const later = NOW + 72 * HOUR;
    expect(chartHours(forecast(), later)).toEqual([]);
    expect(messages(forecast(), later)).toEqual([]);
  });
});

describe("detectAlerts", () => {
  it("ignora furtuna si ploaia care au trecut", () => {
    const hourly = forecast({
      "2027-01-01T03:00": { condition: "furtuna", precipitation: 9 },
      "2027-01-01T15:00": { condition: "furtuna", precipitation: 9 },
    });
    expect(messages(hourly)).toEqual([]);
  });

  it("anunta furtuna si ploaia care urmeaza", () => {
    const hourly = forecast({
      "2027-01-01T19:00": { condition: "furtuna", precipitation: 16 },
    });
    expect(messages(hourly)).toEqual([
      "Furtună prognozată la ora 19:00",
      "Ploaie abundentă: 16mm în următoarele 12h",
    ]);
  });

  it("anunta seara ploaia de dupa miezul noptii", () => {
    const hourly = forecast({
      "2027-01-02T02:00": { condition: "ploaie_moderata", precipitation: 6 },
    });
    const evening = NOW + 7 * HOUR; // 22:29
    expect(messages(hourly, evening)).toEqual([
      "Ploaie ușoară: 6mm în următoarele 12h. Ia umbrela.",
    ]);
  });

  it("nu anunta furtuna de peste 6 ore sau ploaia de peste 12 ore", () => {
    const hourly = forecast({
      "2027-01-01T22:00": { condition: "furtuna" },
      "2027-01-02T04:00": { condition: "ploaie_puternica", precipitation: 20 },
    });
    expect(messages(hourly)).toEqual([]);
  });

  it("furtuna cu grindina e anuntata, ninsoarea grauntoasa (cod 77) nu e furtuna", () => {
    const at18 = (code: number) =>
      messages(
        forecast({ "2027-01-01T18:00": { condition: wmoToCondition(code) } }),
      );
    expect(at18(96)).toEqual(["Furtună prognozată la ora 18:00"]);
    expect(at18(77)).toEqual(["Ninsoare la ora 18:00 — atenție la drumuri"]);
  });

  it("zapada nu e socotita ploaie", () => {
    const hourly = forecast({
      "2027-01-01T18:00": { condition: "ninsoare_puternica", precipitation: 8 },
    });
    expect(messages(hourly)).toEqual([
      "Ninsoare la ora 18:00 — atenție la drumuri",
    ]);
  });

  it("schimbarea de temperatura se raporteaza la orele care urmeaza", () => {
    expect(
      messages(forecast({ "2027-01-01T05:00": { temperature: -5 } })),
    ).toEqual([]);
    expect(
      messages(forecast({ "2027-01-01T21:00": { temperature: -2 } })),
    ).toEqual(["Schimbare bruscă: -10°C până la ora 21:00"]);
  });
});

describe("sursele de rezerva folosesc aceeasi ora a Romaniei", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  const respondWith = (body: unknown) => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(body)));
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  };

  it("OpenWeather: pasi de 3 ore, alerta dupa timp, nu dupa numarul de randuri", async () => {
    vi.stubEnv("OPENWEATHER_API_KEY", "test");
    const first = Date.UTC(2027, 0, 1, 15) / 1000; // 17:00
    respondWith({
      list: Array.from({ length: 8 }, (_, i) => ({
        dt: first + i * 3 * 3600,
        main: { temp: 8, humidity: 70 },
        wind: { speed: 1 },
        // Furtuna la 05:00, peste 13 ore: al 5-lea rand din lista
        weather: [{ main: i === 4 ? "Thunderstorm" : "Clouds" }],
        rain: i === 4 ? { "3h": 20 } : undefined,
      })),
    });
    const hourly = await new OpenWeatherSource().fetchHourly(46, 21);
    expect(hourly[0].timestamp).toBe("2027-01-01T17:00");
    expect(hourly[4].timestamp).toBe("2027-01-02T05:00");
    expect(messages(hourly)).toEqual([]);
    expect(messages(hourly, NOW + 9 * HOUR)).toEqual([
      "Furtună prognozată la ora 05:00",
      "Ploaie abundentă: 20mm în următoarele 12h",
    ]);
  });

  it("WeatherAPI: cere doua zile si pastreaza orele de maine", async () => {
    vi.stubEnv("WEATHERAPI_KEY", "test");
    const midnight = Date.UTC(2026, 11, 31, 22) / 1000;
    const day = (d: number) => ({
      hour: Array.from({ length: 24 }, (_, i) => ({
        time_epoch: midnight + (d * 24 + i) * 3600,
        time: "ora locala a locatiei",
        temp_c: 8,
        humidity: 70,
        wind_kph: 5,
        precip_mm: 0,
        condition: { text: "Cloudy" },
      })),
    });
    const fetchMock = respondWith({
      forecast: { forecastday: [day(0), day(1)] },
    });
    const hourly = await new WeatherAPISource().fetchHourly(46, 21);
    expect(String(fetchMock.mock.calls[0])).toContain("days=2");
    expect(hourly).toHaveLength(48);
    expect(hourly[15]).toMatchObject({
      hour: "15:00",
      timestamp: "2027-01-01T15:00",
    });
    expect(hourly[47].timestamp).toBe("2027-01-02T23:00");
  });
});
