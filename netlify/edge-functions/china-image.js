const ALLOWED_IMAGE_HOSTS = new Set([
  'oss.xuxug.com',
  'static.ldds.com',
  'imgyhy.yihaoyou.com',
  'cos.yihaowan.com',
  'cos.wky6.com',
  'static.jcdianwan.com',
  'www.yyyxkch.com',
  'yyyxkch.com'
]);

const ORIGIN_REFERERS = {
  xgkk: 'https://xuegaokk.ayxds.com/',
  xmgg: 'https://xmgg.ayxds.com/',
  xf: 'https://xf.ayxds.com/',
  yyy: 'https://www.yyyxkch.com/'
};

function getRefererCandidates(targetUrl, srcHint) {
  const candidates = [];
  const hintKey = String(srcHint || '').toLowerCase().trim();
  if (ORIGIN_REFERERS[hintKey]) {
    candidates.push(ORIGIN_REFERERS[hintKey]);
  }
  if (targetUrl.hostname.includes('yyyxkch.com')) {
    candidates.push('https://www.yyyxkch.com/');
  } else {
    candidates.push('https://xuegaokk.ayxds.com/', 'https://xmgg.ayxds.com/', 'https://xf.ayxds.com/');
  }
  return Array.from(new Set(candidates));
}

export default async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS'
      }
    });
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  try {
    const reqUrl = new URL(request.url);
    const rawTarget = reqUrl.searchParams.get('url') || '';
    const srcHint = reqUrl.searchParams.get('src') || '';

    let targetUrl;
    try {
      targetUrl = new URL(rawTarget);
    } catch (_) {
      return new Response('Invalid URL', { status: 400, headers: { 'Cache-Control': 'no-store' } });
    }

    if ((targetUrl.protocol !== 'https:' && targetUrl.protocol !== 'http:') || !ALLOWED_IMAGE_HOSTS.has(targetUrl.hostname)) {
      return new Response('Forbidden host', { status: 403, headers: { 'Cache-Control': 'no-store' } });
    }

    const referers = getRefererCandidates(targetUrl, srcHint);
    let upstreamRes = null;

    for (const ref of referers) {
      try {
        const res = await fetch(targetUrl.toString(), {
          method: 'GET',
          redirect: 'follow',
          headers: {
            Referer: ref,
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
            Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8'
          }
        });

        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (res.ok && (ct.startsWith('image/') || ct === 'application/octet-stream')) {
          upstreamRes = res;
          break;
        }
        // Drain unused response body before retrying next Referer
        try { await res.body?.cancel(); } catch (_) {}
        if (res.status !== 403) {
          upstreamRes = res;
          break;
        }
      } catch (_) {}
    }

    if (!upstreamRes || !upstreamRes.ok) {
      return new Response('Upstream image unavailable', {
        status: upstreamRes?.status === 404 ? 404 : 502,
        headers: { 'Cache-Control': 'no-store' }
      });
    }

    const contentType = upstreamRes.headers.get('content-type') || 'image/png';
    if (!contentType.toLowerCase().startsWith('image/') && contentType.toLowerCase() !== 'application/octet-stream') {
      try { await upstreamRes.body?.cancel(); } catch (_) {}
      return new Response('Invalid upstream media type', {
        status: 502,
        headers: { 'Cache-Control': 'no-store' }
      });
    }

    const headers = new Headers({
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=604800, s-maxage=2592000, stale-while-revalidate=604800',
      'Netlify-CDN-Cache-Control': 'public, max-age=2592000, stale-while-revalidate=604800',
      'Netlify-Vary': 'query=url|src',
      'X-Content-Type-Options': 'nosniff',
      'Access-Control-Allow-Origin': '*'
    });

    const contentLength = upstreamRes.headers.get('content-length');
    if (contentLength) {
      headers.set('Content-Length', contentLength);
    }

    return new Response(request.method === 'HEAD' ? null : upstreamRes.body, {
      status: 200,
      headers
    });
  } catch (err) {
    return new Response(`Proxy error: ${err.message}`, {
      status: 502,
      headers: { 'Cache-Control': 'no-store' }
    });
  }
};

export const config = {
  path: '/api/china-image',
  cache: 'manual'
};
