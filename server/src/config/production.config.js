// Deployment boundaries only; development keeps its existing connection behavior.
// Only the separately selected, restricted thesis demo may use local PAD policy.
export function thesisDemoScope(env = process.env) {
  const scope = env.FIXGO_DEPLOYMENT_SCOPE ?? 'commercial';
  if (!['commercial', 'thesis-demo'].includes(scope)) throw new Error('Invalid deployment scope');
  if (scope !== 'thesis-demo') return false;
  if (env.NODE_ENV !== 'production' || env.APP_ENV !== 'production' ||
      env.FACE_CORE_ENABLED !== 'true' || env.FACE_PAD_MODE !== 'experimental' ||
      Number(env.FACE_PAD_THRESHOLD) !== .60 || Number(env.FACE_IDENTITY_THRESHOLD) !== .60) {
    throw new Error('Invalid thesis demo Face policy');
  }
  return true;
}

export function allowedOrigins(env = process.env) {
  return (env.CORS_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean);
}

export function socketOptions(env = process.env) {
  if (env.NODE_ENV !== 'production') return { cors: { origin: true, credentials: true } };
  const origins = allowedOrigins(env);
  return {
    cors: { origin: origins, credentials: true },
    allowRequest: (req, callback) => callback(null, !req.headers.origin || origins.includes(req.headers.origin)),
  };
}

export function validateProduction(env = process.env) {
  const demo = thesisDemoScope(env);
  if (env.NODE_ENV !== 'production') return;
  const required = ['DATABASE_URL', 'REDIS_URL', 'REDIS_HOST', 'REDIS_PASSWORD',
    'JWT_SECRET', 'JWT_REFRESH_SECRET', 'AI_SERVICE_URL', 'CORS_ORIGINS'];
  for (const key of required) {
    if (!env[key] || /CHANGE_ME|REPLACE_ME|example\.com/i.test(env[key])) {
      throw new Error(`Production configuration required: ${key}`);
    }
  }
  for (const key of ['JWT_SECRET', 'JWT_REFRESH_SECRET']) {
    if (env[key].length < 32 || /super-secret/i.test(env[key])) throw new Error(`Unsafe production configuration: ${key}`);
  }
  if (env.JWT_SECRET === env.JWT_REFRESH_SECRET) throw new Error('Production JWT secrets must differ');
  if (!allowedOrigins(env).length || allowedOrigins(env).some(origin => {
    try { const url = new URL(origin); return url.protocol !== 'https:' || url.origin !== origin; }
    catch { return true; }
  })) throw new Error('CORS_ORIGINS must contain exact HTTPS origins');
  if (env.FACE_PAD_MODE === 'experimental' && !demo) throw new Error('Experimental PAD is forbidden in production');
  if (demo && (env.FACE_BIOMETRIC_CAPTURE_APPROVED !== 'true' || env.FACE_CONSENT_VERSION !== 'experimental-v1')) {
    throw new Error('Thesis demo requires the existing consent policy and approved capture');
  }
}
