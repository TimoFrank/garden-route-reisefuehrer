#!/usr/bin/env python3
"""Prepare public road geometries for the static travel maps.

Run from any directory. Requests are sequential and cached outside the repository.
Only public place and visitor entrance coordinates are sent to OSRM.
"""

import argparse
import hashlib
import json
import math
from pathlib import Path
import tempfile
import time
import urllib.parse
import urllib.request


ROOT = Path(__file__).resolve().parents[1]
API = "https://router.project-osrm.org/route/v1/driving/"


def simplify(points, anchors, tolerance=8.0):
    """Douglas-Peucker in metres, preserving every snapped stop occurrence."""
    if len(points) < 3:
        return points
    scale_x = 111320 * math.cos(math.radians(sum(p[1] for p in points) / len(points)))
    projected = [(p[0] * scale_x, p[1] * 111320) for p in points]
    fixed = {0, len(points) - 1}
    for longitude, latitude in anchors:
        x, y = longitude * scale_x, latitude * 111320
        fixed.update(i for i, p in enumerate(projected) if (p[0] - x) ** 2 + (p[1] - y) ** 2 < 4)
    keep = set(fixed)
    stops = sorted(fixed)
    stack = list(zip(stops, stops[1:]))
    limit = tolerance * tolerance
    while stack:
        begin, end = stack.pop()
        if end - begin < 2:
            continue
        ax, ay = projected[begin]
        bx, by = projected[end]
        dx, dy = bx - ax, by - ay
        length = dx * dx + dy * dy
        best, at = -1, None
        for i in range(begin + 1, end):
            x, y = projected[i]
            t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / length)) if length else 0
            distance = (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2
            if distance > best:
                best, at = distance, i
        if best > limit:
            keep.add(at)
            stack.extend(((begin, at), (at, end)))
    return [[round(v, 6) for v in points[i]] for i in sorted(keep)]


def google_url(route, places):
    def coordinate(place_id):
        place = places[place_id]
        return f"{place['lat']},{place['lng']}"
    waypoints = route["waypointIds"]
    params = {"api": "1", "origin": coordinate(waypoints[0]), "destination": coordinate(waypoints[-1]), "travelmode": "driving"}
    if len(waypoints) > 2:
        params["waypoints"] = "|".join(coordinate(point) for point in waypoints[1:-1])
    if "de-hoop-gate" in waypoints:
        params["avoid"] = "ferries"
    return "https://www.google.com/maps/dir/?" + urllib.parse.urlencode(params)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache-dir", type=Path, default=Path(tempfile.gettempdir()) / "garden-route-osrm-cache")
    args = parser.parse_args()
    args.cache_dir.mkdir(parents=True, exist_ok=True)
    data = json.loads((ROOT / "scripts/route-waypoints.json").read_text())
    places = data["places"]
    audit = []
    for route in data["routes"].values():
        route.setdefault("googleUrl", google_url(route, places))
        coordinates = ";".join(f"{places[p]['lng']},{places[p]['lat']}" for p in route["waypointIds"])
        url = API + coordinates + "?overview=full&geometries=geojson&steps=true&continue_straight=false"
        cache = args.cache_dir / (hashlib.sha256(url.encode()).hexdigest() + ".json")
        try:
            if cache.exists():
                response = json.loads(cache.read_text())
            else:
                last_error = None
                for attempt in range(3):
                    try:
                        request = urllib.request.Request(url, headers={"User-Agent": "GardenRoute-Reisestudio/1.0"})
                        with urllib.request.urlopen(request, timeout=35) as result:
                            response = json.load(result)
                        if response.get("code") != "Ok":
                            raise ValueError(response.get("message", response.get("code")))
                        cache.write_text(json.dumps(response))
                        time.sleep(1.05)
                        break
                    except Exception as error:
                        last_error = error
                        if attempt < 2:
                            time.sleep(2)
                else:
                    raise last_error
            result = response["routes"][0]
            ferry_steps = [s for leg in result["legs"] for s in leg["steps"] if s.get("mode") == "ferry"]
            if ferry_steps:
                raise ValueError("Route includes a ferry and needs an explicit road waypoint")
            if result["distance"] > 600000:
                raise ValueError("Unexpectedly long route")
            snapped = [point["location"] for point in response["waypoints"]]
            maximum_snap = max(point.get("distance", 0) for point in response["waypoints"])
            if maximum_snap > 250:
                raise ValueError(f"Stop snapped {maximum_snap:.0f} metres away from its map point")
            geometry = result["geometry"]
            original_points = len(geometry["coordinates"])
            geometry["coordinates"] = simplify(geometry["coordinates"], snapped)
            route.update(geometry=geometry, distanceMeters=round(result["distance"]), durationSeconds=round(result["duration"]), source="https://project-osrm.org/")
            audit.append({"id": route["id"], "distanceKm": round(result["distance"] / 1000, 1), "durationMinutes": round(result["duration"] / 60), "maxSnapMetres": round(maximum_snap), "originalPoints": original_points, "storedPoints": len(geometry["coordinates"]), "roadNames": list(dict.fromkeys(s.get("name") for leg in result["legs"] for s in leg["steps"] if s.get("name")))})
            print(f"{route['id']}: {result['distance']/1000:.1f} km, {result['duration']/60:.0f} min, snap {maximum_snap:.0f} m, {len(geometry['coordinates'])} points", flush=True)
        except Exception as error:
            route.update(geometry=None, distanceMeters=None, durationSeconds=None)
            route["note"] = (route.get("note", "") + " Der Straßenverlauf ist für diese Route noch nicht bestätigt. Bitte die verlinkte Navigation und die Anfahrtsbeschreibung verwenden.").strip()
            audit.append({"id": route["id"], "error": str(error)})
            print(f"ERROR {route['id']}: {error}", flush=True)
    data["routing"] = {"engine": "OSRM", "mapData": "OpenStreetMap", "profile": "driving", "simplificationMetres": 8, "liveTraffic": False}
    output = "/* Public road routes. Generated with scripts/build-routes.py. Map data © OpenStreetMap contributors. */\nwindow.TRIP_ROUTES = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n"
    (ROOT / "assets/routes-data.js").write_text(output)
    (args.cache_dir / "audit.json").write_text(json.dumps(audit, ensure_ascii=False, indent=2))
    failures = sum("error" in item for item in audit)
    print(f"Saved {len(data['routes'])} routes, {failures} without geometry, {len(output.encode())} bytes. Audit: {args.cache_dir / 'audit.json'}", flush=True)


if __name__ == "__main__":
    main()
