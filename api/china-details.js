// Vercel Serverless Edge Function: Multi-Source Live China PUBG Account Details & Screenshots
// Supports 4 Chinese platforms:
// Link 1: https://xf.ayxds.com/pc/ (Origin: https://xf.ayxds.com)
// Link 2: www.yyyxkch.com (Origin: https://www.yyyxkch.com)
// Link 3: https://xmgg.ayxds.com/pc/ (Origin: https://xmgg.ayxds.com)
// Link 4: https://xuegaokk.ayxds.com/pc/ (Origin: https://xuegaokk.ayxds.com)

// In-Memory LRU Cache with 1-hour TTL for ultra-fast instant responses
const detailsCache = new Map();
const CACHE_TTL_MS = 60 * 60 * 1000;

async function fetchWithTimeout(url, options, timeoutMs = 4000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(timer);
    return res;
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

function calculateTieredPrice(rmbPrice, cnyRateThb = 5.2, cnyRateVnd = 3700) {
  const rawRmb = Number(rmbPrice || 0);
  const rawThb = rawRmb * Number(cnyRateThb || 5.2);
  const rawVnd = rawRmb * Number(cnyRateVnd || 3700);

  let priceTHB = 0;
  let profitTHB = 0;
  let activeMarkupPercent = 0;

  if (rawThb < 500) {
    // ไอดีต่ำกว่า 500 + 50 บาท
    profitTHB = 50;
    priceTHB = Math.round((rawThb + 50) / 10) * 10;
    activeMarkupPercent = rawThb > 0 ? Math.round((50 / rawThb) * 100) : 0;
  } else if (rawThb < 1000) {
    // ต่ำกว่า 1000 + 100 บาท
    profitTHB = 100;
    priceTHB = Math.round((rawThb + 100) / 10) * 10;
    activeMarkupPercent = rawThb > 0 ? Math.round((100 / rawThb) * 100) : 0;
  } else if (rawThb < 100000) {
    // ต่ำกว่า 100000 + 10%
    activeMarkupPercent = 10;
    profitTHB = Math.round(rawThb * 0.10);
    priceTHB = Math.round((rawThb * 1.10) / 10) * 10;
  } else {
    // มากกว่า 100000 + 13%
    activeMarkupPercent = 13;
    profitTHB = Math.round(rawThb * 0.13);
    priceTHB = Math.round((rawThb * 1.13) / 10) * 10;
  }

  const multiplier = rawThb > 0 ? priceTHB / rawThb : 1.10;
  const priceVND = Math.round((rawVnd * multiplier) / 1000) * 1000;

  return {
    rawRmb,
    rawThb,
    priceTHB,
    priceVND,
    originalPriceTHB: Math.round(priceTHB * 1.15),
    originalPriceVND: Math.round(priceVND * 1.15),
    markupPercent: activeMarkupPercent,
    profitTHB
  };
}

module.exports = async function handler(req, res) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const { id, bianhao, url, source, rmb, rmbPrice } = req.query;
    const targetRmbPrice = Number(rmb || rmbPrice || 0);

    // 1. Direct Numeric ID (Top Priority from account.rawId or URL query)
    let directNumericId = null;
    if (id && /^\d+$/.test(String(id).trim())) {
      directNumericId = String(id).trim();
    }

    const rawInput = String(url || bianhao || id || '').trim();
    if (!rawInput && !directNumericId) {
      return res.status(400).json({ success: false, message: 'กรุณากรอกลิงก์ หรือรหัสไอดีจีน (Missing id, bianhao, or url parameter)' });
    }

    // Extract ID from URL if full URL is passed
    const mId = rawInput.match(/[?&#]id=([0-9]+)/i);
    if (mId) {
      directNumericId = mId[1];
    } else if (!directNumericId && /^\d+$/.test(rawInput)) {
      directNumericId = rawInput;
    }

    // Extract Clean Code
    let cleanCode = String(bianhao || rawInput).trim();
    cleanCode = cleanCode.replace(/^CN-/i, '').trim();

    const mBianhao = rawInput.match(/[?&#]bianhao=([^&#]+)/i);
    if (mBianhao) {
      cleanCode = decodeURIComponent(mBianhao[1]).trim();
    }

    // Preserve raw code (e.g. "XGKK-3018" actually has XGKK- in Chinese DB!) alongside stripped code
    const rawCleanCode = cleanCode;

    // Check code prefix for source hints
    let prefixSource = null;
    if (/^XMGG[-_]/i.test(cleanCode)) {
      prefixSource = 'xmgg';
      cleanCode = cleanCode.replace(/^XMGG[-_]/i, '').trim();
    } else if (/^XGKK[-_]/i.test(cleanCode)) {
      prefixSource = 'xgkk';
      cleanCode = cleanCode.replace(/^XGKK[-_]/i, '').trim();
    } else if (/^XF[-_]/i.test(cleanCode)) {
      prefixSource = 'xf';
      cleanCode = cleanCode.replace(/^XF[-_]/i, '').trim();
    } else if (/^DLMX[-_]/i.test(cleanCode)) {
      prefixSource = 'yyy';
    }

    // Detect Source Platform
    let detectedSource = source ? String(source).toLowerCase().trim() : null;
    if (detectedSource) {
      if (detectedSource.includes('xmgg') || detectedSource === 'link 3') detectedSource = 'xmgg';
      else if (detectedSource.includes('xgkk') || detectedSource.includes('xuegao') || detectedSource === 'link 4') detectedSource = 'xgkk';
      else if (detectedSource.includes('xf') || detectedSource === 'link 1') detectedSource = 'xf';
      else if (detectedSource.includes('yyy') || detectedSource === 'link 2') detectedSource = 'yyy';
    }

    if (!detectedSource && prefixSource) {
      detectedSource = prefixSource;
    }

    if (!detectedSource) {
      if (/xf\.ayxds\.com/i.test(rawInput)) {
        detectedSource = 'xf';
      } else if (/yyyxkch\.com/i.test(rawInput) || /^DLMX/i.test(cleanCode)) {
        detectedSource = 'yyy';
      } else if (/xmgg\.ayxds\.com/i.test(rawInput)) {
        detectedSource = 'xmgg';
      } else if (/xuegaokk\.ayxds\.com/i.test(rawInput)) {
        detectedSource = 'xgkk';
      }
    }

    // Check In-Memory Cache first for 1ms response
    const cacheKey = `${cleanCode || ''}_${directNumericId || ''}_${detectedSource || ''}_${targetRmbPrice || ''}`;
    if (detailsCache.has(cacheKey)) {
      const cached = detailsCache.get(cacheKey);
      if (Date.now() - cached.timestamp < CACHE_TTL_MS) {
        return res.status(200).json(cached.data);
      }
    }

    // ================================================================
    // SOURCE 2: YYYXKCH (www.yyyxkch.com)
    // ================================================================
    if (detectedSource === 'yyy' || (!detectedSource && /^DLMX/i.test(cleanCode))) {
      try {
        let yyyItem = null;

        // If numeric ID and detected as yyy (e.g. from yyyxkch.com URL)
        if (directNumericId && (detectedSource === 'yyy' || Number(directNumericId) < 1000000)) {
          const infoRes = await fetch('https://www.yyyxkch.com/api/goods_info', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
              'Referer': 'https://www.yyyxkch.com/'
            },
            body: JSON.stringify({ id: Number(directNumericId) })
          });
          if (infoRes.ok) {
            const infoData = await infoRes.json();
            if (infoData?.data && infoData.data.title) {
              yyyItem = infoData.data;
            }
          }
        }

        // If not found by direct ID, search goods_list by keyword (code)
        if (!yyyItem) {
          const listRes = await fetch('https://www.yyyxkch.com/api/goods_list', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
              'Referer': 'https://www.yyyxkch.com/'
            },
            body: JSON.stringify({ page: 1, limit: 10, cate_id: 5, keyword: cleanCode })
          });
          if (listRes.ok) {
            const listData = await listRes.json();
            const list = listData?.data?.list || [];
            const found = list.find(it => 
              (it.code && it.code.toLowerCase() === cleanCode.toLowerCase()) ||
              (it.title && it.title.toLowerCase().includes(cleanCode.toLowerCase())) ||
              (String(it.id) === String(cleanCode))
            );
            if (found) {
              const infoRes = await fetch('https://www.yyyxkch.com/api/goods_info', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                  'Referer': 'https://www.yyyxkch.com/'
                },
                body: JSON.stringify({ id: found.id })
              });
              if (infoRes.ok) {
                const infoData = await infoRes.json();
                yyyItem = infoData?.data || found;
              } else {
                yyyItem = found;
              }
            }
          }
        }

        if (yyyItem) {
          const priceInfo = calculateTieredPrice(yyyItem.price);
          return res.status(200).json({
            success: true,
            source: 'YYYXKCH',
            sourceName: 'YiYou PUBG',
            sourceUrl: 'https://www.yyyxkch.com/',
            rawId: yyyItem.id,
            bianhao: yyyItem.code || cleanCode,
            title: yyyItem.title,
            coverImg: yyyItem.logo || '',
            detailImages: Array.isArray(yyyItem.images) ? yyyItem.images : (yyyItem.images ? [yyyItem.images] : []),
            specs: {
              shengcundengji: yyyItem.new?.find(n => n.parent === '生存等级')?.son || '三阶段',
              xinyongdengji: '信誉良好',
              shifoupaiwei: '1',
              shoujiaRmb: yyyItem.price || 0
            },
            priceTHB: priceInfo.priceTHB,
            priceVND: priceInfo.priceVND,
            originalPriceTHB: priceInfo.originalPriceTHB,
            originalPriceVND: priceInfo.originalPriceVND,
            shoujiaRmb: yyyItem.price || 0
          });
        }
      } catch (err) {
        console.error('YYYXKCH lookup error:', err);
      }
    }

    // ================================================================
    // SOURCES 1, 3, 4: AYXDS Platform (XF, XMGG, XGKK)
    // ================================================================
    const ayxdsOrigins = {
      xmgg: { origin: 'https://xmgg.ayxds.com', code: 'XMGG', name: 'XMGG Shop (Link 3)', url: 'https://xmgg.ayxds.com/pc/' },
      xgkk: { origin: 'https://xuegaokk.ayxds.com', code: 'XGKK', name: 'XueGaoKK (Link 4)', url: 'https://xuegaokk.ayxds.com/pc/' },
      xf: { origin: 'https://xf.ayxds.com', code: 'XF', name: 'XF Shop (Link 1)', url: 'https://xf.ayxds.com/pc/' }
    };

    async function tryAyxdsOrigin(item, rawId, rawCode, strippedCode, rmbPrice) {
      let data = null;
      let respondedOk = false;

      // 1. Try direct numeric ID first if available
      if (rawId) {
        try {
          const detailRes = await fetchWithTimeout('https://fzht.xuxug.com/api/api/newGoodsDetails', {
            method: 'POST',
            headers: {
              'Accept': 'application/json, text/plain, */*',
              'Content-Type': 'application/json',
              'Origin': item.origin,
              'Referer': `${item.origin}/`,
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            },
            body: JSON.stringify({ id: Number(rawId) })
          }, 3500);

          if (detailRes.ok) {
            const detailData = await detailRes.json();
            if (detailData.code === 'true' && detailData.data && detailData.data.title) {
              data = detailData.data;
              respondedOk = true;
            } else if (detailData.code === 'false') {
              respondedOk = true;
            }
          }
        } catch (e) {}
      }

      // 2. If direct ID failed or not provided, search by exact code on this origin with smart price matching
      const searchKeywords = [];
      if (rawCode) searchKeywords.push(rawCode);
      if (strippedCode && strippedCode !== rawCode) searchKeywords.push(strippedCode);

      if (!data && searchKeywords.length > 0 && detectedSource !== 'xf_jc') {
        for (const kw of searchKeywords) {
          if (data) break;
          try {
            const listRes = await fetchWithTimeout('https://fzht.xuxug.com/api/api/newShangpinList', {
              method: 'POST',
              headers: {
                'Accept': 'application/json, text/plain, */*',
                'Content-Type': 'application/json',
                'Origin': item.origin,
                'Referer': `${item.origin}/`,
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
              },
              body: JSON.stringify({
                page: 1,
                datainfo: { zuidijia: '', zuigaojia: '', guanjianci: kw, biaoqian: [], paixu: '' }
              })
            }, 3800);

            if (listRes.ok) {
              const listData = await listRes.json();
              if (listData && (listData.code === 'true' || listData.data)) {
                respondedOk = true;
              }
              const list = listData?.data?.data || [];

              // Exact case-insensitive match ONLY (avoid partial substring hijack like 3018 -> Lydj13018)
              const targetRaw = String(rawCode || '').trim().toLowerCase();
              const targetStripped = String(strippedCode || '').trim().toLowerCase();
              const exactMatches = list.filter(it => {
                if (!it) return false;
                const itBianhao = String(it.bianhao || '').trim().toLowerCase();
                return itBianhao === targetRaw || (targetStripped && itBianhao === targetStripped);
              });

              let bestMatch = exactMatches[0];
              if (exactMatches.length > 1 && rmbPrice > 0) {
                let minDiff = Infinity;
                for (const it of exactMatches) {
                  const diff = Math.abs(Number(it.shoujia) - rmbPrice);
                  if (diff < minDiff) {
                    minDiff = diff;
                    bestMatch = it;
                  }
                }
              }

              if (bestMatch && bestMatch.id) {
                const detailRes = await fetchWithTimeout('https://fzht.xuxug.com/api/api/newGoodsDetails', {
                  method: 'POST',
                  headers: {
                    'Accept': 'application/json, text/plain, */*',
                    'Content-Type': 'application/json',
                    'Origin': item.origin,
                    'Referer': `${item.origin}/`,
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                  },
                  body: JSON.stringify({ id: Number(bestMatch.id) })
                }, 3500);

                if (detailRes.ok) {
                  const detailData = await detailRes.json();
                  if (detailData.code === 'true' && detailData.data && detailData.data.title) {
                    data = detailData.data;
                  }
                }
              }
            }
          } catch (e) {}
        }
      }

      if (data) {
        const coverImg = data.img || '';
        const detailImages = [];
        const imgRegex = /src=["']([^"']+)["']/g;
        let match;
        while ((match = imgRegex.exec(data.xiangqing || '')) !== null) {
          if (match[1] && !detailImages.includes(match[1]) && match[1] !== coverImg) {
            detailImages.push(match[1]);
          }
        }

        const priceInfo = calculateTieredPrice(data.shoujia || rmbPrice || 0);

        const rawTitleStr = ((data.title || '') + ' ' + (data.bianhao || rawCode || '')).toLowerCase();
        const isStarterCheck = rawTitleStr.includes('带初始') || rawTitleStr.includes('初始') || rawTitleStr.includes('白号') || rawTitleStr.includes('自抽') || rawTitleStr.includes('免费版') || /\bf2p\b/i.test(rawTitleStr) || rawTitleStr.includes('不可排') || rawTitleStr.includes('不能排');
        const defaultCanRank = isStarterCheck ? '否' : '是';
        const defaultTierStr = isStarterCheck ? '一阶段 (Tier 1 Lv.1)' : '三阶段 (Tier 3)';

        return {
          respondedOk: true,
          result: {
            success: true,
            source: item.code,
            sourceName: `${item.name}`,
            sourceUrl: item.url,
            rawId: data.id,
            bianhao: data.bianhao || rawCode,
            title: data.title,
            coverImg,
            detailImages,
            specs: {
              shengcundengji: data.shengcundengji || defaultTierStr,
              xinyongdengji: data.xinyongdengji || 'ระดับ 3 (สมบูรณ์)',
              shifoupaiwei: data.shifoupaiwei || defaultCanRank,
              shoujiaRmb: data.shoujia || rmbPrice || 0
            },
            priceTHB: priceInfo.priceTHB,
            priceVND: priceInfo.priceVND,
            originalPriceTHB: priceInfo.originalPriceTHB,
            originalPriceVND: priceInfo.originalPriceVND,
            shoujiaRmb: data.shoujia || rmbPrice || 0
          }
        };
      }
      return { respondedOk, result: null };
    }

    const candidateOrigins = [];
    if (detectedSource === 'xmgg') {
      candidateOrigins.push(ayxdsOrigins.xmgg, ayxdsOrigins.xgkk, ayxdsOrigins.xf);
    } else if (detectedSource === 'xgkk') {
      candidateOrigins.push(ayxdsOrigins.xgkk, ayxdsOrigins.xmgg, ayxdsOrigins.xf);
    } else if (detectedSource === 'xf') {
      candidateOrigins.push(ayxdsOrigins.xf, ayxdsOrigins.xmgg, ayxdsOrigins.xgkk);
    } else {
      candidateOrigins.push(ayxdsOrigins.xmgg, ayxdsOrigins.xgkk, ayxdsOrigins.xf);
    }

    // 1. Try the primary detected origin first for maximum speed (~2s)
    const primaryRes = await tryAyxdsOrigin(candidateOrigins[0], directNumericId, rawCleanCode, cleanCode, targetRmbPrice);
    let result = primaryRes.result;
    let respondedOrigins = primaryRes.respondedOk ? 1 : 0;

    // 2. If primary failed, try the other candidates concurrently in parallel
    if (!result && candidateOrigins.length > 1) {
      const otherPromises = candidateOrigins.slice(1).map(originItem => 
        tryAyxdsOrigin(originItem, directNumericId, rawCleanCode, cleanCode, targetRmbPrice)
      );
      const otherResults = await Promise.all(otherPromises);
      for (const r of otherResults) {
        if (r.respondedOk) respondedOrigins++;
        if (!result && r.result) result = r.result;
      }
    }

    if (result) {
      detailsCache.set(cacheKey, { timestamp: Date.now(), data: result });
      return res.status(200).json(result);
    }

    // Confirm sold out ONLY when ALL ayxds origins responded cleanly (not timeouts) and none had the item
    const confirmedSoldOut = detectedSource !== 'xf_jc' && respondedOrigins === candidateOrigins.length;
    if (confirmedSoldOut) {
      const soldPayload = {
        success: false,
        confirmedSoldOut: true,
        message: `ไอดี "${rawCleanCode}" ปิดการขายหรือถูกลบออกจากคลังจีนแล้ว`
      };
      detailsCache.set(cacheKey, { timestamp: Date.now(), data: soldPayload });
      return res.status(200).json(soldPayload);
    }

    return res.status(404).json({
      success: false,
      confirmedSoldOut: false,
      message: `ไม่พบข้อมูลไอดี "${rawCleanCode}" ในระบบคลังจีนขณะนี้`
    });

  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};
