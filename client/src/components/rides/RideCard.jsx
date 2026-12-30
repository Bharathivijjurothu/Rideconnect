import React from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiClock, FiUsers, FiWind, FiBriefcase, FiRepeat, FiZap, FiCompass } from 'react-icons/fi';
import { Avatar, ReliabilityBadge, VerifiedDriverBadge, WomenOnlyBadge } from '../common/CommonUI';
import { formatDateShort, formatINR } from '../../services/maps';

export default function RideCard({ ride, alternative = false }) {
  const isWomen = Boolean(ride.womenOnly);
  const match = ride.match;
  const pickupName = match?.pickupStop?.name || ride.origin?.name;
  const dropoffName = match?.dropoffStop?.name || ride.destination?.name;
  const depTime = match?.pickupStop?.estimatedTime || ride.departureTime;
  const arrTime = match?.dropoffStop?.estimatedTime || ride.estimatedArrivalTime;
  const price = match?.fareBreakdown?.perSeatFare ?? ride.baseFarePerSeat;
  const seatsLeft = match?.availableSeatsOnSegment ?? ride.availableSeats;
  const segDist = match?.fareBreakdown?.segmentDistanceKm ?? ride.totalDistanceKm;
  const querySeg = match ? `?startIdx=${match.pickupStopIndex}&endIdx=${match.dropoffStopIndex}` : '';

  return (
    <Link
      to={`/rides/${ride._id}${querySeg}`}
      className={`d-block text-decoration-none mb-3 p-4 ${isWomen ? 'rc-women-card' : 'rc-card rc-card-hover'}`}
      style={{ color: '#19171c' }}
    >
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div className="d-flex flex-wrap align-items-center gap-2">
          {isWomen && <WomenOnlyBadge compact />}
          <span className="rc-badge-neutral">
            {ride.category === 'daily' ? <><FiRepeat size={11} /> Daily Commute</> : <><FiCompass size={11} /> Intercity</>}
          </span>
          {ride.preferences?.instantBook && <span className="rc-badge-orange"><FiZap size={11} /> Instant</span>}
          {ride.community && <span className="rc-badge-mint">{ride.community.name}</span>}
        </div>

        {match?.matchPercentage && (
          <span
            className="fw-semibold px-3 py-1 rounded-pill"
            style={{
              fontSize: 12,
              background: alternative ? '#f5ff63' : '#cab3f8',
              color: '#17082c',
            }}
          >
            {match.matchPercentage}% Match
          </span>
        )}
      </div>

      <div className="row align-items-center g-3">
        <div className="col-lg-6">
          <div className="d-flex align-items-center gap-3">
            <div className="flex-shrink-0" style={{ minWidth: 64 }}>
              <div className="font-display fw-bold" style={{ fontSize: 24, letterSpacing: '-0.02em', lineHeight: 1.05, color: '#19171c' }}>{depTime}</div>
              <div style={{ fontSize: 12, color: '#6e6e73', marginTop: 4 }}>{formatDateShort(ride.departureDate)}</div>
            </div>
            <div className="flex-grow-1 min-w-0">
              <div className="d-flex align-items-center gap-2 mb-1">
                <span className="fw-semibold text-truncate" style={{ color: '#19171c' }}>{pickupName}</span>
                <FiArrowRight size={14} className="flex-shrink-0" color="#7a40ed" />
                <span className="fw-semibold text-truncate" style={{ color: '#19171c' }}>{dropoffName}</span>
              </div>
              <div className="d-flex align-items-center gap-2 flex-wrap" style={{ fontSize: 13, color: '#6e6e73' }}>
                <span><FiClock size={12} className="me-1" />ETA {arrTime}</span>
                <span>· {segDist} km segment</span>
                {ride.stops?.length > 2 && <span>· {ride.stops.length - 2} stop{ride.stops.length - 2 > 1 ? 's' : ''}</span>}
              </div>
            </div>
          </div>

          {match?.alternativeReasons?.length > 0 && (
            <div className="mt-2 px-3 py-1 rounded-pill d-inline-block" style={{ background: '#e6f4ff', color: '#19171c', fontSize: 12 }}>
              {match.alternativeReasons[0]}
            </div>
          )}
        </div>

        <div className="col-lg-4 col-sm-7">
          <div className="d-flex align-items-center gap-2">
            <Avatar user={ride.driver} size={42} />
            <div className="min-w-0">
              <div className="d-flex align-items-center gap-1 flex-wrap">
                <span className="fw-semibold text-truncate" style={{ fontSize: 14, color: '#19171c' }}>{ride.driver?.fullName}</span>
                {ride.driver?.isVerifiedDriver && <VerifiedDriverBadge compact />}
              </div>
              <ReliabilityBadge reliability={ride.driver?.reliabilityScore} rating={ride.driver?.stats?.averageRating} />
              <div className="text-truncate mt-1" style={{ fontSize: 12, color: '#6e6e73' }}>
                {ride.vehicleSnapshot?.make} {ride.vehicleSnapshot?.model} · {ride.vehicleSnapshot?.vehicleType?.toUpperCase()}
                {ride.vehicleSnapshot?.hasAC && <> · <FiWind size={11} /> AC</>}
                {' '}· <FiBriefcase size={11} /> {ride.preferences?.luggage || 'medium'}
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-2 col-sm-5 text-sm-end">
          <div className="font-display fw-bold" style={{ fontSize: 26, letterSpacing: '-0.03em', color: '#17082c', lineHeight: 1.05 }}>
            {formatINR(price)}
          </div>
          <div style={{ fontSize: 12, color: '#6e6e73' }}>per seat</div>
          <div className="mt-2 d-inline-flex align-items-center gap-1 fw-medium" style={{ fontSize: 12, color: '#19171c' }}>
            <FiUsers size={12} color="#7a40ed" /> {seatsLeft} left
          </div>
        </div>
      </div>
    </Link>
  );
}
