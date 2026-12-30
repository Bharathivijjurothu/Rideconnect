import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { FiCheckCircle, FiMapPin, FiShield, FiStar, FiX, FiAlertTriangle } from 'react-icons/fi';
import { removeToast } from '../../app/uiSlice';
import api from '../../services/api';
import { initialsOf } from '../../services/maps';

export function RideConnectLogo({ size = 30, subtitle = false }) {
  return (
    <span className="d-inline-flex align-items-center gap-2 text-decoration-none">
      <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <rect width="36" height="36" rx="12" fill="#19171c" />
        <circle cx="13" cy="22" r="5" fill="#7a40ed" />
        <circle cx="23" cy="14" r="5" fill="#f5ff63" />
        <circle cx="22" cy="23" r="3" fill="#00b2ff" />
      </svg>
      <span className="d-flex flex-column lh-1">
        <span className="font-display fw-bold" style={{ fontSize: 19, color: '#19171c', letterSpacing: '-0.03em' }}>
          Rideconnect
        </span>
        {subtitle && (
          <span style={{ fontSize: 11, color: '#6e6e73', fontWeight: 500, marginTop: 2 }}>
            Share routes. Travel together.
          </span>
        )}
      </span>
    </span>
  );
}

export function Avatar({ user, size = 40 }) {
  if (user?.avatar) {
    return <img src={user.avatar} alt={user.fullName || 'User'} className="rc-avatar" style={{ width: size, height: size }} />;
  }
  return (
    <span className="rc-avatar" style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.35)) }}>
      {initialsOf(user?.fullName || 'RC')}
    </span>
  );
}

export function WomenOnlyBadge({ compact = false }) {
  return (
    <span className="rc-badge-women">
      <FiShield size={12} />
      {compact ? 'Women Only' : 'Verified Women-Only'}
    </span>
  );
}

export function VerifiedDriverBadge({ compact = false }) {
  return (
    <span className="rc-badge-mint" title="Driving licence, RC, and insurance verified by Rideconnect">
      <FiCheckCircle size={12} color="#00b2ff" />
      {compact ? 'Verified' : 'Verified Driver'}
    </span>
  );
}

export function ReliabilityBadge({ reliability, rating }) {
  const score = reliability?.score ?? 85;
  const tier = reliability?.tier ?? 'Trusted';
  return (
    <span className="d-inline-flex align-items-center gap-2" style={{ fontSize: 12 }}>
      {rating > 0 && (
        <span className="d-inline-flex align-items-center gap-1 fw-semibold" style={{ color: '#19171c' }}>
          <FiStar size={12} fill="#19171c" color="#19171c" />
          {Number(rating).toFixed(1)}
        </span>
      )}
      <span
        className="d-inline-flex align-items-center gap-1 fw-semibold"
        style={{ color: '#17082c', background: '#f2f1f3', padding: '3px 10px', borderRadius: 40, fontSize: 11 }}
      >
        <FiShield size={11} color="#7a40ed" />
        {score}% {tier}
      </span>
    </span>
  );
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="text-center p-5 rc-card">
      <div
        className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
        style={{ width: 56, height: 56, background: '#cab3f8', color: '#17082c', fontSize: 22 }}
      >
        {icon || <FiMapPin />}
      </div>
      <h5 className="fw-bold mb-2">{title}</h5>
      <p className="rc-text-muted mx-auto mb-3" style={{ maxWidth: 420, fontSize: 14 }}>{description}</p>
      {action}
    </div>
  );
}

export function RideCardSkeleton() {
  return (
    <div className="rc-card p-4 mb-3">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div className="d-flex align-items-center gap-3">
          <div className="rc-skeleton rounded-circle" style={{ width: 44, height: 44 }} />
          <div>
            <div className="rc-skeleton mb-2" style={{ width: 130, height: 14 }} />
            <div className="rc-skeleton" style={{ width: 90, height: 11 }} />
          </div>
        </div>
        <div className="rc-skeleton" style={{ width: 84, height: 30 }} />
      </div>
      <div className="rc-skeleton mb-2" style={{ width: '70%', height: 18 }} />
      <div className="rc-skeleton" style={{ width: '48%', height: 14 }} />
    </div>
  );
}

export function ToastContainer() {
  const dispatch = useDispatch();
  const toasts = useSelector((s) => s.ui.toasts);

  useEffect(() => {
    if (!toasts.length) return;
    const latest = toasts[toasts.length - 1];
    const t = setTimeout(() => dispatch(removeToast(latest.id)), 4500);
    return () => clearTimeout(t);
  }, [toasts, dispatch]);

  if (!toasts.length) return null;

  return (
    <div className="rc-toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className="rc-toast">
          <div>
            {toast.title && <div className="fw-semibold mb-1" style={{ color: '#19171c' }}>{toast.title}</div>}
            <div style={{ fontSize: 13, color: '#6e6e73' }}>{toast.message}</div>
          </div>
          <button type="button" className="btn btn-sm p-0 border-0 bg-transparent" onClick={() => dispatch(removeToast(toast.id))} aria-label="Close">
            <FiX size={16} color="#19171c" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function ConfirmModal({ open, title, message, confirmText = 'Confirm', cancelText = 'Cancel', danger = false, onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3" style={{ background: 'rgba(25,23,28,0.45)', zIndex: 1090 }}>
      <div className="rc-card-white p-4 p-md-5 w-100" style={{ maxWidth: 440 }}>
        <div className="d-flex align-items-center gap-2 mb-2">
          {danger && <FiAlertTriangle color="#19171c" size={20} />}
          <h5 className="fw-bold mb-0">{title}</h5>
        </div>
        <p className="rc-text-muted mb-4" style={{ fontSize: 14 }}>{message}</p>
        <div className="d-flex justify-content-end gap-2">
          <button type="button" className="btn-rc-outline" onClick={onCancel}>{cancelText}</button>
          <button type="button" className={danger ? 'btn-rc-dark' : 'btn-rc-primary'} onClick={onConfirm}>{confirmText}</button>
        </div>
      </div>
    </div>
  );
}

export function LocationAutocomplete({ label, value, onChange, placeholder = 'Search city or hub...', icon, name }) {
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const wrapRef = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const t = setTimeout(async () => {
      try {
        const { data } = await api.get(`/rides/locations?q=${encodeURIComponent(value || '')}&limit=8`);
        if (active) setSuggestions(data.locations || []);
      } catch {
        // silent
      }
    }, 120);
    return () => { active = false; clearTimeout(t); };
  }, [value, open]);

  return (
    <div ref={wrapRef} className="position-relative">
      {label && <label className="rc-label">{label}</label>}
      <div className="position-relative">
        {icon && (
          <span className="position-absolute top-50 translate-middle-y" style={{ left: 14, pointerEvents: 'none', display: 'flex', color: '#19171c' }}>
            {icon}
          </span>
        )}
        <input
          name={name}
          type="text"
          className="form-control rc-input"
          style={icon ? { paddingLeft: 38 } : undefined}
          placeholder={placeholder}
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => { onChange(e.target.value); setOpen(true); }}
          autoComplete="off"
        />
      </div>
      {open && suggestions.length > 0 && (
        <div className="rc-autocomplete-list">
          {suggestions.map((loc) => (
            <div
              key={`${loc.name}-${loc.city}`}
              className="rc-autocomplete-item"
              onMouseDown={(e) => { e.preventDefault(); onChange(loc.name, loc); setOpen(false); }}
            >
              <span className="d-flex align-items-center gap-2">
                <FiMapPin size={14} color="#7a40ed" />
                <span className="fw-medium">{loc.name}</span>
              </span>
              <span style={{ fontSize: 12, color: '#6e6e73' }}>{loc.city}, {loc.state}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
