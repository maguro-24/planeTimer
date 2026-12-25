# planeTimer

A virtual flight web app. Pick a route between real airports and follow the flight in real time, on a live in-flight map or through a window view whose sky follows the sun at the aircraft's position.

## Features

- Email and password sign-up and login, with automatic token refresh on a 401
- Airport autocomplete by city, name or IATA code
- Two ways to book: search by flight duration (5 suggested destinations) or choose the route
- Full-screen map (default view) with the route, the plane, time remaining and miles to go
- Window view with a sky colored by sun elevation, sunrise/sunset glow, a drifting cloud deck and a wing with a flashing tip light
- One button to switch between map and window
- Flight phases: taxi out, climb, cruise, descent, taxi in, arrived. The plane stays still on the map while taxiing
- Exit a flight early, or get an arrival screen when it finishes
- Stats are counted when a flight is completed, not when it is created

## Stack

| Layer | Tools |
|-------|-------|
| Backend | FastAPI, Supabase (PostgreSQL + PostGIS, Auth), Open-Meteo, timezonefinder |
| Frontend | React, TypeScript, Vite, Tailwind CSS, Leaflet (react-leaflet), CARTO tiles, lucide-react |

The window view is built with CSS and 2D canvas.

## Project structure

```
planeTimer/
├── backend/
│   ├── api/
│   │   ├── main.py          # App entry point and CORS
│   │   ├── auth.py          # JWT verification (Supabase JWKS)
│   │   ├── auth_routes.py   # Signup, login, refresh
│   │   ├── routes.py        # Flights and airport search
│   │   ├── user_routes.py   # User stats
│   │   └── schemas.py       # Request/response models
│   ├── engine/
│   │   ├── db.py            # Supabase REST helpers
│   │   ├── flight.py        # Distance, duration, phase timings
│   │   ├── simulation.py    # Position and phase
│   │   └── weather.py       # Weather, sun position, local time
│   ├── seed_airports.py     # One-time seeding (already run)
│   ├── test.py              # Sped-up flight simulation script
│   ├── requirements.txt
│   └── setup.sh
└── frontend/src/
    ├── api/client.ts        # API calls and token storage
    ├── components/          # Login, flight selector, map, window view
    ├── hooks/               # useFlight, useWeather
    ├── assets/              # Wing image
    └── App.tsx
```

## Setup

### Backend

```bash
cd backend
./setup.sh
source venv/bin/activate
uvicorn api.main:app --reload
```

Create `backend/.env` (never commit it):

```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Create `frontend/.env`:

```
VITE_API_URL=http://localhost:8000
VITE_CARTO_KEY=your-carto-key
```

## API

All endpoints except `/auth/*` need an `Authorization: Bearer <token>` header.

| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/signup` | Create an account |
| POST | `/auth/login` | Get access and refresh tokens |
| POST | `/auth/refresh?refresh_token=...` | Refresh the access token |
| POST | `/flight` | Create a flight. Returns ID, distance (miles), duration (seconds) and both airports' coordinates |
| GET | `/flight/{id}/position` | `lat`, `lon`, `progress`, `phase`, `phase_progress` |
| GET | `/flight/{id}/weather` | Weather, sun position and local time at the aircraft |
| POST | `/flight/{id}/complete` | Mark a finished flight and add it to stats |
| GET | `/airports/search?from_code=MSP&duration=120` | Destinations closest to a duration (minutes) |
| GET | `/airports/name?q=minne` | Search airports by name or city |
| GET | `/user/stats` | Totals and the 10 most recent completed flights |

The frontend polls position every 5 seconds and weather every 60 seconds.

## Flight model

- Distance is the haversine distance between the airports
- Duration is cruise time plus 10 min taxi out, 5 min climb, 5 min descent and 10 min taxi in
- Position is interpolated linearly between the airports, from the end of taxi out to the start of taxi in

## Database

Tables: `airports`, `flights` (with a `completed` flag), `user_stats`.

SQL functions: `search_airports_by_duration`, `search_airports_by_name`, `complete_flight`, `increment_user_stats`, and the `handle_new_user` signup trigger.

## Roadmap

- [ ] Weather in the window view: cloud cover, rain, snow, stars
- [ ] Window-view ground animations: pushback, taxi, takeoff, landing and gate parking (low-poly, PS2 style)
- [ ] User stats page (the API call already exists)
- [ ] Google OAuth
- [ ] Deploy the backend to Render and the frontend to GitHub Pages
- [ ] Restrict CORS, add rate limiting and re-enable email confirmation
- [ ] Remove the unused `backend/engine/airports.py`
