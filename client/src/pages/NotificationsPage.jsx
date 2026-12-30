import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { FiBell, FiCheckCircle } from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import { EmptyState } from '../components/common/CommonUI';
import { fetchNotifications, markAllReadLocal } from '../app/notificationSlice';
import api from '../services/api';

export default function NotificationsPage() {
  const dispatch = useDispatch();
  const { items } = useSelector((s) => s.notifications);

  useEffect(() => { dispatch(fetchNotifications()); }, [dispatch]);

  const markAll = async () => {
    await api.post('/notifications/read-all');
    dispatch(markAllReadLocal());
  };

  return (
    <DashboardLayout
      title="Notifications"
      subtitle="Live ride requests, confirmations, verification updates, and community alerts."
      actions={items.length > 0 && <button type="button" className="btn-rc-outline" onClick={markAll}><FiCheckCircle size={15} /> Mark all read</button>}
    >
      {items.length === 0 ? (
        <EmptyState icon={<FiBell />} title="All caught up!" description="Notifications for bookings, trip updates, and safety alerts will show here in real time." />
      ) : (
        <div className="d-flex flex-column gap-2">
          {items.map((n) => (
            <Link
              key={n._id}
              to={n.link || '/dashboard'}
              className="rc-card p-3 px-4 text-decoration-none d-flex justify-content-between align-items-center"
              style={!n.isRead ? { borderLeft: '4px solid #19171c', background: '#f2f1f3' } : undefined}
            >
              <div>
                <div className="fw-semibold text-dark">{n.title}</div>
                <div className="small rc-text-muted">{n.message}</div>
              </div>
              <div className="small text-muted flex-shrink-0 ms-3">
                {new Date(n.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
              </div>
            </Link>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
