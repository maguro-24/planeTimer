

def interpolate(start, end, progress):
    return start + (end - start) * progress


def get_position(flight, current_time):
    elapsed = current_time - flight.start_time

    # Overall progress (drives countdown, progress bar, completion)
    progress = min(max(elapsed / flight.duration, 0.0), 1.0)

    # Movement progress: 0 while taxiing out, 1 once taxiing in.
    # Climb and descent are inside this window, so the plane is moving for them.
    moving_time = flight.duration - flight.taxi_out - flight.taxi_in
    moved = (elapsed - flight.taxi_out) / moving_time
    moved = min(max(moved, 0.0), 1.0)

    lat = interpolate(flight.start_lat, flight.end_lat, moved)
    lon = interpolate(flight.start_lon, flight.end_lon, moved)

    return lat, lon, progress

def get_phase(flight, elapsed):
    """Return (phase_name, progress 0..1 within that phase)."""
    t_climb = flight.taxi_out
    t_cruise = t_climb + flight.climb
    t_taxi_in = flight.duration - flight.taxi_in
    t_descent = t_taxi_in - flight.descent

    phases = [
        ("taxi_out", 0, t_climb),
        ("climb", t_climb, t_cruise),
        ("cruise", t_cruise, t_descent),
        ("descent", t_descent, t_taxi_in),
        ("taxi_in", t_taxi_in, flight.duration),
    ]
    for name, start, end in phases:
        if elapsed < end:
            span = end - start
            p = (elapsed - start) / span if span > 0 else 1.0
            return name, min(max(p, 0.0), 1.0)
    return "arrived", 1.0