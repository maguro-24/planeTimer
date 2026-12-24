import type { CSSProperties } from "react";
import { mix, rgb } from "./sky";
import type { Palette } from "./sky";

interface Props {
  palette: Palette;
  alpha: number; // 0 = clear, 1 = fully inside the cloud
}

// A solid cloud bank with fast streaks sliding past, shown while the aircraft climbs or descends through
// the cloud layer. It hides the handover between the airport ground and the cruise cloud deck.
// Streaks move right to left: this window looks out the left side, so the scenery slides back past it.
export default function CloudPass({ palette, alpha }: Props) {
  if (alpha < 0.002) return null;
  const base = mix(palette.lit, palette.bottom, 0.2);
  const vars = { "--cps": rgb(mix(palette.shade, base, 0.35), 0.9) } as CSSProperties;
  return (
    <>
      <style>{`
        @keyframes cp-slide { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .cp-streak { position: absolute; left: 0; width: 200%; animation: cp-slide linear infinite; background-size: 50% 100%; background-repeat: repeat-x;
          background-image:
            radial-gradient(ellipse 18% 9% at 12% 30%, var(--cps), transparent 70%),
            radial-gradient(ellipse 24% 12% at 38% 66%, var(--cps), transparent 70%),
            radial-gradient(ellipse 16% 8% at 63% 22%, var(--cps), transparent 70%),
            radial-gradient(ellipse 22% 11% at 88% 74%, var(--cps), transparent 70%); }
        @media (prefers-reduced-motion: reduce) { .cp-streak { animation: none; } }
      `}</style>
      <div
        className="absolute inset-0 pointer-events-none overflow-hidden"
        style={{ background: rgb(base), opacity: alpha, ...vars }}
      >
        <div className="cp-streak" style={{ animationDuration: "1.1s", opacity: 0.55, top: "-10%", height: "120%" }} />
        <div className="cp-streak" style={{ animationDuration: "0.7s", opacity: 0.35, top: "-20%", height: "140%" }} />
        <div className="cp-streak" style={{ animationDuration: "0.45s", opacity: 0.25, top: "-5%", height: "110%" }} />
      </div>
    </>
  );
}