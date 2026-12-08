const EventEmitter = require('events');

class AppointmentEventEmitter extends EventEmitter {}

// Export one shared EventEmitter instance across the application
const appointmentEvents = new AppointmentEventEmitter();

// Prevent uncaught 'error' events on the emitter from crashing Node
appointmentEvents.on('error', (err) => {
  console.error('[EVENT ERROR]', err.message);
});

module.exports = appointmentEvents;
