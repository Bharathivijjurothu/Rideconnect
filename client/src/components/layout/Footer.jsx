import React from 'react';
import { Link } from 'react-router-dom';
import { RideConnectLogo } from '../common/CommonUI';

export default function Footer() {
  return (
    <footer className="mt-auto py-5">
      <div className="jitter-container">
        <div className="rc-card p-4 p-md-5">
          <div className="row g-4">
            <div className="col-lg-4">
              <RideConnectLogo size={32} subtitle />
              <p className="rc-text-muted mt-3 mb-3" style={{ fontSize: 14, maxWidth: 280 }}>
                Intelligent route-segment matching, transparent fuel splits, and verified communities.
              </p>
              <a href="mailto:support@rideconnect.in" className="jitter-inline-link" style={{ fontSize: 14 }}>
                support@rideconnect.in
              </a>
            </div>
            <div className="col-6 col-lg-2">
              <div className="fw-semibold mb-3" style={{ fontSize: 13, color: '#19171c' }}>Platform</div>
              <ul className="list-unstyled d-flex flex-column gap-2 mb-0" style={{ fontSize: 14 }}>
                <li><Link to="/find-rides" className="rc-text-muted">Find rides</Link></li>
                <li><Link to="/offer-ride" className="rc-text-muted">Offer a ride</Link></li>
                <li><Link to="/how-it-works" className="rc-text-muted">How it works</Link></li>
              </ul>
            </div>
            <div className="col-6 col-lg-2">
              <div className="fw-semibold mb-3" style={{ fontSize: 13, color: '#19171c' }}>Safety</div>
              <ul className="list-unstyled d-flex flex-column gap-2 mb-0" style={{ fontSize: 14 }}>
                <li><Link to="/women-only" className="jitter-inline-link">Women-Only</Link></li>
                <li><Link to="/communities" className="rc-text-muted">Communities</Link></li>
                <li><Link to="/safety" className="rc-text-muted">SOS & safety</Link></li>
              </ul>
            </div>
            <div className="col-lg-4 text-lg-end d-flex flex-column justify-content-end">
              <div style={{ fontSize: 12, color: '#6e6e73' }}>
                © {new Date().getFullYear()} Rideconnect Mobility Pvt. Ltd.
                <br />
                In-app SOS alerts do not replace emergency services (Dial 112).
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
