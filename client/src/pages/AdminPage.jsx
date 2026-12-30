import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { FiAlertTriangle, FiCheck, FiShield, FiX } from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import api from '../services/api';
import { addToast } from '../app/uiSlice';
import { formatINR } from '../services/maps';

export default function AdminPage() {
  const { user } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const [tab, setTab] = useState('users');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [reports, setReports] = useState([]);

  const loadAll = async () => {
    try {
      const [ov, u, i, r] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/users'),
        api.get('/admin/incidents'),
        api.get('/admin/reports'),
      ]);
      setStats(ov.data.stats);
      setUsers(u.data.users || []);
      setIncidents(i.data.incidents || []);
      setReports(r.data.reports || []);
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Admin Error', message: err.message }));
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') loadAll();
  }, [user]);

  const handleVerify = async (userId, type, status) => {
    await api.post(`/admin/users/${userId}/verify`, { type, status });
    dispatch(addToast({ type: 'success', title: 'Verification Updated', message: `${type} → ${status}` }));
    loadAll();
  };

  const handleSuspend = async (userId, suspend) => {
    await api.post(`/admin/users/${userId}/suspend`, { suspend, reason: 'Admin moderation action' });
    dispatch(addToast({ type: 'success', title: suspend ? 'Suspended' : 'Reinstated', message: 'User status updated.' }));
    loadAll();
  };

  const handleResolveIncident = async (id, status) => {
    await api.put(`/admin/incidents/${id}`, { status, adminNotes: 'Reviewed via Admin Console' });
    loadAll();
  };

  if (user?.role !== 'admin') {
    return (
      <DashboardLayout title="Admin Console">
        <div className="rc-card p-5 text-center">Administrator privileges are required to view this page.</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Admin Trust & Safety Console" subtitle="Review driver & women-only verifications, monitor SOS alerts, and moderate reports.">
      {stats && (
        <div className="row g-3 mb-4">
          {[
            ['Total Users', stats.totalUsers],
            ['Verified Drivers', stats.verifiedDrivers],
            ['Pending Reviews', stats.pendingVerifications],
            ['Active Rides', stats.activeRides],
            ['Active SOS Alerts', stats.activeSOS],
            ['Total Volume', formatINR(stats.totalVolumeInr)],
          ].map(([lbl, val]) => (
            <div key={lbl} className="col-6 col-md-4 col-xl-2">
              <div className="rc-card p-3">
                <div className="small rc-text-muted">{lbl}</div>
                <div className="fw-bold font-display fs-4" style={{ color: lbl === 'Active SOS Alerts' && val > 0 ? '#19171c' : '#19171c' }}>{val}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="rc-category-tabs mb-4">
        <button type="button" className={`rc-category-tab ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>Users & Verifications</button>
        <button type="button" className={`rc-category-tab ${tab === 'sos' ? 'active' : ''}`} onClick={() => setTab('sos')}>SOS Incidents ({incidents.length})</button>
        <button type="button" className={`rc-category-tab ${tab === 'reports' ? 'active' : ''}`} onClick={() => setTab('reports')}>Reports ({reports.length})</button>
      </div>

      {tab === 'users' && (
        <div className="rc-card p-3 table-responsive">
          <table className="table align-middle mb-0 small">
            <thead>
              <tr>
                <th>Member</th>
                <th>Driver Status</th>
                <th>Identity / Women</th>
                <th>Reliability</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>
                    <div className="fw-semibold">{u.fullName}</div>
                    <div className="text-muted">{u.email} · {u.gender}</div>
                  </td>
                  <td><span className="rc-badge-mint">{u.driverVerificationStatus}</span></td>
                  <td><span className={u.isGenderVerified ? 'rc-badge-women' : 'rc-badge-neutral'}>{u.genderVerificationStatus}</span></td>
                  <td>{u.reliabilityScore?.score}%</td>
                  <td>
                    <div className="d-flex flex-wrap gap-1">
                      <button type="button" className="btn btn-sm btn-rc-primary py-1 px-2" onClick={() => handleVerify(u._id, 'driver', 'verified')} title="Approve Driver"><FiCheck size={12} /> Drv</button>
                      {u.gender === 'female' && (
                        <button type="button" className="btn btn-sm btn-rc-rose py-1 px-2" onClick={() => handleVerify(u._id, 'gender', 'verified')} title="Verify Woman"><FiShield size={12} /> W</button>
                      )}
                      {u.role !== 'admin' && (
                        <button type="button" className="btn btn-sm btn-outline-danger py-1 px-2" onClick={() => handleSuspend(u._id, !u.isSuspended)}>
                          {u.isSuspended ? 'Reinstate' : 'Suspend'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'sos' && (
        <div className="d-flex flex-column gap-3">
          {incidents.length === 0 ? (
            <div className="rc-card p-4 rc-text-muted small">No SOS incidents recorded.</div>
          ) : incidents.map((inc) => (
            <div key={inc._id} className="rc-card p-4" style={{ borderLeft: '4px solid #19171c' }}>
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div>
                  <div className="fw-bold d-flex align-items-center gap-2"><FiAlertTriangle color="#19171c" /> {inc.reporter?.fullName} ({inc.reporter?.phone})</div>
                  <div className="small rc-text-muted">{inc.description}</div>
                  <div className="small text-muted">{new Date(inc.createdAt).toLocaleString('en-IN')} · Status: <strong>{inc.status}</strong></div>
                </div>
                <div className="d-flex gap-2">
                  <button type="button" className="btn btn-sm btn-rc-outline" onClick={() => handleResolveIncident(inc._id, 'acknowledged')}>Acknowledge</button>
                  <button type="button" className="btn btn-sm btn-rc-primary" onClick={() => handleResolveIncident(inc._id, 'resolved')}><FiCheck /> Resolve</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'reports' && (
        <div className="d-flex flex-column gap-3">
          {reports.length === 0 ? (
            <div className="rc-card p-4 rc-text-muted small">No user/ride reports submitted.</div>
          ) : reports.map((rep) => (
            <div key={rep._id} className="rc-card p-4 d-flex justify-content-between align-items-center">
              <div>
                <div className="fw-bold small">{rep.reason} · <span className="rc-badge-orange">{rep.status}</span></div>
                <div className="small rc-text-muted">{rep.details}</div>
              </div>
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-sm btn-rc-primary py-1 px-2" onClick={async () => { await api.put(`/admin/reports/${rep._id}`, { status: 'resolved' }); loadAll(); }}><FiCheck /></button>
                <button type="button" className="btn btn-sm btn-outline-secondary py-1 px-2" onClick={async () => { await api.put(`/admin/reports/${rep._id}`, { status: 'dismissed' }); loadAll(); }}><FiX /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
