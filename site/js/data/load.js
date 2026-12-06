// Fetch JSON. Never throws; returns {ok, data} or {ok:false, error}.
export async function loadJson(url) {
  try {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
    try {
      return { ok: true, data: await res.json() };
    } catch {
      return { ok: false, error: 'invalid JSON' };
    }
  } catch (err) {
    return { ok: false, error: String(err?.message || err) };
  }
}
