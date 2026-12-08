const appointmentEvents = require('../events/appointmentEvents');

let isListenerRegistered = false;

/**
 * Registers the appointment reminder listener exactly once.
 * Simulates an asynchronous SMS reminder with a 2-second delay.
 */
const registerReminderListener = () => {
  if (isListenerRegistered) {
    return;
  }

  appointmentEvents.on('appointment-booked', (payload) => {
    try {
      const { appointmentNo, doctorName, date, timeSlot } = payload || {};
      console.log(
        `[REMINDER] start | appointmentNo=${appointmentNo} | doctor=${doctorName} | date=${date} | slot=${timeSlot}`
      );

      setTimeout(() => {
        try {
          console.log(
            `[REMINDER] done | SMS reminder sent for ${appointmentNo} (${doctorName}, ${date} ${timeSlot})`
          );
        } catch (asyncErr) {
          console.error('[REMINDER] async error:', asyncErr.message);
        }
      }, 2000);
    } catch (err) {
      console.error('[REMINDER] listener error:', err.message);
    }
  });

  isListenerRegistered = true;
};

module.exports = {
  registerReminderListener,
};
