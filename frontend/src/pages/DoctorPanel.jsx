import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  getDoctors,
  updateAppointmentStatus,
  updateDoctor,
} from '../services/api';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

const STATUS_LABELS = {
  booked: 'Booked',
  'checked-in': 'Checked In',
  'in-consultation': 'In Consultation',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const STORAGE_MANAGED_KEY = 'medislot_doctor_managed_appointments';

function formatDateDDMMYYYY(dateValue) {
  if (!dateValue) return '-';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return '-';
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

function DoctorPanel() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorError, setDoctorError] = useState('');
  const [doctorSuccess, setDoctorSuccess] = useState('');
  const [updatingDoctorId, setUpdatingDoctorId] = useState(null);

  const [appointmentIdentifier, setAppointmentIdentifier] = useState('');
  const [targetStatus, setTargetStatus] = useState('checked-in');
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [statusSuccess, setStatusSuccess] = useState('');

  const [managedAppointments, setManagedAppointments] = useState(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_MANAGED_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let active = true;

    async function fetchDoctors() {
      setLoadingDoctors(true);
      setDoctorError('');
      try {
        const data = await getDoctors();
        if (!active) return;
        setDoctors(data.doctors || []);
      } catch (err) {
        if (!active) return;
        setDoctorError(err.message || 'Unable to load clinic doctors.');
      } finally {
        if (active) setLoadingDoctors(false);
      }
    }

    fetchDoctors();
    return () => {
      active = false;
    };
  }, []);

  const saveManagedAppointment = (updatedAppt) => {
    setManagedAppointments((prev) => {
      const exists = prev.some(
        (item) => item.appointmentNo === updatedAppt.appointmentNo
      );
      const next = exists
        ? prev.map((item) =>
            item.appointmentNo === updatedAppt.appointmentNo ? updatedAppt : item
          )
        : [updatedAppt, ...prev];
      sessionStorage.setItem(STORAGE_MANAGED_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handleToggleAvailability = async (doctor) => {
    setDoctorError('');
    setDoctorSuccess('');
    setUpdatingDoctorId(doctor._id);

    try {
      const data = await updateDoctor(
        doctor._id,
        { isAvailable: !doctor.isAvailable },
        token
      );
      const updated = data.doctor;
      setDoctors((prev) =>
        prev.map((d) => (d._id === updated._id ? updated : d))
      );
      setDoctorSuccess(
        `${updated.name} is now ${
          updated.isAvailable ? 'Available' : 'Unavailable'
        }. Doctor cache invalidated.`
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setDoctorError(err.message || 'Unable to update doctor availability.');
    } finally {
      setUpdatingDoctorId(null);
    }
  };

  const applyStatusUpdate = async (identifier, nextStatus) => {
    setStatusError('');
    setStatusSuccess('');
    setStatusLoading(true);

    try {
      const data = await updateAppointmentStatus(
        identifier.trim(),
        nextStatus,
        token
      );
      const updated = data.appointment;
      saveManagedAppointment(updated);
      setStatusSuccess(
        `Appointment ${updated.appointmentNo} updated to '${updated.status}'.`
      );
      setAppointmentIdentifier('');
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setStatusError(
        err.message || 'Unable to update appointment status.'
      );
    } finally {
      setStatusLoading(false);
    }
  };

  const handleStatusFormSubmit = async (e) => {
    e.preventDefault();
    if (!appointmentIdentifier.trim()) {
      setStatusError('Please enter an Appointment Number (MS...) or ID.');
      return;
    }
    await applyStatusUpdate(appointmentIdentifier, targetStatus);
  };

  return (
    <div className="stack">
      <section className="card">
        <div className="page-header-row">
          <div>
            <h2>Doctor Dashboard</h2>
            <p className="subtitle">
              Signed in as <strong>{user?.name}</strong> (Role: {user?.role})
            </p>
          </div>
          <span className="status-pill status-in-consultation">
            Doctor Tools Active
          </span>
        </div>
      </section>

      <div className="page-grid">
        <section className="card">
          <h3>Clinic Doctor Availability</h3>
          <p className="subtitle">
            Toggle availability using PATCH /api/v1/doctors/:id (invalidates cache)
          </p>

          {doctorError && <div className="alert alert-error">{doctorError}</div>}
          {doctorSuccess && (
            <div className="alert alert-success">{doctorSuccess}</div>
          )}

          {loadingDoctors ? (
            <p className="muted-text">Loading doctors...</p>
          ) : (
            <div className="doctor-list">
              {doctors.map((doc) => (
                <div key={doc._id} className="doctor-panel-row">
                  <div>
                    <strong>{doc.name}</strong>
                    <div className="muted-text small-text">
                      {doc.specialization} · Rs. {doc.consultationFee}
                    </div>
                  </div>
                  <div className="badge-group">
                    <span
                      className={`status-pill ${
                        doc.isAvailable ? 'status-booked' : 'status-cancelled'
                      }`}
                    >
                      {doc.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={updatingDoctorId === doc._id}
                      onClick={() => handleToggleAvailability(doc)}
                    >
                      {updatingDoctorId === doc._id
                        ? 'Saving...'
                        : doc.isAvailable
                        ? 'Set Unavailable'
                        : 'Set Available'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card">
          <h3>Update Appointment Status</h3>
          <p className="subtitle">
            Allowed sequence: booked → checked-in → in-consultation → completed
          </p>

          {statusError && <div className="alert alert-error">{statusError}</div>}
          {statusSuccess && (
            <div className="alert alert-success">{statusSuccess}</div>
          )}

          <form onSubmit={handleStatusFormSubmit} className="form">
            <div className="form-group">
              <label htmlFor="doc-appt-id">
                Appointment Number (MS...) or MongoDB ID
              </label>
              <input
                id="doc-appt-id"
                type="text"
                value={appointmentIdentifier}
                onChange={(e) => setAppointmentIdentifier(e.target.value)}
                placeholder="e.g. MS1796722023528975"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="doc-next-status">Target Status</label>
              <select
                id="doc-next-status"
                value={targetStatus}
                onChange={(e) => setTargetStatus(e.target.value)}
              >
                <option value="checked-in">Checked In</option>
                <option value="in-consultation">In Consultation</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={statusLoading}
            >
              {statusLoading ? 'Updating status...' : 'Update Status'}
            </button>
          </form>
        </section>
      </div>

      <section className="card">
        <h3>Consultation Queue (Updated in This Session)</h3>
        <p className="subtitle">
          Appointments updated via PATCH /api/v1/appointments/:id/status appear here
          for quick stage progression.
        </p>

        {managedAppointments.length === 0 ? (
          <p className="muted-text">
            No appointments updated yet in this session. Enter an appointment number
            above to check in a patient.
          </p>
        ) : (
          <div className="appointments-grid">
            {managedAppointments.map((appt) => {
              const nextStage = NEXT_STATUS[appt.status];
              return (
                <article
                  key={appt._id || appt.appointmentNo}
                  className="card appointment-card"
                >
                  <div className="appointment-header">
                    <div>
                      <span className="appointment-no">{appt.appointmentNo}</span>
                      <h4 className="appointment-doctor">
                        {appt.doctorId?.name || 'Clinic Doctor'}
                      </h4>
                    </div>
                    <div className="badge-group">
                      {appt.visitType === 'video' && (
                        <span className="video-tag">VIDEO</span>
                      )}
                      <span className={`status-pill status-${appt.status}`}>
                        {STATUS_LABELS[appt.status] || appt.status}
                      </span>
                    </div>
                  </div>

                  <dl className="appointment-details">
                    <div>
                      <dt>Date</dt>
                      <dd>{formatDateDDMMYYYY(appt.date)}</dd>
                    </div>
                    <div>
                      <dt>Time Slot</dt>
                      <dd>{appt.timeSlot}</dd>
                    </div>
                    <div>
                      <dt>Visit Type</dt>
                      <dd>
                        {appt.visitType === 'video'
                          ? 'Video Consultation'
                          : 'In-Person'}
                      </dd>
                    </div>
                    <div>
                      <dt>Fee</dt>
                      <dd>Rs. {appt.fee}</dd>
                    </div>
                  </dl>

                  {nextStage && (
                    <div className="appointment-actions">
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={statusLoading}
                        onClick={() =>
                          applyStatusUpdate(appt.appointmentNo, nextStage)
                        }
                      >
                        Advance to {STATUS_LABELS[nextStage]}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default DoctorPanel;
