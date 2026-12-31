import { describe, it, expect } from "vitest";
import { WEATHER_TTL_SECONDS, weatherCacheKey } from "./cache";

describe("weatherCacheKey", () => {
  const ttlMs = WEATHER_TTL_SECONDS * 1000;
  const start = 1_800_000 * ttlMs; // inceput exact de interval

  it("ramane aceeasi in acelasi interval de 15 minute", () => {
    expect(weatherCacheKey(46.194, 21.233, start)).toBe(
      weatherCacheKey(46.194, 21.233, start + ttlMs - 1),
    );
  });

  it("se schimba in intervalul urmator, deci datele vechi nu mai sunt gasite", () => {
    expect(weatherCacheKey(46.194, 21.233, start)).not.toBe(
      weatherCacheKey(46.194, 21.233, start + ttlMs),
    );
  });

  it("difera intre locatii", () => {
    expect(weatherCacheKey(46.194, 21.233, start)).not.toBe(
      weatherCacheKey(44.43, 26.1, start),
    );
  });
});
