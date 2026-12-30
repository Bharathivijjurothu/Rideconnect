import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FiFilter, FiHeart, FiList, FiMap, FiSearch, FiSliders, FiZap } from 'react-icons/fi';
import PublicNavbar from '../components/layout/PublicNavbar';
import Footer from '../components/layout/Footer';
import RideSearchForm from '../components/rides/RideSearchForm';
import RideCard from '../components/rides/RideCard';
import RideMap from '../components/maps/RideMap';
import { EmptyState, RideCardSkeleton } from '../components/common/CommonUI';
import api from '../services/api';

export default function FindRidesPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState('list');
  const [loading, setLoading] = useState(true);
  const [rides, setRides] = useState([]);
  const [alternatives, setAlternatives] = useState([]);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [filters, setFilters] = useState({
    origin: params.get('origin') || '',
    destination: params.get('destination') || '',
    date: params.get('date') || '',
    departureTime: params.get('departureTime') || '',
    seats: Number(params.get('seats')) || 1,
    category: params.get('category') || '',
    womenOnly: params.get('womenOnly') === 'true',
    maxPrice: '',
    minRating: '',
    verifiedOnly: false,
    vehicleType: '',
    hasAC: '',
    luggage: '',
    maxDetour: 25,
    sortBy: 'best_match',
  });

  const runSearch = async (override = filters) => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      Object.entries(override).forEach(([k, v]) => {
        if (v !== '' && v !== false && v !== null && v !== undefined) {
          q.set(k, String(v));
        }
      });
      const { data } = await api.get(`/rides/search?${q.toString()}`);
      setRides(data.rides || []);
      setAlternatives(data.alternatives || []);
    } catch {
      setRides([]);
      setAlternatives([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSearch(filters);
  }, [filters.sortBy, filters.category, filters.womenOnly, filters.verifiedOnly, filters.vehicleType, filters.hasAC, filters.luggage]);

  const handleFormSearch = (formVals) => {
    const next = { ...filters, ...formVals };
    setFilters(next);
    const p = new URLSearchParams();
    if (formVals.origin) p.set('origin', formVals.origin);
    if (formVals.destination) p.set('destination', formVals.destination);
    if (formVals.date) p.set('date', formVals.date);
    if (formVals.category) p.set('category', formVals.category);
    if (formVals.womenOnly) p.set('womenOnly', 'true');
    setParams(p);
    runSearch(next);
  };

  const resetFilters = () => {
    const clean = {
      origin: '',
      destination: '',
      date: '',
      departureTime: '',
      seats: 1,
      category: '',
      womenOnly: false,
      maxPrice: '',
      minRating: '',
      verifiedOnly: false,
      vehicleType: '',
      hasAC: '',
      luggage: '',
      maxDetour: 25,
      sortBy: 'best_match',
    };
    setFilters(clean);
    setParams({});
    runSearch(clean);
  };

  const allShownRides = [...rides, ...alternatives];

  return (
    <div className={`d-flex flex-column min-vh-100 ${filters.womenOnly ? 'rc-women-theme' : ''}`}>
      <PublicNavbar womenTheme={filters.womenOnly} />

      <main className="container-xl py-4 flex-grow-1">
        <div className="mb-4">
          <RideSearchForm
            compact
            womenMode={filters.womenOnly}
            initialValues={filters}
            onSearch={handleFormSearch}
          />
        </div>

        {/* Toolbar */}
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <div>
            <h4 className="fw-bold mb-0">
              {loading ? 'Finding compatible rides...' : `${rides.length} matching ride${rides.length !== 1 ? 's' : ''}`}
              {alternatives.length > 0 && !loading && (
                <span className="rc-text-muted fs-6 fw-normal ms-2">
                  + {alternatives.length} smart alternative{alternatives.length > 1 ? 's' : ''}
                </span>
              )}
            </h4>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            <button
              type="button"
              className="btn-rc-outline py-2 d-lg-none"
              onClick={() => setFiltersOpen((v) => !v)}
            >
              <FiFilter size={15} /> Filters
            </button>

            <select
              className="form-select rc-input py-2"
              style={{ width: 'auto' }}
              value={filters.sortBy}
              onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
            >
              <option value="best_match">Sort: Best Route Match</option>
              <option value="lowest_price">Sort: Lowest Price</option>
              <option value="earliest_departure">Sort: Earliest Departure</option>
              <option value="highest_rated">Sort: Highest Rated Driver</option>
              <option value="shortest_detour">Sort: Shortest Additional Time</option>
            </select>

            <div className="btn-group bg-white border rounded-3 p-1">
              <button
                type="button"
                className={`btn btn-sm rounded-2 px-3 ${viewMode === 'list' ? 'btn-rc-primary' : 'text-muted border-0'}`}
                onClick={() => setViewMode('list')}
              >
                <FiList size={15} className="me-1" /> List
              </button>
              <button
                type="button"
                className={`btn btn-sm rounded-2 px-3 ${viewMode === 'map' ? 'btn-rc-primary' : 'text-muted border-0'}`}
                onClick={() => setViewMode('map')}
              >
                <FiMap size={15} className="me-1" /> Map
              </button>
            </div>
          </div>
        </div>

        <div className="row g-4">
          {/* Filters Sidebar */}
          <div className={`col-lg-3 ${filtersOpen ? 'd-block' : 'd-none d-lg-block'}`}>
            <div className={`${filters.womenOnly ? 'rc-women-card' : 'rc-card'} p-4 sticky-top`} style={{ top: 88 }}>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold mb-0 d-flex align-items-center gap-2"><FiSliders size={15} /> Refine Search</h6>
                <button type="button" className="btn btn-link btn-sm p-0 small" onClick={resetFilters}>Reset</button>
              </div>

              <div className="mb-3">
                <label className="d-flex align-items-center gap-2 small fw-semibold rc-cursor-pointer" style={{ color: '#19171c' }}>
                  <input
                    type="checkbox"
                    className="form-check-input mt-0"
                    style={filters.womenOnly ? { backgroundColor: '#19171c', borderColor: '#19171c' } : undefined}
                    checked={filters.womenOnly}
                    onChange={(e) => setFilters({ ...filters, womenOnly: e.target.checked })}
                  />
                  <FiHeart size={13} /> Women-Only Rides
                </label>
              </div>

              <div className="mb-3">
                <label className="d-flex align-items-center gap-2 small fw-medium rc-cursor-pointer">
                  <input
                    type="checkbox"
                    className="form-check-input mt-0"
                    checked={filters.verifiedOnly}
                    onChange={(e) => setFilters({ ...filters, verifiedOnly: e.target.checked })}
                  />
                  Verified Drivers Only
                </label>
              </div>

              <div className="mb-3">
                <label className="rc-label">Max Price per Seat (₹)</label>
                <input
                  type="number"
                  className="form-control rc-input"
                  placeholder="e.g. 500"
                  value={filters.maxPrice}
                  onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                />
              </div>

              <div className="mb-3">
                <label className="rc-label">Preferred Departure Time</label>
                <input
                  type="time"
                  className="form-control rc-input"
                  value={filters.departureTime}
                  onChange={(e) => setFilters({ ...filters, departureTime: e.target.value })}
                />
              </div>

              <div className="mb-3">
                <label className="rc-label">Min Driver Rating</label>
                <select className="form-select rc-input" value={filters.minRating} onChange={(e) => setFilters({ ...filters, minRating: e.target.value })}>
                  <option value="">Any rating</option>
                  <option value="4.5">4.5+ Stars</option>
                  <option value="4">4.0+ Stars</option>
                  <option value="3.5">3.5+ Stars</option>
                </select>
              </div>

              <div className="mb-3">
                <label className="rc-label">Vehicle Type</label>
                <select className="form-select rc-input" value={filters.vehicleType} onChange={(e) => setFilters({ ...filters, vehicleType: e.target.value })}>
                  <option value="">All vehicles</option>
                  <option value="hatchback">Hatchback</option>
                  <option value="sedan">Sedan</option>
                  <option value="compact_suv">Compact SUV</option>
                  <option value="suv">SUV</option>
                  <option value="mpv">MPV / Innova</option>
                  <option value="ev">Electric (EV)</option>
                </select>
              </div>

              <div className="mb-3">
                <label className="rc-label">Air Conditioning</label>
                <select className="form-select rc-input" value={filters.hasAC} onChange={(e) => setFilters({ ...filters, hasAC: e.target.value })}>
                  <option value="">Any</option>
                  <option value="true">AC Only</option>
                  <option value="false">Non-AC</option>
                </select>
              </div>

              <div className="mb-3">
                <label className="rc-label">Luggage Preference</label>
                <select className="form-select rc-input" value={filters.luggage} onChange={(e) => setFilters({ ...filters, luggage: e.target.value })}>
                  <option value="">Any size</option>
                  <option value="small">Small backpack</option>
                  <option value="medium">Medium cabin bag</option>
                  <option value="large">Large suitcase</option>
                </select>
              </div>

              <div className="mb-3">
                <label className="rc-label">Max Pickup/Drop Detour: {filters.maxDetour} km</label>
                <input
                  type="range"
                  className="form-range"
                  min={2}
                  max={40}
                  value={filters.maxDetour}
                  onChange={(e) => setFilters({ ...filters, maxDetour: Number(e.target.value) })}
                />
              </div>

              <button type="button" className={`${filters.womenOnly ? 'btn-rc-rose' : 'btn-rc-primary'} w-100`} onClick={() => runSearch(filters)}>
                Apply Filters
              </button>
            </div>
          </div>

          {/* Results */}
          <div className="col-lg-9">
            {viewMode === 'map' && !loading && (
              <div className="mb-4">
                <RideMap
                  rides={allShownRides}
                  womenOnly={filters.womenOnly}
                  height={440}
                  onSelectRide={(r) => navigate(`/rides/${r._id}`)}
                />
                <div className="small rc-text-muted mt-2">Click any corridor on the map to inspect intermediate stops and transparent fare breakdown.</div>
              </div>
            )}

            {loading ? (
              <>
                <RideCardSkeleton />
                <RideCardSkeleton />
                <RideCardSkeleton />
              </>
            ) : (
              <>
                {rides.length > 0 ? (
                  rides.map((r) => <RideCard key={r._id} ride={r} />)
                ) : (
                  <EmptyState
                    women={filters.womenOnly}
                    icon={<FiSearch />}
                    title={alternatives.length > 0 ? 'No exact route match — check smart alternatives below' : 'No rides match these filters right now'}
                    description={
                      alternatives.length > 0
                        ? 'We found real published rides along nearby hubs or flexible times that overlap with your journey.'
                        : 'Try clearing a filter, widening your detour radius, or searching a nearby city hub like Kondapur, LB Nagar, or Suryapet.'
                    }
                    action={
                      <button type="button" className="btn-rc-outline" onClick={resetFilters}>
                        Show All Upcoming Rides
                      </button>
                    }
                  />
                )}

                {/* Smart Alternative Suggestions */}
                {alternatives.length > 0 && (
                  <div className="mt-5">
                    <div className="d-flex align-items-center gap-2 mb-3">
                      <span className="rc-badge-orange">
                        <FiZap size={12} /> Smart Alternative Suggestions
                      </span>
                      <span className="small rc-text-muted">Nearby pickups, alternate times & partial corridors</span>
                    </div>
                    {alternatives.map((alt) => (
                      <RideCard key={`alt-${alt._id}`} ride={alt} alternative />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
