// Refuses anything except the dedicated loopback disposable DB. Never falls back to DATABASE_URL.
function assertSvcDisposable(url) {
  if (!url) throw new Error('SVC_DISPOSABLE_DATABASE_URL must be explicit; no DATABASE_URL fallback.');
  const u = new URL(url);
  if (!['127.0.0.1', 'localhost'].includes(u.hostname) || u.pathname !== '/fixgo_worker_services_disposable') {
    throw new Error('Refusing non-disposable database (requires loopback /fixgo_worker_services_disposable).');
  }
  return url;
}
module.exports = { assertSvcDisposable };
