const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'https://ak360.onrender.com/api/v1').replace(/\/$/, '');

export function getToken() {
  return sessionStorage.getItem('ak360_access_token');
}

export function setToken(token) {
  if (token) sessionStorage.setItem('ak360_access_token', token);
}

export function clearToken() {
  sessionStorage.removeItem('ak360_access_token');
  sessionStorage.removeItem('ak360_session');
}

function messageFromPayload(payload, fallback) {
  if (typeof payload === 'string' && payload.trim()) return payload.trim();
  if (!payload || typeof payload !== 'object') return fallback;
  const direct = payload.message || payload.error_description || payload.detail || payload.error;
  if (typeof direct === 'string' && direct.trim()) return direct.trim();
  if (Array.isArray(payload.errors) && payload.errors.length) {
    return payload.errors.map(item => typeof item === 'string' ? item : item.message || item.msg || JSON.stringify(item)).join(' · ');
  }
  if (payload.errors && typeof payload.errors === 'object') {
    return Object.entries(payload.errors).map(([field, issue]) => `${field}: ${Array.isArray(issue) ? issue.join(', ') : String(issue)}`).join(' · ');
  }
  return fallback;
}

async function readPayload(response) {
  if (response.status === 204) return null;
  const raw = await response.text().catch(() => '');
  if (!raw) return null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('json') || /^[\s]*[\[{]/.test(raw)) {
    try { return JSON.parse(raw); } catch { return raw; }
  }
  return raw;
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = new Headers(options.headers || {});
  headers.set('Accept', 'application/json');
  const isForm = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (options.body !== undefined && options.body !== null && !isForm && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  } catch (cause) {
    const error = new Error(cause?.name === 'AbortError'
      ? 'The request was cancelled.'
      : 'Unable to reach the AK360 API. Check the API server, network connection and CORS configuration.');
    error.cause = cause;
    error.code = cause?.name === 'AbortError' ? 'REQUEST_ABORTED' : 'NETWORK_ERROR';
    throw error;
  }

  const payload = await readPayload(response);
  if (!response.ok) {
    const fallback = ({
      200: 'Request completed successfully.',
      201: 'Record created successfully.',
      202: 'Request accepted for processing.',
      204: 'Request completed. No content was returned.',
      400: 'Please check the submitted details.',
      401: 'Your session has expired. Sign in again to continue.',
      403: 'You do not have permission to perform this action.',
      404: 'The requested page, API endpoint or record could not be found.',
      405: 'This operation is not supported for this resource.',
      408: 'The request timed out. Please try again.',
      413: 'The submitted file or request is too large.',
      415: 'The submitted content type is not supported.',
      409: 'This request conflicts with the current record state.',
      413: 'The submitted file or request is too large.',
      422: 'The submitted data could not be processed.',
      429: 'Too many requests. Wait a moment and try again.',
      500: 'The server encountered an error.',
      502: 'The API server is temporarily unavailable.',
      503: 'The API service or database is temporarily unavailable.',
      504: 'The API request timed out.'
    })[response.status] || `Request failed (${response.status}).`;
    const error = new Error(messageFromPayload(payload, fallback));
    error.status = response.status;
    error.statusText = response.statusText;
    error.method = (options.method || 'GET').toUpperCase();
    error.payload = payload;
    error.path = path;
    if (response.status === 401 && token && !/\/auth\/(login|mfa)/.test(path)) {
      window.dispatchEvent(new CustomEvent('ak360:session-expired'));
    }
    throw error;
  }
  return payload;
}

export function extractToken(payload) {
  if (!payload || typeof payload !== 'object') return null;
  return payload.access_token || payload.accessToken || payload.token || payload.jwt || payload.data?.access_token || payload.data?.accessToken || payload.data?.token || payload.data?.jwt || null;
}

export { API_BASE_URL };
