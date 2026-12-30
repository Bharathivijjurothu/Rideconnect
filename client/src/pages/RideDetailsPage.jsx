import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  FiAlertTriangle,
  FiArrowLeft,
  FiBriefcase,
  FiCalendar,
  FiClock,
  FiFlag,
  FiMessageCircle,
  FiMusic,
  FiShare2,
  FiShield,
  FiStar,
  FiUsers,
  FiWind,
} from 'react-icons/fi';
import PublicNavbar from '../components/layout/PublicNavbar';
import Footer from '../components/layout/Footer';
import RideMap from '../components/maps/RideMap';
import FareBreakdownCard from '../components/rides/FareBreakdownCard';
import SOSModal from '../components/safety/SOSModal';
import ReportModal from '../components/safety/ReportModal';
import {
  Avatar,
  ReliabilityBadge,
  VerifiedDriverBadge,
  WomenOnlyBadge,
} from '../components/common/CommonUI';
import api from '../services/api';
import { addToast } from '../app/uiSlice';
import { formatDateShort, formatDuration, formatINR } from '../services/maps';
import { getSocket } from '../services/socket';

export default function RideDetailsPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);

  const [ride, setRide] = useState(null);
  const [availability, setAvailability] = useState(null);
  const [fareBreakdown, setFareBreakdown] = useState(null);
  const [myBooking, setMyBooking] = useState(null);
  const [manifest, setManifest] = useState([]);
  const [permissions, setPermissions] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [startIdx, setStartIdx] = useState(Number(searchParams.get('startIdx')) || 0);
  const [endIdx, setEndIdx] = useState(searchParams.get('endIdx') ? Number(searchParams.get('endIdx')) : null);
  const [seats, setSeats] = useState(1);
  const [note, setNote] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);

  const [sosOpen, setSosOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });

  const loadRide = async (sIdx = startIdx, eIdx = endIdx, seatCount = seats) => {
    try {
      const qs = new URLSearchParams();
      qs.set('startIdx', String(sIdx));
      if (eIdx != null) qs.set('endIdx', String(eIdx));
      qs.set('seats', String(seatCount));
      const { data } = await api.get(`/rides/${id}?${qs.toString()}`);
      setRide(data.ride);
      setAvailability(data.availability);
      setFareBreakdown(data.fareBreakdown);
      setMyBooking(data.myBooking);
      setManifest(data.passengerManifest || []);
      setPermissions(data.permissions || {});
      if (eIdx == null && data.ride?.stops?.length) {
        setEndIdx(data.ride.stops.length - 1);
      }
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRide(startIdx, endIdx, seats);
  }, [id, startIdx, endIdx, seats]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !id) return;
    socket.emit('ride:join', { rideId: id });
    const onLoc = (loc) => {
      if (loc.rideId === id) {
        setRide((prev) => (prev ? { ...prev, liveLocation: { ...loc, isSharing: true } } : prev));
      }
    };
    const onStatus = () => loadRide();
    socket.on('trip:location', onLoc);
    socket.on('ride:status', onStatus);
    socket.on('booking:updated', onStatus);
    return () => {
      socket.emit('ride:leave', { rideId: id });
      socket.off('trip:location', onLoc);
      socket.off('ride:status', onStatus);
      socket.off('booking:updated', onStatus);
    };
  }, [id]);

  // Compute segment available seats locally from availability legs
  const segAvailable = (() => {
    if (!availability?.legs?.length || endIdx == null || startIdx >= endIdx) return 0;
    const subLegs = availability.legs.slice(startIdx, endIdx);
    return subLegs.length ? Math.min(...subLegs.map((l) => l.availableSeats)) : 0;
  })();

  const handleBook = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/auth?mode=login');
      return;
    }
    setBookingLoading(true);
    try {
      const { data } = await api.post('/bookings', {
        rideId: ride._id,
        segmentStartIndex: startIdx,
        segmentEndIndex: endIdx,
        seatsBooked: seats,
        passengerNote: note,
      });
      dispatch(addToast({ type: ride.womenOnly ? 'women' : 'success', title: 'Booking Submitted', message: data.message }));
      loadRide();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Cannot Book', message: err.message }));
    } finally {
      setBookingLoading(false);
    }
  };

  const handleShareTrip = () => {
    const token = myBooking?.shareToken || ride?.shareToken;
    const shareText = `Rideconnect Trip: ${ride.origin.name} → ${ride.destination.name} on ${formatDateShort(ride.departureDate)} at ${ride.departureTime}. Vehicle: ${ride.vehicleSnapshot?.make} ${ride.vehicleSnapshot?.model} (${ride.vehicleSnapshot?.registrationNumber}). Share code: ${token}`;
    navigator.clipboard?.writeText(shareText);
    dispatch(addToast({ type: 'success', title: 'Trip Details Copied', message: 'Share this with your family or trusted contact.' }));
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/reviews', {
        rideId: ride._id,
        bookingId: myBooking?._id,
        revieweeId: ride.driver._id,
        rating: reviewForm.rating,
        comment: reviewForm.comment,
      });
      dispatch(addToast({ type: 'success', title: 'Review Posted', message: 'Thank you for rating your ride!' }));
      setReviewForm({ rating: 5, comment: '' });
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Error', message: err.message }));
    }
  };

  if (loading) {
    return (
      <div className="min-vh-100 d-flex flex-column">
        <PublicNavbar />
        <div className="container-xl py-5"><div className="rc-skeleton" style={{ height: 320 }} /></div>
      </div>
    );
  }

  if (error || !ride) {
    return (
      <div className="min-vh-100 d-flex flex-column">
        <PublicNavbar />
        <div className="container-xl py-5 text-center">
          <h4 className="fw-bold mb-2">{error || 'Ride not found'}</h4>
          <Link to="/find-rides" className="btn-rc-primary mt-2">Back to Find Rides</Link>
        </div>
        <Footer />
      </div>
    );
  }

  const isWomen = Boolean(ride.womenOnly);

  return (
    <div className={`d-flex flex-column min-vh-100 ${isWomen ? 'rc-women-theme' : ''}`}>
      <PublicNavbar womenTheme={isWomen} />

      <main className="container-xl py-4 flex-grow-1">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <Link to={isWomen ? '/women-only' : '/find-rides'} className="btn-rc-outline py-1 px-3 small">
            <FiArrowLeft size={14} /> Back to Rides
          </Link>
          <div className="d-flex gap-2">
            <button type="button" className="btn-rc-outline py-1 px-3 small" onClick={handleShareTrip}>
              <FiShare2 size={14} /> Share Trip
            </button>
            {user && (
              <>
                <button type="button" className="btn btn-sm btn-outline-danger rounded-3 fw-semibold" onClick={() => setSosOpen(true)}>
                  <FiAlertTriangle size={14} className="me-1" /> SOS
                </button>
                <button type="button" className="btn-rc-outline py-1 px-3 small" onClick={() => setReportOpen(true)}>
                  <FiFlag size={14} /> Report
                </button>
              </>
            )}
          </div>
        </div>

        <div className="row g-4">
          {/* Left: Map, Route Stops, Driver & Segment Availability */}
          <div className="col-lg-8">
            <div className={`${isWomen ? 'rc-women-card' : 'rc-card'} p-4 mb-4`}>
              <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
                {isWomen && <WomenOnlyBadge />}
                <span className={isWomen ? 'rc-badge-women' : 'rc-badge-mint'}>
                  {ride.category === 'daily' ? 'Daily Commute' : 'Intercity Travel'}
                </span>
                <span className="rc-badge-neutral text-uppercase">{ride.status.replace('_', ' ')}</span>
                {ride.community && <span className="rc-badge-neutral">{ride.community.name}</span>}
              </div>

              <h2 className="fw-bold mb-2">
                {ride.origin.name} → {ride.destination.name}
              </h2>
              <div className="d-flex flex-wrap gap-3 small rc-text-muted mb-4">
                <span><FiCalendar size={14} className="me-1" />{formatDateShort(ride.departureDate)}</span>
                <span><FiClock size={14} className="me-1" />{ride.departureTime} → {ride.estimatedArrivalTime} ({formatDuration(ride.estimatedDurationMinutes)})</span>
                <span>{ride.totalDistanceKm} km total corridor</span>
              </div>

              <RideMap
                stops={ride.stops || []}
                polyline={ride.routePolyline || []}
                liveLocation={ride.liveLocation?.isSharing ? ride.liveLocation : null}
                womenOnly={isWomen}
                height={340}
                selectedStopRange={endIdx != null ? [startIdx, endIdx] : null}
              />
            </div>

            {/* Ordered Stops Timeline & Per-Segment Seat Availability */}
            <div className={`${isWomen ? 'rc-women-card' : 'rc-card'} p-4 mb-4`}>
              <h5 className="fw-bold mb-3">Route Stops & Segment Seat Availability</h5>
              <div className="row g-4">
                <div className="col-md-5">
                  <div className={`rc-timeline ${isWomen ? 'women' : ''}`}>
                    {(ride.stops || []).map((s, idx) => (
                      <div key={s.order} className="rc-timeline-item">
                        <span className={`rc-timeline-dot ${idx === ride.stops.length - 1 ? 'dest' : ''}`} />
                        <div className="d-flex justify-content-between align-items-baseline">
                          <span className="fw-semibold">{s.name}</span>
                          <span className="small fw-bold" style={{ color: isWomen ? '#19171c' : '#19171c' }}>
                            {s.estimatedTime}
                          </span>
                        </div>
                        <div className="small rc-text-muted">{s.cumulativeDistanceKm} km from origin</div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="col-md-7">
                  <div className="small fw-semibold rc-text-muted mb-2">
                    Live seat availability per road leg (seats are shared across non-overlapping segments):
                  </div>
                  <div className="d-flex flex-column gap-2">
                    {(availability?.legs || []).map((leg) => (
                      <div
                        key={leg.legIndex}
                        className="p-2 px-3 rounded-3 d-flex justify-content-between align-items-center small"
                        style={{
                          background: isWomen ? '#f2f1f3' : '#f2f1f3',
                          border: `1px solid ${isWomen ? '#e5e4e7' : '#e5e4e7'}`,
                        }}
                      >
                        <span className="fw-medium">{leg.from} → {leg.to} ({leg.distanceKm} km)</span>
                        <span className="fw-bold" style={{ color: leg.availableSeats === 0 ? '#19171c' : isWomen ? '#19171c' : '#19171c' }}>
                          {leg.availableSeats}/{leg.totalSeats} free
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Driver & Vehicle Details */}
            <div className={`${isWomen ? 'rc-women-card' : 'rc-card'} p-4 mb-4`}>
              <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-start gap-3 mb-3">
                <Link to={`/users/${ride.driver._id}`} className="d-flex align-items-center gap-3 text-decoration-none">
                  <Avatar user={ride.driver} size={58} women={isWomen} />
                  <div>
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      <h5 className="fw-bold mb-0">{ride.driver.fullName}</h5>
                      {ride.driver.isVerifiedDriver && <VerifiedDriverBadge />}
                    </div>
                    <ReliabilityBadge reliability={ride.driver.reliabilityScore} rating={ride.driver.stats?.averageRating} />
                    <div className="small rc-text-muted mt-1">
                      {ride.driver.stats?.completedRides || 0} completed rides · {ride.driver.organization || ride.driver.city}
                    </div>
                  </div>
                </Link>
                {user && (
                  <Link to={`/chat?channelType=ride&channelId=${ride._id}`} className={isWomen ? 'btn-rc-rose-outline py-2' : 'btn-rc-outline py-2'}>
                    <FiMessageCircle size={15} /> Open Ride Chat
                  </Link>
                )}
              </div>

              {ride.driver.bio && <p className="small rc-text-muted mb-3">{ride.driver.bio}</p>}

              <div className="row g-2 pt-3 border-top small">
                <div className="col-sm-4">
                  <div className="rc-text-muted">Vehicle</div>
                  <div className="fw-semibold">{ride.vehicleSnapshot?.make} {ride.vehicleSnapshot?.model} ({ride.vehicleSnapshot?.color})</div>
                </div>
                <div className="col-sm-4">
                  <div className="rc-text-muted">Plate / Fuel</div>
                  <div className="fw-semibold">{ride.vehicleSnapshot?.registrationNumber} · {ride.vehicleSnapshot?.fuelType?.toUpperCase()}</div>
                </div>
                <div className="col-sm-4">
                  <div className="rc-text-muted">Comfort</div>
                  <div className="fw-semibold">
                    <FiWind size={12} className="me-1" />{ride.vehicleSnapshot?.hasAC ? 'AC' : 'Non-AC'} · <FiBriefcase size={12} className="mx-1" />{ride.preferences?.luggage} · <FiMusic size={12} className="mx-1" />{ride.preferences?.music?.replace('_', ' ')}
                  </div>
                </div>
              </div>

              {ride.additionalInstructions && (
                <div className="mt-3 p-3 rounded-3 small" style={{ background: isWomen ? '#f2f1f3' : '#f2f1f3' }}>
                  <strong>Driver note:</strong> {ride.additionalInstructions}
                </div>
              )}
            </div>

            {/* Confirmed co-passengers manifest (visible only to driver/admin/confirmed co-pax) */}
            {manifest.length > 0 && (
              <div className={`${isWomen ? 'rc-women-card' : 'rc-card'} p-4 mb-4`}>
                <h6 className="fw-bold mb-3 d-flex align-items-center gap-2"><FiUsers /> Confirmed Co-Travellers ({manifest.length})</h6>
                <div className="d-flex flex-column gap-2">
                  {manifest.map((m) => (
                    <div key={m._id} className="d-flex justify-content-between align-items-center p-2 rounded-3 border bg-white small">
                      <div className="d-flex align-items-center gap-2">
                        <Avatar user={m.passenger} size={32} women={isWomen} />
                        <div>
                          <div className="fw-semibold">{m.passenger?.fullName}</div>
                          <div className="text-muted">{m.pickupStop?.name} → {m.dropoffStop?.name}</div>
                        </div>
                      </div>
                      <span className="rc-badge-mint">{m.seatsBooked} seat(s)</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Review Form when completed */}
            {myBooking && ride.status === 'completed' && (
              <form onSubmit={handleReviewSubmit} className="rc-card p-4">
                <h5 className="fw-bold mb-3"><FiStar color="#19171c" className="me-1" /> Rate Your Ride</h5>
                <div className="mb-3">
                  <label className="rc-label">Rating</label>
                  <select className="form-select rc-input" style={{ maxWidth: 180 }} value={reviewForm.rating} onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}>
                    {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Star{n > 1 ? 's' : ''}</option>)}
                  </select>
                </div>
                <textarea className="form-control rc-input mb-3" rows={2} placeholder="Share feedback on punctuality, safety & comfort..." value={reviewForm.comment} onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} />
                <button type="submit" className="btn-rc-primary">Submit Review</button>
              </form>
            )}
          </div>

          {/* Right: Sticky Segment Booking & Transparent Fare Calculator */}
          <div className="col-lg-4">
            <div className={`${isWomen ? 'rc-women-card' : 'rc-card'} p-4 sticky-top`} style={{ top: 88 }}>
              <h5 className="fw-bold mb-3">Book Your Route Segment</h5>

              {myBooking ? (
                <div>
                  <div className="p-3 rounded-4 mb-3" style={{ background: isWomen ? '#f2f1f3' : '#f2f1f3' }}>
                    <div className="fw-bold mb-1">Your Booking: <span className="text-uppercase">{myBooking.status}</span></div>
                    <div className="small mb-1">{myBooking.pickupStop?.name} → {myBooking.dropoffStop?.name}</div>
                    <div className="small fw-semibold">
                      {myBooking.seatsBooked} seat(s) · {formatINR(myBooking.totalAmount)} ({myBooking.paymentStatus})
                    </div>
                  </div>
                  <div className="d-flex flex-column gap-2">
                    <Link to="/my-rides" className={`${isWomen ? 'btn-rc-rose' : 'btn-rc-primary'} w-100`}>
                      Manage Booking & Pay
                    </Link>
                    <Link to={`/chat?channelType=ride&channelId=${ride._id}`} className={`${isWomen ? 'btn-rc-rose-outline' : 'btn-rc-outline'} w-100`}>
                      <FiMessageCircle size={15} /> Message Driver
                    </Link>
                  </div>
                </div>
              ) : permissions.isDriver ? (
                <div className="p-3 rounded-3" style={{ background: '#f2f1f3' }}>
                  <div className="fw-bold mb-2">You are hosting this ride</div>
                  <Link to="/my-rides" className="btn-rc-primary w-100">Manage Requests & Trip</Link>
                </div>
              ) : (
                <form onSubmit={handleBook}>
                  <div className="mb-3">
                    <label className="rc-label">Pickup Stop</label>
                    <select
                      className="form-select rc-input"
                      value={startIdx}
                      onChange={(e) => {
                        const nextS = Number(e.target.value);
                        setStartIdx(nextS);
                        if (endIdx != null && endIdx <= nextS) {
                          setEndIdx(Math.min(ride.stops.length - 1, nextS + 1));
                        }
                      }}
                    >
                      {(ride.stops || []).slice(0, -1).map((s, idx) => (
                        <option key={s.order} value={idx}>{s.name} ({s.estimatedTime})</option>
                      ))}
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="rc-label">Drop-off Stop</label>
                    <select
                      className="form-select rc-input"
                      value={endIdx ?? ride.stops.length - 1}
                      onChange={(e) => setEndIdx(Number(e.target.value))}
                    >
                      {(ride.stops || []).map((s, idx) =>
                        idx > startIdx ? (
                          <option key={s.order} value={idx}>{s.name} ({s.estimatedTime})</option>
                        ) : null
                      )}
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="rc-label">Seats Needed ({segAvailable} available on segment)</label>
                    <select
                      className="form-select rc-input"
                      value={seats}
                      onChange={(e) => setSeats(Number(e.target.value))}
                      disabled={segAvailable === 0}
                    >
                      {Array.from({ length: Math.max(1, segAvailable) }).map((_, i) => (
                        <option key={i + 1} value={i + 1}>{i + 1} Seat{i > 0 ? 's' : ''}</option>
                      ))}
                    </select>
                  </div>

                  <div className="mb-3">
                    <FareBreakdownCard breakdown={fareBreakdown} womenOnly={isWomen} />
                  </div>

                  <div className="mb-3">
                    <label className="rc-label">Note to Driver (optional)</label>
                    <input
                      className="form-control rc-input"
                      placeholder="e.g. Carrying 1 backpack, exact landmark..."
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                  </div>

                  {isWomen && user && !permissions.canBookWomenOnly && (
                    <div className="p-2 px-3 rounded-3 small mb-3" style={{ background: '#f2f1f3', border: '1px solid #e5e4e7', color: '#6e6e73' }}>
                      <FiShield className="me-1" /> Complete female identity verification in your profile to book Women-Only rides.
                    </div>
                  )}

                  <button
                    type="submit"
                    className={`${isWomen ? 'btn-rc-rose' : 'btn-rc-primary'} w-100 py-2`}
                    disabled={bookingLoading || segAvailable < seats || ride.status !== 'scheduled' || (isWomen && user && !permissions.canBookWomenOnly)}
                  >
                    {bookingLoading
                      ? 'Submitting...'
                      : segAvailable === 0
                      ? 'Segment Full'
                      : ride.preferences?.instantBook
                      ? `Instant Book · ${formatINR(fareBreakdown?.totalContribution)}`
                      : `Request Seat · ${formatINR(fareBreakdown?.totalContribution)}`}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>

      <SOSModal open={sosOpen} onClose={() => setSosOpen(false)} rideId={ride._id} bookingId={myBooking?._id} />
      <ReportModal open={reportOpen} onClose={() => setReportOpen(false)} targetType="ride" targetRide={ride._id} targetUser={ride.driver?._id} />
      <Footer />
    </div>
  );
}
