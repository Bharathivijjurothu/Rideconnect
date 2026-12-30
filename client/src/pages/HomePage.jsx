import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiChevronDown, FiClock, FiMapPin, FiShield } from 'react-icons/fi';
import PublicNavbar from '../components/layout/PublicNavbar';
import Footer from '../components/layout/Footer';
import RideSearchForm from '../components/rides/RideSearchForm';
import RideCard from '../components/rides/RideCard';
import api from '../services/api';
import { formatINR } from '../services/maps';

const PREVIEW_TILES = [
  { img: '/images/aurora-hero-highway.jpg', tag: 'Intercity', bg: '#cab3f8', label: 'Hyderabad → Visakhapatnam' },
  { img: '/images/aurora-ev-suv.jpg', tag: 'Daily EV', bg: '#e6f4ff', label: 'Kondapur → Gachibowli' },
  { img: '/images/hero-carpool.jpg', tag: 'Segment Match', bg: '#f5ff63', label: 'LB Nagar → Suryapet' },
  { img: '/images/women-only-hero.jpg', tag: 'Women-Only', bg: '#a981ff', label: 'Verified Safe Corridors' },
];

const FAQS = [
  {
    q: 'How does Rideconnect’s intelligent route-segment matching work?',
    a: 'If a driver travels Hyderabad → Vijayawada → Visakhapatnam, one passenger can book LB Nagar → Suryapet while another rides Suryapet → Nandigama. Each seat is tracked per atomic leg with concurrency locks.',
  },
  {
    q: 'How are fares calculated?',
    a: 'Contributions are strictly distance-based splits derived from vehicle mileage, fuel rates, and highway tolls — scaled proportionally to your exact route segment with zero hidden platform markups.',
  },
  {
    q: 'Who can access Women-Only rides?',
    a: 'Access is strictly enforced at the backend authorization layer after identity verification. Unverified users cannot book or publish women-only rides.',
  },
  {
    q: 'What if no exact ride matches my search?',
    a: 'Rideconnect automatically surfaces real published alternative rides nearby — pickups a few kilometres away, alternate departure times, or overlapping corridors.',
  },
];

export default function HomePage() {
  const [popularRoutes, setPopularRoutes] = useState([]);
  const [womenRides, setWomenRides] = useState([]);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    api.get('/rides/popular-routes').then((r) => setPopularRoutes(r.data.routes || [])).catch(() => {});
    api.get('/rides/search?womenOnly=true').then((r) => setWomenRides((r.data.rides || []).slice(0, 2))).catch(() => {});
  }, []);

  return (
    <div className="d-flex flex-column min-vh-100">
      <PublicNavbar />

      {/* 1. CENTERED TYPOGRAPHIC HERO */}
      <section style={{ paddingTop: 84, paddingBottom: 48 }}>
        <div className="jitter-container text-center">
          <div className="mb-4">
            <span className="rc-section-eyebrow mb-0">
              New · Intelligent Route-Segment Matching
            </span>
          </div>

          <h1 className="jitter-display mx-auto mb-4" style={{ maxWidth: 880 }}>
            Share routes.
            <br />
            Split costs.
          </h1>
          <p className="mx-auto mb-5" style={{ maxWidth: 520, fontSize: 18, color: '#6e6e73', lineHeight: 1.5, letterSpacing: '-0.02em' }}>
            Fast, community-driven carpooling built on real corridor geometry, transparent fuel splits, and verified safety.
          </p>

          {/* Singular Violet Filled Pill CTA on page */}
          <div className="mb-5">
            <Link to="/find-rides" className="btn-jitter-violet">
              Start sharing rides <FiArrowRight size={17} />
            </Link>
          </div>

          {/* Logo / Corridor Cloud Strip */}
          <div className="pt-3 pb-2">
            <div className="mb-3" style={{ fontSize: 13, fontWeight: 500, color: '#6e6e73' }}>
              Trusted across major commuter corridors
            </div>
            <div className="jitter-logo-strip">
              {['NH-65', 'NH-44', 'HITEC City', 'Financial District', 'SheRides', 'Vijayawada'].map((label) => (
                <span key={label} className="jitter-logo-item">{label}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. FLOATING SEARCH CUSHION CARD */}
      <section className="pb-5">
        <div className="jitter-container" style={{ maxWidth: 960 }}>
          <RideSearchForm />
        </div>
      </section>

      {/* 3. HORIZONTAL PREVIEW CARD ROW + FLOATING DARK PILL */}
      <section className="jitter-section pt-4">
        <div className="jitter-container">
          <div className="text-center mb-2">
            <Link to="/find-rides" className="btn-rc-dark">
              Browse all active corridors <FiArrowRight size={14} />
            </Link>
          </div>
          <div className="jitter-template-row">
            {PREVIEW_TILES.map((t) => (
              <Link key={t.label} to="/find-rides" className="jitter-template-tile text-decoration-none">
                <img src={t.img} alt={t.label} />
                <div className="p-4">
                  <span
                    className="d-inline-block px-3 py-1 rounded-pill mb-2 fw-semibold"
                    style={{ fontSize: 11, background: t.bg, color: '#17082c' }}
                  >
                    {t.tag}
                  </span>
                  <div className="font-display fw-bold" style={{ fontSize: 17, color: '#19171c' }}>
                    {t.label}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. TWO-COLUMN ALTERNATING FEATURE BLOCKS */}
      <section className="jitter-section pt-4">
        <div className="jitter-container">
          <div className="row align-items-center g-5 mb-5 pb-5">
            <div className="col-lg-5">
              <span className="jitter-kicker-lilac">Segment Matching</span>
              <h2 className="jitter-heading mb-3">Every empty leg along the route counts.</h2>
              <p className="mb-4" style={{ fontSize: 16, color: '#6e6e73', lineHeight: 1.6 }}>
                Book LB Nagar → Suryapet while someone else books Suryapet → Nandigama. Rideconnect tracks seat occupancy atomically per road leg to prevent overbooking.
              </p>
              <Link to="/how-it-works" className="jitter-inline-link">Learn how matching works →</Link>
            </div>
            <div className="col-lg-7">
              <div className="jitter-violet-gradient p-5">
                <div className="p-4 bg-white" style={{ borderRadius: 30, color: '#19171c' }}>
                  <div className="d-flex justify-content-between small fw-semibold mb-2">
                    <span>Hyderabad → Visakhapatnam</span>
                    <span style={{ color: '#7a40ed' }}>99% match</span>
                  </div>
                  <div className="d-flex gap-2 flex-wrap">
                    <span className="rc-badge-mint">LB Nagar → Suryapet</span>
                    <span className="rc-badge-orange">Suryapet → Nandigama</span>
                    <span className="rc-badge-neutral">Seat locked safely</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="row align-items-center g-5 flex-lg-row-reverse">
            <div className="col-lg-5">
              <span className="jitter-kicker-volt">Zero Hidden Fees</span>
              <h2 className="jitter-heading mb-3">Fuel and tolls, split right down the middle.</h2>
              <p className="mb-4" style={{ fontSize: 16, color: '#6e6e73', lineHeight: 1.6 }}>
                See vehicle mileage, assumed fuel prices, toll splits, and solo cab savings before sending a single booking request.
              </p>
              <Link to="/offer-ride" className="jitter-inline-link">Estimate a trip cost →</Link>
            </div>
            <div className="col-lg-7">
              <div className="jitter-lilac-gradient p-5">
                <div className="p-4 bg-white" style={{ borderRadius: 30, color: '#19171c' }}>
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <div className="small" style={{ color: '#6e6e73' }}>Average passenger saving</div>
                      <div className="font-display fw-bold" style={{ fontSize: 44, letterSpacing: '-0.03em' }}>68%</div>
                    </div>
                    <div className="text-end">
                      <span className="rc-badge-orange mb-2">₹0 platform fee</span>
                      <div className="small fw-semibold">145g CO₂ cut / km</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. POPULAR CORRIDORS */}
      <section className="jitter-section pt-4">
        <div className="jitter-container">
          <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
            <div>
              <span className="jitter-kicker-sky">Popular Routes</span>
              <h2 className="jitter-heading mb-0">Where riders travel every day.</h2>
            </div>
            <Link to="/find-rides" className="btn-rc-outline">View all routes</Link>
          </div>
          <div className="row g-4">
            {popularRoutes.map((route) => (
              <div key={`${route.origin}-${route.destination}`} className="col-md-6 col-lg-4">
                <Link
                  to={`/find-rides?origin=${encodeURIComponent(route.origin)}&destination=${encodeURIComponent(route.destination)}&category=${route.category}`}
                  className="rc-card rc-card-hover p-4 d-flex flex-column justify-content-between text-decoration-none h-100"
                >
                  <div>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <span className="rc-badge-neutral">{route.category}</span>
                      <span className="font-display fw-bold" style={{ fontSize: 22, color: '#17082c' }}>{formatINR(route.avgFare)}</span>
                    </div>
                    <div className="d-flex align-items-center gap-2 fw-bold mb-1" style={{ fontSize: 17, color: '#19171c' }}>
                      <span>{route.origin}</span>
                      <FiArrowRight size={14} color="#7a40ed" />
                      <span>{route.destination}</span>
                    </div>
                    <div style={{ fontSize: 13, color: '#6e6e73', marginBottom: 14 }}>{route.corridor}</div>
                  </div>
                  <div className="d-flex justify-content-between pt-3" style={{ borderTop: '1px solid #e5e4e7', fontSize: 12, color: '#6e6e73' }}>
                    <span><FiMapPin size={12} className="me-1" />{route.distanceKm} km</span>
                    <span><FiClock size={12} className="me-1" />{route.avgDuration}</span>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. WOMEN-ONLY SAFE TRAVEL */}
      <section className="jitter-section pt-4">
        <div className="jitter-container">
          <div className="rc-mint-surface p-4 p-md-5">
            <div className="row align-items-end g-4 mb-4">
              <div className="col-lg-7">
                <span className="rc-badge-women mb-3"><FiShield size={12} /> Verified Women-Only</span>
                <h2 className="jitter-heading mb-2">Calm, verified travel enforced at the API layer.</h2>
                <p className="mb-0" style={{ fontSize: 15, color: '#6e6e73', maxWidth: 540 }}>
                  Identity-verified female drivers and passengers travel together with private document storage, live trip sharing, and SOS incident logging.
                </p>
              </div>
              <div className="col-lg-5 text-lg-end">
                <Link to="/women-only" className="btn-rc-primary">Explore Women-Only</Link>
              </div>
            </div>
            {womenRides.length > 0 && womenRides.map((r) => <RideCard key={r._id} ride={r} />)}
          </div>
        </div>
      </section>

      {/* 7. FAQ */}
      <section className="jitter-section pt-2">
        <div className="jitter-container" style={{ maxWidth: 860 }}>
          <div className="text-center mb-5">
            <span className="rc-section-eyebrow">FAQ</span>
            <h2 className="jitter-heading mb-0">Clear answers before you ride.</h2>
          </div>
          <div className="d-flex flex-column gap-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="rc-card overflow-hidden">
                  <button
                    type="button"
                    className="w-100 btn text-start p-4 d-flex justify-content-between align-items-center border-0 bg-white"
                    style={{ fontSize: 16, fontWeight: 600, color: '#19171c' }}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  >
                    <span className="pe-3">{item.q}</span>
                    <FiChevronDown size={18} style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease', color: '#7a40ed', flexShrink: 0 }} />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4" style={{ fontSize: 15, color: '#6e6e73', lineHeight: 1.6 }}>{item.a}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
