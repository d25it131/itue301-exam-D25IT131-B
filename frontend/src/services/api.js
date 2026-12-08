const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export async function apiRequest(endpoint, { method = 'GET', body, token } = {}) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || 'Request failed');
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export function loginUser(credentials) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: credentials,
  });
}

export function registerUser(payload) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: payload,
  });
}

export function getDoctors() {
  return apiRequest('/doctors');
}

export function createAppointment(payload, token) {
  return apiRequest('/appointments', {
    method: 'POST',
    body: payload,
    token,
  });
}

export function getMyAppointments(token) {
  return apiRequest('/appointments/my', {
    token,
  });
}

export function cancelAppointment(appointmentIdentifier, token) {
  return apiRequest(`/appointments/${appointmentIdentifier}/cancel`, {
    method: 'PATCH',
    token,
  });
}

export function updateDoctor(doctorId, payload, token) {
  return apiRequest(`/doctors/${doctorId}`, {
    method: 'PATCH',
    body: payload,
    token,
  });
}

export function updateAppointmentStatus(appointmentIdentifier, status, token) {
  return apiRequest(`/appointments/${appointmentIdentifier}/status`, {
    method: 'PATCH',
    body: { status },
    token,
  });
}
