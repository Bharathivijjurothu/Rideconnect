import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiArrowRight, FiCalendar, FiMapPin, FiNavigation, FiShield, FiUsers } from 'react-icons/fi';
import { LocationAutocomplete } from '../common/CommonUI';

export default function RideSearchForm({ initialValues = {}, onSearch, womenMode = false, compact = false }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    origin: initialValues.origin || '',
    destination: initialValues.destination || '',
    date: initialValues.date || '',
    seats: initialValues.seats || 1,
    category: initialValues.category || 'intercity',
    womenOnly: womenMode || Boolean(initialValues.womenOnly),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSearch) {
      onSearch(form);
    } else {
      const params = new URLSearchParams();
      if (form.origin) params.set('origin', form.origin);
      if (form.destination) params.set('destination', form.destination);
      if (form.date) params.set('date', form.date);
      params.set('seats', String(form.seats));
      params.set('category', form.category);
      if (form.womenOnly) params.set('womenOnly', 'true');
      navigate(`/find-rides?${params.toString()}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rc-card-white p-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div className="rc-category-tabs">
          <button type="button" className={`rc-category-tab ${form.category === 'intercity' ? 'active' : ''}`} onClick={() => setForm((f) => ({ ...f, category: 'intercity' }))}>
            Intercity
          </button>
          <button type="button" className={`rc-category-tab ${form.category === 'daily' ? 'active' : ''}`} onClick={() => setForm((f) => ({ ...f, category: 'daily' }))}>
            Daily Commute
          </button>
        </div>

        {!womenMode && (
          <label className="d-inline-flex align-items-center gap-2 rc-cursor-pointer" style={{ fontSize: 13, fontWeight: 500, color: '#17082c' }}>
            <input
              type="checkbox"
              className="form-check-input mt-0"
              style={form.womenOnly ? { backgroundColor: '#7a40ed', borderColor: '#7a40ed' } : undefined}
              checked={form.womenOnly}
              onChange={(e) => setForm((f) => ({ ...f, womenOnly: e.target.checked }))}
            />
            <FiShield size={13} color="#7a40ed" /> Women-Only
          </label>
        )}
      </div>

      <div className="row g-2 align-items-end">
        <div className={compact ? 'col-md-3' : 'col-md-6'}>
          <LocationAutocomplete label="From" placeholder="Hyderabad, Miyapur" value={form.origin} onChange={(val) => setForm((f) => ({ ...f, origin: val }))} icon={<FiMapPin size={14} color="#7a40ed" />} />
        </div>
        <div className={compact ? 'col-md-3' : 'col-md-6'}>
          <LocationAutocomplete label="To" placeholder="Vijayawada, Suryapet" value={form.destination} onChange={(val) => setForm((f) => ({ ...f, destination: val }))} icon={<FiNavigation size={14} color="#19171c" />} />
        </div>
        <div className={compact ? 'col-md-2 col-6' : 'col-sm-5'}>
          <label className="rc-label">Date</label>
          <div className="position-relative">
            <FiCalendar size={13} className="position-absolute top-50 translate-middle-y" style={{ left: 13, pointerEvents: 'none', color: '#19171c' }} />
            <input type="date" className="form-control rc-input" style={{ paddingLeft: 36 }} value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
          </div>
        </div>
        <div className={compact ? 'col-md-2 col-6' : 'col-sm-3'}>
          <label className="rc-label">Seats</label>
          <div className="position-relative">
            <FiUsers size={13} className="position-absolute top-50 translate-middle-y" style={{ left: 13, pointerEvents: 'none', color: '#19171c' }} />
            <select className="form-select rc-input" style={{ paddingLeft: 36 }} value={form.seats} onChange={(e) => setForm((f) => ({ ...f, seats: Number(e.target.value) }))}>
              {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n} {n === 1 ? 'Seat' : 'Seats'}</option>)}
            </select>
          </div>
        </div>
        <div className={compact ? 'col-md-2' : 'col-sm-4'}>
          <button type="submit" className="btn-rc-primary w-100" style={{ height: 46 }}>
            Find ride <FiArrowRight size={14} />
          </button>
        </div>
      </div>
    </form>
  );
}
