import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import {
  aggregateCurrent,
  aggregateHourly,
  aggregateDaily,
} from "@/lib/services/aggregator";
import { generateSummary } from "@/lib/services/ai-summary";
import { WEATHER_TTL_SECONDS, weatherCacheKey } from "@/lib/services/cache";
import { validateCoords } from "@/lib/utils";
import type { WeatherResponse } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 30; // Vercel max 30s pe free tier

async function getAggregatedData(lat: number, lon: number) {
  let cacheHit = true;

  // Cheia contine intervalul de 15 minute (vezi weatherCacheKey): fara el,
  // unstable_cache serveste intai datele expirate si abia apoi le innoieste.
  const load = unstable_cache(
    async () => {
      cacheHit = false;
      const [
        { current, comparison, agreement, avgConfidence },
        hourly,
        { days: daily, todaySources },
      ] = await Promise.all([
        aggregateCurrent(lat, lon),
        aggregateHourly(lat, lon),
        aggregateDaily(lat, lon),
      ]);
      const fetchedAt = new Date().toISOString();
      // In cache, ca Gemini sa fie apelat o data pe interval, nu la fiecare cerere
      const aiSummary = await generateSummary(current);
      return {
        current,
        comparison,
        agreement,
        avgConfidence,
        hourly,
        daily,
        todaySources,
        aiSummary,
        fetchedAt,
      };
    },
    [weatherCacheKey(lat, lon)],
    { revalidate: WEATHER_TTL_SECONDS },
  );

  const data = await load();
  return { ...data, cacheHit };
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ lat: string; lon: string }> },
) {
  const { lat: latStr, lon: lonStr } = await params;
  const validated = validateCoords(latStr, lonStr);

  if (!validated) {
    return NextResponse.json(
      { error: "Coordonate invalide. Lat: -90..90, Lon: -180..180" },
      { status: 400 },
    );
  }
  const { lat, lon } = validated;

  try {
    const {
      current,
      comparison,
      agreement,
      avgConfidence,
      hourly,
      daily,
      todaySources,
      aiSummary,
      fetchedAt,
      cacheHit,
    } = await getAggregatedData(lat, lon);

    // Determina numele locatiei
    const isNadlac =
      Math.abs(lat - 46.194) < 0.01 && Math.abs(lon - 21.233) < 0.01;
    const locationName = isNadlac
      ? "Nădlac"
      : `${lat.toFixed(3)}°N, ${lon.toFixed(3)}°E`;

    const response: WeatherResponse = {
      location: {
        name: locationName,
        latitude: lat,
        longitude: lon,
        timezone: "Europe/Bucharest",
      },
      timestamp: new Date().toLocaleString("sv-SE", {
        timeZone: "Europe/Bucharest",
      }),
      fetched_at: fetchedAt,
      current,
      forecast_hourly: hourly,
      forecast_7days: daily,
      today_sources: todaySources,
      comparison,
      agreement,
      aggregated_confidence: avgConfidence,
      ai_summary: aiSummary,
      cache_hit: cacheHit,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Weather API error:", error);
    return NextResponse.json(
      { error: "Eroare la obținerea datelor meteo" },
      { status: 500 },
    );
  }
}
