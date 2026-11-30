// Refuses anything except the dedicated local disposable database. Never falls back to DATABASE_URL.
function assertSupportDisposable(url) {
  if (!url) throw new Error('SUPPORT_DISPOSABLE_DATABASE_URL must be explicit; no DATABASE_URL fallback.');
  const u = new URL(url);
  if (!['127.0.0.1', 'localhost'].includes(u.hostname) || u.pathname !== '/fixgo_support_disposable') {
    throw new Error('Refusing non-disposable database (requires loopback /fixgo_support_disposable).');
  }
  return url;
}
module.exports = { assertSupportDisposable };
