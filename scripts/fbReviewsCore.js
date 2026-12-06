// =====================================================================
// PUBG SIAM - Shared Facebook Reviews Auto-Sync Engine
// Parses post URLs -> Meta Graph API -> Merges cleanly into Firestore
// =====================================================================

const FIRESTORE_SETTINGS_URL =
  'https://firestore.googleapis.com/v1/projects/sima-shop-a674f/databases/(default)/documents/store_settings/global';

const DEFAULT_POST_URL =
  'https://www.facebook.com/photo?fbid=122106639411543579&set=a.122106640989543579';

function extractFacebookObjectId(input = '') {
  const raw = String(input || '').trim();
  if (!raw) return '122106639411543579';
  if (/^\d+(?:_\d+)?$/.test(raw)) return raw;

  try {
    const u = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
    const fbid = u.searchParams.get('fbid');
    if (fbid && /^\d+$/.test(fbid)) return fbid;

    const storyFbid = u.searchParams.get('story_fbid');
    const pageId = u.searchParams.get('id');
    if (storyFbid && pageId) return `${pageId}_${storyFbid}`;
    if (storyFbid) return storyFbid;

    const path = u.pathname;
    const mPosts = path.match(/\/posts\/([^/?#]+)/i);
    if (mPosts && mPosts[1]) {
      const mPage = path.match(/^\/(\d+)\//);
      return mPage ? `${mPage[1]}_${mPosts[1]}` : mPosts[1];
    }

    const mPhoto = path.match(/\/photos\/(?:[^/]+\/)?(\d+)/i);
    if (mPhoto && mPhoto[1]) return mPhoto[1];

    const mVideo = path.match(/\/(?:videos|reel)\/(\d+)/i);
    if (mVideo && mVideo[1]) return mVideo[1];
  } catch (_) {}

  const m = raw.match(/fbid=(\d+)/i) || raw.match(/(\d{10,})/);
  return m ? m[1] : '122106639411543579';
}

function makeInitials(name = '') {
  const cleaned = String(name || '').trim();
  if (!cleaned || cleaned === 'ลูกค้า Facebook') return 'FB';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length > 1) {
    const a = Array.from(parts[0])[0] || '';
    const b = Array.from(parts[1])[0] || '';
    return (a + b).toUpperCase() || 'FB';
  }
  return Array.from(cleaned).slice(0, 2).join('').toUpperCase() || 'FB';
}

function formatThaiRelativeDate(isoStr) {
  if (!isoStr) return 'ล่าสุด';
  const ts = Date.parse(isoStr);
  if (Number.isNaN(ts)) return 'ล่าสุด';
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 5) return 'ล่าสุด';
  if (diffMin < 60) return `${diffMin} นาทีที่แล้ว`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} ชม. ที่แล้ว`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay} วันที่แล้ว`;
  return new Date(ts).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
}

function firestoreValueToJs(v) {
  if (!v || typeof v !== 'object') return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return Boolean(v.booleanValue);
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) {
    return (v.arrayValue.values || []).map(firestoreValueToJs);
  }
  if ('mapValue' in v) {
    const out = {};
    const fields = v.mapValue.fields || {};
    Object.keys(fields).forEach((k) => {
      out[k] = firestoreValueToJs(fields[k]);
    });
    return out;
  }
  return null;
}

function jsToFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map(jsToFirestoreValue) } };
  }
  if (typeof val === 'object') {
    const fields = {};
    Object.keys(val).forEach((k) => {
      if (val[k] !== undefined) {
        fields[k] = jsToFirestoreValue(val[k]);
      }
    });
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

async function readStoreSettingsFromFirestore() {
  try {
    const res = await fetch(FIRESTORE_SETTINGS_URL, {
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) return null;
    const doc = await res.json();
    if (!doc?.fields) return null;
    const result = {};
    Object.keys(doc.fields).forEach((k) => {
      result[k] = firestoreValueToJs(doc.fields[k]);
    });
    return result;
  } catch (_) {
    return null;
  }
}

async function patchReviewsToFirestore({
  fbReviewsPostUrl,
  customReviews,
  reviewsCommentsCount,
  reviewsReactionsCount
}) {
  const fields = {
    customReviews: jsToFirestoreValue(customReviews),
    reviewsCommentsCount: jsToFirestoreValue(reviewsCommentsCount),
    reviewsReactionsCount: jsToFirestoreValue(reviewsReactionsCount),
    updated_at: jsToFirestoreValue(new Date().toISOString())
  };
  const paths = ['customReviews', 'reviewsCommentsCount', 'reviewsReactionsCount', 'updated_at'];

  if (fbReviewsPostUrl) {
    fields.fbReviewsPostUrl = jsToFirestoreValue(fbReviewsPostUrl);
    paths.push('fbReviewsPostUrl');
  }

  const query = paths.map((p) => `updateMask.fieldPaths=${encodeURIComponent(p)}`).join('&');
  const res = await fetch(`${FIRESTORE_SETTINGS_URL}?${query}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields }),
    signal: AbortSignal.timeout(8000)
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Firestore PATCH failed (${res.status}): ${txt.slice(0, 200)}`);
  }
  return true;
}

async function resolvePagePostIdForMedia(objectId, accessToken) {
  try {
    const directRes = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(objectId)}?fields=id,page_story_id&access_token=${encodeURIComponent(accessToken)}`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (directRes.ok) {
      const directJson = await directRes.json().catch(() => null);
      if (directJson?.page_story_id) {
        return directJson.page_story_id;
      }
    }
  } catch (_) {}

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/me/published_posts?fields=id,attachments{target}&limit=100&access_token=${encodeURIComponent(accessToken)}`,
      { signal: AbortSignal.timeout(10000) }
    );
    if (!res.ok) return null;
    const json = await res.json();
    const posts = Array.isArray(json?.data) ? json.data : [];
    const match = posts.find((p) =>
      (p?.attachments?.data || []).some((att) => String(att?.target?.id || '') === String(objectId))
    );
    return match?.id || null;
  } catch (_) {
    return null;
  }
}

async function fetchNodeSummary(id, accessToken) {
  if (!id) return null;
  try {
    const url =
      `https://graph.facebook.com/v21.0/${encodeURIComponent(id)}` +
      `?fields=reactions.summary(total_count),likes.summary(total_count),comments.limit(0).summary(true)` +
      `&access_token=${encodeURIComponent(accessToken)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) return null;
    const json = await res.json().catch(() => null);
    if (!json || json.error) return null;

    let streamCommentsTotal = null;
    try {
      const streamUrl =
        `https://graph.facebook.com/v21.0/${encodeURIComponent(id)}/comments` +
        `?filter=stream&limit=0&summary=true&access_token=${encodeURIComponent(accessToken)}`;
      const sRes = await fetch(streamUrl, { signal: AbortSignal.timeout(8000) });
      if (sRes.ok) {
        const sJson = await sRes.json().catch(() => null);
        if (typeof sJson?.summary?.total_count === 'number') {
          streamCommentsTotal = sJson.summary.total_count;
        }
      }
    } catch (_) {}

    const rCount = json?.reactions?.summary?.total_count;
    const lCount = json?.likes?.summary?.total_count;
    const cCount = json?.comments?.summary?.total_count;

    const reactionsCandidates = [rCount, lCount].filter((n) => typeof n === 'number');
    const commentsCandidates = [streamCommentsTotal, cCount].filter((n) => typeof n === 'number');

    return {
      reactions: reactionsCandidates.length ? Math.max(...reactionsCandidates) : null,
      comments: commentsCandidates.length ? Math.max(...commentsCandidates) : null
    };
  } catch (_) {
    return null;
  }
}

async function fetchFacebookCommentsLive({ objectId, accessToken }) {
  let targetId = objectId;
  if (!String(objectId).includes('_')) {
    const parentPostId = await resolvePagePostIdForMedia(objectId, accessToken);
    if (parentPostId) {
      targetId = parentPostId;
    }
  }

  const buildCommentsUrl = (id) =>
    `https://graph.facebook.com/v21.0/${encodeURIComponent(id)}/comments` +
    `?fields=id,from,message,created_time,like_count&filter=toplevel&order=reverse_chronological&limit=50&summary=true` +
    `&access_token=${encodeURIComponent(accessToken)}`;

  let commentsRes = await fetch(buildCommentsUrl(targetId), { signal: AbortSignal.timeout(10000) });
  let commentsJson = await commentsRes.json().catch(() => ({}));

  if ((!commentsRes.ok || commentsJson?.error) && targetId !== objectId) {
    targetId = objectId;
    commentsRes = await fetch(buildCommentsUrl(targetId), { signal: AbortSignal.timeout(10000) });
    commentsJson = await commentsRes.json().catch(() => ({}));
  }

  if (!commentsRes.ok || commentsJson?.error) {
    return {
      ok: false,
      status: commentsRes.status,
      error: commentsJson?.error?.message || `Graph API HTTP ${commentsRes.status}`
    };
  }

  // Query summary on BOTH original photo/object node and resolved Page Post node (Facebook splits photo vs story counts)
  const [targetSummary, objectSummary] = await Promise.all([
    fetchNodeSummary(targetId, accessToken),
    targetId !== objectId ? fetchNodeSummary(objectId, accessToken) : Promise.resolve(null)
  ]);

  const reactionNums = [targetSummary?.reactions, objectSummary?.reactions].filter((n) => typeof n === 'number');
  const reactionsCount = reactionNums.length ? Math.max(...reactionNums) : null;

  const commentNums = [
    targetSummary?.comments,
    objectSummary?.comments,
    commentsJson?.summary?.total_count
  ].filter((n) => typeof n === 'number');
  const metaSummaryComments = commentNums.length ? Math.max(...commentNums) : null;

  const rawComments = Array.isArray(commentsJson?.data) ? commentsJson.data : [];
  const mapped = rawComments
    .filter((c) => c && String(c.message || '').trim().length > 0)
    .map((c, idx) => {
      // Meta API only reveals `from.name` for the app developer, so keep all Graph-synced cards uniformly anonymous unless manually named
      const authorName = 'ลูกค้า Facebook';
      return {
        id: `fb_live_${c.id || idx}`,
        fbCommentId: c.id || '',
        name: authorName,
        initials: makeInitials(authorName),
        comment: String(c.message).trim(),
        rating: 5,
        date: formatThaiRelativeDate(c.created_time),
        verified: true,
        hasAuthorHeart: false,
        typeBadge: '🌟 คอมเมนต์จริงจากโพสต์ Facebook',
        highlight: 'ลูกค้ายืนยันจากเพจ PUBG SIAM'
      };
    });

  return {
    ok: true,
    objectId,
    resolvedTargetId: targetId,
    reviews: mapped,
    commentsCount: Math.max(mapped.length, metaSummaryComments || 0),
    reactionsCount
  };
}

function normalizeKey(rev) {
  const n = String(rev?.name || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const c = String(rev?.comment || '').toLowerCase().replace(/\s+/g, ' ').trim();
  return `${n}::${c}`;
}

function normalizeCommentOnly(comment) {
  return String(comment || '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function mergeLiveAndExistingReviews(liveReviews = [], existingReviews = []) {
  const usedExistingIndices = new Set();
  const existingByFbId = new Map();
  const existingByFullKey = new Map();
  const existingIndicesByComment = new Map();

  existingReviews.forEach((r, idx) => {
    if (r?.fbCommentId) existingByFbId.set(r.fbCommentId, idx);
    existingByFullKey.set(normalizeKey(r), idx);
    const ck = normalizeCommentOnly(r?.comment);
    if (ck) {
      if (!existingIndicesByComment.has(ck)) existingIndicesByComment.set(ck, []);
      existingIndicesByComment.get(ck).push(idx);
    }
  });

  const merged = [];
  let newAdded = 0;

  // 1. Keep fresh live comments first, matching existing named reviews 1-to-1 so real names/badges are preserved
  liveReviews.forEach((live) => {
    let matchedIdx;
    if (live.fbCommentId && existingByFbId.has(live.fbCommentId)) {
      const idx = existingByFbId.get(live.fbCommentId);
      if (!usedExistingIndices.has(idx)) matchedIdx = idx;
    }
    if (matchedIdx === undefined) {
      const fk = normalizeKey(live);
      if (existingByFullKey.has(fk)) {
        const idx = existingByFullKey.get(fk);
        if (!usedExistingIndices.has(idx)) matchedIdx = idx;
      }
    }
    // When Meta privacy omits `from.name` (`ลูกค้า Facebook`), match an existing named review with the same comment 1-to-1
    if (matchedIdx === undefined && live.name === 'ลูกค้า Facebook') {
      const ck = normalizeCommentOnly(live.comment);
      const candidates = existingIndicesByComment.get(ck) || [];
      matchedIdx = candidates.find((idx) => !usedExistingIndices.has(idx));
    }

    if (matchedIdx !== undefined) {
      usedExistingIndices.add(matchedIdx);
      const match = existingReviews[matchedIdx];
      const keepExistingName = live.name === 'ลูกค้า Facebook' && match.name && match.name !== 'ลูกค้า Facebook';
      merged.push({
        ...live,
        id: match.id || live.id,
        fbCommentId: live.fbCommentId || match.fbCommentId || '',
        name: keepExistingName ? match.name : live.name,
        initials: keepExistingName ? (match.initials || live.initials) : live.initials,
        hasAuthorHeart: Boolean(match.hasAuthorHeart),
        isVerifiedBadge: Boolean(match.isVerifiedBadge),
        typeBadge: match.typeBadge || live.typeBadge,
        highlight: match.highlight || live.highlight
      });
    } else {
      newAdded++;
      merged.push(live);
    }
  });

  // 2. Preserve any manually added / older existing reviews that weren't matched above
  existingReviews.forEach((old, idx) => {
    if (!usedExistingIndices.has(idx)) {
      merged.push(old);
    }
  });

  return { merged, newAdded };
}

async function syncFacebookReviews({
  postUrl,
  postId,
  accessToken,
  saveIfUpdated = true,
  forceSave = false
} = {}) {
  const cloud = await readStoreSettingsFromFirestore();
  const existingReviews = Array.isArray(cloud?.customReviews) ? cloud.customReviews : [];
  const effectivePostUrl = postUrl || cloud?.fbReviewsPostUrl || DEFAULT_POST_URL;
  const objectId = extractFacebookObjectId(postId || effectivePostUrl);

  const fallbackComments = Math.max(existingReviews.length, Number(cloud?.reviewsCommentsCount || existingReviews.length || 5));
  const fallbackReactions = Number(cloud?.reviewsReactionsCount ?? 3);

  if (!accessToken) {
    return {
      success: true,
      isLive: false,
      configured: false,
      reason: 'MISSING_FB_PAGE_ACCESS_TOKEN',
      objectId,
      postUrl: effectivePostUrl,
      commentsCount: fallbackComments,
      reactionsCount: fallbackReactions,
      rating: '5.0',
      reviews: existingReviews
    };
  }

  const liveRes = await fetchFacebookCommentsLive({ objectId, accessToken });
  if (!liveRes.ok) {
    return {
      success: true,
      isLive: false,
      configured: true,
      reason: liveRes.error,
      objectId,
      postUrl: effectivePostUrl,
      commentsCount: fallbackComments,
      reactionsCount: fallbackReactions,
      rating: '5.0',
      reviews: existingReviews
    };
  }

  const { merged, newAdded } = mergeLiveAndExistingReviews(liveRes.reviews, existingReviews);
  const nextCommentsCount = Math.max(
    merged.length,
    Number(liveRes.commentsCount || merged.length),
    Number(cloud?.reviewsCommentsCount || 0)
  );
  const nextReactionsCount =
    typeof liveRes.reactionsCount === 'number'
      ? Math.max(liveRes.reactionsCount, Number(cloud?.reviewsReactionsCount || 0))
      : fallbackReactions;

  let persisted = false;
  if (
    forceSave ||
    (saveIfUpdated &&
      (newAdded > 0 ||
        nextCommentsCount !== cloud?.reviewsCommentsCount ||
        nextReactionsCount !== cloud?.reviewsReactionsCount))
  ) {
    try {
      await patchReviewsToFirestore({
        fbReviewsPostUrl: effectivePostUrl,
        customReviews: merged,
        reviewsCommentsCount: nextCommentsCount,
        reviewsReactionsCount: nextReactionsCount
      });
      persisted = true;
    } catch (err) {
      console.warn('[fbReviewsCore] Firestore save failed:', err.message);
    }
  }

  return {
    success: true,
    isLive: true,
    configured: true,
    persisted,
    newAdded,
    objectId,
    postUrl: effectivePostUrl,
    commentsCount: nextCommentsCount,
    reactionsCount: nextReactionsCount,
    rating: '5.0',
    reviews: merged
  };
}

module.exports = {
  DEFAULT_POST_URL,
  extractFacebookObjectId,
  syncFacebookReviews,
  readStoreSettingsFromFirestore,
  patchReviewsToFirestore
};
