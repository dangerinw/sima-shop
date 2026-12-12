const PROXIED_HOSTS = new Set([
  'oss.xuxug.com',
  'cos.wky6.com',
  'www.yyyxkch.com',
  'yyyxkch.com'
]);

const FALLBACK_PROXY_HOSTS = new Set([
  'static.ldds.com',
  'imgyhy.yihaoyou.com',
  'cos.yihaowan.com',
  'static.jcdianwan.com'
]);

/**
 * Derive compact upstream source hint (xgkk / xmgg / xf / yyy) from account metadata.
 */
export function getChinaSourceParam(accountOrSource) {
  if (!accountOrSource) return '';
  if (typeof accountOrSource === 'string') {
    const lower = accountOrSource.toLowerCase();
    if (lower.includes('xmgg')) return 'xmgg';
    if (lower.includes('xgkk') || lower.includes('xuegao')) return 'xgkk';
    if (lower.includes('xf')) return 'xf';
    if (lower.includes('yyy')) return 'yyy';
    return lower;
  }

  const raw = String(accountOrSource.sourceKey || accountOrSource.source || accountOrSource.sourceShop || '').toLowerCase();
  if (raw.includes('xmgg')) return 'xmgg';
  if (raw.includes('xgkk') || raw.includes('xuegao')) return 'xgkk';
  if (raw.includes('xf')) return 'xf';
  if (raw.includes('yyy')) return 'yyy';

  const idStr = String(accountOrSource.id || accountOrSource.bianhao || '').toLowerCase();
  if (idStr.includes('xmgg')) return 'xmgg';
  if (idStr.includes('xgkk')) return 'xgkk';
  if (idStr.includes('xf')) return 'xf';
  if (idStr.includes('dlmx')) return 'yyy';
  return '';
}

/**
 * Rewrite referer-protected Chinese CDN image URLs through our cached Edge image proxy.
 */
export function getProxiedChinaImageUrl(rawUrl, accountOrSource) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith('/') || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (PROXIED_HOSTS.has(parsed.hostname)) {
      const src = getChinaSourceParam(accountOrSource);
      const params = new URLSearchParams({ url: trimmed });
      if (src) params.set('src', src);
      return `/api/china-image?${params.toString()}`;
    }
  } catch (_) {
    return trimmed;
  }
  return trimmed;
}

/**
 * Return proxy URL if a direct Chinese CDN image fails in-browser (e.g., new hotlink block).
 */
export function getChinaImageProxyFallbackUrl(rawUrl, accountOrSource) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith('/')) return '';
  try {
    const parsed = new URL(trimmed);
    if (PROXIED_HOSTS.has(parsed.hostname) || FALLBACK_PROXY_HOSTS.has(parsed.hostname)) {
      const src = getChinaSourceParam(accountOrSource);
      const params = new URLSearchParams({ url: trimmed });
      if (src) params.set('src', src);
      return `/api/china-image?${params.toString()}`;
    }
  } catch (_) {
    return '';
  }
  return '';
}

/**
 * Safe img onError handler that retries direct Chinese CDN images once through /api/china-image.
 */
export function attachProxyFallback(event, rawUrl, accountOrSource) {
  const img = event?.currentTarget;
  if (!img || img.dataset.proxyRetried) return;
  const fallback = getChinaImageProxyFallbackUrl(rawUrl, accountOrSource);
  if (fallback && !img.src.includes('/api/china-image')) {
    img.dataset.proxyRetried = '1';
    img.src = fallback;
  }
}
