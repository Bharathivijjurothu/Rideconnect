import React from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiDollarSign, FiHeart, FiMapPin, FiShield, FiUsers, FiZap } from 'react-icons/fi';
import PublicNavbar from '../components/layout/PublicNavbar';
import Footer from '../components/layout/Footer';

export default function HowItWorksPage() {
  return (
    <div className="d-flex flex-column min-vh-100">
      <PublicNavbar />
      <main className="container-xl py-5 flex-grow-1">
        <div className="text-center mb-5 mx-auto" style={{ maxWidth: 680 }}>
          <div className="rc-section-eyebrow">How Rideconnect Works</div>
          <h1 className="rc-section-title mb-3">Intelligent carpooling built on route geometry & community trust</h1>
          <p className="rc-text-muted fs-5">
            From segment-level seat allocation to transparent fuel splits, every feature is designed for real-world journeys.
          </p>
        </div>

        <div className="row g-4 mb-5">
          {[
            { icon: <FiMapPin size={24} />, title: 'Corridor & Stop Matching', text: 'Drivers publish a route with ordered intermediate stops. Our backend maps real road geometry, measures pickup/dropoff proximity, and enforces directional stop ordering.' },
            { icon: <FiZap size={24} />, title: 'Segment-Level Capacity', text: 'Passenger A books LB Nagar → Suryapet. Passenger B books Suryapet → Nandigama. Each seat is tracked per atomic leg with optimistic concurrency guards to eliminate overbooking.' },
            { icon: <FiDollarSign size={24} />, title: 'Fair Cost-Sharing Formula', text: 'Estimated fuel expenses (mileage × fuel price) plus tolls are split fairly across seats and scaled proportionally by the exact distance each passenger travels.' },
            { icon: <FiShield size={24} />, title: 'Transparent Reliability Score', text: 'Every profile displays a live 0–100 score combining trip completion (30%), punctuality (25%), booking fulfilment (20%), and verified community ratings (25%).' },
            { icon: <FiHeart size={24} />, title: 'Women-Only Authorization', text: 'Women-only rides live in a dedicated pastel-pink experience with strict backend eligibility checks requiring identity-verified female membership.' },
            { icon: <FiUsers size={24} />, title: 'Trusted Communities', text: 'Join public city hubs or invite-code private circles for colleges, IT parks, and apartments — keeping community rides visible only to authorized members.' },
          ].map((c) => (
            <div key={c.title} className="col-md-6 col-lg-4">
              <div className="rc-card p-4 h-100">
                <div className="p-3 rounded-3 d-inline-flex mb-3" style={{ background: '#f2f1f3', color: '#19171c' }}>
                  {c.icon}
                </div>
                <h5 className="fw-bold mb-2">{c.title}</h5>
                <p className="rc-text-muted small mb-0" style={{ lineHeight: 1.65 }}>{c.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="rc-mint-deep p-4 p-md-5 text-center">
          <h3 className="fw-bold mb-2">Ready to share your next route?</h3>
          <p className="rc-text-muted mb-4">Find compatible co-travellers or publish your empty seats in under 60 seconds.</p>
          <div className="d-flex justify-content-center gap-3 flex-wrap">
            <Link to="/find-rides" className="btn-rc-primary">Find a Ride <FiArrowRight /></Link>
            <Link to="/offer-ride" className="btn-rc-orange">Offer a Ride</Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
