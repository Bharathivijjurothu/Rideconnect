import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { FiPlus, FiTrash2, FiTruck } from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import { EmptyState } from '../components/common/CommonUI';
import api from '../services/api';
import { addToast } from '../app/uiSlice';

export default function VehiclesPage() {
  const dispatch = useDispatch();
  const [vehicles, setVehicles] = useState([]);
  const [form, setForm] = useState({
    make: '',
    model: '',
    year: 2023,
    color: 'White',
    registrationNumber: '',
    vehicleType: 'sedan',
    fuelType: 'petrol',
    mileageKmPerLiter: 16,
    totalSeats: 4,
    hasAC: true,
  });

  const load = () => api.get('/vehicles').then((r) => setVehicles(r.data.vehicles || [])).catch(() => {});
  useEffect(() => { load(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await api.post('/vehicles', form);
      dispatch(addToast({ type: 'success', title: 'Vehicle Saved', message: 'Ready to select when offering rides.' }));
      setForm({ make: '', model: '', year: 2023, color: 'White', registrationNumber: '', vehicleType: 'sedan', fuelType: 'petrol', mileageKmPerLiter: 16, totalSeats: 4, hasAC: true });
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Error', message: err.message }));
    }
  };

  const handleDelete = async (id) => {
    await api.delete(`/vehicles/${id}`);
    load();
  };

  return (
    <DashboardLayout title="My Vehicles" subtitle="Manage your cars for faster ride publishing and accurate fuel-cost splits.">
      <div className="row g-4">
        <div className="col-lg-5">
          <form onSubmit={handleAdd} className="rc-card p-4">
            <h5 className="fw-bold mb-3 d-flex align-items-center gap-2"><FiPlus color="#19171c" /> Add Vehicle</h5>
            <div className="row g-2">
              <div className="col-6"><label className="rc-label">Make *</label><input required className="form-control rc-input" placeholder="Hyundai" value={form.make} onChange={(e) => setForm({ ...form, make: e.target.value })} /></div>
              <div className="col-6"><label className="rc-label">Model *</label><input required className="form-control rc-input" placeholder="Creta SX" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} /></div>
              <div className="col-6"><label className="rc-label">Reg. Number *</label><input required className="form-control rc-input" placeholder="TS09AB1234" value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} /></div>
              <div className="col-6"><label className="rc-label">Color</label><input className="form-control rc-input" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} /></div>
              <div className="col-6"><label className="rc-label">Type</label><select className="form-select rc-input" value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}><option value="hatchback">Hatchback</option><option value="sedan">Sedan</option><option value="compact_suv">Compact SUV</option><option value="suv">SUV</option><option value="mpv">MPV</option><option value="ev">EV</option></select></div>
              <div className="col-6"><label className="rc-label">Fuel</label><select className="form-select rc-input" value={form.fuelType} onChange={(e) => setForm({ ...form, fuelType: e.target.value })}><option value="petrol">Petrol</option><option value="diesel">Diesel</option><option value="ev">EV</option><option value="hybrid">Hybrid</option><option value="cng">CNG</option></select></div>
              <div className="col-6"><label className="rc-label">Mileage (km/L)</label><input type="number" className="form-control rc-input" value={form.mileageKmPerLiter} onChange={(e) => setForm({ ...form, mileageKmPerLiter: Number(e.target.value) })} /></div>
              <div className="col-6"><label className="rc-label">Passenger Seats</label><input type="number" min={1} max={7} className="form-control rc-input" value={form.totalSeats} onChange={(e) => setForm({ ...form, totalSeats: Number(e.target.value) })} /></div>
              <div className="col-12 mt-2">
                <label className="small d-flex align-items-center gap-2">
                  <input type="checkbox" className="form-check-input mt-0" checked={form.hasAC} onChange={(e) => setForm({ ...form, hasAC: e.target.checked })} /> Air Conditioned (AC)
                </label>
              </div>
              <div className="col-12 mt-3"><button type="submit" className="btn-rc-primary w-100">Save Vehicle</button></div>
            </div>
          </form>
        </div>

        <div className="col-lg-7">
          {vehicles.length === 0 ? (
            <EmptyState icon={<FiTruck />} title="No vehicles saved yet" description="Add your vehicle to compute accurate mileage-based cost sharing." />
          ) : (
            <div className="d-flex flex-column gap-3">
              {vehicles.map((v) => (
                <div key={v._id} className="rc-card p-4 d-flex justify-content-between align-items-center">
                  <div>
                    <div className="d-flex align-items-center gap-2 mb-1">
                      <h5 className="fw-bold mb-0">{v.make} {v.model}</h5>
                      <span className="rc-badge-mint text-uppercase">{v.vehicleType}</span>
                    </div>
                    <div className="small rc-text-muted">
                      {v.registrationNumber} · {v.color} · {v.fuelType.toUpperCase()} · {v.mileageKmPerLiter} km/L · {v.hasAC ? 'AC' : 'Non-AC'}
                    </div>
                  </div>
                  <button type="button" className="btn btn-sm btn-outline-danger rounded-2" onClick={() => handleDelete(v._id)}>
                    <FiTrash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
