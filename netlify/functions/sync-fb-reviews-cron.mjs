import fbCore from '../../scripts/fbReviewsCore.js';

const { syncFacebookReviews } = fbCore;

function getNetlifyEnv(name) {
  try {
    if (typeof Netlify !== 'undefined' && Netlify.env) {
      return Netlify.env.get(name) || '';
    }
  } catch (_) {}
  return process.env[name] || '';
}

export default async () => {
  const accessToken = getNetlifyEnv('FB_PAGE_ACCESS_TOKEN');
  if (!accessToken) {
    console.log('[sync-fb-reviews-cron] FB_PAGE_ACCESS_TOKEN not configured yet; skipping hourly sync.');
    return;
  }

  const result = await syncFacebookReviews({
    accessToken,
    saveIfUpdated: true,
    forceSave: false
  });

  console.log(
    '[sync-fb-reviews-cron] Sync result:',
    JSON.stringify({
      isLive: result.isLive,
      objectId: result.objectId,
      total: result.reviews?.length || 0,
      newAdded: result.newAdded || 0,
      persisted: Boolean(result.persisted),
      reason: result.reason || null
    })
  );
};

export const config = {
  // Runs every hour on the hour to auto-load new comments from the configured Facebook post
  schedule: '0 * * * *'
};
