import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';

import { fetchMe } from './app/authSlice';
import { fetchNotifications, pushNotification } from './app/notificationSlice';
import { getSocket } from './services/socket';
import { addToast } from './app/uiSlice';
import { ToastContainer } from './components/common/CommonUI';
import KineticBackground from './components/common/KineticBackground';
import RideConnectAssistant from './components/assistant/RideConnectAssistant';

import HomePage from './pages/HomePage';
import FindRidesPage from './pages/FindRidesPage';
import RideDetailsPage from './pages/RideDetailsPage';
import WomenOnlyPage from './pages/WomenOnlyPage';
import OfferRidePage from './pages/OfferRidePage';
import HowItWorksPage from './pages/HowItWorksPage';
import AboutPage from './pages/AboutPage';
import SafetyPage from './pages/SafetyPage';
import CommunitiesPage from './pages/CommunitiesPage';
import CommunityDetailPage from './pages/CommunityDetailPage';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import MyRidesPage from './pages/MyRidesPage';
import VehiclesPage from './pages/VehiclesPage';
import ChatPage from './pages/ChatPage';
import ProfilePage from './pages/ProfilePage';
import PublicProfilePage from './pages/PublicProfilePage';
import NotificationsPage from './pages/NotificationsPage';
import PaymentsPage from './pages/PaymentsPage';
import AdminPage from './pages/AdminPage';

function ProtectedRoute({ children }) {
  const { user, initialized } = useSelector((s) => s.auth);
  if (!initialized) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center" style={{ background: '#ffffff' }}>
        <div className="spinner-border" style={{ color: '#19171c' }} role="status" />
      </div>
    );
  }
  if (!user) return <Navigate to="/auth?mode=login" replace />;
  return children;
}

export default function App() {
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);

  useEffect(() => {
    dispatch(fetchMe());
  }, [dispatch]);

  useEffect(() => {
    if (!user) return;
    dispatch(fetchNotifications());
    const socket = getSocket();
    if (!socket) return;
    const onNotif = (notif) => {
      dispatch(pushNotification(notif));
      dispatch(addToast({ type: notif.type === 'sos_alert' ? 'warning' : 'success', title: notif.title, message: notif.message }));
    };
    socket.on('notification:new', onNotif);
    return () => {
      socket.off('notification:new', onNotif);
    };
  }, [user?._id, dispatch]);

  return (
    <BrowserRouter>
      <KineticBackground />
      <div className="kinetic-app-layer">
      <ToastContainer />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/find-rides" element={<FindRidesPage />} />
        <Route path="/rides/:id" element={<RideDetailsPage />} />
        <Route path="/women-only" element={<WomenOnlyPage />} />
        <Route path="/offer-ride" element={<OfferRidePage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/safety" element={<SafetyPage />} />
        <Route path="/communities" element={<CommunitiesPage />} />
        <Route path="/communities/:slug" element={<CommunityDetailPage />} />
        <Route path="/users/:userId" element={<PublicProfilePage />} />
        <Route path="/auth" element={<AuthPage />} />

        {/* Protected Logged-in Routes */}
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/my-rides" element={<ProtectedRoute><MyRidesPage /></ProtectedRoute>} />
        <Route path="/vehicles" element={<ProtectedRoute><VehiclesPage /></ProtectedRoute>} />
        <Route path="/chat" element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
        <Route path="/payments" element={<ProtectedRoute><PaymentsPage /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute><AdminPage /></ProtectedRoute>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <RideConnectAssistant />
      </div>
    </BrowserRouter>
  );
}
