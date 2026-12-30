import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { FiCheckCircle, FiHeart, FiLock, FiShield, FiUpload } from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import { Avatar, VerifiedDriverBadge } from '../components/common/CommonUI';
import api from '../services/api';
import { setUser } from '../app/authSlice';
import { addToast } from '../app/uiSlice';

export default function ProfilePage() {
  const { user } = useSelector((s) => s.auth);
  const dispatch = useDispatch();

  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    city: user?.city || 'Hyderabad',
    bio: user?.bio || '',
    occupation: user?.occupation || '',
    organization: user?.organization || '',
    gender: user?.gender || 'prefer_not_to_say',
    travelPreferences: {
      music: user?.travelPreferences?.music || 'flexible',
      smoking: user?.travelPreferences?.smoking || 'no_smoking',
      conversation: user?.travelPreferences?.conversation || 'balanced',
      luggage: user?.travelPreferences?.luggage || 'medium',
    },
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/users/profile', form);
      dispatch(setUser(data.user));
      dispatch(addToast({ type: 'success', title: 'Profile Saved', message: 'Your preferences & details are updated.' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Error', message: err.message }));
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('avatar', file);
    try {
      const { data } = await api.post('/users/avatar', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      dispatch(setUser(data.user));
      dispatch(addToast({ type: 'success', title: 'Avatar Updated', message: 'Looking great!' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Upload Failed', message: err.message }));
    }
  };

  const handleDocUpload = async (docType, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('document', file);
    try {
      const { data } = await api.post(`/users/documents/${docType}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      dispatch(addToast({ type: 'success', title: 'Document Uploaded Securely', message: data.message }));
      const me = await api.get('/auth/me');
      dispatch(setUser(me.data.user));
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Upload Failed', message: err.message }));
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/change-password', pwForm);
      setPwForm({ currentPassword: '', newPassword: '' });
      dispatch(addToast({ type: 'success', title: 'Password Updated', message: 'Your password has been changed.' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Error', message: err.message }));
    }
  };

  const rel = user?.reliabilityScore || { score: 85, tier: 'Trusted', breakdown: {} };

  return (
    <DashboardLayout title="Profile & Verification" subtitle="Manage your identity, travel preferences, private verification docs, and reliability score.">
      <div className="row g-4">
        <div className="col-lg-8">
          {/* Profile header */}
          <div className="rc-card p-4 mb-4 d-flex flex-wrap align-items-center gap-3">
            <Avatar user={user} size={74} />
            <div className="flex-grow-1">
              <div className="d-flex flex-wrap align-items-center gap-2">
                <h4 className="fw-bold mb-0">{user?.fullName}</h4>
                {user?.isVerifiedDriver && <VerifiedDriverBadge />}
                {user?.isGenderVerified && user?.gender === 'female' && (
                  <span className="rc-badge-women"><FiHeart size={11} /> Verified Woman</span>
                )}
              </div>
              <div className="small rc-text-muted">{user?.email} · {user?.city}</div>
              <label className="btn btn-sm btn-rc-outline mt-2 py-1 px-3 rc-cursor-pointer">
                <FiUpload size={13} /> Change Photo
                <input type="file" accept="image/*" hidden onChange={handleAvatarUpload} />
              </label>
            </div>
          </div>

          {/* Profile Form */}
          <form onSubmit={handleSaveProfile} className="rc-card p-4 mb-4">
            <h5 className="fw-bold mb-3">Personal & Travel Preferences</h5>
            <div className="row g-3">
              <div className="col-sm-6"><label className="rc-label">Full Name</label><input className="form-control rc-input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
              <div className="col-sm-6"><label className="rc-label">Phone</label><input className="form-control rc-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div className="col-sm-4"><label className="rc-label">City</label><input className="form-control rc-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
              <div className="col-sm-4"><label className="rc-label">Occupation</label><input className="form-control rc-input" value={form.occupation} onChange={(e) => setForm({ ...form, occupation: e.target.value })} /></div>
              <div className="col-sm-4">
                <label className="rc-label">Gender</label>
                <select className="form-select rc-input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="non_binary">Non-binary</option>
                </select>
              </div>
              <div className="col-12"><label className="rc-label">Short Bio</label><textarea className="form-control rc-input" rows={2} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></div>
              <div className="col-sm-4">
                <label className="rc-label">Music</label>
                <select className="form-select rc-input" value={form.travelPreferences.music} onChange={(e) => setForm({ ...form, travelPreferences: { ...form.travelPreferences, music: e.target.value } })}>
                  <option value="love_music">Love music</option><option value="soft_only">Soft playlists</option><option value="quiet">Quiet rides</option><option value="flexible">Flexible</option>
                </select>
              </div>
              <div className="col-sm-4">
                <label className="rc-label">Conversation</label>
                <select className="form-select rc-input" value={form.travelPreferences.conversation} onChange={(e) => setForm({ ...form, travelPreferences: { ...form.travelPreferences, conversation: e.target.value } })}>
                  <option value="chatty">Love chatting</option><option value="balanced">Balanced</option><option value="quiet">Prefer quiet</option>
                </select>
              </div>
              <div className="col-sm-4">
                <label className="rc-label">Smoking</label>
                <select className="form-select rc-input" value={form.travelPreferences.smoking} onChange={(e) => setForm({ ...form, travelPreferences: { ...form.travelPreferences, smoking: e.target.value } })}>
                  <option value="no_smoking">No smoking</option><option value="breaks_only">Breaks only</option><option value="allowed">Allowed</option>
                </select>
              </div>
              <div className="col-12"><button type="submit" className="btn-rc-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button></div>
            </div>
          </form>

          {/* Secure Private Document Verification */}
          <div className="rc-card p-4 mb-4">
            <h5 className="fw-bold mb-1 d-flex align-items-center gap-2"><FiLock color="#19171c" /> Private Verification Documents</h5>
            <p className="small rc-text-muted mb-3">
              Stored securely in private storage and accessible only to authorized Rideconnect admins for review. Never exposed to other users.
            </p>
            <div className="row g-3">
              {[
                { key: 'drivingLicence', label: 'Driving Licence' },
                { key: 'vehicleRC', label: 'Vehicle RC' },
                { key: 'vehicleInsurance', label: 'Vehicle Insurance' },
                { key: 'identityProof', label: 'Identity / Women-Only Proof' },
              ].map((doc) => {
                const summary = user?.documentSummary?.[doc.key];
                return (
                  <div key={doc.key} className="col-sm-6">
                    <div className="p-3 rounded-3 border bg-white h-100 d-flex flex-column justify-content-between">
                      <div className="mb-2">
                        <div className="fw-semibold small">{doc.label}</div>
                        <div className="small rc-text-muted">
                          {summary ? (
                            <span className="text-capitalize text-success"><FiCheckCircle size={12} className="me-1" />{summary.status} ({summary.originalName})</span>
                          ) : 'Not uploaded'}
                        </div>
                      </div>
                      <label className="btn btn-sm btn-rc-outline py-1 rc-cursor-pointer align-self-start">
                        <FiUpload size={12} /> Upload PDF/Image
                        <input type="file" accept="image/*,.pdf" hidden onChange={(e) => handleDocUpload(doc.key, e)} />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Change Password */}
          <form onSubmit={handleChangePassword} className="rc-card p-4">
            <h5 className="fw-bold mb-3">Change Password</h5>
            <div className="row g-2">
              <div className="col-sm-5"><input required type="password" className="form-control rc-input" placeholder="Current password" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} /></div>
              <div className="col-sm-5"><input required minLength={6} type="password" className="form-control rc-input" placeholder="New password" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} /></div>
              <div className="col-sm-2"><button type="submit" className="btn-rc-primary w-100">Update</button></div>
            </div>
          </form>
        </div>

        {/* Right: Reliability Score Breakdown */}
        <div className="col-lg-4">
          <div className="rc-mint-surface p-4 sticky-top" style={{ top: 24 }}>
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h5 className="fw-bold mb-0"><FiShield color="#19171c" className="me-1" /> Reliability Score</h5>
              <span className="rc-badge-mint">{rel.tier}</span>
            </div>
            <div className="display-4 fw-bold font-display mb-3" style={{ color: '#19171c' }}>
              {rel.score}<span className="fs-5 text-muted">/100</span>
            </div>
            <div className="d-flex flex-column gap-2 small">
              {[
                ['Completion Rate (30%)', rel.breakdown?.completionRate ?? 100],
                ['On-Time Punctuality (25%)', rel.breakdown?.punctualityRate ?? 100],
                ['Booking Fulfilment (20%)', rel.breakdown?.fulfilmentRate ?? 100],
                ['Community Ratings (25%)', rel.breakdown?.ratingFactor ?? 86],
              ].map(([label, val]) => (
                <div key={label}>
                  <div className="d-flex justify-content-between mb-1"><span>{label}</span><strong>{val}%</strong></div>
                  <div className="progress" style={{ height: 6, background: '#FFFFFF' }}>
                    <div className="progress-bar" style={{ width: `${val}%`, background: '#19171c' }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 pt-3 border-top small rc-text-muted">
              Cancellation penalty: −{rel.breakdown?.cancellationPenalty ?? 0} · No-show penalty: −{rel.breakdown?.noShowPenalty ?? 0}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
