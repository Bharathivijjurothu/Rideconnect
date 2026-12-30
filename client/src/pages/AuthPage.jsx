import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { FiCheckCircle, FiLock, FiMail, FiPhone, FiUser } from 'react-icons/fi';
import { RideConnectLogo } from '../components/common/CommonUI';
import { clearAuthError, loginUser, registerUser } from '../app/authSlice';
import { addToast } from '../app/uiSlice';
import api from '../services/api';

const DEMO_ACCOUNTS = [
  { label: 'Verified Female Driver', email: 'ananya@rideconnect.in', badge: 'Women-Only + Host', color: '#19171c' },
  { label: 'Verified Male Driver', email: 'vikram@rideconnect.in', badge: 'NH-65 Host', color: '#19171c' },
  { label: 'EV Commute Driver', email: 'priya@rideconnect.in', badge: 'Daily EV', color: '#19171c' },
  { label: 'Passenger', email: 'rohan@rideconnect.in', badge: 'Rider', color: '#6e6e73' },
  { label: 'Admin Console', email: 'admin@rideconnect.in', badge: 'Admin', color: '#6e6e73' },
];

export default function AuthPage() {
  const [params, setParams] = useSearchParams();
  const mode = params.get('mode') || 'login';
  const tokenParam = params.get('token') || '';
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error, user } = useSelector((s) => s.auth);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    gender: 'prefer_not_to_say',
    city: 'Hyderabad',
    occupation: '',
    organization: '',
  });
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    dispatch(clearAuthError());
    setStatusMsg('');
  }, [mode, dispatch]);

  useEffect(() => {
    if (user && (mode === 'login' || mode === 'register')) {
      navigate('/dashboard');
    }
  }, [user, mode, navigate]);

  useEffect(() => {
    if (mode === 'verify' && tokenParam) {
      api.post('/auth/verify-email', { token: tokenParam })
        .then((r) => setStatusMsg(r.data.message || 'Email verified successfully!'))
        .catch((e) => setStatusMsg(e.message));
    }
  }, [mode, tokenParam]);

  const handleLogin = async (e) => {
    e.preventDefault();
    const res = await dispatch(loginUser(loginForm));
    if (loginUser.fulfilled.match(res)) {
      dispatch(addToast({ type: 'success', title: 'Welcome back!', message: `Signed in as ${res.payload.user.fullName}` }));
      navigate('/dashboard');
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    const res = await dispatch(registerUser(regForm));
    if (registerUser.fulfilled.match(res)) {
      dispatch(addToast({ type: 'success', title: 'Account created!', message: 'Welcome to Rideconnect.' }));
      navigate('/dashboard');
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/forgot-password', { email: forgotEmail });
      setStatusMsg(data.message + (data.devResetToken ? ` (Dev token: ${data.devResetToken})` : ''));
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/reset-password', { token: tokenParam, password: resetPassword });
      setStatusMsg(data.message);
      dispatch(addToast({ type: 'success', title: 'Password Reset', message: 'You can now sign in with your new password.' }));
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const quickFill = (email) => {
    setParams({ mode: 'login' });
    setLoginForm({ email, password: 'Password@123' });
  };

  return (
    <div className="min-vh-100 d-flex flex-column justify-content-center py-5 px-3" style={{ background: '#f2f1f3' }}>
      <div className="container" style={{ maxWidth: 980 }}>
        <div className="text-center mb-4">
          <Link to="/" className="d-inline-block text-decoration-none">
            <RideConnectLogo size={38} subtitle />
          </Link>
        </div>

        <div className="row g-4 align-items-stretch">
          <div className="col-lg-7">
            <div className="rc-card p-4 p-md-5 h-100">
              {mode === 'login' && (
                <>
                  <h3 className="fw-bold mb-1">Welcome back</h3>
                  <p className="rc-text-muted small mb-4">Sign in to find rides, manage trips, or chat with co-travellers.</p>

                  {error && <div className="alert alert-danger py-2 small rounded-3">{error}</div>}

                  <form onSubmit={handleLogin}>
                    <div className="mb-3">
                      <label className="rc-label">Email Address</label>
                      <div className="position-relative">
                        <FiMail size={15} className="position-absolute top-50 translate-middle-y text-muted" style={{ left: 12 }} />
                        <input
                          required
                          type="email"
                          className="form-control rc-input"
                          style={{ paddingLeft: 36 }}
                          placeholder="you@example.com"
                          value={loginForm.email}
                          onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="mb-2">
                      <label className="rc-label">Password</label>
                      <div className="position-relative">
                        <FiLock size={15} className="position-absolute top-50 translate-middle-y text-muted" style={{ left: 12 }} />
                        <input
                          required
                          type="password"
                          className="form-control rc-input"
                          style={{ paddingLeft: 36 }}
                          placeholder="Enter your password"
                          value={loginForm.password}
                          onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="text-end mb-3">
                      <button type="button" className="btn btn-link btn-sm p-0 small" onClick={() => setParams({ mode: 'forgot' })}>
                        Forgot password?
                      </button>
                    </div>
                    <button type="submit" className="btn-rc-primary w-100 py-2" disabled={loading}>
                      {loading ? 'Signing in...' : 'Log In'}
                    </button>
                  </form>

                  <div className="text-center mt-4 small rc-text-muted">
                    New to Rideconnect?{' '}
                    <button type="button" className="btn btn-link btn-sm p-0 fw-semibold" onClick={() => setParams({ mode: 'register' })}>
                      Create an account
                    </button>
                  </div>
                </>
              )}

              {mode === 'register' && (
                <>
                  <h3 className="fw-bold mb-1">Join Rideconnect</h3>
                  <p className="rc-text-muted small mb-4">One account lets you travel as both a passenger and a driver.</p>

                  {error && <div className="alert alert-danger py-2 small rounded-3">{error}</div>}

                  <form onSubmit={handleRegister} className="row g-3">
                    <div className="col-sm-6">
                      <label className="rc-label">Full Name *</label>
                      <div className="position-relative">
                        <FiUser size={14} className="position-absolute top-50 translate-middle-y text-muted" style={{ left: 12 }} />
                        <input required className="form-control rc-input" style={{ paddingLeft: 34 }} placeholder="Ananya Reddy" value={regForm.fullName} onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })} />
                      </div>
                    </div>
                    <div className="col-sm-6">
                      <label className="rc-label">Phone Number *</label>
                      <div className="position-relative">
                        <FiPhone size={14} className="position-absolute top-50 translate-middle-y text-muted" style={{ left: 12 }} />
                        <input required className="form-control rc-input" style={{ paddingLeft: 34 }} placeholder="+91 98480 12345" value={regForm.phone} onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })} />
                      </div>
                    </div>
                    <div className="col-sm-6">
                      <label className="rc-label">Email Address *</label>
                      <input required type="email" className="form-control rc-input" placeholder="you@company.com" value={regForm.email} onChange={(e) => setRegForm({ ...regForm, email: e.target.value })} />
                    </div>
                    <div className="col-sm-6">
                      <label className="rc-label">Password * (min 6 chars)</label>
                      <input required type="password" minLength={6} className="form-control rc-input" placeholder="Create strong password" value={regForm.password} onChange={(e) => setRegForm({ ...regForm, password: e.target.value })} />
                    </div>
                    <div className="col-sm-6">
                      <label className="rc-label">Gender (for eligibility features)</label>
                      <select className="form-select rc-input" value={regForm.gender} onChange={(e) => setRegForm({ ...regForm, gender: e.target.value })}>
                        <option value="prefer_not_to_say">Prefer not to say</option>
                        <option value="female">Female</option>
                        <option value="male">Male</option>
                        <option value="non_binary">Non-binary</option>
                      </select>
                    </div>
                    <div className="col-sm-6">
                      <label className="rc-label">Home City</label>
                      <input className="form-control rc-input" placeholder="Hyderabad" value={regForm.city} onChange={(e) => setRegForm({ ...regForm, city: e.target.value })} />
                    </div>
                    <div className="col-sm-6">
                      <label className="rc-label">Occupation (optional)</label>
                      <input className="form-control rc-input" placeholder="Software Engineer" value={regForm.occupation} onChange={(e) => setRegForm({ ...regForm, occupation: e.target.value })} />
                    </div>
                    <div className="col-sm-6">
                      <label className="rc-label">Organization / College (optional)</label>
                      <input className="form-control rc-input" placeholder="HITEC City / JNTU" value={regForm.organization} onChange={(e) => setRegForm({ ...regForm, organization: e.target.value })} />
                    </div>
                    <div className="col-12 mt-3">
                      <button type="submit" className="btn-rc-primary w-100 py-2" disabled={loading}>
                        {loading ? 'Creating Account...' : 'Create Account'}
                      </button>
                    </div>
                  </form>

                  <div className="text-center mt-3 small rc-text-muted">
                    Already have an account?{' '}
                    <button type="button" className="btn btn-link btn-sm p-0 fw-semibold" onClick={() => setParams({ mode: 'login' })}>
                      Log In
                    </button>
                  </div>
                </>
              )}

              {mode === 'forgot' && (
                <>
                  <h4 className="fw-bold mb-2">Forgot Password</h4>
                  <p className="rc-text-muted small mb-3">Enter your account email to receive a reset link.</p>
                  {statusMsg && <div className="alert alert-info py-2 small rounded-3">{statusMsg}</div>}
                  <form onSubmit={handleForgot}>
                    <input required type="email" className="form-control rc-input mb-3" placeholder="you@example.com" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} />
                    <button type="submit" className="btn-rc-primary w-100">Send Reset Link</button>
                  </form>
                  <button type="button" className="btn btn-link btn-sm mt-3 p-0" onClick={() => setParams({ mode: 'login' })}>← Back to Login</button>
                </>
              )}

              {mode === 'reset' && (
                <>
                  <h4 className="fw-bold mb-2">Reset Password</h4>
                  {statusMsg && <div className="alert alert-info py-2 small rounded-3">{statusMsg}</div>}
                  <form onSubmit={handleReset}>
                    <label className="rc-label">New Password</label>
                    <input required minLength={6} type="password" className="form-control rc-input mb-3" placeholder="New password" value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} />
                    <button type="submit" className="btn-rc-primary w-100">Update Password</button>
                  </form>
                  <button type="button" className="btn btn-link btn-sm mt-3 p-0" onClick={() => setParams({ mode: 'login' })}>← Go to Login</button>
                </>
              )}

              {mode === 'verify' && (
                <div className="text-center py-4">
                  <FiCheckCircle size={40} color="#19171c" className="mb-3" />
                  <h4 className="fw-bold mb-2">Email Verification</h4>
                  <p className="rc-text-muted mb-4">{statusMsg || 'Verifying your email...'}</p>
                  <Link to="/dashboard" className="btn-rc-primary">Continue to Dashboard</Link>
                </div>
              )}
            </div>
          </div>

          <div className="col-lg-5">
            <div className="rc-mint-surface p-4 h-100 d-flex flex-column justify-content-between">
              <div>
                <div className="rc-section-eyebrow">Quick Demo Access</div>
                <h5 className="fw-bold mb-2">Explore every Rideconnect role</h5>
                <p className="small rc-text-muted mb-3">
                  After running the seed script, click any card below to prefill credentials (password: <code>Password@123</code>).
                </p>
                <div className="d-flex flex-column gap-2">
                  {DEMO_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      className="btn text-start bg-white border rounded-3 p-3 d-flex justify-content-between align-items-center"
                      onClick={() => quickFill(acc.email)}
                    >
                      <div>
                        <div className="fw-semibold small" style={{ color: '#19171c' }}>{acc.label}</div>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>{acc.email}</div>
                      </div>
                      <span className="badge rounded-pill" style={{ background: '#F3F5F3', color: acc.color, fontSize: '0.7rem' }}>
                        {acc.badge}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-3 border-top small rc-text-muted">
                Private identity & driving documents are stored securely and never shared with other members.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
