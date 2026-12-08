import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { createAppointment, getDoctors } from '../services/api';

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const todayUtc = new Date().toISOString().slice(0, 10);

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(todayUtc);
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookedAppointment, setBookedAppointment] = useState(null);

  useEffect(() => {
    let active = true;

    async function fetchDoctors() {
      setLoadingDoctors(true);
      setDoctorsError('');
      try {
        const data = await getDoctors();
        if (!active) return;
        const list = data.doctors || [];
        setDoctors(list);
        const firstAvailable = list.find((d) => d.isAvailable);
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
        } else if (list.length > 0) {
          setDoctorId(list[0]._id);
        }
      } catch (err) {
        if (!active) return;
        setDoctorsError(err.message || 'Unable to load doctors.');
      } finally {
        if (active) setLoadingDoctors(false);
      }
    }

    fetchDoctors();
    return () => {
      active = false;
    };
  }, []);

  // Calculate payable fee during rendering (never stored in separate state)
  const selectedDoctor = doctors.find((d) => d._id === doctorId) || null;
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBookingError('');
    setBookedAppointment(null);

    if (!doctorId) {
      setBookingError('Please select a doctor.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await createAppointment(
        {
          doctorId,
          date,
          timeSlot,
          visitType,
        },
        token
      );
      setBookedAppointment(data.appointment);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setBookingError(err.message || 'Unable to book appointment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-grid">
      <section className="card">
        <h2>Available Doctors</h2>
        <p className="subtitle">Select a clinic doctor to view consultation fees and book a slot</p>

        {loadingDoctors && <p className="muted-text">Loading doctors...</p>}
        {doctorsError && <div className="alert alert-error">{doctorsError}</div>}

        {!loadingDoctors && !doctorsError && (
          <div className="doctor-list">
            {doctors.map((doc) => {
              const isSelected = doc._id === doctorId;
              return (
                <button
                  key={doc._id}
                  type="button"
                  onClick={() => setDoctorId(doc._id)}
                  className={`doctor-item ${isSelected ? 'doctor-item-selected' : ''}`}
                >
                  <div className="doctor-item-top">
                    <strong>{doc.name}</strong>
                    <span
                      className={`status-pill ${
                        doc.isAvailable ? 'status-booked' : 'status-cancelled'
                      }`}
                    >
                      {doc.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                  </div>
                  <div className="doctor-item-meta">
                    <span>{doc.specialization}</span>
                    <span>Fee: Rs. {doc.consultationFee}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section className="card">
        <h2>Book Appointment</h2>
        <p className="subtitle">Video consultations receive a 20% fee discount</p>

        {bookingError && <div className="alert alert-error">{bookingError}</div>}

        {bookedAppointment && (
          <div className="alert alert-success">
            <strong>Appointment confirmed!</strong> Your appointment number is{' '}
            <code>{bookedAppointment.appointmentNo}</code> (Fee: Rs. {bookedAppointment.fee}).{' '}
            <Link to="/my-appointments">View My Appointments</Link>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form">
          <div className="form-group">
            <label htmlFor="book-doctor">Doctor</label>
            <select
              id="book-doctor"
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              required
            >
              <option value="">-- Select Doctor --</option>
              {doctors.map((doc) => (
                <option key={doc._id} value={doc._id}>
                  {doc.name} ({doc.specialization}) - Rs. {doc.consultationFee}
                  {doc.isAvailable ? '' : ' [Unavailable]'}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="book-date">Date</label>
            <input
              id="book-date"
              type="date"
              min={todayUtc}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="book-slot">Time Slot</label>
            <select
              id="book-slot"
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              required
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="book-visit-type">Visit Type</label>
            <select
              id="book-visit-type"
              value={visitType}
              onChange={(e) => setVisitType(e.target.value)}
              required
            >
              <option value="in-person">In-Person (100% fee)</option>
              <option value="video">Video Consultation (80% fee)</option>
            </select>
          </div>

          <div className="fee-summary">
            <span>Payable Consultation Fee:</span>
            <strong>Rs. {payableFee}</strong>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || loadingDoctors}
          >
            {submitting ? 'Booking...' : 'Confirm Booking'}
          </button>
        </form>
      </section>
    </div>
  );
}

export default BookAppointmentPage;
