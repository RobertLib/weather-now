import { cache } from "react";
import { AirQuality, Forecast } from "@/types/weather";
import {
  SNAPSHOT_CHUNK,
  Snapshot,
  WeatherApiError,
  fetchAirQuality,
  fetchForecast,
  fetchSnapshots,
} from "@/lib/openmeteo";

/**
 * Server-side data access. Every upstream call goes through Next's data cache
 * for an hour, so all pages and both languages of a city share one request —
 * important because Open-Meteo's free tier is rate-limited per server IP.
 * Failures return null: pages still render (and the browser fills in data).
 */

export const REVALIDATE_SECONDS = 3600;

/**
 * A page that isn't cached yet waits for these calls, so a hanging request
 * would hold its first byte for as long (crawlers measured up to 15 s).
 */
const TIMEOUT_MS = 4000;
const RETRY_DELAY_MS = 600;

/** A fresh init per attempt: a timeout signal can only fire once. */
function cached(requests = 1) {
  return {
    next: { revalidate: REVALIDATE_SECONDS },
    // Optional paid key (server-only env var); without it the free API is used.
    apiKey: process.env.OPEN_METEO_API_KEY || undefined,
    signal: AbortSignal.timeout(TIMEOUT_MS * requests),
  };
}

/** Rate limits, server errors, timeouts and network failures often pass in a moment. */
function isTransient(error: unknown): boolean {
  return !(error instanceof WeatherApiError) || error.status === 429 || error.status >= 500;
}

/**
 * One retry after a short pause. A page that was never rendered has no older
 * version to fall back on, so a single failed call would otherwise be a 500.
 */
async function withRetry<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (error) {
    if (!isTransient(error)) throw error;
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    return call();
  }
}

export const getForecast = cache(async (lat: number, lon: number): Promise<Forecast | null> => {
  try {
    return await withRetry(() => fetchForecast(lat, lon, cached()));
  } catch (error) {
    console.error("Forecast fetch failed", lat, lon, error);
    return null;
  }
});

export const getAirQuality = cache(async (lat: number, lon: number): Promise<AirQuality | null> => {
  try {
    return await withRetry(() => fetchAirQuality(lat, lon, cached()));
  } catch (error) {
    console.error("Air quality fetch failed", lat, lon, error);
    return null;
  }
});

export async function getSnapshots(
  points: Array<{ lat: number; lon: number }>
): Promise<Array<Snapshot | null>> {
  try {
    // Chunks are fetched one after another under one signal.
    const requests = Math.max(1, Math.ceil(points.length / SNAPSHOT_CHUNK));
    return await withRetry(() => fetchSnapshots(points, cached(requests)));
  } catch (error) {
    console.error("Snapshot fetch failed", error);
    return points.map(() => null);
  }
}

/**
 * Wall-clock time (unix seconds) for server components. Pages are rendered
 * once per revalidation window, so reading the clock here is intended.
 */
export function renderTime(): number {
  return Math.floor(Date.now() / 1000);
}
