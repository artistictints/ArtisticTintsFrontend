const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || `${window.location.protocol}//${window.location.hostname}:8082`;
const apiBaseUrl = ['localhost', '127.0.0.1'].includes(window.location.hostname)
  ? configuredApiBaseUrl
  : window.location.origin;

// A free Render Java API can need about two minutes to cold-start. Keep safe reads alive long enough for that wake-up.
const READ_RETRY_DELAYS_MS = [0, 5000, 10000, 15000, 20000, 25000, 30000, 30000, 30000];
const RETRYABLE_GATEWAY_STATUSES = new Set([502, 503, 504]);

async function fetchShopRequest(url, options) {
  const isSafeRead = (options.method || 'GET').toUpperCase() === 'GET';
  const delays = isSafeRead ? READ_RETRY_DELAYS_MS : [0];
  let lastError;

  for (let attempt = 0; attempt < delays.length; attempt += 1) {
    if (delays[attempt] > 0) {
      await new Promise((resolve) => window.setTimeout(resolve, delays[attempt]));
    }

    try {
      const response = await fetch(url, options);
      const isRenderWakePage = response.ok
        && response.headers.get('content-type')?.includes('text/html');
      const shouldRetry = isSafeRead && attempt < delays.length - 1
        && (RETRYABLE_GATEWAY_STATUSES.has(response.status) || isRenderWakePage);
      if (shouldRetry) continue;
      return response;
    } catch (error) {
      if (!isSafeRead || attempt === delays.length - 1) throw error;
      lastError = error;
    }
  }

  throw lastError || new Error('The shop service is taking longer than expected.');
}

export async function shopRequest(path, options = {}) {
  const response = await fetchShopRequest(`${apiBaseUrl}${path}`, { ...options, credentials: 'include', cache: 'no-store' });
  if (response.status === 401) {
    const next = `${window.location.pathname}${window.location.search}`;
    window.location.replace(`/login?next=${encodeURIComponent(next)}`);
    throw new Error('Please sign in to continue.');
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || 'We could not load the shop. Please try again.');
  return result;
}
