const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || `${window.location.protocol}//${window.location.hostname}:8082`;
const apiBaseUrl = window.location.hostname === 'artistic-tints-web.onrender.com'
  ? window.location.origin
  : configuredApiBaseUrl;

export async function shopRequest(path, options = {}) {
  const response = await fetch(`${apiBaseUrl}${path}`, { ...options, credentials: 'include' });
  if (response.status === 401) {
    const next = `${window.location.pathname}${window.location.search}`;
    window.location.replace(`/login?next=${encodeURIComponent(next)}`);
    throw new Error('Please sign in to continue.');
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || 'We could not load the shop. Please try again.');
  return result;
}
