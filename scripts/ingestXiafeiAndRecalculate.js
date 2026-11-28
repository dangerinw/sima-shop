// =====================================================================
// PUBG SIAM - Ingest Xiafei (Link 5) & Universal 4-Tier Repricer
// Deduplicates across all 5 Chinese suppliers:
// 1. XF Shop (Link 1)
// 2. YiYou (Link 2)
// 3. XMGG (Link 3)
// 4. XueGaoKK (Link 4)
// 5. Xiafei JCDianwan (Link 5)
// Universal 4-Tier Pricing Formula:
// - rawThb < 500: + 50 THB
// - rawThb >= 500 && rawThb < 1,000: + 100 THB
// - rawThb >= 1,000 && rawThb < 100,000: + 10%
// - rawThb >= 100,000: + 13%
// =====================================================================

const fs = require('fs');
const path = require('path');
const https = require('https');

const STOCK_PATH = path.resolve(__dirname, '../new-react-app/public/data/china_stock.json');

const cookie = '_c_WBKFRo=fbI8jDsspOcYT08wWiH4McdJnSv7TejaWZUCoNm0; _nb_ioWEgULi=; cw_conversation=eyJhbGciOiJIUzI1NiJ9.eyJzb3VyY2VfaWQiOiI1N2UyNzI5YS0zOTRkLTRiZWMtYmVjNS0wZGE1YWY5MmMwZjIiLCJpbmJveF9pZCI6MiwiZXhwIjoxODExNDIwNjg1LCJpYXQiOjE3OTU4Njg2ODV9.J5yhTfpQwjayllFSEZRIdzQCDfsINFk6XzoEdkSqe98; acw_tc=2ff6089717958787908013582e04fdc2ea1735a7307cd61b0016f878a6; cdn_sec_tc=2ff6089717958787908013582e04fdc2ea1735a7307cd61b0016f878a6; acw_sc__v3=6b0af50132e7037c6f8786e218bc6dda70b550c0';

const CNY_RATE_THB = 5.2;
const CNY_RATE_VND = 3700;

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

function cleanBianhao(raw) {
  let s = String(raw || '').replace(/^CN-/, '').trim();
  const rawOriginal = s;
  Object.entries(CN_ID_MAP).forEach(([cn, lat]) => {
    s = s.replaceAll(cn, lat);
  });
  s = s.replace(/[\u4e00-\u9fa5]/g, '');
  s = s.replace(/[^A-Za-z0-9_-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  return { cleanCode: s || 'PUBG-CN', rawOriginal };
}

function calculateTieredPrice(rmbPrice) {
  const rawRmb = Number(rmbPrice || 0);
  const rawThb = rawRmb * CNY_RATE_THB;
  const rawVnd = rawRmb * CNY_RATE_VND;

  let priceTHB = 0;
  let profitTHB = 0;
  let activeMarkupPercent = 0;

  if (rawThb < 500) {
    profitTHB = 50;
    priceTHB = Math.round((rawThb + 50) / 10) * 10;
    activeMarkupPercent = rawThb > 0 ? Math.round((50 / rawThb) * 100) : 0;
  } else if (rawThb < 1000) {
    profitTHB = 100;
    priceTHB = Math.round((rawThb + 100) / 10) * 10;
    activeMarkupPercent = rawThb > 0 ? Math.round((100 / rawThb) * 100) : 0;
  } else if (rawThb < 100000) {
    activeMarkupPercent = 10;
    profitTHB = Math.round(rawThb * 0.10);
    priceTHB = Math.round((rawThb * 1.10) / 10) * 10;
  } else {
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
    activeMarkupPercent,
    profitTHB
  };
}

// Skin Dictionary for Thai translations
const CHINESE_SKIN_DICTIONARY = [
  { cn: '朋克女王长裤与短靴', th: 'กางเกงและรองเท้าพังก์ควีน (Punk Queen)', en: 'Punk Queen Pants & Boots' },
  { cn: '朋克女王夹克与手套', th: 'แจ็กเก็ตและถุงมือพังก์ควีน (Punk Queen)', en: 'Punk Queen Jacket & Gloves' },
  { cn: '朋克女王面具', th: 'หน้ากากพังก์ควีน (Punk Queen)', en: 'Punk Queen Mask' },
  { cn: '赤面护卫长裤与短靴', th: 'กางเกงและรองเท้าองครักษ์หน้าแดง', en: 'Crimson Guard Pants & Boots' },
  { cn: '赤面护卫夹克与手套', th: 'แจ็กเก็ตและถุงมือองครักษ์หน้าแดง', en: 'Crimson Guard Jacket & Gloves' },
  { cn: '赤面护卫面具', th: 'หน้ากากองครักษ์หน้าแดง', en: 'Crimson Guard Mask' },
  { cn: '时髦贵宾超短裙', th: 'กระโปรงสั้นวีไอพีหรู (VIP Skirt)', en: 'VIP Mini Skirt' },
  { cn: '时髦贵宾长靴', th: 'รองเท้าบูทวีไอพีหรู (VIP Boots)', en: 'VIP Boots' },
  { cn: '时髦贵宾面具', th: 'หน้ากากวีไอพีหรู (VIP Mask)', en: 'VIP Mask' },
  { cn: '时髦贵宾上衣', th: 'เสื้อวีไอพีหรู (VIP Top)', en: 'VIP Top' },
  { cn: '笑面杀手防弹衣与手套', th: 'เกราะและถุงมือนักฆ่าหน้ายิ้ม', en: 'Smiling Assassin Armor & Gloves' },
  { cn: '笑面杀手面具', th: 'หน้ากากนักฆ่าหน้ายิ้ม', en: 'Smiling Assassin Mask' },
  { cn: '17shou 的兽纹运动夹克', th: 'แจ็กเก็ตวอร์ม 17shou', en: '17shou Track Jacket' },
  { cn: '17shou 的兽纹运动裤', th: 'กางเกงวอร์ม 17shou', en: '17shou Track Pants' },
  { cn: '17shou 的兽纹面具', th: 'หน้ากากสัตว์ 17shou', en: '17shou Beast Mask' },
  { cn: '的兽纹运动夹克', th: 'แจ็กเก็ตวอร์ม 17shou', en: '17shou Track Jacket' },
  { cn: '的兽纹运动裤', th: 'กางเกงวอร์ม 17shou', en: '17shou Track Pants' },
  { cn: '的兽纹面具', th: 'หน้ากากสัตว์ 17shou', en: '17shou Beast Mask' },
  { cn: '的怪兽背包', th: 'กระเป๋าเป้ 17shou', en: '17shou Monster Backpack' },
  { cn: '的萌兽运动裤', th: 'กางเกงวอร์ม 17shou', en: '17shou Beast Pants' },
  { cn: '17shou', th: 'เซ็ตโปรเพลเยอร์ 17shou', en: '17shou Pro Set' },
  { cn: '哈雷戴维森', th: 'มอเตอร์ไซค์ Harley-Davidson', en: 'Harley-Davidson Motorcycle' },
  { cn: '哈雷摩托车', th: 'มอเตอร์ไซค์ Harley-Davidson', en: 'Harley-Davidson Motorcycle' },
  { cn: '交易所接待室', th: 'ล็อบบี้ Hideout ห้องรับรอง', en: 'Hideout Lobby' },
  { cn: '战术撤离背包', th: 'กระเป๋ายุทธวิธี Tactical Backpack', en: 'Tactical Evac Backpack' },
  { cn: '赏金行动降落伞', th: 'ร่มชูชีพ Bounty Hunter', en: 'Bounty Hunter Parachute' },
  { cn: '都市萌宠降落伞', th: 'ร่มชูชีพสัตว์เลี้ยงแสนรัก', en: 'Urban Pet Parachute' },
  { cn: '城市特工背包', th: 'กระเป๋าเป้สายลับ Urban Agent', en: 'Urban Agent Backpack' },
  { cn: '作战必备背包', th: 'กระเป๋าเป้ Combat Essential', en: 'Combat Essential Backpack' },
  { cn: '危险玩偶屋', th: 'บ้านตุ๊กตาอันตราย (Dollhouse)', en: 'Dangerous Dollhouse' },
  { cn: '领航猎犬长裤', th: 'กางเกง Pilot Hound', en: 'Pilot Hound Pants' },
  { cn: '领航猎犬夹克', th: 'แจ็กเก็ต Pilot Hound', en: 'Pilot Hound Jacket' },
  { cn: '领航猎犬面具', th: 'หน้ากาก Pilot Hound', en: 'Pilot Hound Mask' },
  { cn: '午夜执事衬衫', th: 'เสื้อเชิ้ต Midnight Butler', en: 'Midnight Butler Shirt' },
  { cn: '午夜执事夹克', th: 'แจ็กเก็ต Midnight Butler', en: 'Midnight Butler Jacket' },
  { cn: '午夜执事长裤', th: 'กางเกง Midnight Butler', en: 'Midnight Butler Pants' },
  { cn: '午夜执事面具', th: 'หน้ากาก Midnight Butler', en: 'Midnight Butler Mask' },
  { cn: '午夜执事连体服', th: 'บอดี้สูท Midnight Butler', en: 'Midnight Butler Bodysuit' },
  { cn: '午夜执事长靴', th: 'รองเท้าบูท Midnight Butler', en: 'Midnight Butler Boots' },
  { cn: '午夜执事', th: 'เซ็ตบัตเลอร์เที่ยงคืน Midnight Butler', en: 'Midnight Butler Set' },
  { cn: '星魂', th: 'สกินนักแข่ง XingHun', en: 'XingHun Set' },
  { cn: '白战神', th: 'เซ็ตขาวเทพยุทธ์ White Warlord', en: 'White Warlord Set' },
  { cn: '黑鬼', th: 'ตัวละครผิวเข้มสุดเท่', en: 'Dark Skin Character' },
  { cn: '绿东', th: 'เซ็ตเขียวสตรีท Green Dong', en: 'Green Street Set' },
  { cn: '黄烟', th: 'ควันสีเหลือง Smoke Yellow', en: 'Yellow Smoke Grenade' },
  { cn: '卡宴', th: 'รถ Porsche Cayenne', en: 'Porsche Cayenne' },
  { cn: '滑雪镜', th: 'แว่นตาสกี Ski Goggles', en: 'Ski Goggles' },
  { cn: '小黄衣', th: 'เสื้อเหลืองระดับตำนาน Yellow Suit', en: 'Classic Yellow Suit' },
  { cn: '阿斯顿马丁', th: 'รถสปอร์ต Aston Martin', en: 'Aston Martin' },
  { cn: '马丁', th: 'Aston Martin', en: 'Aston Martin' },
  { cn: '兰博基尼', th: 'Lamborghini Urus', en: 'Lamborghini Urus' },
  { cn: '布加迪', th: 'รถสปอร์ต Bugatti', en: 'Bugatti' },
  { cn: '迈凯伦', th: 'McLaren GT', en: 'McLaren GT' },
  { cn: '科尼赛克', th: 'Koenigsegg', en: 'Koenigsegg' },
  { cn: '保时捷', th: 'Porsche 911', en: 'Porsche 911' },
  { cn: '杜卡迪', th: 'มอเตอร์ไซค์ Ducati', en: 'Ducati Panigale' },
  { cn: '多跑车', th: 'ซูเปอร์คาร์หลายคัน', en: 'Multi Supercars' },
  { cn: '跑车', th: 'ซูเปอร์คาร์ Supercar', en: 'Supercar' },
  { cn: '美杜莎', th: 'Medusa', en: 'Medusa' },
  { cn: '火麒麟', th: 'กิเลนเพลิง Fire Kirin', en: 'Fire Kirin' },
  { cn: '水麒麟', th: 'กิเลนวารี Water Kirin', en: 'Water Kirin' },
  { cn: '麒麟', th: 'กิเลน Kirin', en: 'Kirin' },
  { cn: '白蛇', th: 'White Snake นางพญางูขาว', en: 'White Snake' },
  { cn: '黑蛇', th: 'Black Snake อสรพิษดำ', en: 'Black Snake' },
  { cn: '显卡', th: 'RTX กราฟิกการ์ด', en: 'Graphics Card' },
  { cn: '权志龙', th: 'G-Dragon PEACEMINUSONE', en: 'G-Dragon' },
  { cn: '暗影', th: 'Shadow อสูรเงา', en: 'Shadow' },
  { cn: '夜曲', th: 'Nocturne บทเพลงราตรี', en: 'Nocturne' },
  { cn: '宇宙之力', th: 'Cosmic Kar98k พลังจักรวาล', en: 'Cosmic Power' },
  { cn: '妖魔', th: 'Demon Touch สัมผัสอสูร', en: 'Demon Touch' },
  { cn: '冰域', th: 'Frost Domain แดนเยือกแข็ง', en: 'Frost Domain' },
  { cn: '女团', th: 'เกิร์ลกรุ๊ป NewJeans & aespa', en: 'Girl Group' },
  { cn: '柏林', th: 'Berlin PGI ลิมิเต็ด', en: 'Berlin PGI Limited' },
  { cn: '东南亚', th: 'SEA Championship', en: 'SEA Championship' },
  { cn: '金手指', th: 'สกินทองคำ Midas', en: 'Golden Touch' },
  { cn: '尼尔', th: 'NieR:Automata 2B & 9S', en: 'NieR' },
  { cn: '悲喜', th: 'เซ็ตสตรีมเมอร์ BeiXi', en: 'BeiXi' },
  { cn: '三阶段', th: 'แรงค์ Tier 3', en: 'Tier 3' },
  { cn: '四阶段', th: 'แรงค์ Tier 4', en: 'Tier 4' },
  { cn: '五阶段', th: 'แรงค์ Tier 5', en: 'Tier 5' },
  { cn: '信誉三级', th: 'เกียรติยศระดับ 3 (ขาวสะอาด)', en: 'Reputation 3 (Clean)' },
  { cn: '信誉等级3', th: 'เกียรติยศระดับ 3 (ขาวสะอาด)', en: 'Reputation 3 (Clean)' },
  { cn: '信誉等级2', th: 'เกียรติยศระดับ 2', en: 'Reputation 2' },
  { cn: '信誉等级', th: 'เกียรติยศ', en: 'Reputation' },
  { cn: '异色', th: 'Chroma สีพิเศษ', en: 'Chroma Edition' },
  { cn: '满级', th: 'เลเวลตัน Lv.10 Max', en: 'Lv.10 Max' },
  { cn: '极品', th: 'เกรดเทพท็อปเซิร์ฟ', en: 'God Tier' },
  { cn: '升级武器', th: 'ปืนอัปเกรด Progressive', en: 'Progressive Gun' }
];

function translateToThai(text) {
  if (!text) return 'ไอดี PUBG PC Steam ของแท้';
  let t = text;
  CHINESE_SKIN_DICTIONARY.forEach(item => {
    t = t.split(item.cn).join(item.th + ' ');
  });
  t = t.replace(/(\d+)级/g, 'Lv.$1 ');
  t = t.replace(/[\u4e00-\u9fa5]/g, '').trim();
  t = t.replace(/\s+/g, ' ');
  return t || 'ไอดี PUBG PC Steam ของแท้ สกินพรีเมียม';
}

function translateToEnglish(text) {
  if (!text) return 'Authentic PUBG PC Steam Account';
  let t = text;
  CHINESE_SKIN_DICTIONARY.forEach(item => {
    t = t.split(item.cn).join(item.en + ' ');
  });
  t = t.replace(/(\d+)级/g, 'Lv.$1 ');
  t = t.replace(/[\u4e00-\u9fa5]/g, '').trim();
  t = t.replace(/\s+/g, ' ');
  return t || 'Authentic PUBG PC Steam Account';
}

function extractGunLevels(title = '') {
  const gunMatch = title.match(/(\d+级[^\d\s,]+)/g);
  if (gunMatch && gunMatch.length > 0) {
    return gunMatch.slice(0, 4).map(item => {
      let mapped = item;
      CHINESE_SKIN_DICTIONARY.forEach(d => {
        if (mapped.includes(d.cn)) {
          mapped = mapped.replace(d.cn, d.th);
        }
      });
      mapped = mapped.replace(/(\d+)级/, (m, p1) => `Lv.${p1} `);
      mapped = mapped.replace(/[\u4e00-\u9fa5]/g, '').trim();
      return mapped;
    }).filter(Boolean).join(' | ');
  }
  return 'ปืน Progressive & สกินพรีเมียม';
}

function detectCategory(title = '') {
  if (title.includes('阿斯顿马丁') || title.includes('兰博基尼') || title.includes('布加迪') || title.includes('迈凯伦') || title.includes('科尼赛克') || title.includes('跑车') || title.includes('卡宴') || title.includes('车')) return 'supercars';
  if (title.includes('柏林') || title.includes('东南亚') || title.includes('金手指') || title.includes('尼尔') || title.includes('小黄衣') || title.includes('女团')) return 'rare_skins';
  if (title.includes('排位') || title.includes('阶段') || title.includes('5阶段') || title.includes('4阶段') || title.includes('3阶段')) return 'rank_ready';
  return 'progressive';
}

function extractTags(title = '') {
  const tags = ['ChineseServer', 'OriginalMail'];
  if (title.includes('升级武器') || title.includes('满级') || title.includes('火麒麟') || title.includes('美杜莎') || title.includes('齿轮')) tags.push('Progressive');
  if (title.includes('柏林') || title.includes('东南亚') || title.includes('金手指') || title.includes('尼尔') || title.includes('女团')) tags.push('RareSkins');
  if (title.includes('跑车') || title.includes('车') || title.includes('卡宴')) tags.push('Supercars');
  if (title.includes('排位') || title.includes('阶段')) tags.push('RankReady');
  if (title.includes('极品') || title.includes('柏林')) tags.push('HotDeal');
  return Array.from(new Set(tags));
}

function fetchXiafeiPage(pageNum, pageSize = 50) {
  return new Promise((resolve) => {
    const postData = JSON.stringify({
      sortField: 'goods_sort',
      sortFlag: 'DESC',
      pageNum,
      pageSize,
      gameId: '7',
      pages: 0,
      keyword: '',
      goodsStatus: '',
      goodsType: '',
      salePriceStart: '',
      salePriceEnd: '',
      subsiteCode: '',
      tagIdList: []
    });

    const options = {
      hostname: 'xiafei.jcdianwan.com',
      path: '/api/goods/front/goods/list',
      method: 'POST',
      headers: {
        'accept': 'application/json, text/plain, */*',
        'accept-language': 'th-TH,th;q=0.9,en;q=0.8',
        'content-type': 'application/json;charset=UTF-8',
        'origin': 'https://xiafei.jcdianwan.com',
        'referer': 'https://xiafei.jcdianwan.com/goods/list?id=7',
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',
        'cookie': cookie,
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = https.request(options, (res) => {
      let b = '';
      res.on('data', c => b += c);
      res.on('end', () => {
        try {
          resolve(JSON.parse(b));
        } catch (e) {
          resolve({ error: e.message, body: b });
        }
      });
    });

    req.on('error', (err) => resolve({ error: err.message }));
    req.write(postData);
    req.end();
  });
}

async function main() {
  console.log('🚀 Loading existing china_stock.json...');
  let existingStock = [];
  if (fs.existsSync(STOCK_PATH)) {
    try {
      existingStock = JSON.parse(fs.readFileSync(STOCK_PATH, 'utf8'));
      console.log(`📦 Loaded ${existingStock.length.toLocaleString()} existing accounts.`);
    } catch (e) {
      console.error('Error reading china_stock.json:', e.message);
    }
  }

  // 1. Build Index and Deduplication Maps
  const accountMap = new Map();
  const seenDedupKeys = new Set();
  const seenImgKeys = new Set();

  existingStock.forEach(item => {
    if (!item || !item.id) return;
    accountMap.set(item.id, item);

    if (item.bianhao) {
      const { cleanCode } = cleanBianhao(item.bianhao);
      if (cleanCode && cleanCode !== 'PUBG-CN') {
        seenDedupKeys.add(`CODE_${cleanCode.toUpperCase()}`);
      }
    }
    if (item.rawBianhao) {
      const { cleanCode } = cleanBianhao(item.rawBianhao);
      if (cleanCode && cleanCode !== 'PUBG-CN') {
        seenDedupKeys.add(`CODE_${cleanCode.toUpperCase()}`);
      }
    }
    if (item.coverImg) {
      const m = item.coverImg.match(/([0-9a-zA-Z_-]+\.(png|jpg|jpeg|webp))/i);
      if (m && !m[1].toLowerCase().startsWith('default')) {
        seenImgKeys.add(`IMG_${m[1].toLowerCase()}`);
      }
    }
  });

  console.log(`🔍 Existing index: ${seenDedupKeys.size.toLocaleString()} unique account codes, ${seenImgKeys.size.toLocaleString()} unique image hashes.`);

  // 2. Ingest Xiafei (fetch 25 pages = 1,250 items)
  console.log('\n📥 Ingesting items from Supplier #5: Xiafei (xiafei.jcdianwan.com)...');
  const TARGET_PAGES = 25;
  let xiafeiTotalFetched = 0;
  let xiafeiDuplicatesSkipped = 0;
  let xiafeiNewAdded = 0;

  for (let p = 1; p <= TARGET_PAGES; p++) {
    const pageData = await fetchXiafeiPage(p, 50);
    const list = pageData.list || [];
    if (list.length === 0) {
      console.log(`Page ${p} returned 0 items, stopping.`);
      break;
    }
    xiafeiTotalFetched += list.length;

    list.forEach(rawItem => {
      // Skip generic CDK items or goods 53 (already handled by smurfAccounts)
      if (rawItem.id === 53 || rawItem.goodsCode === 'J001') return;

      const rawBianhao = rawItem.goodsCode || String(rawItem.id);
      const { cleanCode, rawOriginal } = cleanBianhao(rawBianhao);
      const rawTitle = rawItem.goodsName || 'PUBG PC Steam Account';
      const rmbPrice = Number(rawItem.salePrice || 0);

      // Deduplication check: by Code
      const codeKey = `CODE_${cleanCode.toUpperCase()}`;
      if (cleanCode && cleanCode !== 'PUBG-CN' && seenDedupKeys.has(codeKey)) {
        xiafeiDuplicatesSkipped++;
        return;
      }

      // Deduplication check: by Image
      let coverImg = '';
      let imgKey = '';
      if (rawItem.fileIdList && rawItem.fileIdList.length > 0) {
        coverImg = `https://static.jcdianwan.com/${rawItem.fileIdList[0]}?x-oss-process=image/resize,w_800,m_lfit`;
        const m = rawItem.fileIdList[0].match(/([0-9a-zA-Z_-]+\.(png|jpg|jpeg|webp))/i);
        if (m) {
          imgKey = `IMG_${m[1].toLowerCase()}`;
          if (seenImgKeys.has(imgKey)) {
            xiafeiDuplicatesSkipped++;
            return;
          }
        }
      }

      // Unique account! Register dedup keys
      if (cleanCode && cleanCode !== 'PUBG-CN') seenDedupKeys.add(codeKey);
      if (imgKey) seenImgKeys.add(imgKey);

      const uniqueCode = `XFJC-${cleanCode}`;
      const id = `CN-${uniqueCode}`;

      const priceInfo = calculateTieredPrice(rmbPrice);

      let rankTierTh = 'แรงค์ Tier 3 (Rank Ready Plus)';
      if (rawTitle.includes('5阶段') || rawTitle.includes('五阶段')) rankTierTh = 'แรงค์ Tier 5 (Rank Ready Plus)';
      else if (rawTitle.includes('4阶段') || rawTitle.includes('四阶段')) rankTierTh = 'แรงค์ Tier 4 (Rank Ready Plus)';
      else if (rawTitle.includes('3阶段') || rawTitle.includes('三阶段')) rankTierTh = 'แรงค์ Tier 3 (Rank Ready Plus)';
      else if (rawTitle.includes('2阶段') || rawTitle.includes('二阶段')) rankTierTh = 'แรงค์ Tier 2 (Rank Ready Plus)';
      else if (rawTitle.includes('1阶段') || rawTitle.includes('一阶段')) rankTierTh = 'แรงค์ Tier 1 (Rank Ready Plus)';

      const images = rawItem.fileIdList && rawItem.fileIdList.length > 0
        ? rawItem.fileIdList.map(f => `https://static.jcdianwan.com/${f}?x-oss-process=image/resize,w_1200,m_lfit`)
        : (coverImg ? [coverImg] : []);

      const account = {
        id,
        rawId: rawItem.id,
        bianhao: uniqueCode,
        rawBianhao: rawOriginal,
        sourceShop: 'Xiafei JCDianwan (Link 5)',
        sourceKey: 'xf_jc',
        region: 'cn',
        category: detectCategory(rawTitle),
        title_th: translateToThai(rawTitle),
        title_en: translateToEnglish(rawTitle),
        subtitle_th: `ไอดีจีนแท้ [รหัส #${uniqueCode}] ปลอดภัย 100% ประกันมือ 1 แท้ PUBG SIAM`,
        subtitle_en: `Authentic CN Steam [Code #${uniqueCode}] 100% Anti-pullback Warranty PUBG SIAM`,
        rmbPrice: rmbPrice,
        priceTHB: priceInfo.priceTHB,
        priceVND: priceInfo.priceVND,
        originalPriceTHB: priceInfo.originalPriceTHB,
        originalPriceVND: priceInfo.originalPriceVND,
        markupAppliedPercent: priceInfo.activeMarkupPercent,
        profitTHB: priceInfo.profitTHB,
        tags: extractTags(rawTitle),
        images: images.length > 0 ? images : ['https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80'],
        coverImg: coverImg || images[0] || '',
        binding_th: 'โอนย้ายเข้า Steam ปลอดภัย 100% มีประกันมือ 1 ไม่ดึงคืน',
        binding_en: 'Authentic CN Steam ID, transferred directly to buyer with warranty',
        rank: rankTierTh,
        gunLevel_th: extractGunLevels(rawTitle),
        gunLevel_en: extractGunLevels(rawTitle),
        warranty_th: 'รับประกันมือ 1 แท้ (ปลอดภัย 100% ไม่ดึงคืน)',
        warranty_en: '1st Hand Owner Warranty (100% Anti-pullback)',
        isSold: false,
        isHot: rmbPrice >= 5000 || rawTitle.includes('极品') || rawTitle.includes('柏林')
      };

      accountMap.set(id, account);
      xiafeiNewAdded++;
    });

    process.stdout.write(`[Xiafei] Fetched page ${p}/${TARGET_PAGES} (Cumulative new: ${xiafeiNewAdded}, skipped duplicates: ${xiafeiDuplicatesSkipped})\n`);
    await new Promise(r => setTimeout(r, 150));
  }

  console.log(`\n✅ Xiafei Ingestion Complete: ${xiafeiTotalFetched} evaluated, ${xiafeiDuplicatesSkipped} duplicates skipped, ${xiafeiNewAdded} new unique accounts added!`);

  // 3. Universal 4-Tier Recalculation across ALL accounts
  console.log('\n🧮 Recalculating prices for 100% of catalog with Universal 4-Tier Formula...');
  let tierCount1 = 0; // < 500
  let tierCount2 = 0; // 500 - 1000
  let tierCount3 = 0; // 1000 - 100000
  let tierCount4 = 0; // >= 100000

  const allAccounts = Array.from(accountMap.values()).map(acc => {
    const rmb = Number(acc.rmbPrice || 0);
    const priceInfo = calculateTieredPrice(rmb);

    if (priceInfo.rawThb < 500) tierCount1++;
    else if (priceInfo.rawThb < 1000) tierCount2++;
    else if (priceInfo.rawThb < 100000) tierCount3++;
    else tierCount4++;

    return {
      ...acc,
      priceTHB: priceInfo.priceTHB,
      priceVND: priceInfo.priceVND,
      originalPriceTHB: priceInfo.originalPriceTHB,
      originalPriceVND: priceInfo.originalPriceVND,
      markupAppliedPercent: priceInfo.activeMarkupPercent,
      profitTHB: priceInfo.profitTHB
    };
  });

  console.log(`📊 Pricing Tier Breakdown:`);
  console.log(`  - Tier 1 (< 500฿ [+50฿]): ${tierCount1.toLocaleString()} accounts`);
  console.log(`  - Tier 2 (500-1,000฿ [+100฿]): ${tierCount2.toLocaleString()} accounts`);
  console.log(`  - Tier 3 (1,000-100,000฿ [+10%]): ${tierCount3.toLocaleString()} accounts`);
  console.log(`  - Tier 4 (>= 100,000฿ [+13%]): ${tierCount4.toLocaleString()} accounts`);

  // Breakdown by supplier shop
  const shopBreakdown = {};
  allAccounts.forEach(acc => {
    const shop = acc.sourceShop || acc.sourceKey || 'Xiafei Goods 53 Packages';
    shopBreakdown[shop] = (shopBreakdown[shop] || 0) + 1;
  });
  console.log('\n🏪 Supplier Shop Breakdown:');
  Object.entries(shopBreakdown).forEach(([k, v]) => {
    console.log(`  - ${k}: ${v.toLocaleString()} accounts`);
  });

  // 4. Save to JSON
  console.log(`\n💾 Writing updated catalog to ${STOCK_PATH}...`);
  fs.writeFileSync(STOCK_PATH, JSON.stringify(allAccounts), 'utf8');
  console.log(`🎉 Success! Total accounts in catalog: ${allAccounts.length.toLocaleString()}`);
}

main().catch(console.error);
