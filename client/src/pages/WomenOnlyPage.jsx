import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { FiAlertCircle, FiCheckCircle, FiHeart, FiLock, FiPlusCircle, FiShield, FiUsers } from 'react-icons/fi';
import PublicNavbar from '../components/layout/PublicNavbar';
import Footer from '../components/layout/Footer';
import RideSearchForm from '../components/rides/RideSearchForm';
import RideCard from '../components/rides/RideCard';
import { EmptyState, RideCardSkeleton } from '../components/common/CommonUI';
import api from '../services/api';

export default function WomenOnlyPage() {
  const { user } = useSelector((s) => s.auth);
  const [rides, setRides] = useState([]);
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(true);

  const isEligible = Boolean(user && (user.role === 'admin' || (user.gender === 'female' && user.isGenderVerified)));

  const fetchWomenRides = async (formVals = {}) => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ womenOnly: 'true' });
      if (formVals.origin) q.set('origin', formVals.origin);
      if (formVals.destination) q.set('destination', formVals.destination);
      if (formVals.date) q.set('date', formVals.date);
      if (formVals.category) q.set('category', formVals.category);
      const { data } = await api.get(`/rides/search?${q.toString()}`);
      setRides([...(data.rides || []), ...(data.alternatives || [])]);
    } catch {
      setRides([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWomenRides();
    api.get('/communities?womenOnly=true').then((r) => setCommunities(r.data.communities || [])).catch(() => {});
  }, []);

  return (
    <div className="d-flex flex-column min-vh-100 rc-women-theme">
      <PublicNavbar womenTheme />

      <section className="py-5" style={{ background: 'linear-gradient(135deg, #f2f1f3 0%, #f2f1f3 100%)', borderBottom: '1px solid #e5e4e7' }}>
        <div className="container-xl">
          <div className="row align-items-center g-5">
            <div className="col-lg-7">
              <div className="rc-women-eyebrow"><FiHeart size={13} /> Verified Women-Only Hub</div>
              <h1 className="rc-section-title mb-3" style={{ fontSize: 'clamp(2rem, 4vw, 3rem)' }}>
                Safe, calm & <span style={{ color: '#19171c' }}>women-only</span> rides.
              </h1>
              <p className="mb-4" style={{ color: '#6e6e73', fontSize: '1.05rem', maxWidth: 560, lineHeight: 1.6 }}>
                Exclusively for verified women drivers and passengers. Eligibility is strictly enforced through backend identity verification and authorization — never just frontend filtering.
              </p>

              <RideSearchForm womenMode onSearch={fetchWomenRides} />
            </div>

            <div className="col-lg-5">
              <div className="rc-women-card p-4">
                <h6 className="fw-bold d-flex align-items-center gap-2 mb-3">
                  <FiShield color="#19171c" /> Your Access Status
                </h6>
                {isEligible ? (
                  <div className="rc-women-soft p-3 mb-3 small">
                    <div className="fw-bold d-flex align-items-center gap-2 mb-1" style={{ color: '#19171c' }}>
                      <FiCheckCircle /> Verified Women-Only Access Active
                    </div>
                    You can book and publish Women-Only rides and join SheRides circles.
                  </div>
                ) : user ? (
                  <div className="p-3 rounded-3 mb-3 small" style={{ background: '#f2f1f3', border: '1px solid #e5e4e7' }}>
                    <div className="fw-bold d-flex align-items-center gap-2 mb-1" style={{ color: '#19171c' }}>
                      <FiLock /> Verification Required to Book/Publish
                    </div>
                    {user.gender === 'female'
                      ? 'Please upload your confidential identity verification document in your profile for admin review.'
                      : 'Women-only rides are strictly reserved for verified female members.'}
                  </div>
                ) : (
                  <div className="p-3 rounded-3 mb-3 small" style={{ background: '#f2f1f3', border: '1px solid #e5e4e7' }}>
                    <div className="fw-bold d-flex align-items-center gap-2 mb-1" style={{ color: '#19171c' }}>
                      <FiAlertCircle /> Sign in to verify eligibility
                    </div>
                    Preview upcoming women-only corridors below. Sign in with a verified female account to book seats.
                  </div>
                )}

                <div className="d-flex flex-column gap-2">
                  {isEligible ? (
                    <Link to="/offer-ride?womenOnly=true" className="btn-rc-rose w-100">
                      <FiPlusCircle size={15} /> Offer a Women-Only Ride
                    </Link>
                  ) : user ? (
                    <Link to="/profile" className="btn-rc-rose w-100">
                      Go to Profile Verification
                    </Link>
                  ) : (
                    <Link to="/auth?mode=login" className="btn-rc-rose w-100">
                      Sign In / Register
                    </Link>
                  )}
                  <Link to="/safety" className="btn-rc-rose-outline w-100">
                    Emergency SOS & Safety Tools
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="container-xl py-5 flex-grow-1">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h3 className="fw-bold mb-0">Available Women-Only Rides ({rides.length})</h3>
        </div>

        {loading ? (
          <>
            <RideCardSkeleton />
            <RideCardSkeleton />
          </>
        ) : rides.length > 0 ? (
          rides.map((r) => <RideCard key={r._id} ride={r} />)
        ) : (
          <EmptyState
            women
            icon={<FiHeart />}
            title="No women-only rides found for this search"
            description="Try searching without a specific date or offer the first women-only ride on this corridor!"
          />
        )}

        {/* Women-led communities */}
        {communities.length > 0 && (
          <section className="mt-5 pt-4 border-top" style={{ borderColor: '#e5e4e7' }}>
            <h4 className="fw-bold mb-3 d-flex align-items-center gap-2">
              <FiUsers color="#19171c" /> Women-Only Trusted Circles
            </h4>
            <div className="row g-3">
              {communities.map((c) => (
                <div key={c._id} className="col-md-6">
                  <Link to={`/communities/${c.slug}`} className="rc-women-card p-4 d-block text-decoration-none h-100">
                    <span className="rc-badge-women mb-2"><FiHeart size={11} /> Women Circle</span>
                    <h5 className="fw-bold mb-1">{c.name}</h5>
                    <p className="small mb-2" style={{ color: '#6e6e73' }}>{c.description}</p>
                    <div className="small fw-semibold" style={{ color: '#19171c' }}>
                      {c.memberCount} members · {c.primaryRoute}
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
