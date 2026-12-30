import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { FiHeart, FiStar } from 'react-icons/fi';
import PublicNavbar from '../components/layout/PublicNavbar';
import Footer from '../components/layout/Footer';
import { Avatar, ReliabilityBadge, VerifiedDriverBadge } from '../components/common/CommonUI';
import api from '../services/api';

export default function PublicProfilePage() {
  const { userId } = useParams();
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get(`/users/${userId}/public`).then((r) => setData(r.data)).catch(() => {});
  }, [userId]);

  if (!data?.profile) {
    return <div className="min-vh-100"><PublicNavbar /><div className="container-xl py-5"><div className="rc-skeleton" style={{ height: 220 }} /></div></div>;
  }

  const p = data.profile;

  return (
    <div className="d-flex flex-column min-vh-100">
      <PublicNavbar />
      <main className="container-xl py-5 flex-grow-1" style={{ maxWidth: 920 }}>
        <div className="rc-card p-4 p-md-5 mb-4 d-flex flex-wrap align-items-center gap-4">
          <Avatar user={p} size={86} />
          <div>
            <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
              <h2 className="fw-bold mb-0">{p.fullName}</h2>
              {p.isVerifiedDriver && <VerifiedDriverBadge />}
              {p.isGenderVerified && p.gender === 'female' && <span className="rc-badge-women"><FiHeart size={11} /> Verified Woman</span>}
            </div>
            <ReliabilityBadge reliability={p.reliabilityScore} rating={p.stats?.averageRating} />
            <div className="small rc-text-muted mt-2">{p.occupation}{p.organization ? ` at ${p.organization}` : ''} · {p.city}</div>
            {p.bio && <p className="small mt-2 mb-0">{p.bio}</p>}
          </div>
        </div>

        <div className="row g-3 mb-4 text-center">
          {[
            ['Completed Rides', p.stats?.completedRides || 0],
            ['Distance Shared', `${p.stats?.distanceSharedKm || 0} km`],
            ['CO₂ Saved', `${p.stats?.co2SavedKg || 0} kg`],
            ['Reviews', p.stats?.totalReviews || 0],
          ].map(([lbl, val]) => (
            <div key={lbl} className="col-6 col-sm-3">
              <div className="rc-card p-3"><div className="fw-bold fs-4" style={{ color: '#19171c' }}>{val}</div><div className="small rc-text-muted">{lbl}</div></div>
            </div>
          ))}
        </div>

        <div className="rc-card p-4">
          <h5 className="fw-bold mb-3">Community Reviews ({data.reviews?.length || 0})</h5>
          {(data.reviews || []).length === 0 ? (
            <p className="rc-text-muted small mb-0">No reviews yet.</p>
          ) : (
            data.reviews.map((rev) => (
              <div key={rev._id} className="py-3 border-bottom">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="fw-semibold small">{rev.reviewer?.fullName}</span>
                  <span className="small fw-bold"><FiStar fill="#19171c" color="#19171c" size={13} /> {rev.rating}/5</span>
                </div>
                <p className="small rc-text-muted mb-0">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
