const mongoose = require('mongoose');

/**
 * Atomic slot lock collection to prevent concurrent double-booking.
 * A unique compound index on (doctorId, date, timeSlot) ensures MongoDB
 * rejects simultaneous bookings for the same active slot with error code 11000.
 * When an appointment is cancelled, its reservation document is removed so the slot reopens.
 */
const slotReservationSchema = new mongoose.Schema(
  {
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    timeSlot: {
      type: String,
      required: true,
    },
    appointmentNo: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

slotReservationSchema.index(
  { doctorId: 1, date: 1, timeSlot: 1 },
  { unique: true }
);

module.exports = mongoose.model('SlotReservation', slotReservationSchema);
