// Vercel Serverless Function: Live Multi-Source China Arrivals Proxy
// Fetches fresh stock directly from all 3 Chinese marketplaces (XueGaoKK, XF Shop, XMGG)
// Dynamic Tiered Markup + Filters out accounts < 500 THB + Edge Caching

const CN_ID_MAP = {
  '北': 'BEI', '法': 'FA', '回': 'HUI', '雨人': 'YUREN', '钢子': 'GANGZI',
  '图图': 'TUTU', '沁沁': 'QINQIN', '聿': 'YU', '北方': 'BEIFANG',
  '小': 'XIAO', '老': 'LAO', '大': 'DA', '黑': 'HEI', '白': 'BAI',
  '红': 'HONG', '金': 'JIN', '号': 'NO', '带': 'WITH', '初始': 'INIT',
  '卡': 'CARD', '改名': 'RENAME', '券': 'TICKET', '寄': 'JI',
  '男': 'NAN', '女': 'NV', '利': 'LI', '商': 'SHANG', '业': 'YE',
  '新': 'XIN', '武': 'WU', '器': 'QI', '挂': 'GUA', '品': 'PIN',
  '安': 'AN', '时': 'SHI', '邮': 'MAIL', '多': 'DUO', '豪': 'HAO', '版': 'VER'
};

const SOURCES = [
  { key: 'xgkk', name: 'XueGaoKK (Link 4)', origin: 'https://xuegaokk.ayxds.com', type: 'ayxds' },
  { key: 'xf', name: 'XF Shop (Link 1)', origin: 'https://xf.ayxds.com', type: 'ayxds' },
  { key: 'xmgg', name: 'XMGG Shop (Link 3)', origin: 'https://xmgg.ayxds.com', type: 'ayxds' }
];

function extractCleanCode(rawBianhao, id) {
  if (!rawBianhao) return String(id || '8888');
  let clean = rawBianhao.trim();
  for (const [cn, en] of Object.entries(CN_ID_MAP)) {
    clean = clean.split(cn).join(en);
  }
  clean = clean.replace(/[^a-zA-Z0-9_-]/g, '').toUpperCase();
  return clean || String(id || '8888');
}

async function fetchSourceItems(src, page = 1) {
  try {
    if (src.type === 'xiafei') {
      const res = await fetch('https://xiafei.jcdianwan.com/api/goods/front/goods/list', {
        method: 'POST',
        headers: {
          'Accept': 'application/json, text/plain, */*',
          'Content-Type': 'application/json;charset=UTF-8',
          'Origin': 'https://xiafei.jcdianwan.com',
          'Referer': 'https://xiafei.jcdianwan.com/goods/list?id=7',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',
          'Cookie': '_c_WBKFRo=fbI8jDsspOcYT08wWiH4McdJnSv7TejaWZUCoNm0; cw_conversation=eyJhbGciOiJIUzI1NiJ9.eyJzb3VyY2VfaWQiOiI1N2UyNzI5YS0zOTRkLTRiZWMtYmVjNS0wZGE1YWY5MmMwZjIiLCJpbmJveF9pZCI6MiwiZXhwIjoxODExNDIwNjg1LCJpYXQiOjE3OTU4Njg2ODV9.J5yhTfpQwjayllFSEZRIdzQCDfsINFk6XzoEdkSqe98; acw_tc=2ff6089717958787908013582e04fdc2ea1735a7307cd61b0016f878a6; cdn_sec_tc=2ff6089717958787908013582e04fdc2ea1735a7307cd61b0016f878a6; acw_sc__v3=6b0af50132e7037c6f8786e218bc6dda70b550c0'
        },
        body: JSON.stringify({
          sortField: 'goods_sort',
          sortFlag: 'DESC',
          pageNum: page,
          pageSize: 20,
          gameId: '7',
          pages: 0,
          keyword: '',
          goodsStatus: '',
          goodsType: '',
          salePriceStart: '',
          salePriceEnd: '',
          subsiteCode: '',
          tagIdList: []
        })
      });
      if (!res.ok) return [];
      const json = await res.json();
      return (json.list || []).map(x => ({
        id: x.id,
        bianhao: x.goodsCode || String(x.id),
        title: x.goodsName,
        shoujia: x.salePrice,
        img: x.fileIdList && x.fileIdList.length > 0 ? `https://static.jcdianwan.com/${x.fileIdList[0]}?x-oss-process=image/resize,w_800,m_lfit` : ''
      }));
    }

    const res = await fetch('https://fzht.xuxug.com/api/api/newShangpinList', {
      method: 'POST',
      headers: {
        'Accept': 'application/json, text/plain, */*',
        'Content-Type': 'application/json',
        'Origin': src.origin,
        'Referer': `${src.origin}/`,
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36'
      },
      body: JSON.stringify({
        page,
        size: 20,
        datainfo: { zuidijia: '', zuigaojia: '', guanjianci: '', biaoqian: [], paixu: '' }
      })
    });

    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.data?.data) ? data.data.data : [];
  } catch (_) {
    return [];
  }
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Edge cache on Vercel CDN for 30s, background revalidate for 60s
  res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const pages = Math.min(parseInt(req.query.pages || '2', 10), 3);
    const cnyRateThb = parseFloat(req.query.cnyRateThb || '5.2');
    const cnyRateVnd = parseFloat(req.query.cnyRateVnd || '3700');
    const markupMode = String(req.query.mode || 'tiered').toLowerCase();
    const markupTier1 = parseFloat(req.query.tier1 ?? '10');
    const markupTier2 = parseFloat(req.query.tier2 ?? '13');
    const markupPercent = parseFloat(req.query.markupPercent ?? '10');
    const threshold = parseFloat(req.query.threshold || '100000');

    // Fetch across all 3 stores concurrently
    const fetchPromises = [];
    for (const src of SOURCES) {
      for (let p = 1; p <= pages; p++) {
        fetchPromises.push(
          fetchSourceItems(src, p).then(items => ({ src, items }))
        );
      }
    }

    const results = await Promise.all(fetchPromises);
    const itemMap = new Map();
    const seenDedupKeys = new Set();

    for (const { src, items } of results) {
      for (const item of items) {
        const cleanCode = extractCleanCode(item.bianhao, item.id);
        const rmb = parseFloat(item.shoujia || item.price || item.rmbPrice || 0);
        const rawThb = rmb * cnyRateThb;
        const rawVnd = rmb * cnyRateVnd;
        
        let priceTHB = 0;
        let activeMarkup = 0;
        if (markupMode === 'flat') {
          activeMarkup = markupPercent;
          priceTHB = Math.round((rawThb * (1 + markupPercent / 100)) / 10) * 10;
        } else if (rawThb < 500) {
          priceTHB = Math.round((rawThb + 50) / 10) * 10;
          activeMarkup = rawThb > 0 ? Math.round((50 / rawThb) * 100) : 0;
        } else if (rawThb < 1000) {
          priceTHB = Math.round((rawThb + 100) / 10) * 10;
          activeMarkup = rawThb > 0 ? Math.round((100 / rawThb) * 100) : 0;
        } else if (rawThb < threshold) {
          activeMarkup = markupTier1;
          priceTHB = Math.round((rawThb * (1 + markupTier1 / 100)) / 10) * 10;
        } else {
          activeMarkup = markupTier2;
          priceTHB = Math.round((rawThb * (1 + markupTier2 / 100)) / 10) * 10;
        }

        // Cross-shop deduplication key to eliminate duplicate listings
        let dedupKey = '';
        if (item.img) {
          const mImg = item.img.match(/([0-9a-zA-Z_-]+\.(png|jpg|jpeg|webp))/i);
          if (mImg && !mImg[1].startsWith('default')) dedupKey = `IMG_${mImg[1].toLowerCase()}`;
        }
        if (!dedupKey) {
          dedupKey = `RAWID_${src.key}_${item.id || cleanCode}`;
        }

        if (seenDedupKeys.has(dedupKey)) continue;
        seenDedupKeys.add(dedupKey);

        if (priceTHB < 500) continue;

        const priceVND = Math.round((rawVnd * (1 + activeMarkup / 100)) / 1000) * 1000;
        let id = `CN-${src.key.toUpperCase()}-${cleanCode}`;
        if (itemMap.has(id)) {
          const existing = itemMap.get(id);
          if (existing && String(existing.rawId) === String(item.id)) continue;
          id = item.id ? `${id}-${item.id}` : `${id}-${itemMap.size}`;
        }

        const rawTitle = item.title || '';
        const fullCheck = `${rawTitle} ${item.bianhao || ''} ${cleanCode}`.toLowerCase();
        const isStarter = fullCheck.includes('带初始') || fullCheck.includes('初始') || fullCheck.includes('withinit') || fullCheck.includes('chushi') || fullCheck.includes('白号') || fullCheck.includes('自抽');
        const isF2p = fullCheck.includes('免费版') || /\bf2p\b/i.test(fullCheck) || fullCheck.includes('不可排') || fullCheck.includes('不能排') || fullCheck.includes('未排位');

        let rankStr = 'เช็กสถานะแรงค์ & Plus ในรูปเกม';
        let playtimeStr = 'เช็กในรูปเกม';
        if (isStarter) {
          rankStr = 'ไอดีเริ่มต้น Lv.1 (ยังไม่ถึงเวล 80 / ยังลงแรงค์ไม่ได้)';
          playtimeStr = '1-10 ชม. (ไอดีเริ่มต้น)';
        } else if (isF2p) {
          rankStr = 'ไอดี F2P (ยังไม่ปลด Plus / ต้องเก็บเวล 80)';
          playtimeStr = '10-50 ชม.';
        } else if (rawTitle.includes('5阶段') || rawTitle.includes('五阶段')) {
          rankStr = 'แรงค์ Tier 5 (Rank Ready Plus)';
          playtimeStr = '1,500+ ชม.';
        } else if (rawTitle.includes('4阶段') || rawTitle.includes('四阶段')) {
          rankStr = 'แรงค์ Tier 4 (Rank Ready Plus)';
          playtimeStr = '1,000+ ชม.';
        } else if (rawTitle.includes('3阶段') || rawTitle.includes('三阶段')) {
          rankStr = 'แรงค์ Tier 3 (Rank Ready Plus)';
          playtimeStr = '800+ ชม.';
        } else if (rawTitle.includes('2阶段') || rawTitle.includes('二阶段')) {
          rankStr = 'แรงค์ Tier 2 (Rank Ready Plus)';
          playtimeStr = '400+ ชม.';
        } else if (rawTitle.includes('1阶段') || rawTitle.includes('一阶段')) {
          rankStr = rawTitle.includes('排位')
            ? 'แรงค์ Tier 1 (Rank Ready Plus)'
            : 'Survival Tier 1 (เช็กเวล 80 / Plus ในรูปเกม)';
        } else if (rawTitle.includes('排位') || rawTitle.includes('能否排位')) {
          rankStr = 'พร้อมลงแรงค์ (Rank Ready Plus)';
          playtimeStr = 'ปลดแรงค์แล้ว';
        }

        if (!itemMap.has(id)) {
          itemMap.set(id, {
            id,
            bianhao: cleanCode,
            rawBianhao: item.bianhao || '',
            rawId: item.id,
            sourceShop: src.name,
            sourceKey: src.key,
            region: 'cn',
            category: 'progressive',
            title_th: item.title || `PUBG Steam คลังจีน [รหัส #${cleanCode}]`,
            title_en: item.title || `PUBG Steam CN Stock [#${cleanCode}]`,
            subtitle_th: `ไอดีจีนแท้ [รหัส #${cleanCode}] ปลอดภัย 100% ประกันมือ 1 แท้ PUBG SIAM`,
            subtitle_en: `Authentic CN Steam [Code #${cleanCode}] 100% Anti-pullback Warranty PUBG SIAM`,
            priceTHB,
            priceVND,
            originalPriceTHB: Math.round(priceTHB * 1.15),
            originalPriceVND: Math.round(priceVND * 1.15),
            rmbPrice: rmb,
            markupAppliedPercent: activeMarkup,
            tags: ['ไอดีจีนแท้', 'มือ 1 ปลอดภัย', 'มีประกัน', 'โอนย้ายได้'],
            images: [item.img].filter(Boolean),
            binding_th: 'โอนย้ายเข้า Steam ปลอดภัย 100% มีประกันมือ 1 ไม่ดึงคืน',
            rank: rankStr,
            playtime_th: playtimeStr,
            gunLevel_th: 'ปืนอัปเกรด & สกินเด่นในคลัง',
            warranty_th: 'มีประกันมือ 1 แท้ (ปลอดภัย 100% ไม่ดึงคืน)',
            isSold: false,
            isHot: rmb >= 5000,
            accentColor: 'from-amber-950/60 via-slate-900 to-slate-950',
            createdAt: new Date().toISOString()
          });
        }
      }
    }

    const fetchedItems = Array.from(itemMap.values());

    return res.status(200).json({
      success: true,
      total: fetchedItems.length,
      items: fetchedItems,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message
    });
  }
};
