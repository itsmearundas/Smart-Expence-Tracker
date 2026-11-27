export async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { ...(options.body ? { 'content-type': 'application/json' } : {}), ...options.headers },
  });
  const responseText = await response.text();

  let payload;
  try {
    payload = JSON.parse(responseText);
  } catch {
    const message = response.ok
      ? 'The expense service returned an invalid response. Please try again.'
      : 'The expense service is unavailable. Restart the app with npm run dev, then try again.';
    throw new Error(message);
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('The expense service returned an invalid response. Please try again.');
  }
  if (!response.ok) {
    const error = new Error(payload.error || 'The request could not be completed.');
    error.fields = payload.fields || {};
    throw error;
  }
  return payload;
}
