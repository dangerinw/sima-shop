import crypto from 'node:crypto';

export function getNetlifyEnv(name, fallback = '') {
  try {
    if (typeof Netlify !== 'undefined' && Netlify.env) {
      const val = Netlify.env.get(name);
      if (val !== undefined && val !== '') return val;
    }
  } catch (_) {}
  return process.env[name] || fallback;
}

/**
 * Resolve internal cron-to-background shared secret.
 * Uses explicit SYNC_SECRET if set, otherwise derives a keyed HMAC from GITHUB_TOKEN
 * so admins only need to configure GITHUB_TOKEN in Netlify env vars.
 */
export function resolveSyncSecret() {
  const explicit = getNetlifyEnv('SYNC_SECRET');
  if (explicit) return explicit;

  const githubToken = getNetlifyEnv('GITHUB_TOKEN');
  if (!githubToken) return '';

  return crypto
    .createHmac('sha256', 'pubgsiam-netlify-sync-v1')
    .update(githubToken)
    .digest('hex');
}

export function verifySyncSecret(provided, expected) {
  if (!provided || !expected) return false;
  const h1 = crypto.createHash('sha256').update(String(provided)).digest();
  const h2 = crypto.createHash('sha256').update(String(expected)).digest();
  return crypto.timingSafeEqual(h1, h2);
}
