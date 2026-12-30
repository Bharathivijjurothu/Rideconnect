import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { FiCheck, FiHeart, FiLock, FiMessageCircle, FiX } from 'react-icons/fi';
import PublicNavbar from '../components/layout/PublicNavbar';
import Footer from '../components/layout/Footer';
import RideCard from '../components/rides/RideCard';
import { Avatar } from '../components/common/CommonUI';
import api from '../services/api';
import { addToast } from '../app/uiSlice';

export default function CommunityDetailPage() {
  const { slug } = useParams();
  const { user } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const [community, setCommunity] = useState(null);
  const [rides, setRides] = useState([]);
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const { data } = await api.get(`/communities/${slug}`);
      setCommunity(data.community);
      setRides(data.rides || []);
    } catch {
      setCommunity(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [slug]);

  const handleJoin = async () => {
    try {
      const { data } = await api.post(`/communities/${community._id}/join`, { inviteCode });
      dispatch(addToast({ type: community.womenOnly ? 'women' : 'success', title: 'Community', message: data.message }));
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Cannot Join', message: err.message }));
    }
  };

  const handleLeave = async () => {
    try {
      await api.post(`/communities/${community._id}/leave`);
      dispatch(addToast({ type: 'success', title: 'Left community', message: 'You are no longer a member.' }));
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Error', message: err.message }));
    }
  };

  const handleRequest = async (userId, action) => {
    try {
      await api.post(`/communities/${community._id}/requests`, { userId, action });
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Error', message: err.message }));
    }
  };

  if (loading) {
    return <div className="min-vh-100"><PublicNavbar /><div className="container-xl py-5"><div className="rc-skeleton" style={{ height: 240 }} /></div></div>;
  }
  if (!community) {
    return <div className="min-vh-100"><PublicNavbar /><div className="container-xl py-5 text-center"><h4>Community not found</h4><Link to="/communities" className="btn-rc-primary mt-2">All Communities</Link></div></div>;
  }

  const isWomen = community.womenOnly;

  return (
    <div className={`d-flex flex-column min-vh-100 ${isWomen ? 'rc-women-theme' : ''}`}>
      <PublicNavbar womenTheme={isWomen} />
      <main className="container-xl py-5 flex-grow-1">
        <div className={`${isWomen ? 'rc-women-card' : 'rc-card'} p-4 p-md-5 mb-4`}>
          <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
            <div style={{ maxWidth: 680 }}>
              <div className="d-flex flex-wrap gap-2 mb-3">
                {isWomen && <span className="rc-badge-women"><FiHeart size={12} /> Women-Only Circle</span>}
                {community.visibility === 'private' ? <span className="rc-badge-orange"><FiLock size={11} /> Private Group</span> : <span className="rc-badge-mint">Public Group</span>}
                <span className="rc-badge-neutral">{community.city}</span>
              </div>
              <h1 className="fw-bold mb-2">{community.name}</h1>
              <p className="rc-text-muted mb-2">{community.description}</p>
              {community.primaryRoute && <div className="small fw-semibold">Primary Corridor: {community.primaryRoute}</div>}
              {community.inviteCode && (
                <div className="mt-3 d-inline-block px-3 py-2 rounded-3 small fw-semibold" style={{ background: '#f2f1f3' }}>
                  Admin Invite Code: <code>{community.inviteCode}</code>
                </div>
              )}
            </div>

            <div className="d-flex flex-column gap-2" style={{ minWidth: 220 }}>
              {community.isMember ? (
                <>
                  <Link to={`/chat?channelType=community&channelId=${community._id}`} className={`${isWomen ? 'btn-rc-rose' : 'btn-rc-primary'} w-100`}>
                    <FiMessageCircle size={15} /> Community Chat
                  </Link>
                  <button type="button" className="btn-rc-outline w-100" onClick={handleLeave}>Leave Group</button>
                </>
              ) : user ? (
                <>
                  {community.visibility === 'private' && (
                    <input className="form-control rc-input" placeholder="Invite code (optional)" value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} />
                  )}
                  <button type="button" className={`${isWomen ? 'btn-rc-rose' : 'btn-rc-primary'} w-100`} onClick={handleJoin} disabled={community.isPending}>
                    {community.isPending ? 'Request Pending...' : community.visibility === 'private' ? 'Join / Request Access' : 'Join Community'}
                  </button>
                </>
              ) : (
                <Link to="/auth?mode=login" className={`${isWomen ? 'btn-rc-rose' : 'btn-rc-primary'} w-100`}>Sign In to Join</Link>
              )}
            </div>
          </div>
        </div>

        {/* Admin pending requests */}
        {community.isAdmin && (community.pendingRequests || []).length > 0 && (
          <div className="rc-card p-4 mb-4">
            <h5 className="fw-bold mb-3">Pending Membership Requests ({community.pendingRequests.length})</h5>
            <div className="d-flex flex-column gap-2">
              {community.pendingRequests.map((req) => (
                <div key={req.user._id} className="d-flex justify-content-between align-items-center p-2 px-3 border rounded-3">
                  <div className="d-flex align-items-center gap-2">
                    <Avatar user={req.user} size={34} />
                    <span className="fw-semibold small">{req.user.fullName}</span>
                  </div>
                  <div className="d-flex gap-1">
                    <button type="button" className="btn btn-sm btn-rc-primary py-1 px-2" onClick={() => handleRequest(req.user._id, 'approve')}><FiCheck /> Approve</button>
                    <button type="button" className="btn btn-sm btn-outline-danger py-1 px-2" onClick={() => handleRequest(req.user._id, 'reject')}><FiX /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {!community.canViewPrivate ? (
          <div className="rc-card p-5 text-center">
            <FiLock size={34} className="mb-3" color="#19171c" />
            <h5 className="fw-bold mb-2">Private Community Content</h5>
            <p className="rc-text-muted small mb-0">Enter an invite code or request membership to view private community rides and members.</p>
          </div>
        ) : (
          <div className="row g-4">
            <div className="col-lg-8">
              <h4 className="fw-bold mb-3">Community Rides ({rides.length})</h4>
              {rides.length === 0 ? (
                <div className="rc-card p-4 rc-text-muted small">No active community rides yet. Be the first to publish one!</div>
              ) : (
                rides.map((r) => <RideCard key={r._id} ride={r} />)
              )}
            </div>
            <div className="col-lg-4">
              <div className={`${isWomen ? 'rc-women-card' : 'rc-card'} p-4 mb-3`}>
                <h6 className="fw-bold mb-3">Members ({community.memberCount})</h6>
                <div className="d-flex flex-column gap-2">
                  {(community.members || []).map((m) => (
                    <Link key={m.user._id} to={`/users/${m.user._id}`} className="d-flex align-items-center justify-content-between text-decoration-none p-2 rounded-3 hover-bg">
                      <div className="d-flex align-items-center gap-2">
                        <Avatar user={m.user} size={34} women={isWomen} />
                        <div>
                          <div className="fw-semibold small text-dark">{m.user.fullName}</div>
                          <div className="rc-text-muted" style={{ fontSize: '0.73rem' }}>{m.user.city}</div>
                        </div>
                      </div>
                      {m.role === 'admin' && <span className="rc-badge-mint">Admin</span>}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
