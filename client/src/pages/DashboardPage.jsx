import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  FiCheck,
  FiCompass,
  FiHeart,
  FiPlusCircle,
  FiSearch,
  FiShield,
  FiTrendingDown,
  FiUsers,
  FiX,
} from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import { Avatar, VerifiedDriverBadge } from '../components/common/CommonUI';
import api from '../services/api';
import { formatDateShort, formatINR } from '../services/maps';
import { addToast } from '../app/uiSlice';

export default function DashboardPage() {
  const { user } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSummary = () => {
    api.get('/users/dashboard')
      .then((r) => setSummary(r.data.summary))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSummary();
  }, []);

  const respondReq = async (bookingId, action) => {
    try {
      const { data } = await api.post(`/bookings/${bookingId}/respond`, { action });
      dispatch(addToast({ type: 'success', title: action === 'confirm' ? 'Confirmed' : 'Declined', message: data.message }));
      loadSummary();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Error', message: err.message }));
    }
  };

  const rel = user?.reliabilityScore || { score: 85, tier: 'Trusted', breakdown: {} };

  return (
    <DashboardLayout
      title={`Welcome back, ${user?.fullName?.split(' ')[0] || 'Traveller'}`}
      subtitle="Manage your shared rides, requests, communities, and monthly impact."
      actions={
        <>
          <Link to="/find-rides" className="btn-rc-outline"><FiSearch size={15} /> Find a Ride</Link>
          <Link to="/offer-ride" className="btn-rc-primary"><FiPlusCircle size={15} /> Offer a Ride</Link>
        </>
      }
    >
      {/* Top KPI Cards */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-xl-3">
          <div className="rc-card p-3 p-md-4 h-100">
            <div className="small rc-text-muted mb-1">Reliability Score</div>
            <div className="d-flex align-items-baseline gap-2">
              <span className="fw-bold font-display fs-2" style={{ color: '#19171c' }}>{rel.score}</span>
              <span className="rc-badge-mint">{rel.tier}</span>
            </div>
            <div className="small rc-text-muted mt-1">
              <FiShield size={12} className="me-1" />
              {user?.stats?.completedRides || 0} completed trips
            </div>
          </div>
        </div>
        <div className="col-6 col-xl-3">
          <div className="rc-card p-3 p-md-4 h-100">
            <div className="small rc-text-muted mb-1">Monthly Distance</div>
            <div className="fw-bold font-display fs-2" style={{ color: '#19171c' }}>
              {summary?.monthlyStats?.distanceKm ?? 0} <span className="fs-6 fw-normal rc-text-muted">km</span>
            </div>
            <div className="small rc-text-muted mt-1">{summary?.monthlyStats?.ridesCount ?? 0} ride(s) last 30d</div>
          </div>
        </div>
        <div className="col-6 col-xl-3">
          <div className="rc-card p-3 p-md-4 h-100">
            <div className="small rc-text-muted mb-1">Est. Savings (30d)</div>
            <div className="fw-bold font-display fs-2" style={{ color: '#19171c' }}>
              {formatINR(summary?.monthlyStats?.savingsInr ?? user?.stats?.moneySavedInr ?? 0)}
            </div>
            <div className="small rc-text-muted mt-1"><FiTrendingDown size={12} className="me-1" /> vs solo cab travel</div>
          </div>
        </div>
        <div className="col-6 col-xl-3">
          <div className="rc-mint-deep p-3 p-md-4 h-100">
            <div className="small fw-semibold mb-1" style={{ color: '#19171c' }}>CO₂ Saved (Total)</div>
            <div className="fw-bold font-display fs-2" style={{ color: '#19171c' }}>
              {user?.stats?.co2SavedKg ?? 0} <span className="fs-6 fw-normal">kg</span>
            </div>
            <div className="small" style={{ color: '#19171c' }}>
              {summary?.communitiesCount ?? 0} trusted communit{summary?.communitiesCount === 1 ? 'y' : 'ies'}
            </div>
          </div>
        </div>
      </div>

      {/* Verification & Women-Only Quick Status */}
      <div className="row g-3 mb-4">
        <div className="col-md-6">
          <div className="rc-card p-3 d-flex justify-content-between align-items-center gap-3">
            <div>
              <div className="fw-semibold small d-flex align-items-center gap-2">
                Driver Verification {user?.isVerifiedDriver && <VerifiedDriverBadge compact />}
              </div>
              <div className="small rc-text-muted">
                Status: <strong className="text-capitalize">{user?.driverVerificationStatus || 'unsubmitted'}</strong>
              </div>
            </div>
            <Link to="/profile" className="btn-rc-outline py-1 px-3 small">Manage</Link>
          </div>
        </div>
        <div className="col-md-6">
          <div className="rc-women-card p-3 d-flex justify-content-between align-items-center gap-3">
            <div>
              <div className="fw-semibold small d-flex align-items-center gap-2" style={{ color: '#19171c' }}>
                <FiHeart size={14} /> Women-Only Hub
              </div>
              <div className="small" style={{ color: '#6e6e73' }}>
                {user?.isGenderVerified && user?.gender === 'female' ? 'Verified access active' : 'Verify identity in profile for access'}
              </div>
            </div>
            <Link to="/women-only" className="btn-rc-rose py-1 px-3 small">Open</Link>
          </div>
        </div>
      </div>

      <div className="row g-4">
        {/* Pending Booking Requests (Driver view) */}
        <div className="col-lg-6">
          <div className="rc-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Pending Requests ({summary?.pendingRequests?.length || 0})</h5>
              <Link to="/my-rides" className="small fw-semibold">View all →</Link>
            </div>
            {loading ? (
              <div className="rc-skeleton" style={{ height: 120 }} />
            ) : (summary?.pendingRequests || []).length === 0 ? (
              <p className="rc-text-muted small mb-0">No pending booking requests right now. Publish a ride to share seats!</p>
            ) : (
              <div className="d-flex flex-column gap-2">
                {summary.pendingRequests.map((req) => (
                  <div key={req._id} className="p-3 rounded-3 border bg-white d-flex justify-content-between align-items-center gap-2">
                    <div className="d-flex align-items-center gap-2 min-w-0">
                      <Avatar user={req.passenger} size={38} />
                      <div className="min-w-0">
                        <div className="fw-semibold small text-truncate">{req.passenger?.fullName}</div>
                        <div className="text-muted text-truncate" style={{ fontSize: '0.76rem' }}>
                          {req.pickupStop?.name} → {req.dropoffStop?.name} · {req.seatsBooked} seat(s)
                        </div>
                      </div>
                    </div>
                    <div className="d-flex gap-1 flex-shrink-0">
                      <button type="button" className="btn btn-sm btn-rc-primary p-2" title="Confirm" onClick={() => respondReq(req._id, 'confirm')}><FiCheck size={14} /></button>
                      <button type="button" className="btn btn-sm btn-outline-danger rounded-2 p-2" title="Decline" onClick={() => respondReq(req._id, 'reject')}><FiX size={14} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Upcoming Trips */}
        <div className="col-lg-6">
          <div className="rc-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0"><FiCompass className="me-1" color="#19171c" /> Upcoming Trips</h5>
              <Link to="/my-rides" className="small fw-semibold">Manage →</Link>
            </div>
            {(summary?.upcomingBookings || []).length === 0 && (summary?.publishedRides || []).length === 0 ? (
              <p className="rc-text-muted small mb-0">No upcoming trips yet. Find a ride or publish one!</p>
            ) : (
              <div className="d-flex flex-column gap-2">
                {(summary?.upcomingBookings || []).map((b) => (
                  <Link key={b._id} to={`/rides/${b.ride?._id}`} className="p-3 rounded-3 border bg-white text-decoration-none d-flex justify-content-between align-items-center">
                    <div>
                      <div className="fw-semibold small text-dark">{b.pickupStop?.name} → {b.dropoffStop?.name}</div>
                      <div className="rc-text-muted" style={{ fontSize: '0.76rem' }}>
                        Passenger · {formatDateShort(b.ride?.departureDate)} at {b.pickupStop?.estimatedTime}
                      </div>
                    </div>
                    <span className="rc-badge-mint text-capitalize">{b.status}</span>
                  </Link>
                ))}
                {(summary?.publishedRides || []).map((r) => (
                  <Link key={r._id} to={`/rides/${r._id}`} className="p-3 rounded-3 border bg-white text-decoration-none d-flex justify-content-between align-items-center">
                    <div>
                      <div className="fw-semibold small text-dark">{r.origin?.name} → {r.destination?.name}</div>
                      <div className="rc-text-muted" style={{ fontSize: '0.76rem' }}>
                        Driver · {formatDateShort(r.departureDate)} at {r.departureTime} · {r.availableSeats} free
                      </div>
                    </div>
                    <span className="rc-badge-orange text-capitalize">{r.status.replace('_', ' ')}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Communities strip */}
      {(summary?.communities || []).length > 0 && (
        <div className="rc-card p-4 mt-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold mb-0"><FiUsers className="me-1" color="#19171c" /> My Trusted Communities</h5>
            <Link to="/communities" className="small fw-semibold">Explore all →</Link>
          </div>
          <div className="row g-3">
            {summary.communities.map((c) => (
              <div key={c._id} className="col-md-4">
                <Link to={`/communities/${c.slug}`} className={`${c.womenOnly ? 'rc-women-card' : 'rc-mint-surface'} p-3 d-block text-decoration-none`}>
                  <div className="fw-bold small">{c.name}</div>
                  <div className="small rc-text-muted">{c.memberCount} members · {c.ridesCount} rides</div>
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
