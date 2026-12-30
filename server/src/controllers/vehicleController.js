import Vehicle from '../models/Vehicle.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

export const getMyVehicles = asyncHandler(async (req, res) => {
  const vehicles = await Vehicle.find({ owner: req.user._id, isActive: true }).sort({ createdAt: -1 });
  res.json({ success: true, vehicles });
});

export const createVehicle = asyncHandler(async (req, res) => {
  const { make, model, year, color, registrationNumber, vehicleType, fuelType, mileageKmPerLiter, totalSeats, hasAC, imageUrl } = req.body;
  if (!make || !model || !registrationNumber) {
    throw new AppError('Vehicle make, model, and registration number are required.', 400);
  }
  const uploadedUrl = req.file ? `/uploads/public/${req.file.filename}` : imageUrl || '';
  const vehicle = await Vehicle.create({
    owner: req.user._id,
    make,
    model,
    year: year ? Number(year) : 2022,
    color: color || 'White',
    registrationNumber: String(registrationNumber).toUpperCase().trim(),
    vehicleType: vehicleType || 'sedan',
    fuelType: fuelType || 'petrol',
    mileageKmPerLiter: mileageKmPerLiter ? Number(mileageKmPerLiter) : 16,
    totalSeats: totalSeats ? Number(totalSeats) : 4,
    hasAC: hasAC !== 'false' && hasAC !== false,
    imageUrl: uploadedUrl,
  });
  res.status(201).json({ success: true, message: 'Vehicle added.', vehicle });
});

export const updateVehicle = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findOne({ _id: req.params.id, owner: req.user._id });
  if (!vehicle) throw new AppError('Vehicle not found.', 404);
  const fields = ['make', 'model', 'year', 'color', 'registrationNumber', 'vehicleType', 'fuelType', 'mileageKmPerLiter', 'totalSeats', 'hasAC', 'imageUrl'];
  for (const f of fields) {
    if (req.body[f] !== undefined) vehicle[f] = req.body[f];
  }
  if (req.file) vehicle.imageUrl = `/uploads/public/${req.file.filename}`;
  await vehicle.save();
  res.json({ success: true, message: 'Vehicle updated.', vehicle });
});

export const deleteVehicle = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findOne({ _id: req.params.id, owner: req.user._id });
  if (!vehicle) throw new AppError('Vehicle not found.', 404);
  vehicle.isActive = false;
  await vehicle.save();
  res.json({ success: true, message: 'Vehicle removed.' });
});
