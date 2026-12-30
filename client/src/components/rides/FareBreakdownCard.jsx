import React from 'react';
import { FiInfo, FiTrendingDown } from 'react-icons/fi';
import { formatINR } from '../../services/maps';

export default function FareBreakdownCard({ breakdown }) {
  if (!breakdown) return null;

  return (
    <div className="p-4" style={{ background: '#e6f4ff', borderRadius: 26, border: '1px solid #a9dbff' }}>
      <div className="d-flex justify-content-between align-items-center mb-2">
        <span className="fw-bold small" style={{ color: '#17082c' }}>Transparent Cost Breakdown</span>
        <span style={{ fontSize: 12, color: '#6e6e73' }}>
          {breakdown.segmentDistanceKm} / {breakdown.totalTripDistanceKm} km
        </span>
      </div>

      <div className="d-flex flex-column gap-1 mb-2" style={{ fontSize: 13 }}>
        <div className="d-flex justify-content-between"><span style={{ color: '#6e6e73' }}>Est. fuel share ({Math.round((breakdown.segmentRatio || 1) * 100)}%)</span><span className="fw-semibold" style={{ color: '#19171c' }}>{formatINR(breakdown.fuelShare)}</span></div>
        <div className="d-flex justify-content-between"><span style={{ color: '#6e6e73' }}>Est. toll share</span><span className="fw-semibold" style={{ color: '#19171c' }}>{formatINR(breakdown.tollShare)}</span></div>
        <div className="d-flex justify-content-between"><span style={{ color: '#6e6e73' }}>Platform fee</span><span className="fw-bold" style={{ color: '#7a40ed' }}>₹0</span></div>
        <hr className="my-2" style={{ borderColor: '#a9dbff' }} />
        <div className="d-flex justify-content-between align-items-center">
          <span className="fw-bold" style={{ color: '#19171c' }}>Total ({breakdown.seatsBooked || 1} seat{(breakdown.seatsBooked || 1) > 1 ? 's' : ''})</span>
          <span className="font-display fw-bold" style={{ fontSize: 24, color: '#17082c' }}>{formatINR(breakdown.totalContribution ?? breakdown.perSeatFare)}</span>
        </div>
      </div>

      {breakdown.estimatedSavings > 0 && (
        <div className="d-flex align-items-center gap-2 px-3 py-2 mb-2 rounded-pill fw-semibold" style={{ background: '#f5ff63', fontSize: 12, color: '#19171c' }}>
          <FiTrendingDown size={13} /> Save {formatINR(breakdown.estimatedSavings)} vs solo cab (~{formatINR(breakdown.estimatedCabCost)})
        </div>
      )}

      <div className="d-flex align-items-start gap-2" style={{ fontSize: 11, color: '#6e6e73' }}>
        <FiInfo size={12} className="flex-shrink-0 mt-1" />
        <span>{breakdown.disclaimer || 'Estimated expenses are indicative for fair cost-sharing.'}</span>
      </div>
    </div>
  );
}
