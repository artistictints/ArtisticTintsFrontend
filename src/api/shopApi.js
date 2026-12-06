const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || `${window.location.protocol}//${window.location.hostname}:8082`;
const apiBaseUrl = ['localhost', '127.0.0.1'].includes(window.location.hostname)
  ? configuredApiBaseUrl
  : window.location.origin;

export async function shopRequest(path, options = {}) {
  const response = await fetch(`${apiBaseUrl}${path}`, { ...options, credentials: 'include', cache: 'no-store' });
  if (response.status === 401) {
    const next = `${window.location.pathname}${window.location.search}`;
    window.location.replace(`/login?next=${encodeURIComponent(next)}`);
    throw new Error('Please sign in to continue.');
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || 'We could not load the shop. Please try again.');
  return result;
}
