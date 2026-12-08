function formatDateDDMMYYYY(dateValue) {
  if (!dateValue) return '-';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return '-';
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

const STATUS_LABELS = {
  booked: 'Booked',
  'checked-in': 'Checked In',
  'in-consultation': 'In Consultation',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const statusClass = `status-pill status-${status}`;
  const isVideo = visitType === 'video';
  const canCancel = status === 'booked';

  return (
    <article className="card appointment-card">
      <div className="appointment-header">
        <div>
          <span className="appointment-no">{appointmentNo}</span>
          <h3 className="appointment-doctor">{doctorName}</h3>
        </div>
        <div className="badge-group">
          {isVideo && <span className="video-tag">VIDEO</span>}
          <span className={statusClass}>{STATUS_LABELS[status] || status}</span>
        </div>
      </div>

      <dl className="appointment-details">
        <div>
          <dt>Date</dt>
          <dd>{formatDateDDMMYYYY(date)}</dd>
        </div>
        <div>
          <dt>Time Slot</dt>
          <dd>{timeSlot}</dd>
        </div>
        <div>
          <dt>Visit Type</dt>
          <dd>{isVideo ? 'Video Consultation' : 'In-Person'}</dd>
        </div>
        <div>
          <dt>Fee</dt>
          <dd>Rs. {fee}</dd>
        </div>
      </dl>

      {canCancel && (
        <div className="appointment-actions">
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel Appointment
          </button>
        </div>
      )}
    </article>
  );
}

export default AppointmentCard;
