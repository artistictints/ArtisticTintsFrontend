const isLocalApiHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || `${window.location.protocol}//${window.location.hostname}:8082`;
export const apiBaseUrl = isLocalApiHost
  ? configuredApiBaseUrl
  : window.location.origin;
const imageApiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || (isLocalApiHost
    ? `${window.location.protocol}//${window.location.hostname}:8082`
    : 'https://artistic-tints-api.onrender.com');

export function resolveImageUrl(value) {
  if (!value) return '';
  const apiOrigin = new URL(imageApiBaseUrl, window.location.origin).origin;
  try {
    const imageUrl = new URL(value, apiOrigin);
    if (['localhost', '127.0.0.1', '0.0.0.0'].includes(imageUrl.hostname)) {
      return `${apiOrigin}${imageUrl.pathname}${imageUrl.search}${imageUrl.hash}`;
    }
    return imageUrl.href;
  } catch {
    const path = String(value);
    return `${apiOrigin}${path.startsWith('/') ? path : `/${path}`}`;
  }
}

// A free Render Java API can need about two minutes to cold-start. Keep safe reads alive long enough for that wake-up.
const READ_RETRY_DELAYS_MS = [0, 5000, 10000, 15000, 20000, 25000, 30000, 30000, 30000];
const RETRYABLE_STATUSES = new Set([408, 425, 429]);
const ATTEMPT_TIMEOUT_MS = 35000;
const RETRY_BUDGET_MS = 210000;
const WAKE_ERROR_MESSAGE = 'The shop is taking longer than usual to wake up. Please try again in a moment.';
const inFlightReads = new Map();

async function fetchWithTimeout(url, options) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), ATTEMPT_TIMEOUT_MS);
  const externalSignal = options.signal;
  const abortFromExternal = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener('abort', abortFromExternal, { once: true });
  }

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    window.clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', abortFromExternal);
  }
}

async function performFetchShopRequest(url, options) {
  const isSafeRead = (options.method || 'GET').toUpperCase() === 'GET';
  const delays = isSafeRead ? READ_RETRY_DELAYS_MS : [0];
  const startedAt = Date.now();
  let lastError;

  for (let attempt = 0; attempt < delays.length; attempt += 1) {
    if (delays[attempt] > 0) {
      await new Promise((resolve) => window.setTimeout(resolve, delays[attempt]));
    }
    if (isSafeRead && attempt > 0 && Date.now() - startedAt > RETRY_BUDGET_MS) {
      throw new Error(WAKE_ERROR_MESSAGE);
    }

    try {
      const response = await fetchWithTimeout(url, options);
      const isWakePage = response.ok
        && response.headers.get('content-type')?.includes('text/html');
      if (isWakePage) {
        if (isSafeRead && attempt < delays.length - 1) continue;
        throw new Error(WAKE_ERROR_MESSAGE);
      }

      const shouldRetryStatus = response.status >= 500 || RETRYABLE_STATUSES.has(response.status);
      if (shouldRetryStatus) {
        if (isSafeRead && attempt < delays.length - 1) continue;
        throw new Error(WAKE_ERROR_MESSAGE);
      }

      return response;
    } catch (error) {
      if (!isSafeRead || attempt === delays.length - 1) {
        if (error?.name === 'AbortError' || error instanceof TypeError) throw new Error(WAKE_ERROR_MESSAGE);
        throw error;
      }
      lastError = error;
    }
  }

  throw lastError || new Error(WAKE_ERROR_MESSAGE);
}

async function fetchShopRequest(url, options) {
  const isSafeRead = (options.method || 'GET').toUpperCase() === 'GET';
  if (!isSafeRead) return performFetchShopRequest(url, options);

  const existing = inFlightReads.get(url);
  if (existing) return (await existing).clone();

  const pending = performFetchShopRequest(url, options);
  inFlightReads.set(url, pending);
  try {
    return await pending;
  } finally {
    inFlightReads.delete(url);
  }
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
