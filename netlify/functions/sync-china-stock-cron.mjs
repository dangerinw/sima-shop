import { getNetlifyEnv, resolveSyncSecret } from '../lib/syncAuth.mjs';

export default async (req, context) => {
  const syncSecret = resolveSyncSecret();
  if (!syncSecret) {
    console.warn('[sync-china-stock-cron] GITHUB_TOKEN (or SYNC_SECRET) is not configured yet in Netlify environment variables.');
    return;
  }

  const rawSiteUrl = context?.site?.url || getNetlifyEnv('URL') || 'https://pubgsiam.shop';
  const baseUrl = rawSiteUrl.replace(/\/+$/, '');
  const targetUrl = `${baseUrl}/.netlify/functions/sync-china-stock-background`;

  const res = await fetch(targetUrl, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-sync-secret': syncSecret
    },
    body: JSON.stringify({
      trigger: 'scheduled-cron',
      timestamp: new Date().toISOString()
    }),
    signal: AbortSignal.timeout(15000)
  });

  console.log(`[sync-china-stock-cron] Dispatched background sync -> ${targetUrl} (HTTP ${res.status})`);
};

export const config = {
  // Runs every 6 hours UTC (07:00, 13:00, 19:00, 01:00 Thailand time)
  schedule: '0 */6 * * *'
};
