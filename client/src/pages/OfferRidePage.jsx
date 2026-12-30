import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { FiHeart, FiMap, FiPlus, FiTrash2, FiUsers } from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import PublicNavbar from '../components/layout/PublicNavbar';
import Footer from '../components/layout/Footer';
import RideMap from '../components/maps/RideMap';
import { LocationAutocomplete } from '../components/common/CommonUI';
import api from '../services/api';
import { addToast } from '../app/uiSlice';
import { formatDuration, formatINR } from '../services/maps';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function OfferRidePage() {
  const { user } = useSelector((s) => s.auth);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [vehicles, setVehicles] = useState([]);
  const [communities, setCommunities] = useState([]);
  const [estimate, setEstimate] = useState(null);
  const [publishing, setPublishing] = useState(false);

  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const [form, setForm] = useState({
    category: 'intercity',
    origin: '',
    destination: '',
    intermediateStops: [],
    departureDate: tomorrow,
    departureTime: '07:30',
    totalSeats: 3,
    vehicleId: '',
    vehicleDetails: {
      make: 'Hyundai',
      model: 'Creta',
      color: 'White',
      registrationNumber: '',
      vehicleType: 'compact_suv',
      fuelType: 'petrol',
      mileageKmPerLiter: 16,
      hasAC: true,
    },
    estimatedTollCost: 0,
    baseFarePerSeat: '',
    preferences: {
      luggage: 'medium',
      smoking: 'no_smoking',
      music: 'soft_only',
      instantBook: true,
      maxDetourKm: 6,
    },
    additionalInstructions: '',
    womenOnly: params.get('womenOnly') === 'true',
    communityId: '',
    communityOnly: false,
    recurring: { isRecurring: false, daysOfWeek: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
  });
  const [stopDraft, setStopDraft] = useState('');

  useEffect(() => {
    if (!user) return;
    api.get('/vehicles').then((r) => {
      const list = r.data.vehicles || [];
      setVehicles(list);
      if (list[0]) setForm((f) => ({ ...f, vehicleId: list[0]._id }));
    }).catch(() => {});
    api.get('/communities?mine=true').then((r) => setCommunities(r.data.communities || [])).catch(() => {});
  }, [user]);

  const handleEstimate = async () => {
    if (!form.origin || !form.destination) return;
    const chosenVehicle = vehicles.find((v) => v._id === form.vehicleId);
    try {
      const { data } = await api.post('/rides/estimate', {
        origin: form.origin,
        destination: form.destination,
        intermediateStops: form.intermediateStops,
        departureTime: form.departureTime,
        category: form.category,
        fuelType: chosenVehicle?.fuelType || form.vehicleDetails.fuelType,
        mileageKmPerLiter: chosenVehicle?.mileageKmPerLiter || form.vehicleDetails.mileageKmPerLiter,
        estimatedTollCost: Number(form.estimatedTollCost) || 0,
        totalSeats: form.totalSeats,
      });
      setEstimate(data);
      if (!form.baseFarePerSeat) {
        setForm((f) => ({ ...f, baseFarePerSeat: data.expenses.recommendedSeatFare }));
      }
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Route Estimation', message: err.message }));
    }
  };

  const addStop = (val) => {
    const name = String(val || stopDraft).trim();
    if (!name || form.intermediateStops.includes(name)) return;
    setForm((f) => ({ ...f, intermediateStops: [...f.intermediateStops, name] }));
    setStopDraft('');
  };

  const removeStop = (name) => {
    setForm((f) => ({ ...f, intermediateStops: f.intermediateStops.filter((s) => s !== name) }));
  };

  const toggleDay = (day) => {
    setForm((f) => {
      const exists = f.recurring.daysOfWeek.includes(day);
      return {
        ...f,
        recurring: {
          ...f.recurring,
          daysOfWeek: exists
            ? f.recurring.daysOfWeek.filter((d) => d !== day)
            : [...f.recurring.daysOfWeek, day],
        },
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/auth?mode=login');
      return;
    }
    setPublishing(true);
    try {
      const { data } = await api.post('/rides', form);
      dispatch(addToast({ type: form.womenOnly ? 'women' : 'success', title: 'Ride Published!', message: 'Co-travellers can now discover and book route segments.' }));
      navigate(`/rides/${data.ride._id}`);
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Could Not Publish', message: err.message }));
    } finally {
      setPublishing(false);
    }
  };

  const canPublishWomenOnly = Boolean(user && (user.role === 'admin' || (user.gender === 'female' && user.isGenderVerified)));

  const content = !user ? (
    <div className="rc-card p-5 text-center my-4">
      <h4 className="fw-bold mb-2">Sign in to publish your ride</h4>
      <p className="rc-text-muted mb-4">Split fuel & toll costs fairly with verified commuters travelling your way.</p>
      <Link to="/auth?mode=login" className="btn-rc-primary">Sign In / Register</Link>
    </div>
  ) : (
    <form onSubmit={handleSubmit} className={form.womenOnly ? 'rc-women-theme p-1 rounded-4' : ''}>
      <div className="row g-4">
        <div className="col-lg-8">
          <div className={`${form.womenOnly ? 'rc-women-card' : 'rc-card'} p-4 mb-4`}>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
              <div className="rc-category-tabs">
                <button type="button" className={`rc-category-tab ${form.category === 'intercity' ? 'active' : ''}`} onClick={() => setForm({ ...form, category: 'intercity' })}>
                  Intercity Travel
                </button>
                <button type="button" className={`rc-category-tab ${form.category === 'daily' ? 'active' : ''}`} onClick={() => setForm({ ...form, category: 'daily', recurring: { ...form.recurring, isRecurring: true } })}>
                  Daily Commute
                </button>
              </div>

              <label className="d-inline-flex align-items-center gap-2 small fw-semibold rc-cursor-pointer" style={{ color: '#19171c' }}>
                <input
                  type="checkbox"
                  className="form-check-input mt-0"
                  disabled={!canPublishWomenOnly}
                  checked={form.womenOnly}
                  onChange={(e) => setForm({ ...form, womenOnly: e.target.checked })}
                />
                <FiHeart size={13} /> Women-Only Ride {!canPublishWomenOnly && '(Verify in profile)'}
              </label>
            </div>

            <div className="row g-3">
              <div className="col-md-6">
                <LocationAutocomplete label="Starting Location *" placeholder="e.g. Hyderabad" value={form.origin} onChange={(v) => setForm({ ...form, origin: v })} />
              </div>
              <div className="col-md-6">
                <LocationAutocomplete label="Destination *" placeholder="e.g. Visakhapatnam" value={form.destination} onChange={(v) => setForm({ ...form, destination: v })} />
              </div>

              {/* Intermediate Stops */}
              <div className="col-12">
                <label className="rc-label">Intermediate Pickup / Drop-off Stops (ordered)</label>
                <div className="d-flex gap-2">
                  <div className="flex-grow-1">
                    <LocationAutocomplete placeholder="Add stop e.g. LB Nagar, Suryapet, Nandigama..." value={stopDraft} onChange={(v, loc) => { if (loc) addStop(loc.name); else setStopDraft(v); }} />
                  </div>
                  <button type="button" className="btn-rc-outline px-3" onClick={() => addStop()}><FiPlus /> Add</button>
                </div>
                {form.intermediateStops.length > 0 && (
                  <div className="d-flex flex-wrap gap-2 mt-2">
                    {form.intermediateStops.map((s, i) => (
                      <span key={s} className="rc-badge-mint py-2 px-3">
                        {i + 1}. {s}
                        <button type="button" className="btn btn-sm p-0 border-0 bg-transparent ms-1" onClick={() => removeStop(s)}>
                          <FiTrash2 size={12} color="#19171c" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="col-sm-4">
                <label className="rc-label">Departure Date *</label>
                <input required type="date" className="form-control rc-input" value={form.departureDate} onChange={(e) => setForm({ ...form, departureDate: e.target.value })} />
              </div>
              <div className="col-sm-4">
                <label className="rc-label">Departure Time *</label>
                <input required type="time" className="form-control rc-input" value={form.departureTime} onChange={(e) => setForm({ ...form, departureTime: e.target.value })} />
              </div>
              <div className="col-sm-4">
                <label className="rc-label">Available Seats *</label>
                <select className="form-select rc-input" value={form.totalSeats} onChange={(e) => setForm({ ...form, totalSeats: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} Seat{n > 1 ? 's' : ''}</option>)}
                </select>
              </div>

              {form.category === 'daily' && (
                <div className="col-12">
                  <label className="rc-label">Recurring Weekday Schedule</label>
                  <div className="d-flex flex-wrap gap-2">
                    {DAYS.map((d) => {
                      const active = form.recurring.daysOfWeek.includes(d);
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => toggleDay(d)}
                          className={`btn btn-sm rounded-pill px-3 fw-semibold ${active ? 'btn-rc-primary' : 'btn-rc-outline'}`}
                        >
                          {d}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="col-12">
                <button type="button" className="btn-rc-outline" onClick={handleEstimate}>
                  <FiMap size={15} /> Preview Route Geometry & Recommended Fare
                </button>
              </div>
            </div>
          </div>

          {/* Vehicle & Fare Settings */}
          <div className={`${form.womenOnly ? 'rc-women-card' : 'rc-card'} p-4 mb-4`}>
            <h5 className="fw-bold mb-3">Vehicle & Cost-Sharing Details</h5>
            {vehicles.length > 0 ? (
              <div className="mb-3">
                <label className="rc-label">Select Saved Vehicle</label>
                <select className="form-select rc-input" value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}>
                  {vehicles.map((v) => (
                    <option key={v._id} value={v._id}>{v.make} {v.model} · {v.registrationNumber} ({v.fuelType.toUpperCase()})</option>
                  ))}
                  <option value="">Use custom vehicle details below</option>
                </select>
              </div>
            ) : null}

            {!form.vehicleId && (
              <div className="row g-3 mb-3">
                <div className="col-sm-4"><label className="rc-label">Make</label><input className="form-control rc-input" value={form.vehicleDetails.make} onChange={(e) => setForm({ ...form, vehicleDetails: { ...form.vehicleDetails, make: e.target.value } })} /></div>
                <div className="col-sm-4"><label className="rc-label">Model</label><input className="form-control rc-input" value={form.vehicleDetails.model} onChange={(e) => setForm({ ...form, vehicleDetails: { ...form.vehicleDetails, model: e.target.value } })} /></div>
                <div className="col-sm-4"><label className="rc-label">Reg. Number</label><input className="form-control rc-input" placeholder="TS09AB1234" value={form.vehicleDetails.registrationNumber} onChange={(e) => setForm({ ...form, vehicleDetails: { ...form.vehicleDetails, registrationNumber: e.target.value } })} /></div>
                <div className="col-sm-4">
                  <label className="rc-label">Vehicle Type</label>
                  <select className="form-select rc-input" value={form.vehicleDetails.vehicleType} onChange={(e) => setForm({ ...form, vehicleDetails: { ...form.vehicleDetails, vehicleType: e.target.value } })}>
                    <option value="hatchback">Hatchback</option><option value="sedan">Sedan</option><option value="compact_suv">Compact SUV</option><option value="suv">SUV</option><option value="mpv">MPV</option><option value="ev">EV</option>
                  </select>
                </div>
                <div className="col-sm-4">
                  <label className="rc-label">Fuel Type</label>
                  <select className="form-select rc-input" value={form.vehicleDetails.fuelType} onChange={(e) => setForm({ ...form, vehicleDetails: { ...form.vehicleDetails, fuelType: e.target.value } })}>
                    <option value="petrol">Petrol</option><option value="diesel">Diesel</option><option value="ev">EV</option><option value="hybrid">Hybrid</option><option value="cng">CNG</option>
                  </select>
                </div>
                <div className="col-sm-4"><label className="rc-label">Mileage (km/L)</label><input type="number" className="form-control rc-input" value={form.vehicleDetails.mileageKmPerLiter} onChange={(e) => setForm({ ...form, vehicleDetails: { ...form.vehicleDetails, mileageKmPerLiter: Number(e.target.value) } })} /></div>
              </div>
            )}

            <div className="row g-3">
              <div className="col-sm-4">
                <label className="rc-label">Est. Toll Cost (₹ total)</label>
                <input type="number" className="form-control rc-input" value={form.estimatedTollCost} onChange={(e) => setForm({ ...form, estimatedTollCost: Number(e.target.value) })} />
              </div>
              <div className="col-sm-4">
                <label className="rc-label">Full-Route Seat Fare (₹)</label>
                <input type="number" className="form-control rc-input" placeholder="Auto-calculated if blank" value={form.baseFarePerSeat} onChange={(e) => setForm({ ...form, baseFarePerSeat: e.target.value })} />
              </div>
              <div className="col-sm-4">
                <label className="rc-label">Luggage Allowed</label>
                <select className="form-select rc-input" value={form.preferences.luggage} onChange={(e) => setForm({ ...form, preferences: { ...form.preferences, luggage: e.target.value } })}>
                  <option value="small">Small backpack</option><option value="medium">Medium cabin bag</option><option value="large">Large suitcase</option>
                </select>
              </div>
              <div className="col-sm-6">
                <label className="rc-label">Community (optional)</label>
                <select className="form-select rc-input" value={form.communityId} onChange={(e) => setForm({ ...form, communityId: e.target.value })}>
                  <option value="">Open to all verified Rideconnect users</option>
                  {communities.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>
              <div className="col-sm-6 d-flex flex-column justify-content-end gap-1 pb-2">
                <label className="small d-flex align-items-center gap-2 rc-cursor-pointer">
                  <input type="checkbox" className="form-check-input mt-0" checked={form.preferences.instantBook} onChange={(e) => setForm({ ...form, preferences: { ...form.preferences, instantBook: e.target.checked } })} />
                  Enable Instant Booking
                </label>
                {form.communityId && (
                  <label className="small d-flex align-items-center gap-2 rc-cursor-pointer">
                    <input type="checkbox" className="form-check-input mt-0" checked={form.communityOnly} onChange={(e) => setForm({ ...form, communityOnly: e.target.checked })} />
                    <FiUsers size={13} /> Restrict ride to community members only
                  </label>
                )}
              </div>
              <div className="col-12">
                <label className="rc-label">Additional Pickup / Comfort Instructions</label>
                <textarea className="form-control rc-input" rows={2} placeholder="Landmark details, coffee stops, cabin rules..." value={form.additionalInstructions} onChange={(e) => setForm({ ...form, additionalInstructions: e.target.value })} />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Route Preview & Transparent Cost Card */}
        <div className="col-lg-4">
          <div className={`${form.womenOnly ? 'rc-women-card' : 'rc-card'} p-4 sticky-top`} style={{ top: 24 }}>
            <h6 className="fw-bold mb-3">Route & Cost Preview</h6>
            <RideMap
              stops={estimate?.geometry?.stops || []}
              polyline={estimate?.geometry?.routePolyline || []}
              womenOnly={form.womenOnly}
              height={240}
            />
            {estimate ? (
              <div className="mt-3 p-3 rounded-3 small" style={{ background: form.womenOnly ? '#f2f1f3' : '#f2f1f3' }}>
                <div className="d-flex justify-content-between mb-1"><span>Distance:</span><strong>{estimate.geometry.totalDistanceKm} km</strong></div>
                <div className="d-flex justify-content-between mb-1"><span>Est. Duration:</span><strong>{formatDuration(estimate.geometry.estimatedDurationMinutes)}</strong></div>
                <div className="d-flex justify-content-between mb-1"><span>Est. Fuel Pool:</span><strong>{formatINR(estimate.expenses.estimatedFuelCost)}</strong></div>
                <div className="d-flex justify-content-between mb-1"><span>Tolls:</span><strong>{formatINR(estimate.expenses.estimatedTollCost)}</strong></div>
                <hr className="my-2" />
                <div className="d-flex justify-content-between fs-6">
                  <span>Suggested / seat:</span>
                  <strong style={{ color: form.womenOnly ? '#19171c' : '#19171c' }}>{formatINR(estimate.expenses.recommendedSeatFare)}</strong>
                </div>
              </div>
            ) : (
              <p className="small rc-text-muted mt-3 mb-0">
                Enter your origin & destination and click <strong>Preview Route Geometry</strong> to calculate exact stop ETAs and fair cost-sharing splits.
              </p>
            )}

            <button type="submit" className={`${form.womenOnly ? 'btn-rc-rose' : 'btn-rc-primary'} w-100 py-2 mt-4`} disabled={publishing}>
              {publishing ? 'Publishing Ride...' : form.womenOnly ? 'Publish Women-Only Ride' : 'Publish Ride'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );

  if (user) {
    return (
      <DashboardLayout title="Offer a Ride" subtitle="Publish empty seats with ordered stops & transparent expense sharing.">
        {content}
      </DashboardLayout>
    );
  }

  return (
    <div className="d-flex flex-column min-vh-100">
      <PublicNavbar />
      <main className="container-xl py-4 flex-grow-1">{content}</main>
      <Footer />
    </div>
  );
}
