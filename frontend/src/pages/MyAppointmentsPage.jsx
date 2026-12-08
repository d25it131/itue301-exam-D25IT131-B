import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AppointmentCard from '../components/AppointmentCard';
import { cancelAppointment, getMyAppointments } from '../services/api';

function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');
  const [visitTypeFilter, setVisitTypeFilter] = useState('all');

  useEffect(() => {
    let active = true;

    async function fetchAppointments() {
      setLoading(true);
      setError('');

      try {
        const data = await getMyAppointments(token);
        if (!active) return;
        setAppointments(data.appointments || []);
      } catch (err) {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError('Unable to load your appointments. Please try again.');
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchAppointments();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (appointmentNo) => {
    setActionMessage('');
    setActionError('');

    try {
      const data = await cancelAppointment(appointmentNo, token);
      const updated = data.appointment;
      setAppointments((prev) =>
        prev.map((appt) =>
          appt.appointmentNo === appointmentNo ? updated : appt
        )
      );
      setActionMessage(`Appointment ${appointmentNo} has been cancelled.`);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setActionError(err.message || 'Unable to cancel appointment.');
    }
  };

  // Client-side combined filtering (no extra API calls)
  const filteredAppointments = appointments.filter((appt) => {
    const matchesStatus =
      statusFilter === 'all' || appt.status === statusFilter;
    const matchesVisitType =
      visitTypeFilter === 'all' || appt.visitType === visitTypeFilter;
    return matchesStatus && matchesVisitType;
  });

  return (
    <section className="stack">
      <div className="card">
        <div className="page-header-row">
          <div>
            <h2>My Appointments</h2>
            <p className="subtitle">View and filter your clinic consultations</p>
          </div>
          <Link to="/book" className="btn btn-primary link-btn">
            Book New Appointment
          </Link>
        </div>

        <div className="filter-bar">
          <div className="form-group">
            <label htmlFor="filter-status">Filter by Status</label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="booked">Booked</option>
              <option value="checked-in">Checked In</option>
              <option value="in-consultation">In Consultation</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="filter-visit-type">Filter by Visit Type</label>
            <select
              id="filter-visit-type"
              value={visitTypeFilter}
              onChange={(e) => setVisitTypeFilter(e.target.value)}
            >
              <option value="all">All Visit Types</option>
              <option value="in-person">In-Person</option>
              <option value="video">Video</option>
            </select>
          </div>
        </div>
      </div>

      {actionMessage && <div className="alert alert-success">{actionMessage}</div>}
      {actionError && <div className="alert alert-error">{actionError}</div>}

      {loading && (
        <div className="card">
          <p className="muted-text">Loading appointments...</p>
        </div>
      )}

      {!loading && error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && appointments.length === 0 && (
        <div className="card">
          <p className="muted-text">
            You do not have any appointments yet.{' '}
            <Link to="/book">Book your first appointment</Link>.
          </p>
        </div>
      )}

      {!loading && !error && appointments.length > 0 && filteredAppointments.length === 0 && (
        <div className="card">
          <p className="muted-text">No appointments match the selected filters.</p>
        </div>
      )}

      {!loading && !error && filteredAppointments.length > 0 && (
        <div className="appointments-grid">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id || appt.appointmentNo}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorId?.name || 'Unknown Doctor'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default MyAppointmentsPage;
