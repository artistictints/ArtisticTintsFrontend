const apiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || `${window.location.protocol}//${window.location.hostname}:8082`;

export async function adminRequest(path, { notFoundMessage, ...options } = {}) {
  const response = await fetch(`${apiBaseUrl}${path}`, { ...options, credentials: 'include' });

  if (response.status === 401) {
    window.location.replace('/admin/login');
    throw new Error('Your admin session has expired. Please sign in again.');
  }
  if (response.status === 403) {
    throw new Error('This area is available to administrators only.');
  }

  const result = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (response.status === 404) {
    throw new Error(result?.message || notFoundMessage
      || 'That admin API is not available in the running backend yet. Restart the backend from the current source and try again.');
  }
  if (!response.ok) {
    throw new Error(result?.message || result?.detail || 'The request failed. Please try again.');
  }
  return result;
}

export async function adminDownload(path, fallbackFilename = 'download.xlsx') {
  const response = await fetch(`${apiBaseUrl}${path}`, { credentials: 'include' });

  if (response.status === 401) {
    window.location.replace('/admin/login');
    throw new Error('Your admin session has expired. Please sign in again.');
  }
  if (response.status === 403) {
    throw new Error('This area is available to administrators only.');
  }
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result?.message || result?.detail || 'The download failed. Please try again.');
  }

  const disposition = response.headers.get('Content-Disposition') || '';
  const encodedMatch = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  const plainMatch = disposition.match(/filename="?([^";]+)"?/i);
  let filename = fallbackFilename;
  try {
    if (encodedMatch) filename = decodeURIComponent(encodedMatch[1].trim());
    else if (plainMatch) filename = plainMatch[1].trim();
  } catch {
    // Keep the fallback filename if the header cannot be decoded.
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => window.URL.revokeObjectURL(url), 1000);
  return filename;
}

export { apiBaseUrl };
