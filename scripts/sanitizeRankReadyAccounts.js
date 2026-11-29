const fs = require('fs');
const path = require('path');

const stockPath = path.join(__dirname, '../new-react-app/public/data/china_stock.json');

console.log('Reading stock from:', stockPath);
const data = JSON.parse(fs.readFileSync(stockPath, 'utf8'));
console.log('Total items in stock:', data.length);

let starterCount = 0;
let f2pCount = 0;

function isStarterOrF2P(acc) {
  if (acc.id && (acc.id.startsWith('CN-SMURF') || acc.id.startsWith('CN-XF53'))) {
    return null; // Leave smurf & crate packages to smurf category
  }

  const raw = ((acc.rawBianhao || '') + ' ' + (acc.bianhao || '') + ' ' + (acc.id || '')).toLowerCase();
  const title = ((acc.title_th || '') + ' ' + (acc.title_en || '') + ' ' + (acc.title || '')).toLowerCase();
  const full = raw + ' ' + title;

  const isStarter = 
    full.includes('带初始') || 
    full.includes('初始') || 
    full.includes('withinit') || 
    full.includes('chushi') || 
    full.includes('白号') || 
    full.includes('自抽') || 
    full.includes('0级') || 
    full.includes('1级') || 
    full.includes('新手号') ||
    full.includes('带纯初始') ||
    full.includes('纯初始');

  const isF2P = 
    full.includes('免费版') || 
    full.includes('f2p') || 
    full.includes('不可排') || 
    full.includes('不能排') || 
    full.includes('未排位') || 
    full.includes('未满80') || 
    full.includes('未到80');

  if (isStarter) return 'starter';
  if (isF2P) return 'f2p';
  return null;
}

data.forEach((item) => {
  const type = isStarterOrF2P(item);
  if (!type) return;

  if (type === 'starter') {
    starterCount++;
    item.rank = 'ไอดีเริ่มต้น Lv.1 (ยังไม่ถึงเวล 80 / ยังลงแรงค์ไม่ได้)';
    item.rank_th = 'ไอดีเริ่มต้น Lv.1 (ยังไม่ถึงเวล 80 / ยังลงแรงค์ไม่ได้)';
    item.rank_en = 'Starter Lv.1 (Below Lv.80 / Not Rank Ready)';
    item.playtime_th = '1-10 ชม. (ไอดีเริ่มต้น)';
    item.playtime_en = '1-10 hrs (Starter)';
    if (item.title_th) {
      item.title_th = item.title_th
        .replace(/เวอร์ชัน F2P \(ปลด Plus แล้ว\)/gi, 'ไอดีเริ่มต้น Lv.1')
        .replace(/F2P \(ปลด Plus แล้ว\)/gi, 'ไอดีเริ่มต้น Lv.1')
        .trim();
    }
    if (item.title_en) {
      item.title_en = item.title_en
        .replace(/F2P Version \(Plus Unlocked\)/gi, 'Starter Lv.1')
        .trim();
    }
  } else if (type === 'f2p') {
    f2pCount++;
    item.rank = 'ไอดี F2P (ยังไม่ปลด Plus / ต้องเก็บเวล 80)';
    item.rank_th = 'ไอดี F2P (ยังไม่ปลด Plus / ต้องเก็บเวล 80)';
    item.rank_en = 'F2P Account (No Plus / Below Lv.80)';
    item.playtime_th = '10-50 ชม.';
    item.playtime_en = '10-50 hrs';
    if (item.title_th) {
      item.title_th = item.title_th
        .replace(/เวอร์ชัน F2P \(ปลด Plus แล้ว\)/gi, 'เวอร์ชันเล่นฟรี F2P (ยังไม่ปลด Plus)')
        .replace(/F2P \(ปลด Plus แล้ว\)/gi, 'เวอร์ชันเล่นฟรี F2P (ยังไม่ปลด Plus)')
        .trim();
    }
    if (item.title_en) {
      item.title_en = item.title_en
        .replace(/F2P Version \(Plus Unlocked\)/gi, 'F2P Version (No Plus)')
        .trim();
    }
  }
});

console.log(`Updated ${starterCount} starter accounts and ${f2pCount} F2P non-rank accounts.`);

fs.writeFileSync(stockPath, JSON.stringify(data, null, 2), 'utf8');
console.log('Successfully saved updated china_stock.json!');
