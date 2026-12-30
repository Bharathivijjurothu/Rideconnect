import React, { useEffect, useState } from 'react';

/**
 * KineticBackground — Signature Jitter x Rideconnect living canvas.
 * Renders a subtle Swiss dot-grid, gently drifting pastel aura orbs
 * (Lavender Mist, Electric Blue, Volt), and minimal SVG route corridors
 * with animated travelling node pulses + gentle pointer parallax.
 */
export default function KineticBackground() {
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq?.matches) return undefined;

    let rafId = null;
    const onMove = (e) => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        const nx = (e.clientX / window.innerWidth - 0.5) * 2;
        const ny = (e.clientY / window.innerHeight - 0.5) * 2;
        setOffset({ x: nx, y: ny });
        rafId = null;
      });
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="kinetic-bg" aria-hidden="true">
      {/* Subtle Swiss Studio Dot Grid */}
      <div className="kinetic-dot-grid" />

      {/* Gently drifting diffuse aura orbs */}
      <div
        className="kinetic-orb kinetic-orb-violet"
        style={{ transform: `translate3d(${offset.x * -18}px, ${offset.y * -14}px, 0)` }}
      />
      <div
        className="kinetic-orb kinetic-orb-blue"
        style={{ transform: `translate3d(${offset.x * 20}px, ${offset.y * 16}px, 0)` }}
      />
      <div
        className="kinetic-orb kinetic-orb-volt"
        style={{ transform: `translate3d(${offset.x * -12}px, ${offset.y * 22}px, 0)` }}
      />

      {/* Minimal kinetic highway route paths with travelling pulses */}
      <svg
        className="kinetic-routes"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        style={{ transform: `translate3d(${offset.x * 8}px, ${offset.y * 6}px, 0)` }}
      >
        <defs>
          <linearGradient id="routeGradViolet" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#7a40ed" stopOpacity="0" />
            <stop offset="45%" stopColor="#7a40ed" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#00b2ff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="routeGradBlue" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#00b2ff" stopOpacity="0" />
            <stop offset="50%" stopColor="#00b2ff" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#a981ff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Sweeping dashed guide arcs */}
        <path
          id="rc-corridor-1"
          d="M -80 260 C 260 110, 560 460, 960 210 C 1180 75, 1340 160, 1540 90"
          stroke="url(#routeGradViolet)"
          strokeWidth="2"
          strokeDasharray="6 10"
          className="kinetic-dash-flow"
        />
        <path
          id="rc-corridor-2"
          d="M -100 680 C 240 780, 520 420, 880 610 C 1120 735, 1320 520, 1540 590"
          stroke="url(#routeGradBlue)"
          strokeWidth="2"
          strokeDasharray="4 12"
          className="kinetic-dash-flow-slow"
        />
        <path
          id="rc-corridor-3"
          d="M 160 -60 C 240 240, 80 480, 420 740 C 600 880, 740 920, 820 980"
          stroke="rgba(25,23,28,0.08)"
          strokeWidth="1.5"
          strokeDasharray="2 8"
        />

        {/* Subtle geometric waypoint rings */}
        <circle cx="385" cy="252" r="7" fill="#ffffff" stroke="#7a40ed" strokeOpacity="0.45" strokeWidth="2" />
        <circle cx="960" cy="210" r="8" fill="#f5ff63" stroke="#19171c" strokeOpacity="0.35" strokeWidth="1.5" />
        <circle cx="880" cy="610" r="7" fill="#ffffff" stroke="#00b2ff" strokeOpacity="0.5" strokeWidth="2" />
        <circle cx="290" cy="686" r="5" fill="#cab3f8" />

        {/* Animated travelling dots mimicking shared rides along corridors */}
        <circle r="5" fill="#7a40ed" opacity="0.72">
          <animateMotion dur="14s" repeatCount="indefinite" rotate="auto">
            <mpath href="#rc-corridor-1" />
          </animateMotion>
        </circle>
        <circle r="4" fill="#00b2ff" opacity="0.72">
          <animateMotion dur="19s" repeatCount="indefinite" begin="3s">
            <mpath href="#rc-corridor-2" />
          </animateMotion>
        </circle>
        <circle r="3.5" fill="#19171c" opacity="0.42">
          <animateMotion dur="22s" repeatCount="indefinite" begin="7s">
            <mpath href="#rc-corridor-1" />
          </animateMotion>
        </circle>
      </svg>

      {/* Soft top-left & bottom-right geometric studio rings */}
      <div className="kinetic-ring kinetic-ring-1" />
      <div className="kinetic-ring kinetic-ring-2" />
    </div>
  );
}
