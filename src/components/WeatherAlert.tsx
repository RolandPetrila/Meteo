"use client";

import { detectAlerts } from "@/lib/alerts";
import type { HourlyForecast, CurrentWeather } from "@/lib/types";

interface WeatherAlertProps {
  hourly: HourlyForecast[];
  current: CurrentWeather;
}

export default function WeatherAlert({ hourly, current }: WeatherAlertProps) {
  const alerts = detectAlerts(hourly, current, Date.now());
  if (alerts.length === 0) return null;

  return (
    <div className="mx-4 mt-3 space-y-2">
      {alerts.map((a, i) => (
        <div
          key={i}
          className={`p-3 rounded-2xl flex items-center gap-3 text-sm font-medium border ${
            a.level === "danger"
              ? "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/20"
              : a.level === "warning"
                ? "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/20"
                : "bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-500/20"
          }`}
          role="alert"
        >
          <span className="text-2xl flex-shrink-0">{a.icon}</span>
          <span>{a.message}</span>
        </div>
      ))}
    </div>
  );
}
