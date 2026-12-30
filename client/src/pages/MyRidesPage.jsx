import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { FiCheck, FiCreditCard, FiMessageCircle, FiPlay, FiSquare, FiX } from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import { Avatar, ConfirmModal, EmptyState, WomenOnlyBadge } from '../components/common/CommonUI';
import api from '../services/api';
import { addToast } from '../app/uiSlice';
import { formatDateShort, formatINR } from '../services/maps';
import { openRazorpayModal } from '../services/razorpay';

export default function MyRidesPage() {
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);
  const [tab, setTab] = useState('bookings');
  const [bookings, setBookings] = useState([]);
  const [published, setPublished] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payingId, setPayingId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [bRes, rRes] = await Promise.all([api.get('/bookings/mine'), api.get('/rides/mine')]);
      setBookings(bRes.data.bookings || []);
      setPublished(rRes.data.rides || []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleRespond = async (bookingId, action) => {
    try {
      const { data } = await api.post(`/bookings/${bookingId}/respond`, { action });
      dispatch(addToast({ type: 'success', title: 'Updated', message: data.message }));
      loadAll();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Error', message: err.message }));
    }
  };

  const handleRideAction = async (rideId, action) => {
    try {
      const { data } = await api.post(`/rides/${rideId}/${action}`);
      dispatch(addToast({ type: 'success', title: 'Ride Updated', message: data.message }));
      loadAll();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Error', message: err.message }));
    }
  };

  const handlePay = async (booking) => {
    setPayingId(booking._id);
    try {
      const { data } = await api.post('/payments/create-order', { bookingId: booking._id });
      const { order, paymentId } = data;

      if (order.provider === 'demo_sandbox') {
        const verifyRes = await api.post('/payments/verify', {
          paymentId,
          orderId: order.orderId,
        });
        dispatch(addToast({ type: 'success', title: 'Payment Successful (Sandbox)', message: verifyRes.data.message }));
        loadAll();
        return;
      }

      // Open official Razorpay Checkout modal (Test Mode or Live Mode)
      const rzpResponse = await openRazorpayModal({
        order,
        user,
        description: `${booking.pickupStop?.name} → ${booking.dropoffStop?.name} (${booking.seatsBooked} seat${booking.seatsBooked > 1 ? 's' : ''})`,
      });

      const verifyRes = await api.post('/payments/verify', {
        paymentId,
        orderId: rzpResponse.razorpay_order_id || order.orderId,
        razorpayPaymentId: rzpResponse.razorpay_payment_id,
        signature: rzpResponse.razorpay_signature,
      });

      dispatch(addToast({ type: 'success', title: 'Payment Verified!', message: verifyRes.data.message }));
      loadAll();
    } catch (err) {
      if (err.message === 'PAYMENT_CANCELLED') {
        dispatch(addToast({ type: 'warning', title: 'Payment Cancelled', message: 'You closed the Razorpay checkout window before completing payment.' }));
      } else {
        dispatch(addToast({ type: 'error', title: 'Payment Failed', message: err.message }));
      }
    } finally {
      setPayingId(null);
    }
  };

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    try {
      if (cancelTarget.type === 'booking') {
        await api.post(`/bookings/${cancelTarget.id}/cancel`);
      } else {
        await api.post(`/rides/${cancelTarget.id}/cancel`);
      }
      dispatch(addToast({ type: 'success', title: 'Cancelled', message: 'Status updated and seats synced.' }));
      setCancelTarget(null);
      loadAll();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Error', message: err.message }));
    }
  };

  return (
    <DashboardLayout
      title="My Rides & Requests"
      subtitle="Switch seamlessly between your passenger bookings and published driver trips."
    >
      <div className="rc-category-tabs mb-4">
        <button type="button" className={`rc-category-tab ${tab === 'bookings' ? 'active' : ''}`} onClick={() => setTab('bookings')}>
          Passenger Bookings ({bookings.length})
        </button>
        <button type="button" className={`rc-category-tab ${tab === 'published' ? 'active' : ''}`} onClick={() => setTab('published')}>
          Driver Published Rides ({published.length})
        </button>
      </div>

      {loading ? (
        <div className="rc-skeleton" style={{ height: 220 }} />
      ) : tab === 'bookings' ? (
        bookings.length === 0 ? (
          <EmptyState
            title="No ride bookings yet"
            description="Search for daily commutes or intercity highway rides to book your first route segment."
            action={<Link to="/find-rides" className="btn-rc-primary">Find a Ride</Link>}
          />
        ) : (
          bookings.map((b) => (
            <div key={b._id} className={`${b.ride?.womenOnly ? 'rc-women-card' : 'rc-card'} p-4 mb-3`}>
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                <div>
                  <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                    {b.ride?.womenOnly && <WomenOnlyBadge compact />}
                    <span className="rc-badge-mint text-uppercase">{b.status}</span>
                    <span className={b.paymentStatus === 'paid' ? 'rc-badge-mint' : 'rc-badge-orange'}>
                      Payment: {b.paymentStatus}
                    </span>
                  </div>
                  <h5 className="fw-bold mb-1">
                    {b.pickupStop?.name} → {b.dropoffStop?.name}
                  </h5>
                  <div className="small rc-text-muted">
                    {formatDateShort(b.ride?.departureDate)} · Pickup {b.pickupStop?.estimatedTime} · {b.seatsBooked} seat(s) · {formatINR(b.totalAmount)}
                  </div>
                </div>

                <div className="d-flex flex-wrap gap-2">
                  {b.status === 'confirmed' && b.paymentStatus !== 'paid' && (
                    <button
                      type="button"
                      className="btn-rc-primary py-1 px-3 small"
                      disabled={payingId === b._id}
                      onClick={() => handlePay(b)}
                    >
                      <FiCreditCard size={14} /> {payingId === b._id ? 'Opening Razorpay...' : `Pay ${formatINR(b.totalAmount)}`}
                    </button>
                  )}
                  <Link to={`/chat?channelType=ride&channelId=${b.ride?._id}`} className="btn-rc-outline py-1 px-3 small">
                    <FiMessageCircle size={14} /> Chat
                  </Link>
                  <Link to={`/rides/${b.ride?._id}`} className="btn-rc-outline py-1 px-3 small">Details</Link>
                  {['pending', 'confirmed'].includes(b.status) && (
                    <button type="button" className="btn btn-sm btn-outline-danger rounded-3" onClick={() => setCancelTarget({ type: 'booking', id: b._id })}>
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )
      ) : published.length === 0 ? (
        <EmptyState
          title="You haven’t published a ride yet"
          description="Offer empty seats on your daily commute or highway drive and transparently split fuel costs."
          action={<Link to="/offer-ride" className="btn-rc-primary">Offer a Ride</Link>}
        />
      ) : (
        published.map((r) => (
          <div key={r._id} className={`${r.womenOnly ? 'rc-women-card' : 'rc-card'} p-4 mb-3`}>
            <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3">
              <div>
                <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                  {r.womenOnly && <WomenOnlyBadge compact />}
                  <span className="rc-badge-orange text-uppercase">{r.status.replace('_', ' ')}</span>
                  <span className="rc-badge-neutral">{r.totalSeats} seats total</span>
                </div>
                <h5 className="fw-bold mb-1">{r.origin?.name} → {r.destination?.name}</h5>
                <div className="small rc-text-muted">
                  {formatDateShort(r.departureDate)} at {r.departureTime} · {r.totalDistanceKm} km · Base {formatINR(r.baseFarePerSeat)}/seat
                </div>
              </div>

              <div className="d-flex flex-wrap gap-2">
                {r.status === 'scheduled' && (
                  <button type="button" className="btn-rc-primary py-1 px-3 small" onClick={() => handleRideAction(r._id, 'start')}>
                    <FiPlay size={13} /> Start Trip
                  </button>
                )}
                {['scheduled', 'in_progress'].includes(r.status) && (
                  <button type="button" className="btn-rc-orange py-1 px-3 small" onClick={() => handleRideAction(r._id, 'complete')}>
                    <FiSquare size={13} /> Complete
                  </button>
                )}
                <Link to={`/chat?channelType=ride&channelId=${r._id}`} className="btn-rc-outline py-1 px-3 small">
                  <FiMessageCircle size={13} /> Chat
                </Link>
                <Link to={`/rides/${r._id}`} className="btn-rc-outline py-1 px-3 small">View</Link>
                {r.status === 'scheduled' && (
                  <button type="button" className="btn btn-sm btn-outline-danger rounded-3" onClick={() => setCancelTarget({ type: 'ride', id: r._id })}>
                    Cancel Ride
                  </button>
                )}
              </div>
            </div>

            {/* Bookings list for this ride */}
            {(r.bookings || []).length > 0 && (
              <div className="pt-3 border-top">
                <div className="small fw-bold rc-text-muted mb-2">Passenger Bookings & Requests ({r.bookings.length})</div>
                <div className="d-flex flex-column gap-2">
                  {r.bookings.map((b) => (
                    <div key={b._id} className="p-2 px-3 rounded-3 border bg-white d-flex flex-wrap justify-content-between align-items-center gap-2 small">
                      <div className="d-flex align-items-center gap-2">
                        <Avatar user={b.passenger} size={32} women={r.womenOnly} />
                        <div>
                          <div className="fw-semibold">{b.passenger?.fullName} <span className="rc-badge-neutral ms-1">{b.status}</span></div>
                          <div className="text-muted">{b.pickupStop?.name} → {b.dropoffStop?.name} · {b.seatsBooked} seat(s) · {formatINR(b.totalAmount)} ({b.paymentStatus})</div>
                        </div>
                      </div>
                      {b.status === 'pending' && (
                        <div className="d-flex gap-1">
                          <button type="button" className="btn btn-sm btn-rc-primary py-1 px-2" onClick={() => handleRespond(b._id, 'confirm')}><FiCheck size={14} /> Accept</button>
                          <button type="button" className="btn btn-sm btn-outline-danger rounded-2 py-1 px-2" onClick={() => handleRespond(b._id, 'reject')}><FiX size={14} /> Decline</button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        danger
        title={cancelTarget?.type === 'ride' ? 'Cancel this ride?' : 'Cancel this booking?'}
        message="This will release booked segment seats and notify affected members. Frequent cancellations impact reliability scores."
        confirmText="Yes, Cancel"
        onConfirm={confirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </DashboardLayout>
  );
}
