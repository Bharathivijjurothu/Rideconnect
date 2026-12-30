import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  FiBell, FiCompass, FiCreditCard, FiHome, FiLogOut, FiMessageCircle,
  FiPlusCircle, FiSearch, FiSettings, FiShield, FiTruck, FiUser, FiUsers,
} from 'react-icons/fi';
import { Avatar, RideConnectLogo } from '../common/CommonUI';
import { logout } from '../../app/authSlice';

export default function DashboardLayout({ children, title, subtitle, actions }) {
  const { user } = useSelector((s) => s.auth);
  const { unreadCount } = useSelector((s) => s.notifications);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    dispatch(logout());
    navigate('/');
  };

  const navItems = [
    { to: '/dashboard', icon: <FiHome size={16} />, label: 'Dashboard' },
    { to: '/find-rides', icon: <FiSearch size={16} />, label: 'Find Rides' },
    { to: '/offer-ride', icon: <FiPlusCircle size={16} />, label: 'Offer a Ride' },
    { to: '/my-rides', icon: <FiCompass size={16} />, label: 'My Rides' },
    { to: '/women-only', icon: <FiShield size={16} />, label: 'Women Only' },
    { to: '/communities', icon: <FiUsers size={16} />, label: 'Communities' },
    { to: '/chat', icon: <FiMessageCircle size={16} />, label: 'Messages' },
    { to: '/vehicles', icon: <FiTruck size={16} />, label: 'Vehicles' },
    { to: '/payments', icon: <FiCreditCard size={16} />, label: 'Payments' },
    { to: '/notifications', icon: <FiBell size={16} />, label: 'Notifications', badge: unreadCount },
    { to: '/safety', icon: <FiShield size={16} />, label: 'Safety & SOS' },
    { to: '/profile', icon: <FiUser size={16} />, label: 'Profile' },
  ];

  if (user?.role === 'admin') {
    navItems.push({ to: '/admin', icon: <FiSettings size={16} />, label: 'Admin Console' });
  }

  return (
    <div className="rc-dash-shell">
      <aside className="rc-sidebar">
        <Link to="/" className="mb-4 px-2 text-decoration-none">
          <RideConnectLogo size={28} />
        </Link>

        <div className="flex-grow-1">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `rc-sidebar-link ${isActive ? 'active' : ''}`}>
              {item.icon}
              <span className="flex-grow-1">{item.label}</span>
              {item.badge > 0 && (
                <span className="rounded-pill px-2" style={{ background: '#7a40ed', color: '#ffffff', fontSize: 10 }}>
                  {item.badge}
                </span>
              )}
            </NavLink>
          ))}
        </div>

        <div className="pt-3 mt-3" style={{ borderTop: '1px solid #e5e4e7' }}>
          <div className="d-flex align-items-center gap-2 px-2 mb-3">
            <Avatar user={user} size={36} />
            <div className="min-w-0">
              <div className="fw-semibold text-truncate" style={{ fontSize: 13, color: '#19171c' }}>{user?.fullName}</div>
              <div className="text-truncate" style={{ fontSize: 11, color: '#6e6e73' }}>
                {user?.isVerifiedDriver ? 'Verified Driver' : user?.role}
              </div>
            </div>
          </div>
          <button type="button" onClick={handleLogout} className="btn-rc-outline w-100 py-2">
            <FiLogOut size={14} /> Log Out
          </button>
        </div>
      </aside>

      <main className="rc-dash-main">
        <div className="d-lg-none d-flex justify-content-between align-items-center mb-3 pb-3" style={{ borderBottom: '1px solid #e5e4e7' }}>
          <Link to="/"><RideConnectLogo size={26} /></Link>
          <div className="d-flex align-items-center gap-2">
            <Link to="/notifications" className="btn btn-sm position-relative rounded-circle p-2 bg-white">
              <FiBell size={15} color="#19171c" />
            </Link>
            <Link to="/profile"><Avatar user={user} size={30} /></Link>
          </div>
        </div>

        {(title || actions) && (
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-3 mb-4">
            <div>
              {title && <h1 className="jitter-heading mb-1" style={{ fontSize: 36 }}>{title}</h1>}
              {subtitle && <p className="rc-text-muted mb-0" style={{ fontSize: 15 }}>{subtitle}</p>}
            </div>
            {actions && <div className="d-flex flex-wrap gap-2">{actions}</div>}
          </div>
        )}

        {children}
      </main>

      <nav className="rc-mobile-bottom-nav d-lg-none">
        <NavLink to="/dashboard" className={({ isActive }) => `rc-mobile-bottom-link ${isActive ? 'active' : ''}`}><FiHome size={18} /><span>Home</span></NavLink>
        <NavLink to="/find-rides" className={({ isActive }) => `rc-mobile-bottom-link ${isActive ? 'active' : ''}`}><FiSearch size={18} /><span>Find</span></NavLink>
        <NavLink to="/offer-ride" className={({ isActive }) => `rc-mobile-bottom-link ${isActive ? 'active' : ''}`}><FiPlusCircle size={18} /><span>Offer</span></NavLink>
        <NavLink to="/my-rides" className={({ isActive }) => `rc-mobile-bottom-link ${isActive ? 'active' : ''}`}><FiCompass size={18} /><span>Rides</span></NavLink>
        <NavLink to="/chat" className={({ isActive }) => `rc-mobile-bottom-link ${isActive ? 'active' : ''}`}><FiMessageCircle size={18} /><span>Chat</span></NavLink>
      </nav>
    </div>
  );
}
