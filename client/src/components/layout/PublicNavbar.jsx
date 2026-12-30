import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { FiBell, FiLogOut, FiMenu, FiX } from 'react-icons/fi';
import { Avatar, RideConnectLogo } from '../common/CommonUI';
import { logout } from '../../app/authSlice';

export default function PublicNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useSelector((s) => s.auth);
  const { unreadCount } = useSelector((s) => s.notifications);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    dispatch(logout());
    navigate('/');
  };

  const links = [
    { to: '/find-rides', label: 'Find Rides' },
    { to: '/offer-ride', label: 'Offer a Ride' },
    { to: '/women-only', label: 'Women Only' },
    { to: '/communities', label: 'Communities' },
    { to: '/safety', label: 'Safety' },
    { to: '/how-it-works', label: 'How It Works' },
  ];

  return (
    <header className="rc-navbar">
      <div className="jitter-container w-100 d-flex align-items-center justify-content-between gap-3">
        <Link to="/" className="text-decoration-none flex-shrink-0">
          <RideConnectLogo size={30} />
        </Link>

        {/* Grouped 20px rounded link pill */}
        <nav className="d-none d-xl-flex jitter-nav-group">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) => `rc-nav-link ${isActive ? 'active' : ''}`}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        {/* Right actions — Dark Ink pill button in nav (NOT violet) */}
        <div className="d-none d-xl-flex align-items-center gap-2 flex-shrink-0">
          {user ? (
            <>
              <Link
                to="/notifications"
                className="btn btn-sm position-relative rounded-circle p-2"
                style={{ background: '#f2f1f3', border: 'none' }}
                aria-label="Notifications"
              >
                <FiBell size={16} color="#19171c" />
                {unreadCount > 0 && (
                  <span
                    className="position-absolute top-0 end-0 rounded-pill px-1"
                    style={{ background: '#7a40ed', color: '#ffffff', fontSize: 10 }}
                  >
                    {unreadCount}
                  </span>
                )}
              </Link>
              <Link
                to="/dashboard"
                className="d-flex align-items-center gap-2 px-3 py-1 rounded-pill text-decoration-none"
                style={{ background: '#f2f1f3' }}
              >
                <Avatar user={user} size={26} />
                <span style={{ fontSize: 13, fontWeight: 600, color: '#19171c' }}>{user.fullName.split(' ')[0]}</span>
              </Link>
              <button type="button" onClick={handleLogout} className="btn-rc-outline py-2 px-3" title="Logout">
                <FiLogOut size={14} />
              </button>
            </>
          ) : (
            <>
              <Link to="/auth?mode=login" className="rc-nav-link fw-medium">Log in</Link>
              <Link to="/auth?mode=register" className="btn-rc-primary">Try for free</Link>
            </>
          )}
        </div>

        {/* Circular Dark Hamburger Toggle */}
        <button
          type="button"
          className="d-xl-none jitter-circle-toggle"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? <FiX size={20} /> : <FiMenu size={20} />}
        </button>
      </div>

      {/* Full-viewport white overlay menu */}
      {menuOpen && (
        <div
          className="d-xl-none position-fixed inset-0 top-0 start-0 w-100 h-100 bg-white d-flex flex-column justify-content-between"
          style={{ padding: 40, zIndex: 1090 }}
        >
          <div className="d-flex justify-content-between align-items-center">
            <RideConnectLogo size={32} />
            <button type="button" className="jitter-circle-toggle" onClick={() => setMenuOpen(false)}>
              <FiX size={20} />
            </button>
          </div>
          <div className="d-flex flex-column gap-3 my-auto">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                onClick={() => setMenuOpen(false)}
                className="font-display fw-semibold text-decoration-none"
                style={{ fontSize: 30, color: '#19171c', letterSpacing: '-0.02em' }}
              >
                {l.label}
              </NavLink>
            ))}
          </div>
          <div className="d-flex gap-2">
            {user ? (
              <Link to="/dashboard" className="btn-rc-primary flex-fill py-3" onClick={() => setMenuOpen(false)}>Dashboard</Link>
            ) : (
              <>
                <Link to="/auth?mode=login" className="btn-rc-outline flex-fill py-3" onClick={() => setMenuOpen(false)}>Log in</Link>
                <Link to="/auth?mode=register" className="btn-rc-primary flex-fill py-3" onClick={() => setMenuOpen(false)}>Try for free</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
