import { useMemo, useState } from "react";
import type { WeatherResponse, PositionResponse } from "../api/client";
import { skyPalette, mix, rgb } from "./sky";
import CloudDeck from "./CloudDeck";
import GroundView from "./GroundView";
import CloudPass from "./CloudPass";
import { groundAlpha, cloudAlpha } from "../ground/groundScene";
import Wing from "./Wing";
import { groundWeather, tintPalette } from "../ground/weather";

interface Props {
  weather: WeatherResponse | null;
  position: PositionResponse | null;
  duration: number; // total flight seconds
  visible: boolean;
}

const HORIZON = 0.5; // horizon height on screen, 0 = top, 1 = bottom

// Full-screen view out of the window: sky, then either the airport ground (taxi, takeoff, landing)
// or the cloud deck (cruise), then the wing. Climbing and descending pass through a cloud layer that
// hides the handover between the two.
export default function WindowView({ weather, position, duration, visible }: Props) {
  // Round to half a degree so the cloud canvas isn't redrawn for tiny changes.
  const elevation = weather ? Math.round(weather.sun_factor * 90 * 2) / 2 : null;
  const basePalette = useMemo(() => (elevation === null ? null : skyPalette(elevation)), [elevation]);
  // Weather greys the sky and drives the rain, snow and fog on the ground.
  const cond = weather?.condition;
  const cloud = weather?.cloud_cover;
  const temp = weather?.temperature;
  // Dev only: open the app with ?wx=heavy_rain (or snow, thunderstorm, fog, ...) to force a weather type.
  const forced = import.meta.env.DEV ? new URLSearchParams(window.location.search).get("wx") : null;
  const gw = useMemo(() => {
    if (forced) return groundWeather({ condition: forced, cloud_cover: 90, temperature: forced.includes("snow") ? -5 : 10 });
    return groundWeather(cond === undefined ? null : { condition: cond, cloud_cover: cloud ?? 0, temperature: temp ?? 15 });
  }, [forced, cond, cloud, temp]);
  const palette = useMemo(() => (basePalette ? tintPalette(basePalette, gw) : null), [basePalette, gw]);
  const [alt, setAlt] = useState(0); // aircraft altitude from the ground scene; huge while cruising
  const ga = groundAlpha(alt);

  const sky = palette
    ? `linear-gradient(to bottom, ${rgb(palette.top)} 0%, ${rgb(mix(palette.top, palette.bottom, 0.8))} ${
        HORIZON * 100 - 4
      }%, ${rgb(palette.bottom)} ${HORIZON * 100}%)`
    : "#1b2233";

  return (
    <div
      className={`absolute inset-0 z-[1200] overflow-hidden transition-opacity duration-500 ${
        visible ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
      style={{ background: sky }}
    >
      {palette && (
        <>
          {/* Sunrise / sunset glow along the horizon, strongest on the sun side */}
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(ellipse 70% 26% at 20% ${HORIZON * 100}%, ${rgb(
                mix(palette.bottom, palette.lit, 0.35),
                0.85 * palette.glow
              )}, transparent 70%)`,
            }}
          />
          {/* Cloud deck takes over as the airport ground disappears */}
          <div className="absolute inset-0" style={{ opacity: 1 - ga }}>
            <CloudDeck palette={palette} horizon={HORIZON} paused={!visible || ga > 0.99} />
          </div>
          <GroundView
            position={position}
            duration={duration}
            palette={palette}
            weather={gw}
            active={visible}
            onAltitude={setAlt}
          />
          <CloudPass palette={palette} alpha={cloudAlpha(alt)} />
          <Wing palette={palette} />
        </>
      )}
    </div>
  );
}