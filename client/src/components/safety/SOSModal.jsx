import React, { useState } from 'react';
import { FiAlertTriangle, FiPhoneCall, FiShield, FiX } from 'react-icons/fi';
import { useDispatch } from 'react-redux';
import api from '../../services/api';
import { addToast } from '../../app/uiSlice';

export default function SOSModal({ open, onClose, rideId, bookingId }) {
  const dispatch = useDispatch();
  const [description, setDescription] = useState('I need immediate assistance during my Rideconnect trip.');
  const [sending, setSending] = useState(false);
  const [sentResult, setSentResult] = useState(null);

  if (!open) return null;

  const handleTrigger = async () => {
    setSending(true);
    try {
      let coords = {};
      if (navigator.geolocation) {
        await new Promise((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              coords = { lat: pos.coords.latitude, lng: pos.coords.longitude, label: 'Browser GPS coordinates' };
              resolve();
            },
            () => resolve(),
            { timeout: 3000 }
          );
        });
      }
      const { data } = await api.post('/safety/sos', {
        rideId,
        bookingId,
        ...coords,
        description,
      });
      setSentResult(data);
      dispatch(addToast({ type: 'warning', title: 'SOS Logged', message: 'Emergency contacts alerted & safety team notified.' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'SOS Error', message: err.message }));
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
      style={{ background: 'rgba(0, 23, 51, 0.6)', zIndex: 1095 }}
    >
      <div className="rc-card-white p-4 w-100" style={{ maxWidth: 460, borderTop: '3px solid #19171c' }}>
        <div className="d-flex justify-content-between align-items-start mb-3">
          <div className="d-flex align-items-center gap-2">
            <span className="p-2" style={{ background: '#f2f1f3', borderRadius: 8, color: '#19171c' }}>
              <FiAlertTriangle size={18} />
            </span>
            <div>
              <h5 className="fw-medium mb-0">Emergency SOS Alert</h5>
              <div style={{ fontSize: 12, color: '#6e6e73' }}>Notify trusted contacts & safety team</div>
            </div>
          </div>
          <button type="button" className="btn btn-sm border-0 bg-transparent" onClick={onClose}>
            <FiX size={18} color="#19171c" />
          </button>
        </div>

        <div className="p-3 mb-3" style={{ background: '#f2f1f3', border: '1px solid #e5e4e7', borderRadius: 8, fontSize: 13, color: '#19171c' }}>
          <strong>Important:</strong> In-app SOS alerts do <strong>not</strong> replace official emergency services. If you are in immediate danger, call <strong>112</strong> (National Emergency) or <strong>1091 / 181</strong> (Women Helpline) immediately.
        </div>

        {!sentResult ? (
          <>
            <label className="rc-label">Situation Note</label>
            <textarea
              className="form-control rc-input mb-3"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="d-flex flex-wrap gap-2">
              <a href="tel:112" className="btn-rc-outline flex-fill">
                <FiPhoneCall size={14} /> Call 112
              </a>
              <button type="button" className="btn-rc-dark flex-fill" onClick={handleTrigger} disabled={sending}>
                <FiShield size={14} /> {sending ? 'Sending...' : 'Send SOS Alert'}
              </button>
            </div>
          </>
        ) : (
          <div>
            <div className="p-3 mb-3" style={{ background: '#f2f1f3', borderRadius: 8, color: '#19171c' }}>
              <div className="fw-semibold mb-1">Incident #{sentResult.incident?._id?.slice(-6)} Recorded</div>
              <p className="mb-0" style={{ fontSize: 13, color: '#6e6e73' }}>{sentResult.message}</p>
            </div>
            <button type="button" className="btn-rc-primary w-100" onClick={onClose}>Done</button>
          </div>
        )}
      </div>
    </div>
  );
}
