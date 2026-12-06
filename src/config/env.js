/**
 * Centralized Environment Configuration for Sinka Admin Frontend.
 *
 * Exposes the REST API base URL strictly resolved from Vite environment variables (VITE_API_BASE_URL).
 * Vite validates this variable for the selected mode at startup or build time.
 */

const rawBaseUrl = import.meta.env?.VITE_API_BASE_URL ?? globalThis.process?.env?.VITE_API_BASE_URL ?? '';
const normalizedUrl = rawBaseUrl.trim().replace(/\/+$/, '');

/**
 * Backend server root origin. Strips any trailing "/api" if present.
 */
export const BACKEND_URL = normalizedUrl.endsWith('/api')
  ? normalizedUrl.slice(0, -4)
  : normalizedUrl;

/**
 * Centralized REST API Base URL for Axios and all API service requests.
 * Ensures the "/api" prefix is present so existing service paths (/admin/products, /admin/orders, etc.)
 * route to the backend's mounted /api/admin/* endpoints.
 */
export const API_BASE_URL = normalizedUrl.endsWith('/api')
  ? normalizedUrl
  // Plain Node tests use a relative base when running with mocked Axios requests.
  : (normalizedUrl ? `${normalizedUrl}/api` : '/api');

export const IS_PRODUCTION =
  typeof import.meta !== 'undefined' && import.meta.env
    ? Boolean(import.meta.env.PROD)
    : Boolean(typeof globalThis !== 'undefined' && globalThis.process?.env?.NODE_ENV === 'production');

export const IS_DEVELOPMENT = !IS_PRODUCTION;

export default API_BASE_URL;
