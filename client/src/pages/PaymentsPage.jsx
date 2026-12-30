import React, { useEffect, useState } from 'react';
import { FiCreditCard } from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import { EmptyState } from '../components/common/CommonUI';
import api from '../services/api';
import { formatDateShort, formatINR } from '../services/maps';

export default function PaymentsPage() {
  const [data, setData] = useState({ paid: [], received: [], totalPaid: 0, totalEarned: 0 });
  useEffect(() => {
    api.get('/payments/mine').then((r) => setData(r.data)).catch(() => {});
  }, []);

  return (
    <DashboardLayout title="Payments & Earnings" subtitle="Transparent Razorpay & cost-sharing history with zero hidden fees.">
      <div className="row g-3 mb-4">
        <div className="col-sm-6">
          <div className="rc-card p-4">
            <div className="small rc-text-muted mb-1">Total Shared Contributions Paid</div>
            <div className="fw-bold font-display fs-2">{formatINR(data.totalPaid)}</div>
          </div>
        </div>
        <div className="col-sm-6">
          <div className="rc-mint-deep p-4">
            <div className="small fw-semibold mb-1" style={{ color: '#19171c' }}>Total Fuel & Toll Shares Received</div>
            <div className="fw-bold font-display fs-2" style={{ color: '#19171c' }}>{formatINR(data.totalEarned)}</div>
          </div>
        </div>
      </div>

      {data.paid.length === 0 && data.received.length === 0 ? (
        <EmptyState icon={<FiCreditCard />} title="No payment transactions yet" description="Completed booking payments and driver fuel-share payouts will appear here." />
      ) : (
        <div className="row g-4">
          <div className="col-lg-6">
            <div className="rc-card p-4">
              <h6 className="fw-bold mb-3">Payments Sent ({data.paid.length})</h6>
              {data.paid.map((p) => (
                <div key={p._id} className="d-flex justify-content-between align-items-center py-2 border-bottom small">
                  <div>
                    <div className="fw-semibold">{p.ride?.origin?.name} → {p.ride?.destination?.name}</div>
                    <div className="text-muted">{formatDateShort(p.createdAt)} · {p.provider}</div>
                  </div>
                  <div className="text-end">
                    <div className="fw-bold">{formatINR(p.amount)}</div>
                    <span className="rc-badge-mint">{p.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="col-lg-6">
            <div className="rc-card p-4">
              <h6 className="fw-bold mb-3">Contributions Received ({data.received.length})</h6>
              {data.received.map((p) => (
                <div key={p._id} className="d-flex justify-content-between align-items-center py-2 border-bottom small">
                  <div>
                    <div className="fw-semibold">{p.payer?.fullName}</div>
                    <div className="text-muted">{p.ride?.origin?.name} → {p.ride?.destination?.name}</div>
                  </div>
                  <div className="text-end">
                    <div className="fw-bold" style={{ color: '#19171c' }}>+{formatINR(p.amount)}</div>
                    <span className="rc-badge-mint">{p.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
