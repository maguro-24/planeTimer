import { useEffect, useRef } from "react";
import type { PositionResponse } from "../api/client";
import type { Palette } from "./sky";
import { createGroundScene, groundAlpha, SCENE_SECONDS } from "../ground/groundScene";
import type { GroundScene } from "../ground/groundScene";
import type { GroundWeather } from "../ground/weather";

interface Props {
  position: PositionResponse | null;
  duration: number; // total flight seconds (ActiveFlight.duration)
  palette: Palette | null;
  weather: GroundWeather;
  active: boolean; // false while the map is showing, so we stop rendering
  onAltitude?: (alt: number) => void; // metres; a huge value while cruising (no ground scene)
}

const PIXEL = 2; // render pixel size: 2 = soft, 3 = PS2, 5 = chunky
const CRUISE = 1e9;

// The ground only exists near the airports: the first 15 minutes (taxi_out 10 + climb 5) and the last
// 15 (descent 5 + taxi_in 10), matching the backend phases. It fades out as the aircraft reaches the cloud layer.
export default function GroundView({ position, duration, palette, weather, active, onAltitude }: Props) {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<GroundScene | null>(null);
  const anchor = useRef<{ e: number; w: number } | null>(null); // flight seconds at a wall-clock moment
  const altCb = useRef(onAltitude);
  altCb.current = onAltitude;

  // Create the scene once, keep it sized to the canvas.
  useEffect(() => {
    const cv = cvRef.current!;
    const gs = createGroundScene(cv);
    sceneRef.current = gs;
    const ro = new ResizeObserver(() => gs.resize(cv.clientWidth, cv.clientHeight, PIXEL));
    ro.observe(cv);
    gs.resize(cv.clientWidth, cv.clientHeight, PIXEL);
    return () => {
      ro.disconnect();
      gs.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Sky colours drive the haze and the light on the ground.
  useEffect(() => {
    if (palette) sceneRef.current?.setLook(palette.bottom, palette.lit, palette.bright);
  }, [palette]);

  // Rain, snow, fog distance, snow cover.
  useEffect(() => {
    sceneRef.current?.setWeather(weather);
  }, [weather]);

  // The position poll arrives every 5 s; between polls we run our own clock so motion stays smooth.
  useEffect(() => {
    if (!position) return;
    const e = position.progress * duration;
    const now = performance.now();
    const a = anchor.current;
    const cur = a ? a.e + (now - a.w) / 1000 : Infinity;
    if (!a || Math.abs(e - cur) > 1.5) anchor.current = { e, w: now };
  }, [position, duration]);

  useEffect(() => {
    if (!active) return;
    const cv = cvRef.current!;
    let raf = 0;
    let lastAlt = -1;
    const report = (alt: number) => {
      if (Math.abs(alt - lastAlt) > 8 || (alt !== lastAlt && (alt === 0 || alt === CRUISE))) {
        lastAlt = alt;
        altCb.current?.(alt);
      }
    };
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const gs = sceneRef.current;
      const a = anchor.current;
      if (!gs || !a) return;
      const e = a.e + (performance.now() - a.w) / 1000;
      const L = SCENE_SECONDS;
      let kind: "takeoff" | "landing" | null = null;
      let t = 0;
      if (e < L) {
        kind = "takeoff";
        t = e;
      } else if (e > duration - L) {
        kind = "landing";
        t = e - (duration - L);
      }
      if (!kind) {
        if (cv.style.display !== "none") cv.style.display = "none";
        report(CRUISE);
        return;
      }
      if (cv.style.display === "none") cv.style.display = "block";
      if (gs.kind !== kind) gs.load(kind);
      const alt = gs.render(Math.min(t, L));
      cv.style.opacity = String(groundAlpha(alt)); // gone by 1500 m, behind the cloud layer
      report(alt);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [active, duration]);

  return (
    <canvas
      ref={cvRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ imageRendering: "pixelated" }}
    />
  );
}