// Live China Marketplace Keyword & Code Search Proxy (/api/china-search)
// Searches upstream fzht.xuxug.com live so newly listed or duplicate-code accounts (e.g. "Mao") appear immediately!

const stockCore = require('../scripts/chinaStockCore.js');

const {
  SOURCES,
  cleanBianhao,
  translateToThai,
  translateToEnglish,
  detectCategory,
  extractTags,
  extractGunLevels,
  calculateTieredPrice,
  classifyRankAndSanitize
} = stockCore;

function parseSearchInput(rawQuery) {
  let q = String(rawQuery || '').trim();
  q = q.replace(/^#/, '').replace(/^CN-/i, '').trim();

  let preferredSource = '';
  if (/^XGKK[-_]/i.test(q)) {
    preferredSource = 'xgkk';
    q = q.replace(/^XGKK[-_]/i, '').trim();
  } else if (/^XMGG[-_]/i.test(q)) {
    preferredSource = 'xmgg';
    q = q.replace(/^XMGG[-_]/i, '').trim();
  } else if (/^XF[-_]/i.test(q)) {
    preferredSource = 'xf';
    q = q.replace(/^XF[-_]/i, '').trim();
  }

  return { q, preferredSource };
}

async function querySourceSearch(src, keyword, page = 1) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch('https://fzht.xuxug.com/api/api/newShangpinList', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Accept': 'application/json, text/plain, */*',
        'Content-Type': 'application/json',
        'Origin': src.origin,
        'Referer': `${src.origin}/`,
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
      },
      body: JSON.stringify({
        page,
        size: 20,
        datainfo: {
          zuidijia: '',
          zuigaojia: '',
          guanjianci: keyword,
          biaoqian: [],
          paixu: ''
        }
      })
    });
    clearTimeout(timer);
    if (!res.ok) return { total: 0, items: [] };
    const json = await res.json();
    const pageData = json?.data;
    return {
      total: Number(pageData?.total || 0),
      lastPage: Number(pageData?.last_page || 1),
      items: Array.isArray(pageData?.data) ? pageData.data : []
    };
  } catch (_) {
    return { total: 0, lastPage: 1, items: [] };
  }
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=120');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const rawQ = req.query.q || '';
    const { q, preferredSource } = parseSearchInput(rawQ);

    if (!q || q.length < 2) {
      return res.status(400).json({ success: false, message: 'Query must be at least 2 characters', items: [] });
    }

    const pricingOpts = {
      cnyRateThb: parseFloat(req.query.cnyRateThb || '5.2'),
      cnyRateVnd: parseFloat(req.query.cnyRateVnd || '3700'),
      markupMode: String(req.query.mode || 'tiered').toLowerCase(),
      markupThreshold: parseFloat(req.query.threshold || '100000'),
      markupTier1Percent: parseFloat(req.query.tier1 ?? '10'),
      markupTier2Percent: parseFloat(req.query.tier2 ?? '13'),
      markupPercent: parseFloat(req.query.markupPercent ?? '10')
    };

    const primarySrc = SOURCES.find((s) => s.key === preferredSource) || SOURCES[0];
    const page1 = await querySourceSearch(primarySrc, q, 1);

    const pagesToProcess = [{ src: primarySrc, items: page1.items }];

    // If multiple pages match (e.g. "Mao" has 29 items across 2 pages), fetch up to page 3
    const extraPages = [];
    const maxPages = Math.min(page1.lastPage || 1, 3);
    for (let p = 2; p <= maxPages; p++) {
      extraPages.push(querySourceSearch(primarySrc, q, p).then((r) => ({ src: primarySrc, items: r.items })));
    }

    // If primary returned fewer than 10 results, also check XMGG/XF page 1 in parallel
    if (page1.items.length < 10) {
      SOURCES.filter((s) => s.key !== primarySrc.key).forEach((altSrc) => {
        extraPages.push(querySourceSearch(altSrc, q, 1).then((r) => ({ src: altSrc, items: r.items })));
      });
    }

    if (extraPages.length > 0) {
      const extraResults = await Promise.all(extraPages);
      pagesToProcess.push(...extraResults);
    }

    const accountMap = new Map();
    const seenDedupKeys = new Set();

    for (const { src, items } of pagesToProcess) {
      for (const item of items) {
        const { cleanCode, rawOriginal } = cleanBianhao(item.bianhao || item.id);

        let dedupKey = '';
        if (item.img) {
          const mImg = item.img.match(/([0-9a-zA-Z_-]+\.(png|jpg|jpeg|webp))/i);
          if (mImg && !mImg[1].toLowerCase().startsWith('default')) {
            dedupKey = 'IMG_' + mImg[1].toLowerCase();
          }
        }
        if (!dedupKey) {
          dedupKey = `RAWID_${src.key}_${item.id || cleanCode}`;
        }
        if (seenDedupKeys.has(dedupKey)) continue;
        seenDedupKeys.add(dedupKey);

        const rmbPrice = Number(item.shoujia || 0);
        const priceInfo = calculateTieredPrice(rmbPrice, pricingOpts);
        if (priceInfo.priceTHB < 500) continue;

        let uniqueCode = cleanCode;
        if (!uniqueCode.toLowerCase().startsWith(src.key.toLowerCase())) {
          uniqueCode = `${src.key.toUpperCase()}-${uniqueCode}`;
        }
        let id = `CN-${uniqueCode}`;
        if (accountMap.has(id)) {
          const existing = accountMap.get(id);
          if (existing && String(existing.rawId) === String(item.id)) continue;
          id = item.id ? `CN-${uniqueCode}-${item.id}` : `CN-${uniqueCode}-${accountMap.size}`;
        }

        const rawTitle = item.title || 'PUBG PC Steam Account';
        const translatedTitleTh = translateToThai(rawTitle);
        const translatedTitleEn = translateToEnglish(rawTitle);
        const gunLevelTh = extractGunLevels(rawTitle);
        const rankInfo = classifyRankAndSanitize(
          rawTitle,
          rawOriginal,
          uniqueCode,
          translatedTitleTh,
          translatedTitleEn
        );

        accountMap.set(id, {
          id,
          rawId: item.id,
          bianhao: uniqueCode,
          rawBianhao: rawOriginal,
          sourceShop: src.name,
          sourceKey: src.key,
          region: 'cn',
          category: detectCategory(rawTitle),
          rawTitle,
          title_th: rankInfo.title_th,
          title_en: rankInfo.title_en,
          rmbPrice,
          priceTHB: priceInfo.priceTHB,
          priceVND: priceInfo.priceVND,
          originalPriceTHB: priceInfo.originalPriceTHB,
          originalPriceVND: priceInfo.originalPriceVND,
          markupAppliedPercent: priceInfo.activeMarkupPercent,
          profitTHB: priceInfo.profitTHB,
          tags: extractTags(rawTitle),
          images: item.img ? [item.img] : [],
          coverImg: item.img || '',
          rank: rankInfo.rankTierTh,
          rank_th: rankInfo.rankTierTh,
          rank_en: rankInfo.rankTierEn,
          playtime_th: rankInfo.playtime,
          playtime_en: rankInfo.playtimeEn,
          gunLevel_th: gunLevelTh,
          isSold: false,
          isHot: rmbPrice >= 5000 || rawTitle.includes('极品') || rawTitle.includes('柏林')
        });
      }
    }

    const resultList = Array.from(accountMap.values());
    return res.status(200).json({
      success: true,
      query: q,
      total: resultList.length,
      items: resultList
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      error: err.message,
      items: []
    });
  }
};
