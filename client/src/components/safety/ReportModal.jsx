import React, { useState } from 'react';
import { FiFlag, FiX } from 'react-icons/fi';
import { useDispatch } from 'react-redux';
import api from '../../services/api';
import { addToast } from '../../app/uiSlice';

export default function ReportModal({ open, onClose, targetType = 'ride', targetRide, targetUser, targetCommunity }) {
  const dispatch = useDispatch();
  const [reason, setReason] = useState('safety_concern');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/safety/report', {
        targetType,
        targetRide,
        targetUser,
        targetCommunity,
        reason,
        details,
      });
      dispatch(addToast({ type: 'success', title: 'Report submitted', message: 'Our Trust & Safety team will review this promptly.' }));
      setDetails('');
      onClose();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Failed', message: err.message }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
      style={{ background: 'rgba(0, 23, 51, 0.5)', zIndex: 1090 }}
    >
      <form onSubmit={handleSubmit} className="rc-card-white p-4 w-100" style={{ maxWidth: 440 }}>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-medium mb-0 d-flex align-items-center gap-2">
            <FiFlag color="#19171c" size={16} /> Submit Safety Report
          </h5>
          <button type="button" className="btn btn-sm border-0 bg-transparent" onClick={onClose}>
            <FiX size={18} color="#19171c" />
          </button>
        </div>
        <label className="rc-label">Reason</label>
        <select className="form-select rc-input mb-3" value={reason} onChange={(e) => setReason(e.target.value)}>
          <option value="safety_concern">Safety concern</option>
          <option value="harassment">Harassment or misconduct</option>
          <option value="fake_profile">Fake profile / verification concern</option>
          <option value="overcharging">Unfair / hidden charges</option>
          <option value="no_show">No-show or repeated cancellation</option>
          <option value="inappropriate_behavior">Inappropriate behavior</option>
          <option value="spam">Spam</option>
          <option value="other">Other</option>
        </select>
        <label className="rc-label">Details (confidential to admins)</label>
        <textarea
          className="form-control rc-input mb-3"
          rows={3}
          required
          placeholder="Please describe what happened..."
          value={details}
          onChange={(e) => setDetails(e.target.value)}
        />
        <div className="d-flex justify-content-end gap-2">
          <button type="button" className="btn-rc-outline" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-rc-primary" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
