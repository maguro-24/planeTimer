import { useState } from "react";
import { isLoggedIn } from "./api/client";
import LoginScreen from "./components/LoginScreen";
import FlightSelector from "./components/FlightSelector";
import CabinView from "./components/CabinView";

export type Screen = "login" | "select" | "cabin";

export interface ActiveFlight {
  flightId: number;
  fromCode: string;
  toCode: string;
  distance: number;
  duration: number;
  fromLat: number;
  fromLon: number;
  toLat: number;
  toLon: number;
}

const FLIGHT_KEY = "active_flight";

function loadFlight(): ActiveFlight | null {
  if (!isLoggedIn()) return null;
  try {
    return JSON.parse(localStorage.getItem(FLIGHT_KEY) ?? "null");
  } catch {
    return null;
  }
}

export default function App() {
  const [activeFlight, setActiveFlight] = useState<ActiveFlight | null>(loadFlight);
  const [screen, setScreen] = useState<Screen>(
    !isLoggedIn() ? "login" : activeFlight ? "cabin" : "select"
  );

  function handleLoggedIn() {
    setScreen("select");
  }

  function handleFlightCreated(flight: ActiveFlight) {
    localStorage.setItem(FLIGHT_KEY, JSON.stringify(flight));
    setActiveFlight(flight);
    setScreen("cabin");
  }

  function handleFlightComplete() {
    localStorage.removeItem(FLIGHT_KEY);
    setActiveFlight(null);
    setScreen("select");
  }

  return (
    <div className={`w-full bg-black ${screen === "cabin" ? "h-screen overflow-hidden" : "min-h-screen"}`}>
      {screen === "login" && (
        <LoginScreen onLoggedIn={handleLoggedIn} />
      )}
      {screen === "select" && (
        <FlightSelector onFlightCreated={handleFlightCreated} />
      )}
      {screen === "cabin" && activeFlight && (
        <CabinView
          flight={activeFlight}
          onFlightComplete={handleFlightComplete}
        />
      )}
    </div>
  );
}