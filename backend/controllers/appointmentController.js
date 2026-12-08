const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const { Appointment } = require('../models/Appointment');
const SlotReservation = require('../models/SlotReservation');
const appointmentEvents = require('../events/appointmentEvents');

const ALLOWED_TRANSITIONS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

/**
 * Generates a unique appointment number formatted as MS + timestamp + 3 random digits.
 */
const generateAppointmentNo = () => {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `MS${Date.now()}${randomDigits}`;
};

/**
 * Resolves an appointment by either MongoDB ObjectId or appointmentNo (e.g. MS...).
 * Returns { error } if the identifier format is invalid.
 */
const findAppointmentByIdOrNo = async (identifier) => {
  if (/^MS\d+$/.test(identifier)) {
    const appointment = await Appointment.findOne({ appointmentNo: identifier });
    return { appointment };
  }
  if (!mongoose.Types.ObjectId.isValid(identifier)) {
    return { error: `Invalid appointment ID: ${identifier}.` };
  }
  const appointment = await Appointment.findById(identifier);
  return { appointment };
};

/**
 * POST /api/v1/appointments
 * Books a new appointment for the logged-in patient.
 * Uses SlotReservation for atomic concurrency-safe slot locking.
 */
const createAppointment = async (req, res, next) => {
  let reservation = null;

  try {
    const { doctorId, date, timeSlot, visitType } = req.validatedAppointment;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor does not exist.',
      });
    }

    if (!doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor is currently unavailable.',
      });
    }

    // Server-side fee calculation; ignore any client-supplied fee
    const fee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointmentNo = generateAppointmentNo();

    // Step 1: Atomically lock the slot before creating the appointment
    try {
      reservation = await SlotReservation.create({
        doctorId,
        date,
        timeSlot,
        appointmentNo,
      });
    } catch (lockError) {
      if (lockError.code === 11000) {
        return res.status(409).json({
          success: false,
          message: 'This time slot is already booked for the selected doctor and date.',
        });
      }
      throw lockError;
    }

    // Step 2: Create the appointment; clean up reservation if saving fails
    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    await appointment.populate('doctorId', 'name specialization');

    // Emit asynchronous booking event without blocking HTTP 201 response
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date.toISOString().slice(0, 10),
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      message: 'Appointment booked successfully.',
      appointment,
    });
  } catch (error) {
    // Prevent orphaned slot reservation if appointment creation fails
    if (reservation) {
      await SlotReservation.deleteOne({ _id: reservation._id }).catch((cleanupErr) => {
        console.error('SlotReservation cleanup failed:', cleanupErr.message);
      });
    }
    return next(error);
  }
};

/**
 * GET /api/v1/appointments/my
 * Returns all appointments for the logged-in patient sorted newest first.
 */
const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate('doctorId', 'name specialization')
      .sort({ date: -1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/v1/appointments/:id/cancel
 * Allows only the appointment owner to cancel a 'booked' appointment
 * and releases its reserved slot.
 */
const cancelAppointment = async (req, res, next) => {
  try {
    const { appointment, error } = await findAppointmentByIdOrNo(req.params.id);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: only the appointment owner can cancel this appointment.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel appointment with status '${appointment.status}'. Only 'booked' appointments can be cancelled.`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();

    // Release the slot reservation so the slot becomes available again
    await SlotReservation.deleteOne({
      doctorId: appointment.doctorId,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    });

    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully.',
      appointment,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/v1/appointments/:id/status
 * Allows an authenticated doctor to advance appointment status strictly in order:
 * booked -> checked-in -> in-consultation -> completed
 */
const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'Target status is required.',
      });
    }

    const { appointment, error } = await findAppointmentByIdOrNo(req.params.id);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const expectedNextStatus = ALLOWED_TRANSITIONS[appointment.status];
    if (!expectedNextStatus || status !== expectedNextStatus) {
      return res.status(400).json({
        success: false,
        message: expectedNextStatus
          ? `Invalid status transition from '${appointment.status}' to '${status}'. Next allowed status is '${expectedNextStatus}'.`
          : `Appointment with status '${appointment.status}' cannot be transitioned further.`,
      });
    }

    appointment.status = status;
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      message: `Appointment status updated to '${status}'.`,
      appointment,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createAppointment,
  getMyAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
