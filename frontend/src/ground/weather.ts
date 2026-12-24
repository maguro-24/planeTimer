import type { Palette, RGB } from "../components/sky";

export interface GroundWeather {
  precip: "none" | "rain" | "snow";
  intensity: number; // 0..1 how heavy the rain or snow is
  overcast: number; // 0..1 how grey the sky and haze get
  snowCover: number; // 0..1 how much snow lies on the ground
  wet: number; // 0..1 how dark and wet the ground looks
  fogFar: number; // metres until the haze is solid
  storm: boolean; // lightning
}

export const CLEAR_WEATHER: GroundWeather = {
  precip: "none", intensity: 0, overcast: 0, snowCover: 0, wet: 0, fogFar: 4200, storm: false,
};

interface Row { p: "none" | "rain" | "snow"; i: number; o: number; f: number; st?: boolean }

// Keyed by the `condition` strings the backend returns (WMO codes mapped in weather.py).
const TABLE: Record<string, Row> = {
  clear: { p: "none", i: 0, o: 0, f: 4200 },
  mostly_clear: { p: "none", i: 0, o: 0.1, f: 4200 },
  partly_cloudy: { p: "none", i: 0, o: 0.3, f: 4200 },
  overcast: { p: "none", i: 0, o: 0.85, f: 3600 },
  fog: { p: "none", i: 0, o: 0.9, f: 350 },
  drizzle: { p: "rain", i: 0.25, o: 0.85, f: 3000 },
  rain: { p: "rain", i: 0.55, o: 0.9, f: 2200 },
  heavy_rain: { p: "rain", i: 1, o: 1, f: 1400 },
  showers: { p: "rain", i: 0.6, o: 0.9, f: 2200 },
  heavy_showers: { p: "rain", i: 1, o: 1, f: 1400 },
  snow: { p: "snow", i: 0.5, o: 0.85, f: 2000 },
  heavy_snow: { p: "snow", i: 1, o: 0.95, f: 1200 },
  snow_showers: { p: "snow", i: 0.6, o: 0.9, f: 1800 },
  thunderstorm: { p: "rain", i: 1, o: 1, f: 1400, st: true },
};

interface WeatherIn { condition: string; cloud_cover: number; temperature: number }

export function groundWeather(w: WeatherIn | null): GroundWeather {
  if (!w) return CLEAR_WEATHER;
  const row = TABLE[w.condition] ?? TABLE.clear;
  const cloud = Math.min(1, Math.max(0, w.cloud_cover / 100));
  // Snow lies on the ground while it snows, and also when it is well below freezing.
  const snowCover = row.p === "snow" ? 0.6 + 0.4 * row.i : w.temperature <= -2 ? 0.8 : 0;
  const wet = row.p === "rain" ? 0.5 + 0.5 * row.i : w.condition === "fog" ? 0.3 : 0;
  return {
    precip: row.p,
    intensity: row.i,
    overcast: Math.max(row.o, cloud * 0.75),
    snowCover,
    wet,
    fogFar: row.f,
    storm: !!row.st,
  };
}

const grey = (c: RGB, s: number): RGB => {
  const l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  return [l * s, l * s, l * s];
};
const blend = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// Greys the sky palette toward overcast, so the sky, cloud deck, ground haze and wing all agree.
export function tintPalette(p: Palette, g: GroundWeather): Palette {
  const k = g.overcast * 0.85;
  if (k < 0.02) return p;
  return {
    ...p,
    top: blend(p.top, grey(p.top, 0.8), k),
    bottom: blend(p.bottom, grey(p.bottom, 0.92), k),
    lit: blend(p.lit, grey(p.lit, 0.9), k * 0.8),
    shade: blend(p.shade, grey(p.shade, 0.85), k * 0.6),
    rim: blend(p.rim, grey(p.rim, 0.9), k),
    glow: p.glow * (1 - k),
    bright: p.bright * (1 - 0.3 * k),
  };
}