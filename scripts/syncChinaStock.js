// =====================================================================
// PUBG SIAM - Automated China Stock Sync Daemon 🇨🇳
// Supports Direct Zero-Cost JSON Output (public/data/china_stock.json)
// Uses shared core engine in scripts/chinaStockCore.js
// =====================================================================

const fs = require('fs');
const path = require('path');
const {
  collectChinaStock,
  resetFirestoreSoldIds
} = require('./chinaStockCore');

const args = process.argv.slice(2);
const isWatch = args.includes('--watch');
const fetchAll = args.includes('--all') || args.includes('-a');
const keepStale = args.includes('--keep-stale');

let cliPages = fetchAll ? 9999 : 600;
const pagesEq = args.find(a => a.startsWith('--pages='));
if (pagesEq) {
  const val = pagesEq.split('=')[1];
  cliPages = val.toLowerCase() === 'all' ? 9999 : parseInt(val, 10);
} else {
  const pIdx = args.findIndex(a => a === '--pages' || a === '-p');
  if (pIdx !== -1 && args[pIdx + 1]) {
    const val = args[pIdx + 1];
    cliPages = val.toLowerCase() === 'all' ? 9999 : parseInt(val, 10);
  }
}

const CONFIG = {
  pages: cliPages,
  cnyRateThb: parseFloat(process.env.CNY_RATE_THB || '5.2'),
  cnyRateVnd: parseFloat(process.env.CNY_RATE_VND || '3700'),
  markupThreshold: parseFloat(process.env.MARKUP_THRESHOLD || '100000'),
  markupTier1Percent: parseFloat(process.env.MARKUP_TIER1_PERCENT || '10'),
  markupTier2Percent: parseFloat(process.env.MARKUP_TIER2_PERCENT || '13'),
  intervalMinutes: parseInt(process.env.SYNC_INTERVAL || '30', 10),
  outputPath: path.resolve(__dirname, '../new-react-app/public/data/china_stock.json')
};

async function syncCycle() {
  console.log(`\n======================================================`);
  console.log(`[${new Date().toLocaleString()}] 🚀 เริ่มต้นรอบซิงค์สต็อกไอดีจีนแบบสดใหม่ (Multi-Source Engine)...`);

  let preloaded = [];
  if (keepStale && fs.existsSync(CONFIG.outputPath)) {
    try {
      const existing = JSON.parse(fs.readFileSync(CONFIG.outputPath, 'utf8'));
      if (Array.isArray(existing)) {
        preloaded = existing;
        console.log(`📦 โหลดสต็อกเดิม: ${preloaded.length.toLocaleString()} ไอดี (โหมด Keep Stale)`);
      }
    } catch (e) {
      console.warn('Could not preload existing stock:', e.message);
    }
  } else {
    console.log(`⚡ โหมด Fresh Active Inventory: กวาดไอดีสดใหม่จากระบบจีนเท่านั้น (เคลียร์ไอดีที่ขายแล้วออกอัตโนมัติ)`);
  }

  let lastSrcKey = '';
  const { accounts: allAccounts } = await collectChinaStock({
    ...CONFIG,
    fetchAll,
    preloaded,
    onProgress: ({ src, p, endPage, targetPages, percent, totalCollected, elapsedSec }) => {
      if (lastSrcKey !== src.key) {
        lastSrcKey = src.key;
        console.log(`\n--- เริ่มดึงข้อมูลจากแหล่ง: ${src.name} (ทั้งหมด ${targetPages} หน้า) ---`);
      }
      process.stdout.write(`[${percent}%] [${src.key.toUpperCase()}] หน้า ${p}-${endPage}/${targetPages} (รวม ${totalCollected.toLocaleString()} ไอดีใน ${elapsedSec}s)\n`);
    }
  });

  const minSafeCount = fetchAll ? 8000 : 500;
  if (allAccounts.length < minSafeCount) {
    console.error(`⚠️ Safety Abort: กวาดได้เพียง ${allAccounts.length} ไอดี (ต่ำกว่าเกณฑ์ขั้นต่ำ ${minSafeCount.toLocaleString()} ไอดี) จึงไม่เขียนทับไฟล์สต็อกเดิม`);
    process.exitCode = 1;
    return allAccounts.length;
  }

  try {
    const dir = path.dirname(CONFIG.outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(CONFIG.outputPath, JSON.stringify(allAccounts), 'utf8');
    console.log(`\n💾 บันทึกไฟล์สำเร็จ: ${CONFIG.outputPath} (ทั้งหมด ${allAccounts.length.toLocaleString()} ไอดีจีนพร้อมขาย)!`);

    if (!keepStale && fetchAll) {
      try {
        await resetFirestoreSoldIds(allAccounts.length);
        console.log('🧹 รีเซ็ต Firestore china_sync/sold_ids เรียบร้อยแล้ว');
      } catch (_) {}
    }
  } catch (fsErr) {
    console.error('Failed to write JSON output:', fsErr.message);
    process.exitCode = 1;
  }

  console.log(`\n🎉 กวาดไอดีสำเร็จสมบูรณ์! ได้รับไอดีทั้งหมด ${allAccounts.length.toLocaleString()} ไอดี`);
  return allAccounts.length;
}

syncCycle().then(() => {
  if (isWatch) {
    console.log(`\n⏱️ โหมด Watch ทำงาน: จะรันรอบใหม่ทุกๆ ${CONFIG.intervalMinutes} นาที...`);
    setInterval(syncCycle, CONFIG.intervalMinutes * 60 * 1000);
  } else {
    console.log(`\nเสร็จสิ้นการทำงาน.`);
  }
}).catch(console.error);
