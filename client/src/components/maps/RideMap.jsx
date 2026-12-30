import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FiNavigation, FiMapPin } from 'react-icons/fi';
import { hasGoogleMapsKey, loadGoogleMaps } from '../../services/maps';

export default function RideMap({ stops = [], polyline = [], rides = [], liveLocation = null, height = 360, selectedStopRange = null, onSelectRide = null }) {
  const mapElRef = useRef(null);
  const [googleReady, setGoogleReady] = useState(false);
  const [hoveredStop, setHoveredStop] = useState(null);
  const useGoogle = hasGoogleMapsKey();

  const allPoints = useMemo(() => {
    const pts = [];
    polyline.forEach((p) => pts.push({ lat: p.lat, lng: p.lng }));
    stops.forEach((s) => pts.push({ lat: s.lat, lng: s.lng }));
    rides.forEach((r) => {
      (r.routePolyline || []).forEach((p) => pts.push({ lat: p.lat, lng: p.lng }));
      (r.stops || []).forEach((s) => pts.push({ lat: s.lat, lng: s.lng }));
    });
    if (liveLocation?.lat != null) pts.push({ lat: liveLocation.lat, lng: liveLocation.lng });
    return pts.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
  }, [stops, polyline, rides, liveLocation]);

  useEffect(() => {
    if (!useGoogle || !mapElRef.current) return;
    let cancelled = false;
    loadGoogleMaps().then((gmaps) => {
      if (!gmaps || cancelled || !mapElRef.current) return;
      const center = allPoints[0] || { lat: 17.385, lng: 78.4867 };
      const map = new gmaps.Map(mapElRef.current, { center, zoom: 9, mapTypeControl: false, streetViewControl: false });
      const bounds = new gmaps.LatLngBounds();
      if (polyline.length > 1) {
        new gmaps.Polyline({ path: polyline.map((p) => ({ lat: p.lat, lng: p.lng })), strokeColor: '#7a40ed', strokeOpacity: 0.92, strokeWeight: 4, map });
        polyline.forEach((p) => bounds.extend({ lat: p.lat, lng: p.lng }));
      }
      stops.forEach((stop) => {
        const pos = { lat: stop.lat, lng: stop.lng };
        bounds.extend(pos);
        new gmaps.Marker({ position: pos, map, title: stop.name });
      });
      if (!bounds.isEmpty()) map.fitBounds(bounds, 48);
      setGoogleReady(true);
    }).catch(() => setGoogleReady(false));
    return () => { cancelled = true; };
  }, [useGoogle, polyline, stops, rides, liveLocation]);

  if (useGoogle && googleReady) {
    return <div ref={mapElRef} className="w-100 overflow-hidden" style={{ height, borderRadius: 40 }} />;
  }

  const W = 760, H = 380, pad = 54;
  let minLat = 17.2, maxLat = 17.55, minLng = 78.25, maxLng = 78.7;
  if (allPoints.length > 0) {
    minLat = Math.min(...allPoints.map((p) => p.lat));
    maxLat = Math.max(...allPoints.map((p) => p.lat));
    minLng = Math.min(...allPoints.map((p) => p.lng));
    maxLng = Math.max(...allPoints.map((p) => p.lng));
    const latPad = Math.max(0.03, (maxLat - minLat) * 0.16);
    const lngPad = Math.max(0.04, (maxLng - minLng) * 0.16);
    minLat -= latPad; maxLat += latPad; minLng -= lngPad; maxLng += lngPad;
  }
  const project = (pt) => ({
    x: pad + ((pt.lng - minLng) / Math.max(0.0001, maxLng - minLng)) * (W - pad * 2),
    y: H - pad - ((pt.lat - minLat) / Math.max(0.0001, maxLat - minLat)) * (H - pad * 2),
  });
  const toPath = (pts) => (pts?.length > 1 ? pts.map((p, i) => {
    const { x, y } = project(p);
    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ') : '');

  const mainPath = polyline.length > 1 ? toPath(polyline) : toPath(stops);
  let segPath = '';
  if (selectedStopRange && stops.length > 1) {
    const [sIdx, eIdx] = selectedStopRange;
    const subStops = stops.slice(Math.max(0, sIdx), Math.min(stops.length, eIdx + 1));
    if (subStops.length >= 2) segPath = toPath(subStops);
  }

  return (
    <div className="position-relative w-100 overflow-hidden" style={{ height, background: '#e6f4ff', borderRadius: 40, border: '1px solid #a9dbff' }}>
      {useGoogle && <div ref={mapElRef} className="d-none" />}
      <svg viewBox={`0 0 ${W} ${H}`} className="w-100 h-100" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Rideconnect interactive route map">
        <circle cx={150} cy={100} r={80} fill="#ffffff" fillOpacity="0.6" />
        <circle cx={600} cy={270} r={90} fill="#cab3f8" fillOpacity="0.35" />

        {rides.map((r) => {
          const path = toPath(r.routePolyline?.length > 1 ? r.routePolyline : r.stops || []);
          const stroke = r.womenOnly ? '#7a40ed' : '#19171c';
          const o = r.stops?.[0] ? project(r.stops[0]) : null;
          const d = r.stops?.[r.stops.length - 1] ? project(r.stops[r.stops.length - 1]) : null;
          return (
            <g key={r._id} style={{ cursor: onSelectRide ? 'pointer' : 'default' }} onClick={() => onSelectRide && onSelectRide(r)}>
              <path d={path} fill="none" stroke="#ffffff" strokeWidth="8" strokeLinecap="round" />
              <path d={path} fill="none" stroke={stroke} strokeWidth="3.5" strokeLinecap="round" />
              {o && <circle cx={o.x} cy={o.y} r="6.5" fill="#ffffff" stroke={stroke} strokeWidth="3" />}
              {d && <circle cx={d.x} cy={d.y} r="7" fill="#7a40ed" stroke="#ffffff" strokeWidth="2.5" />}
              {o && <text x={o.x} y={o.y - 12} textAnchor="middle" fontSize="11" fontWeight="600" fill="#19171c">{r.origin?.name}</text>}
              {d && <text x={d.x} y={d.y + 18} textAnchor="middle" fontSize="11" fontWeight="600" fill="#19171c">{r.destination?.name}</text>}
            </g>
          );
        })}

        {mainPath && (
          <>
            <path d={mainPath} fill="none" stroke="#ffffff" strokeWidth="10" strokeLinecap="round" />
            <path d={mainPath} fill="none" stroke="#7a40ed" strokeWidth="4.5" strokeLinecap="round" strokeOpacity={segPath ? 0.3 : 0.92} />
          </>
        )}
        {segPath && <path d={segPath} fill="none" stroke="#7a40ed" strokeWidth="5.5" strokeLinecap="round" />}

        {stops.map((s, idx) => {
          const { x, y } = project(s);
          const isEnd = idx === 0 || idx === stops.length - 1;
          const labelY = idx % 2 === 0 ? y - 16 : y + 22;
          return (
            <g key={`${s.name}-${idx}`} onMouseEnter={() => setHoveredStop(s)} onMouseLeave={() => setHoveredStop(null)} style={{ cursor: 'pointer' }}>
              <circle cx={x} cy={y} r={isEnd ? 8.5 : 5.5} fill={idx === stops.length - 1 ? '#f5ff63' : '#7a40ed'} stroke="#19171c" strokeWidth="2" />
              <rect x={x - Math.min(68, Math.max(32, s.name.length * 4.2))} y={labelY - 12} width={Math.min(136, Math.max(64, s.name.length * 8.4))} height="20" rx="10" fill="#ffffff" />
              <text x={x} y={labelY + 2} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#19171c">{s.name.length > 16 ? `${s.name.slice(0, 15)}…` : s.name}</text>
            </g>
          );
        })}

        {liveLocation?.lat != null && (() => {
          const { x, y } = project(liveLocation);
          return (
            <g>
              <circle cx={x} cy={y} r="14" fill="#00b2ff" fillOpacity="0.3" />
              <circle cx={x} cy={y} r="7" fill="#00b2ff" stroke="#ffffff" strokeWidth="2.5" />
            </g>
          );
        })()}
      </svg>

      <div className="position-absolute top-0 start-0 m-3 d-flex align-items-center gap-2 px-3 py-1 rounded-pill" style={{ background: '#ffffff', fontSize: 12, fontWeight: 600, color: '#19171c' }}>
        <FiNavigation size={12} color="#7a40ed" />
        {rides.length > 0 ? `${rides.length} Corridor Routes` : 'Corridor Map'}
      </div>

      {hoveredStop && (
        <div className="position-absolute bottom-0 start-0 m-3 px-3 py-2 rounded-pill" style={{ background: '#19171c', color: '#ffffff', fontSize: 12 }}>
          <FiMapPin size={11} className="me-1" /> {hoveredStop.name} · ETA {hoveredStop.estimatedTime || '—'}
        </div>
      )}
    </div>
  );
}
