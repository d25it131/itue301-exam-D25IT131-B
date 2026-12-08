const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const { appCache, DOCTORS_CACHE_KEY } = require('../utils/cache');

/**
 * GET /api/v1/doctors
 * Returns all doctors in the clinic using node-cache (TTL: 60s).
 */
const getDoctors = async (req, res, next) => {
  try {
    const cachedDoctors = appCache.get(DOCTORS_CACHE_KEY);
    if (cachedDoctors) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        count: cachedDoctors.length,
        doctors: cachedDoctors,
      });
    }

    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    appCache.set(DOCTORS_CACHE_KEY, doctors);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      count: doctors.length,
      doctors,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/v1/doctors/:id
 * Allows an authenticated doctor to update doctor details/availability.
 */
const updateDoctor = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid doctor ID: ${id}.`,
      });
    }

    const allowedUpdates = {};
    if (typeof req.body.isAvailable === 'boolean') {
      allowedUpdates.isAvailable = req.body.isAvailable;
    }
    if (req.body.consultationFee !== undefined) {
      allowedUpdates.consultationFee = req.body.consultationFee;
    }
    if (typeof req.body.specialization === 'string') {
      allowedUpdates.specialization = req.body.specialization;
    }
    if (typeof req.body.name === 'string') {
      allowedUpdates.name = req.body.name;
    }

    if (Object.keys(allowedUpdates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields provided for update.',
      });
    }

    const doctor = await Doctor.findByIdAndUpdate(id, allowedUpdates, {
      new: true,
      runValidators: true,
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    // Invalidate cached doctor list so subsequent reads reflect updated details
    appCache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: 'Doctor updated successfully.',
      doctor,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getDoctors,
  updateDoctor,
};
