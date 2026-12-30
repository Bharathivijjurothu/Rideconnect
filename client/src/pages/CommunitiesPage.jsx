import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { FiHeart, FiLock, FiPlus, FiUsers } from 'react-icons/fi';
import PublicNavbar from '../components/layout/PublicNavbar';
import DashboardLayout from '../components/layout/DashboardLayout';
import Footer from '../components/layout/Footer';
import api from '../services/api';
import { addToast } from '../app/uiSlice';

function CommunitiesContent() {
  const { user } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const [communities, setCommunities] = useState([]);
  const [category, setCategory] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    name: '',
    description: '',
    category: 'it_employees',
    city: 'Hyderabad',
    primaryRoute: '',
    visibility: 'public',
    womenOnly: false,
  });

  const load = () => {
    const q = category ? `?category=${category}` : '';
    api.get(`/communities${q}`).then((r) => setCommunities(r.data.communities || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, [category]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/communities', form);
      dispatch(addToast({ type: 'success', title: 'Community Created!', message: 'Invite friends or colleagues to share rides together.' }));
      setShowCreate(false);
      setForm({ name: '', description: '', category: 'it_employees', city: 'Hyderabad', primaryRoute: '', visibility: 'public', womenOnly: false });
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Error', message: err.message }));
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div className="d-flex flex-wrap gap-2">
          {[
            ['', 'All'],
            ['it_employees', 'IT Parks'],
            ['college', 'Colleges'],
            ['apartment', 'Apartments'],
            ['neighborhood', 'Corridors'],
            ['women_circle', 'Women Circles'],
          ].map(([val, lbl]) => (
            <button
              key={val}
              type="button"
              onClick={() => setCategory(val)}
              className={`btn btn-sm rounded-pill px-3 fw-semibold ${category === val ? 'btn-rc-primary' : 'btn-rc-outline'}`}
            >
              {lbl}
            </button>
          ))}
        </div>

        {user && (
          <button type="button" className="btn-rc-primary" onClick={() => setShowCreate((v) => !v)}>
            <FiPlus size={16} /> Create Community
          </button>
        )}
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="rc-card p-4 mb-4">
          <h5 className="fw-bold mb-3">Launch a Trusted Community</h5>
          <div className="row g-3">
            <div className="col-md-6"><label className="rc-label">Name *</label><input required className="form-control rc-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Gachibowli Morning Cyclists & Carpool" /></div>
            <div className="col-md-3">
              <label className="rc-label">Category</label>
              <select className="form-select rc-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="it_employees">IT Employees</option>
                <option value="office_commuters">Office Commuters</option>
                <option value="college">College</option>
                <option value="apartment">Apartment</option>
                <option value="neighborhood">Neighbourhood</option>
                <option value="friends_family">Friends & Family</option>
                <option value="women_circle">Women Circle</option>
              </select>
            </div>
            <div className="col-md-3">
              <label className="rc-label">Visibility</label>
              <select className="form-select rc-input" value={form.visibility} onChange={(e) => setForm({ ...form, visibility: e.target.value })}>
                <option value="public">Public</option>
                <option value="private">Private (Invite / Approval)</option>
              </select>
            </div>
            <div className="col-md-6"><label className="rc-label">Primary Route</label><input className="form-control rc-input" placeholder="Miyapur ↔ Financial District" value={form.primaryRoute} onChange={(e) => setForm({ ...form, primaryRoute: e.target.value })} /></div>
            <div className="col-md-3"><label className="rc-label">City</label><input className="form-control rc-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
            <div className="col-md-3 d-flex align-items-end pb-2">
              <label className="small fw-semibold d-flex align-items-center gap-2 rc-cursor-pointer" style={{ color: '#19171c' }}>
                <input type="checkbox" className="form-check-input mt-0" checked={form.womenOnly} onChange={(e) => setForm({ ...form, womenOnly: e.target.checked })} />
                Women-Only Circle
              </label>
            </div>
            <div className="col-12"><label className="rc-label">Description *</label><textarea required className="form-control rc-input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div className="col-12"><button type="submit" className="btn-rc-primary">Create Community</button></div>
          </div>
        </form>
      )}

      <div className="row g-3">
        {communities.map((c) => (
          <div key={c._id} className="col-md-6 col-lg-4">
            <Link
              to={`/communities/${c.slug}`}
              className={`${c.womenOnly ? 'rc-women-card' : 'rc-card rc-card-hover'} p-4 d-flex flex-column justify-content-between text-decoration-none h-100`}
            >
              <div>
                <div className="d-flex flex-wrap gap-2 mb-3">
                  {c.womenOnly && <span className="rc-badge-women"><FiHeart size={11} /> Women Circle</span>}
                  {c.visibility === 'private' ? (
                    <span className="rc-badge-orange"><FiLock size={11} /> Private</span>
                  ) : (
                    <span className="rc-badge-mint">Public</span>
                  )}
                  {c.isMember && <span className="rc-badge-mint">Joined</span>}
                </div>
                <h5 className="fw-bold mb-2">{c.name}</h5>
                <p className="small rc-text-muted mb-3" style={{ lineHeight: 1.55 }}>{c.description}</p>
              </div>
              <div className="pt-3 border-top d-flex justify-content-between align-items-center small">
                <span className="rc-text-muted"><FiUsers size={13} className="me-1" />{c.memberCount} members</span>
                <span className="fw-semibold" style={{ color: c.womenOnly ? '#19171c' : '#19171c' }}>
                  {c.ridesCount} rides →
                </span>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CommunitiesPage() {
  const { user } = useSelector((s) => s.auth);
  if (user) {
    return (
      <DashboardLayout title="Trusted Communities" subtitle="Join college, IT park, apartment, and women-only carpool circles.">
        <CommunitiesContent />
      </DashboardLayout>
    );
  }
  return (
    <div className="d-flex flex-column min-vh-100">
      <PublicNavbar />
      <main className="container-xl py-5 flex-grow-1">
        <div className="mb-4">
          <div className="rc-section-eyebrow">Trusted Communities</div>
          <h1 className="rc-section-title mb-1">Travel with people you already trust</h1>
          <p className="rc-text-muted">Public city corridors and private invite-code groups for safer shared commuting.</p>
        </div>
        <CommunitiesContent />
      </main>
      <Footer />
    </div>
  );
}
