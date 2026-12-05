// Serverless Endpoint: Auto-Sync & Serve Live Facebook Post Reviews
// Reads configured fbReviewsPostUrl from Firestore (or ?postUrl=...)
// Uses Permanent Page Access Token (FB_PAGE_ACCESS_TOKEN) when set in Netlify/Vercel env

const { syncFacebookReviews } = require('../../scripts/fbReviewsCore');

function resolveToken(req) {
  if (process.env.FB_PAGE_ACCESS_TOKEN) return process.env.FB_PAGE_ACCESS_TOKEN;
  try {
    if (typeof Netlify !== 'undefined' && Netlify.env) {
      const val = Netlify.env.get('FB_PAGE_ACCESS_TOKEN');
      if (val) return val;
    }
  } catch (_) {}
  if (req.query?.token) return String(req.query.token);
  return '';
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');

  const accessToken = resolveToken(req);
  const postUrl = req.query?.postUrl || '';
  const postId = req.query?.postId || process.env.FB_POST_ID || '';
  const forceSave = req.query?.sync === '1' || req.query?.sync === 'true';

  try {
    const result = await syncFacebookReviews({
      postUrl,
      postId,
      accessToken,
      saveIfUpdated: true,
      forceSave
    });
    return res.status(200).json(result);
  } catch (err) {
    return res.status(500).json({
      success: false,
      isLive: false,
      error: err?.message || 'Internal error syncing Facebook reviews'
    });
  }
};
