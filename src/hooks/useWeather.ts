"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { fetchWeather } from "@/lib/api";
import { REFRESH_INTERVAL } from "@/lib/constants";
import type { WeatherResponse } from "@/lib/types";

export function useWeather(lat: number, lon: number) {
  const [data, setData] = useState<WeatherResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const fetchedAtRef = useRef<number>(0);

  const doFetch = useCallback(async () => {
    // Anuleaza fetch-ul anterior daca exista
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const result = await fetchWeather(lat, lon, controller.signal);
      if (controller.signal.aborted) return;
      setData(result);
      fetchedAtRef.current = new Date(result.fetched_at).getTime();
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setError(
        err instanceof Error
          ? err.message
          : "Eroare la încărcarea datelor meteo",
      );
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [lat, lon]);

  useEffect(() => {
    doFetch();

    // Se decide dupa varsta datelor, nu dupa un cronometru de 15 minute:
    // telefonul opreste cronometrele cat aplicatia e in fundal.
    const refreshIfStale = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - fetchedAtRef.current >= REFRESH_INTERVAL) doFetch();
    };
    const interval = setInterval(refreshIfStale, 60 * 1000);
    document.addEventListener("visibilitychange", refreshIfStale);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshIfStale);
      if (abortRef.current) abortRef.current.abort();
    };
  }, [doFetch]);

  // Varsta reala a datelor, nu ora la care s-a incarcat pagina
  const lastUpdated = data?.fetched_at ?? null;

  return { data, loading, error, refresh: doFetch, lastUpdated };
}
