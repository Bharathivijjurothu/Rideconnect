import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { FiAlertTriangle, FiCheckCircle, FiHeart, FiPhoneCall, FiPlus, FiShield, FiTrash2 } from 'react-icons/fi';
import PublicNavbar from '../components/layout/PublicNavbar';
import DashboardLayout from '../components/layout/DashboardLayout';
import Footer from '../components/layout/Footer';
import SOSModal from '../components/safety/SOSModal';
import api from '../services/api';
import { setUser } from '../app/authSlice';
import { addToast } from '../app/uiSlice';

function SafetyContent() {
  const { user } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const [sosOpen, setSosOpen] = useState(false);
  const [incidents, setIncidents] = useState([]);
  const [contact, setContact] = useState({ name: '', phone: '', relation: 'Family' });

  useEffect(() => {
    if (user) {
      api.get('/safety/my-incidents').then((r) => setIncidents(r.data.incidents || [])).catch(() => {});
    }
  }, [user]);

  const handleAddContact = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/users/emergency-contacts', contact);
      dispatch(setUser({ ...user, emergencyContacts: data.emergencyContacts }));
      setContact({ name: '', phone: '', relation: 'Family' });
      dispatch(addToast({ type: 'success', title: 'Contact added', message: 'Saved to your SOS emergency list.' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Error', message: err.message }));
    }
  };

  const handleRemoveContact = async (id) => {
    try {
      const { data } = await api.delete(`/users/emergency-contacts/${id}`);
      dispatch(setUser({ ...user, emergencyContacts: data.emergencyContacts }));
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Error', message: err.message }));
    }
  };

  return (
    <div>
      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <div className="rc-card p-4 h-100" style={{ borderLeft: '5px solid #19171c' }}>
            <div className="rc-section-eyebrow"><FiShield size={12} /> Trust & Safety Center</div>
            <h3 className="fw-bold mb-2">Every journey backed by verification & real-time safety tools</h3>
            <p className="rc-text-muted mb-4" style={{ lineHeight: 1.65 }}>
              Rideconnect layers multi-document driver verification, backend-enforced women-only access, transparent reliability scores, live trip sharing, and rapid SOS incident logging.
            </p>
            <div className="d-flex flex-wrap gap-2">
              {user && (
                <button type="button" className="btn btn-danger rounded-3 fw-semibold px-4 " onClick={() => setSosOpen(true)}>
                  <FiAlertTriangle size={16} className="me-1" /> Trigger Emergency SOS
                </button>
              )}
              <a href="tel:112" className="btn-rc-outline"><FiPhoneCall size={15} /> National Emergency: 112</a>
              <a href="tel:181" className="btn-rc-rose-outline"><FiHeart size={15} /> Women Helpline: 181</a>
            </div>
            <div className="mt-3 p-3 rounded-3 small" style={{ background: '#f2f1f3', border: '1px solid #e5e4e7', color: '#6e6e73' }}>
              Disclaimer: Rideconnect in-app SOS alerts notify your saved contacts and log an incident for our admin team. They do <strong>not</strong> replace official emergency services (Dial 112).
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="rc-women-card p-4 h-100">
            <div className="rc-women-eyebrow"><FiHeart size={12} /> Women Safety Pillars</div>
            <ul className="list-unstyled d-flex flex-column gap-2 small mb-3" style={{ color: '#19171c' }}>
              <li><FiCheckCircle color="#19171c" className="me-2" />Dedicated pastel-pink women-only hub</li>
              <li><FiCheckCircle color="#19171c" className="me-2" />Strict backend identity/gender verification</li>
              <li><FiCheckCircle color="#19171c" className="me-2" />Sensitive verification documents never exposed</li>
              <li><FiCheckCircle color="#19171c" className="me-2" />One-tap report, block & emergency share links</li>
            </ul>
            <Link to="/women-only" className="btn-rc-rose w-100">Open Women-Only Rides</Link>
          </div>
        </div>
      </div>

      {/* Emergency Contacts Manager */}
      {user ? (
        <div className="row g-4">
          <div className="col-lg-6">
            <div className="rc-card p-4 h-100">
              <h5 className="fw-bold mb-3">Emergency Contacts ({user.emergencyContacts?.length || 0}/5)</h5>
              {(user.emergencyContacts || []).length === 0 ? (
                <p className="rc-text-muted small">Add trusted family or friends who should be alerted when you trigger SOS.</p>
              ) : (
                <div className="d-flex flex-column gap-2 mb-3">
                  {user.emergencyContacts.map((c) => (
                    <div key={c._id} className="d-flex justify-content-between align-items-center p-3 rounded-3 border bg-white">
                      <div>
                        <div className="fw-semibold small">{c.name} <span className="rc-badge-neutral ms-1">{c.relation}</span></div>
                        <div className="rc-text-muted small">{c.phone}</div>
                      </div>
                      <button type="button" className="btn btn-sm btn-outline-danger rounded-2" onClick={() => handleRemoveContact(c._id)}>
                        <FiTrash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleAddContact} className="row g-2 pt-2 border-top">
                <div className="col-sm-4">
                  <input required className="form-control rc-input" placeholder="Full name" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} />
                </div>
                <div className="col-sm-4">
                  <input required className="form-control rc-input" placeholder="+91 98..." value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} />
                </div>
                <div className="col-sm-4 d-flex gap-2">
                  <input className="form-control rc-input" placeholder="Relation" value={contact.relation} onChange={(e) => setContact({ ...contact, relation: e.target.value })} />
                  <button type="submit" className="btn-rc-primary px-3"><FiPlus /></button>
                </div>
              </form>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="rc-card p-4 h-100">
              <h5 className="fw-bold mb-3">Your Safety Incident Log</h5>
              {incidents.length === 0 ? (
                <p className="rc-text-muted small mb-0">No SOS alerts or incidents recorded on your account. Stay safe!</p>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {incidents.map((inc) => (
                    <div key={inc._id} className="p-3 rounded-3 border">
                      <div className="d-flex justify-content-between small mb-1">
                        <span className="fw-bold text-uppercase">{inc.type}</span>
                        <span className="rc-badge-orange">{inc.status}</span>
                      </div>
                      <div className="small rc-text-muted">{inc.description}</div>
                      <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                        {new Date(inc.createdAt).toLocaleString('en-IN')} · {inc.notifiedContacts?.length || 0} contact(s) notified
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="rc-mint-surface p-4 text-center">
          <h5 className="fw-bold mb-2">Manage your emergency contacts & safety alerts</h5>
          <p className="rc-text-muted small mb-3">Sign in to configure up to 5 trusted SOS contacts and live trip sharing.</p>
          <Link to="/auth?mode=login" className="btn-rc-primary">Sign In to Rideconnect</Link>
        </div>
      )}

      <SOSModal open={sosOpen} onClose={() => setSosOpen(false)} />
    </div>
  );
}

export default function SafetyPage() {
  const { user } = useSelector((s) => s.auth);
  if (user) {
    return (
      <DashboardLayout title="Safety & SOS Center" subtitle="Manage emergency contacts, guidelines, and rapid incident alerts.">
        <SafetyContent />
      </DashboardLayout>
    );
  }
  return (
    <div className="d-flex flex-column min-vh-100">
      <PublicNavbar />
      <main className="container-xl py-5 flex-grow-1">
        <SafetyContent />
      </main>
      <Footer />
    </div>
  );
}
