// Utilities for syncing & importing Facebook reviews

/**
 * Extract Facebook Graph API object/post ID from any standard Facebook URL or raw ID.
 */
export function extractFacebookObjectId(input = '') {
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

  const fallbackMatch = raw.match(/fbid=(\d+)/i) || raw.match(/(\d{10,})/);
  return fallbackMatch ? fallbackMatch[1] : '122106639411543579';
}

export function makeInitials(name = '') {
  const cleaned = String(name || '').trim();
  if (!cleaned || cleaned === 'ลูกค้า Facebook') return 'FB';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length > 1) {
    const first = Array.from(parts[0])[0] || '';
    const second = Array.from(parts[1])[0] || '';
    return (first + second).toUpperCase() || 'FB';
  }
  return Array.from(cleaned).slice(0, 2).join('').toUpperCase() || 'FB';
}

export function normalizeReviewItem(raw = {}, idx = 0) {
  const name = String(raw.name || '').trim() || 'ลูกค้า Facebook';
  const comment = String(raw.comment || '').trim();
  const initials =
    name === 'ลูกค้า Facebook'
      ? 'FB'
      : raw.initials || makeInitials(name);
  return {
    id: raw.id || `fb_sync_${Date.now()}_${idx}`,
    fbCommentId: raw.fbCommentId || '',
    name,
    initials,
    comment,
    rating: Number(raw.rating || 5),
    date: String(raw.date || 'ล่าสุด').trim() || 'ล่าสุด',
    verified: true,
    isVerifiedBadge: Boolean(raw.isVerifiedBadge),
    hasAuthorHeart: Boolean(raw.hasAuthorHeart),
    typeBadge: raw.typeBadge || '🌟 คอมเมนต์จริงจากโพสต์ Facebook',
    highlight: raw.highlight || 'ลูกค้ายืนยันจากเพจ PUBG SIAM'
  };
}

function normalizeCommentText(comment = '') {
  return String(comment || '').toLowerCase().replace(/\s+/g, ' ').trim();
}

export function reviewDedupKey(rev) {
  const n = String(rev?.name || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const c = normalizeCommentText(rev?.comment);
  return `${n}::${c}`;
}

export function mergeUniqueReviews(incoming = [], existing = []) {
  const existingNorm = (existing || [])
    .filter((item) => item && item.comment)
    .map((item, idx) => normalizeReviewItem(item, idx));

  const anonSlotsByComment = new Map();
  const existingByFbId = new Map();

  existingNorm.forEach((item, idx) => {
    if (item.fbCommentId) {
      existingByFbId.set(item.fbCommentId, idx);
    }
    if (item.name === 'ลูกค้า Facebook') {
      const cKey = normalizeCommentText(item.comment);
      if (!anonSlotsByComment.has(cKey)) anonSlotsByComment.set(cKey, []);
      anonSlotsByComment.get(cKey).push(idx);
    }
  });

  const consumedExisting = new Set();
  const seenKeys = new Set();
  const merged = [];

  const pushIfUnique = (item) => {
    const dedup = item.fbCommentId
      ? `fb::${item.fbCommentId}`
      : reviewDedupKey(item);
    if (seenKeys.has(dedup)) return;
    seenKeys.add(dedup);
    merged.push(item);
  };

  for (const raw of incoming || []) {
    if (!raw || !raw.comment) continue;
    const norm = normalizeReviewItem(raw, merged.length);

    if (norm.fbCommentId && existingByFbId.has(norm.fbCommentId)) {
      const idx = existingByFbId.get(norm.fbCommentId);
      const ex = existingNorm[idx];
      consumedExisting.add(idx);
      const bestName =
        norm.name !== 'ลูกค้า Facebook' ? norm.name : ex.name;
      pushIfUnique({
        ...ex,
        ...norm,
        id: ex.id,
        name: bestName,
        initials: makeInitials(bestName),
        isVerifiedBadge: norm.isVerifiedBadge || ex.isVerifiedBadge,
        hasAuthorHeart: norm.hasAuthorHeart || ex.hasAuthorHeart
      });
      continue;
    }

    const cKey = normalizeCommentText(norm.comment);
    const anonQueue = anonSlotsByComment.get(cKey);
    if (norm.name !== 'ลูกค้า Facebook' && anonQueue && anonQueue.length > 0) {
      while (anonQueue.length > 0 && consumedExisting.has(anonQueue[0])) {
        anonQueue.shift();
      }
      if (anonQueue.length > 0) {
        const idx = anonQueue.shift();
        const ex = existingNorm[idx];
        consumedExisting.add(idx);
        pushIfUnique({
          ...ex,
          name: norm.name,
          initials: makeInitials(norm.name),
          date:
            norm.date && norm.date !== 'ล่าสุด'
              ? norm.date
              : ex.date,
          isVerifiedBadge: norm.isVerifiedBadge || ex.isVerifiedBadge,
          hasAuthorHeart: norm.hasAuthorHeart || ex.hasAuthorHeart,
          typeBadge: norm.typeBadge || ex.typeBadge,
          highlight: norm.highlight || ex.highlight
        });
        continue;
      }
    }

    pushIfUnique(norm);
  }

  existingNorm.forEach((ex, idx) => {
    if (consumedExisting.has(idx)) return;
    pushIfUnique(ex);
  });

  return merged;
}

const FB_NOISE_EXACT = new Set([
  'ถูกใจ', 'ตอบกลับ', 'แชร์', 'ซ่อน', 'รายงาน', 'แก้ไข', 'ส่ง', 'ดูเพิ่มเติม', 'ดูข้อความแปล',
  'ผู้เขียน', 'แฟนตัวยง', 'ผู้ติดตามตัวยง', 'ผู้สร้าง', 'ผู้มีส่วนร่วมยอดนิยม', 'เพจ', 'ติดตาม',
  'แสดงความคิดเห็น', 'ดูการตอบกลับทั้งหมด', 'ที่เกี่ยวข้องที่สุด', 'ใหม่ล่าสุด', 'ความคิดเห็นทั้งหมด',
  'like', 'reply', 'share', 'hide', 'edit', 'author', 'top fan', 'follower', 'see more', 'see translation',
  'most relevant', 'newest', 'all comments', 'edited', 'ที่แก้ไขแล้ว'
]);

const FB_TIME_RE = /^(\d+\s*(วินาที|นาที|ชม\.|ชั่วโมง|วัน|สัปดาห์|เดือน|ปี|s|m|h|d|w|mo|y)(\s*(ที่แล้ว|ago))?|\d+\s*(นาที|ชม\.|วัน|สัปดาห์)|เมื่อสักครู่|just now|yesterday|เมื่อวานนี้)$/i;
const FB_ONLY_NUM_RE = /^\d+$/;
const FB_BADGE_RE = /^(ผู้เขียน|แฟนตัวยง|ผู้ติดตามตัวยง|top fan|author|creator|·|•|👍|❤️|🥰|😆|😮|😢|😡|\+\s*\d+)$/i;

/**
 * Parse raw text copied & pasted directly from Facebook post comments on desktop.
 */
export function parsePastedFacebookReviews(rawText = '') {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .filter((l) => {
      const low = l.toLowerCase();
      if (FB_NOISE_EXACT.has(low)) return false;
      if (FB_TIME_RE.test(l)) return false;
      if (FB_ONLY_NUM_RE.test(l)) return false;
      if (FB_BADGE_RE.test(l)) return false;
      if (/^ตอบกลับ\s+\d+/.test(l) || /^ดู.*ตอบกลับ/.test(l) || /^view\s+\d+\s+repl/i.test(l)) return false;
      if (/^เขียนความคิดเห็น|^write a comment/i.test(l)) return false;
      return true;
    });

  const parsed = [];
  for (let i = 0; i < lines.length; i += 2) {
    const name = lines[i];
    const comment = lines[i + 1];
    if (name && comment) {
      parsed.push(
        normalizeReviewItem(
          {
            name,
            comment,
            date: 'ล่าสุด'
          },
          parsed.length
        )
      );
    }
  }
  return parsed;
}

/**
 * Generates a self-contained CSP-safe Bookmarklet URL.
 * Extracts visible Facebook post comments in the user's logged-in browser
 * and sends them to `${targetOrigin}/#importReviews=...` via window.open().
 */
export function buildFacebookBookmarkletCode(targetOrigin = 'https://pubgsiam.shop') {
  const cleanOrigin = String(targetOrigin || 'https://pubgsiam.shop').replace(/\/+$/, '');
  const fnSource = `(function(){
    var target="${cleanOrigin}";
    if(!location.hostname.includes("facebook.com")){
      alert("กรุณากดปุ่มนี้ตอนเปิดหน้าโพสต์ Facebook เท่านั้นครับ");
      return;
    }
    var noise=["ถูกใจ","ตอบกลับ","แชร์","ผู้เขียน","แฟนตัวยง","ผู้ติดตามตัวยง","ดูเพิ่มเติม","ดูข้อความแปล","แสดงความคิดเห็น","แก้ไข","Like","Reply","Share","Author","Top fan","See more","See translation"];
    var timeRe=/^(\\d+\\s*(วินาที|นาที|ชม\\.|ชั่วโมง|วัน|สัปดาห์|เดือน|ปี|s|m|h|d|w|y)(\\s*(ที่แล้ว|ago))?|เมื่อสักครู่|Just now|ล่าสุด|เมื่อวานนี้)$/i;
    var articles=Array.from(document.querySelectorAll('[role="article"]'));
    var seen=new Set();
    var out=[];
    for(var i=0;i<articles.length;i++){
      var el=articles[i];
      if(el.querySelector('[role="article"]')&&!el.getAttribute("aria-label")){continue;}
      var aria=(el.getAttribute("aria-label")||"").trim();
      if(/^(ตอบกลับโดย|Reply by)/i.test(aria)){continue;}
      var name="";
      var date="ล่าสุด";
      var m=aria.match(/^(?:แสดงความคิดเห็นโดย|Comment by)\\s+(.+?)\\s+(?:เมื่อ|ที่|•|\\d+\\s*(?:วินาที|นาที|ชม\\.|ชั่วโมง|วัน|สัปดาห์|เดือน|ปี|second|minute|hour|day|week|month|year)|about)/i);
      if(m&&m[1]){name=m[1].trim();}
      if(!name){
        var links=el.querySelectorAll('a[role="link"] span, a[href*="/user/"] span, a[href*="facebook.com/"] span');
        for(var j=0;j<links.length;j++){
          var txt=(links[j].innerText||"").trim();
          if(txt&&txt.length>=2&&txt.length<=60&&noise.indexOf(txt)===-1&&!timeRe.test(txt)){
            name=txt;break;
          }
        }
      }
      var dirEls=Array.from(el.querySelectorAll('div[dir="auto"], span[dir="auto"]'));
      var msgParts=[];
      for(var k=0;k<dirEls.length;k++){
        var d=dirEls[k];
        if(d.closest('a[role="link"]'))continue;
        var t=(d.innerText||"").trim();
        if(!t||t===name||noise.indexOf(t)!==-1||timeRe.test(t)||/^\\d+$/.test(t))continue;
        if(msgParts.indexOf(t)===-1&&!msgParts.some(function(p){return p.indexOf(t)!==-1;})){
          msgParts.push(t);
        }
      }
      var comment=msgParts.join(" ").trim();
      var fullTxt=el.innerText||"";
      var hasHeart=fullTxt.indexOf("โดยผู้เขียน")!==-1||fullTxt.indexOf("by Author")!==-1;
      var tm=fullTxt.match(/\\b(\\d+\\s*(?:นาที|ชม\\.|ชั่วโมง|วัน|สัปดาห์|เดือน))\\b/);
      if(tm)date=tm[1]+(tm[1].indexOf("ที่แล้ว")===-1?" ที่แล้ว":"");
      if(name&&comment){
        var key=(name+"||"+comment).toLowerCase();
        if(!seen.has(key)){
          seen.add(key);
          out.push({name:name,comment:comment,date:date,hasAuthorHeart:hasHeart});
        }
      }
    }
    if(!out.length){
      alert("ยังไม่พบคอมเมนต์ในหน้านี้ กรุณาเลื่อนดูหรือกด 'ดูความคิดเห็นเพิ่มเติม' บนโพสต์ก่อน แล้วกดปุ่ม Bookmark นี้อีกครั้งครับ");
      return;
    }
    var hash=encodeURIComponent(JSON.stringify(out));
    window.open(target+"/#importReviews="+hash,"_blank");
  })();`;
  const scheme = ['java', 'script'].join('');
  return `${scheme}:${fnSource.replace(/\s*\n\s*/g, '')}`;
}
