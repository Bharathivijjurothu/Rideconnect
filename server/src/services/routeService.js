import { env } from '../config/env.js';

// Real coordinates for key Hyderabad, Telangana, Andhra Pradesh & South India corridors
export const LOCATION_CATALOG = [
  // Hyderabad Metro & IT Corridor
  { name: 'Hyderabad', city: 'Hyderabad', state: 'Telangana', lat: 17.3850, lng: 78.4867 },
  { name: 'Hitech City', city: 'Hyderabad', state: 'Telangana', lat: 17.4435, lng: 78.3772 },
  { name: 'Gachibowli', city: 'Hyderabad', state: 'Telangana', lat: 17.4401, lng: 78.3489 },
  { name: 'Kondapur', city: 'Hyderabad', state: 'Telangana', lat: 17.4622, lng: 78.3568 },
  { name: 'Hafeezpet', city: 'Hyderabad', state: 'Telangana', lat: 17.4848, lng: 78.3534 },
  { name: 'Miyapur', city: 'Hyderabad', state: 'Telangana', lat: 17.4968, lng: 78.3586 },
  { name: 'Madhapur', city: 'Hyderabad', state: 'Telangana', lat: 17.4483, lng: 78.3915 },
  { name: 'Financial District', city: 'Hyderabad', state: 'Telangana', lat: 17.4173, lng: 78.3446 },
  { name: 'Kukatpally', city: 'Hyderabad', state: 'Telangana', lat: 17.4948, lng: 78.3996 },
  { name: 'JNTU', city: 'Hyderabad', state: 'Telangana', lat: 17.4933, lng: 78.3914 },
  { name: 'Ameerpet', city: 'Hyderabad', state: 'Telangana', lat: 17.4375, lng: 78.4483 },
  { name: 'Banjara Hills', city: 'Hyderabad', state: 'Telangana', lat: 17.4126, lng: 78.4482 },
  { name: 'Jubilee Hills', city: 'Hyderabad', state: 'Telangana', lat: 17.4326, lng: 78.4071 },
  { name: 'Secunderabad', city: 'Hyderabad', state: 'Telangana', lat: 17.4399, lng: 78.4983 },
  { name: 'Uppal', city: 'Hyderabad', state: 'Telangana', lat: 17.4058, lng: 78.5591 },
  { name: 'LB Nagar', city: 'Hyderabad', state: 'Telangana', lat: 17.3457, lng: 78.5522 },
  { name: 'Dilsukhnagar', city: 'Hyderabad', state: 'Telangana', lat: 17.3688, lng: 78.5247 },
  { name: 'Hayathnagar', city: 'Hyderabad', state: 'Telangana', lat: 17.3266, lng: 78.6041 },
  { name: 'Mehdipatnam', city: 'Hyderabad', state: 'Telangana', lat: 17.3950, lng: 78.4400 },
  { name: 'Begumpet', city: 'Hyderabad', state: 'Telangana', lat: 17.4447, lng: 78.4664 },
  { name: 'Raidurg', city: 'Hyderabad', state: 'Telangana', lat: 17.4422, lng: 78.3770 },
  { name: 'Nanakramguda', city: 'Hyderabad', state: 'Telangana', lat: 17.4170, lng: 78.3522 },
  { name: 'Shamshabad Airport', city: 'Hyderabad', state: 'Telangana', lat: 17.2403, lng: 78.4294 },
  { name: 'Choutuppal', city: 'Yadadri', state: 'Telangana', lat: 17.2535, lng: 78.8966 },

  // NH-65 Hyderabad -> Suryapet -> Vijayawada -> Visakhapatnam corridor
  { name: 'Narkatpally', city: 'Nalgonda', state: 'Telangana', lat: 17.1965, lng: 79.1981 },
  { name: 'Nalgonda', city: 'Nalgonda', state: 'Telangana', lat: 17.0575, lng: 79.2684 },
  { name: 'Suryapet', city: 'Suryapet', state: 'Telangana', lat: 17.1415, lng: 79.6239 },
  { name: 'Kodad', city: 'Suryapet', state: 'Telangana', lat: 16.9963, lng: 79.9612 },
  { name: 'Nandigama', city: 'NTR', state: 'Andhra Pradesh', lat: 16.7753, lng: 80.2896 },
  { name: 'Kanchikacherla', city: 'NTR', state: 'Andhra Pradesh', lat: 16.6976, lng: 80.3886 },
  { name: 'Ibrahimpatnam', city: 'Vijayawada', state: 'Andhra Pradesh', lat: 16.5844, lng: 80.5256 },
  { name: 'Vijayawada', city: 'Vijayawada', state: 'Andhra Pradesh', lat: 16.5062, lng: 80.6480 },
  { name: 'Guntur', city: 'Guntur', state: 'Andhra Pradesh', lat: 16.3067, lng: 80.4365 },
  { name: 'Eluru', city: 'Eluru', state: 'Andhra Pradesh', lat: 16.7107, lng: 81.0952 },
  { name: 'Rajahmundry', city: 'Rajahmundry', state: 'Andhra Pradesh', lat: 17.0005, lng: 81.8040 },
  { name: 'Anakapalle', city: 'Anakapalle', state: 'Andhra Pradesh', lat: 17.6913, lng: 83.0039 },
  { name: 'Visakhapatnam', city: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.6868, lng: 83.2185 },

  // NH-44 Hyderabad -> Bengaluru corridor
  { name: 'Mahabubnagar', city: 'Mahabubnagar', state: 'Telangana', lat: 16.7488, lng: 78.0035 },
  { name: 'Kurnool', city: 'Kurnool', state: 'Andhra Pradesh', lat: 15.8281, lng: 78.0373 },
  { name: 'Anantapur', city: 'Anantapur', state: 'Andhra Pradesh', lat: 14.6819, lng: 77.6006 },
  { name: 'Chikkaballapur', city: 'Chikkaballapur', state: 'Karnataka', lat: 13.4355, lng: 77.7315 },
  { name: 'Devanahalli', city: 'Bengaluru', state: 'Karnataka', lat: 13.2473, lng: 77.7130 },
  { name: 'Bengaluru', city: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946 },

  // Warangal / Khammam / Others
  { name: 'Bhongir', city: 'Yadadri', state: 'Telangana', lat: 17.5105, lng: 78.8887 },
  { name: 'Jangaon', city: 'Jangaon', state: 'Telangana', lat: 17.7243, lng: 79.1520 },
  { name: 'Warangal', city: 'Warangal', state: 'Telangana', lat: 17.9689, lng: 79.5941 },
  { name: 'Khammam', city: 'Khammam', state: 'Telangana', lat: 17.2473, lng: 80.1514 },
  { name: 'Karimnagar', city: 'Karimnagar', state: 'Telangana', lat: 18.4386, lng: 79.1288 },
  { name: 'Tirupati', city: 'Tirupati', state: 'Andhra Pradesh', lat: 13.6288, lng: 79.4192 },
  { name: 'Chennai', city: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707 },
  { name: 'Pune', city: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
  { name: 'Mumbai', city: 'Mumbai', state: 'Maharashtra', lat: 19.0760, lng: 72.8777 },
];

export function toRad(deg) {
  return (deg * Math.PI) / 180;
}

export function haversineKm(a, b) {
  if (!a || !b || a.lat == null || a.lng == null || b.lat == null || b.lng == null) return 9999;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  const h = s1 * s1 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * s2 * s2;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function lookupLocation(query) {
  if (!query) return null;
  if (typeof query === 'object' && query.lat != null && query.lng != null) {
    return {
      name: query.name || query.city || 'Custom Location',
      city: query.city || query.name || 'Custom',
      lat: Number(query.lat),
      lng: Number(query.lng),
      address: query.address || '',
    };
  }
  const q = String(query).trim().toLowerCase();
  if (!q) return null;
  const exact = LOCATION_CATALOG.find(
    (loc) => loc.name.toLowerCase() === q || loc.city.toLowerCase() === q
  );
  if (exact) return { ...exact };
  const partial = LOCATION_CATALOG.find(
    (loc) =>
      loc.name.toLowerCase().includes(q) ||
      q.includes(loc.name.toLowerCase()) ||
      loc.city.toLowerCase().includes(q)
  );
  return partial ? { ...partial } : null;
}

export function suggestLocations(query = '', limit = 12) {
  const q = String(query).trim().toLowerCase();
  if (!q) return LOCATION_CATALOG.slice(0, limit);
  return LOCATION_CATALOG.filter(
    (loc) =>
      loc.name.toLowerCase().includes(q) ||
      loc.city.toLowerCase().includes(q) ||
      loc.state.toLowerCase().includes(q)
  ).slice(0, limit);
}

// Decode Google Maps encoded polyline
export function decodePolyline(encoded) {
  const points = [];
  let index = 0;
  let lat = 0;
  let lng = 0;
  while (index < encoded.length) {
    let b;
    let shift = 0;
    let result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    points.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return points;
}

// Generate smooth road-like intermediate polyline points between two stops
function interpolateSegment(a, b, steps = 6) {
  const pts = [];
  const dLat = b.lat - a.lat;
  const dLng = b.lng - a.lng;
  const curve = Math.min(0.025, Math.hypot(dLat, dLng) * 0.08);
  const nx = -dLng;
  const ny = dLat;
  const norm = Math.hypot(nx, ny) || 1;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const wave = Math.sin(t * Math.PI) * curve;
    pts.push({
      lat: Number((a.lat + dLat * t + (ny / norm) * wave).toFixed(5)),
      lng: Number((a.lng + dLng * t + (nx / norm) * wave).toFixed(5)),
    });
  }
  return pts;
}

export function addMinutesToTime(hhmm = '08:00', minutesToAdd = 0) {
  const [hh, mm] = String(hhmm).split(':').map((n) => Number(n) || 0);
  const total = (hh * 60 + mm + Math.round(minutesToAdd)) % (24 * 60);
  const safe = total < 0 ? total + 24 * 60 : total;
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function timeToMinutes(hhmm = '08:00') {
  const [hh, mm] = String(hhmm).split(':').map((n) => Number(n) || 0);
  return hh * 60 + mm;
}

/**
 * Minimum distance (km) from a point to a polyline (approximated in local tangent plane).
 */
export function pointToPolylineDistanceKm(point, polyline = []) {
  if (!polyline || polyline.length === 0) return Infinity;
  if (polyline.length === 1) return haversineKm(point, polyline[0]);

  let minDist = Infinity;
  let nearestIndex = 0;
  const cosLat = Math.cos(toRad(point.lat));

  for (let i = 0; i < polyline.length - 1; i++) {
    const a = polyline[i];
    const b = polyline[i + 1];
    const ax = (a.lng - point.lng) * cosLat * 111.32;
    const ay = (a.lat - point.lat) * 110.57;
    const bx = (b.lng - point.lng) * cosLat * 111.32;
    const by = (b.lat - point.lat) * 110.57;
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    let t = 0;
    if (lenSq > 0) {
      t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lenSq));
    }
    const cx = ax + t * dx;
    const cy = ay + t * dy;
    const d = Math.hypot(cx, cy);
    if (d < minDist) {
      minDist = d;
      nearestIndex = i + t;
    }
  }
  return { distanceKm: Number(minDist.toFixed(2)), nearestIndex };
}

/**
 * Build complete ordered stops + polyline + distance + estimated timings.
 * Uses Google Directions API if GOOGLE_MAPS_SERVER_API_KEY is configured,
 * otherwise uses road-factor geometry with corridor interpolation.
 */
export async function buildRouteGeometry({
  origin,
  destination,
  intermediateStops = [],
  departureTime = '08:00',
  category = 'intercity',
}) {
  const rawStops = [
    { ...origin, type: 'origin' },
    ...intermediateStops.map((s) => ({ ...s, type: s.type || 'both' })),
    { ...destination, type: 'destination' },
  ].filter((s) => s && s.name && s.lat != null && s.lng != null);

  if (rawStops.length < 2) {
    throw new Error('At least origin and destination with valid coordinates are required.');
  }

  let routePolyline = [];
  let routeSource = 'corridor_network';
  let legDistancesKm = null;
  let legDurationsMin = null;

  // Attempt Google Directions API if key is configured
  if (env.GOOGLE_MAPS_SERVER_API_KEY) {
    try {
      const originStr = `${rawStops[0].lat},${rawStops[0].lng}`;
      const destStr = `${rawStops[rawStops.length - 1].lat},${rawStops[rawStops.length - 1].lng}`;
      const waypoints = rawStops
        .slice(1, -1)
        .map((s) => `${s.lat},${s.lng}`)
        .join('|');
      const params = new URLSearchParams({
        origin: originStr,
        destination: destStr,
        key: env.GOOGLE_MAPS_SERVER_API_KEY,
        mode: 'driving',
      });
      if (waypoints) params.set('waypoints', waypoints);
      const resp = await fetch(`https://maps.googleapis.com/maps/api/directions/json?${params.toString()}`);
      const data = await resp.json();
      if (data.status === 'OK' && data.routes?.[0]) {
        const route = data.routes[0];
        routePolyline = decodePolyline(route.overview_polyline.points);
        legDistancesKm = route.legs.map((l) => l.distance.value / 1000);
        legDurationsMin = route.legs.map((l) => l.duration.value / 60);
        routeSource = 'google_directions';
      }
    } catch (err) {
      console.warn('[RouteService] Google Directions fallback activated:', err.message);
    }
  }

  // Build interpolated corridor polyline & realistic road distance fallback
  const roadFactor = category === 'daily' ? 1.24 : 1.18;
  const avgSpeedKmh = category === 'daily' ? 28 : 58;

  if (!routePolyline.length) {
    for (let i = 0; i < rawStops.length - 1; i++) {
      const segPts = interpolateSegment(rawStops[i], rawStops[i + 1], category === 'daily' ? 5 : 8);
      if (i > 0) segPts.shift();
      routePolyline.push(...segPts);
    }
    routeSource = 'corridor_network';
  }

  let cumDist = 0;
  let cumMin = 0;
  const stops = rawStops.map((s, idx) => {
    if (idx > 0) {
      const prev = rawStops[idx - 1];
      const legDist = legDistancesKm
        ? legDistancesKm[idx - 1]
        : Math.max(1, haversineKm(prev, s) * roadFactor);
      const legMin = legDurationsMin
        ? legDurationsMin[idx - 1]
        : Math.max(4, (legDist / avgSpeedKmh) * 60);
      cumDist += legDist;
      cumMin += legMin;
    }
    return {
      order: idx,
      name: s.name,
      address: s.address || s.name,
      city: s.city || s.name,
      lat: Number(s.lat),
      lng: Number(s.lng),
      type: idx === 0 ? 'origin' : idx === rawStops.length - 1 ? 'destination' : s.type || 'both',
      cumulativeDistanceKm: Number(cumDist.toFixed(1)),
      estimatedMinutesFromStart: Math.round(cumMin),
      estimatedTime: addMinutesToTime(departureTime, Math.round(cumMin)),
    };
  });

  const totalDistanceKm = Math.max(1, Number(cumDist.toFixed(1)));
  const estimatedDurationMinutes = Math.max(5, Math.round(cumMin));
  const estimatedArrivalTime = addMinutesToTime(departureTime, estimatedDurationMinutes);

  return {
    stops,
    routePolyline,
    routeSource,
    totalDistanceKm,
    estimatedDurationMinutes,
    estimatedArrivalTime,
  };
}
