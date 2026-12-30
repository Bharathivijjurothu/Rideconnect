import React from 'react';
import { Link } from 'react-router-dom';
import { FiCheckCircle, FiCompass, FiHeart, FiShield } from 'react-icons/fi';
import PublicNavbar from '../components/layout/PublicNavbar';
import Footer from '../components/layout/Footer';

export default function AboutPage() {
  return (
    <div className="d-flex flex-column min-vh-100">
      <PublicNavbar />
      <main className="container-xl py-5 flex-grow-1">
        <div className="row align-items-center g-5 mb-5">
          <div className="col-lg-7">
            <div className="rc-section-eyebrow">About Rideconnect</div>
            <h1 className="rc-section-title mb-3">Share Routes. Share Costs. Travel Together.</h1>
            <p className="rc-text-muted fs-5 mb-3" style={{ lineHeight: 1.65 }}>
              Every morning across India’s IT corridors and highways, millions of cars carry a single person while commuters struggle with crowded buses and expensive solo cabs.
            </p>
            <p className="rc-text-muted mb-4" style={{ lineHeight: 1.65 }}>
              Rideconnect is built as a modern, community-driven mobility startup that turns empty car seats into affordable, trusted, low-emission shared journeys — without turning drivers into commercial taxis.
            </p>
            <div className="d-flex flex-wrap gap-3">
              <Link to="/find-rides" className="btn-rc-primary">Explore Rides</Link>
              <Link to="/communities" className="btn-rc-outline">Join a Community</Link>
            </div>
          </div>
          <div className="col-lg-5">
            <div className="rc-mint-surface p-4 p-md-5">
              <h5 className="fw-bold mb-3">Our Startup Principles</h5>
              <ul className="list-unstyled d-flex flex-column gap-3 mb-0 small">
                <li className="d-flex gap-2"><FiCheckCircle color="#19171c" className="flex-shrink-0 mt-1" /> <span><strong>Real cost sharing:</strong> Zero arbitrary markups or hidden booking surcharges.</span></li>
                <li className="d-flex gap-2"><FiShield color="#19171c" className="flex-shrink-0 mt-1" /> <span><strong>Safety in architecture:</strong> Verification, privacy, and women-only rules enforced server-side.</span></li>
                <li className="d-flex gap-2"><FiHeart color="#19171c" className="flex-shrink-0 mt-1" /> <span><strong>Inclusive by design:</strong> Dedicated women-only travel spaces built with care.</span></li>
                <li className="d-flex gap-2"><FiCompass color="#19171c" className="flex-shrink-0 mt-1" /> <span><strong>Sustainable cities:</strong> Fewer cars, less congestion, measurable CO₂ reduction.</span></li>
              </ul>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
