// PUBG Base Weapons Catalog & Matcher
// Uses 100% authentic default stock PUBG weapon renders (without skins) from official PUBG assets.

export const WEAPON_CATEGORIES = [
  { id: 'all', name_en: 'All Weapons', name_th: 'ทั้งหมด (ทุกปืน)', icon: '🔥' },
  { id: 'ar', name_en: 'Assault Rifles', name_th: '🔫 ปืนไรเฟิล AR', icon: '🔫' },
  { id: 'dmr', name_en: 'DMR Rifles', name_th: '🏹 ปืนเคาะ DMR', icon: '🏹' },
  { id: 'sr', name_en: 'Sniper Rifles', name_th: '🎯 สไนเปอร์ SR', icon: '🎯' },
  { id: 'smg', name_en: 'SMG & LMG', name_th: '⚡ ปืนกล SMG & LMG', icon: '⚡' },
  { id: 'other', name_en: 'Shotguns & Melee', name_th: '💥 ลูกซอง & กระทะ', icon: '💥' }
];

export const PUBG_BASE_WEAPONS = [
  // ==================== AR (Assault Rifles) ====================
  {
    id: 'w-aug',
    name: 'AUG',
    thaiName: 'AUG (อ็อก)',
    category: 'ar',
    categoryLabel: 'AR',
    localIcon: '/images/weapons/aug.png',
    keywords: ['aug', 'อ็อก', 'อ๊อก', 'มิโนทอร์', 'นีออนดรีม', 'กระทิงทอง', 'ระเบิดศึก', 'minotaur', 'neon dream', 'bumper blaster', 'g-dragon', 'gd-aug'],
    matchRegex: /\baug\b|อ็อก|อ๊อก|มิโนทอร์|นีออน|กระทิงทอง|minotaur|neon dream/i
  },
  {
    id: 'w-ace32',
    name: 'ACE32',
    thaiName: 'ACE32 (เอซีอี)',
    category: 'ar',
    categoryLabel: 'AR',
    localIcon: '/images/weapons/ace32.png',
    keywords: ['ace32', 'ace', 'เอซีอี', 'เอซ32', 'demon hunter', 'demon touch', "demon's touch", 'เดมอน', 'สัมผัสอสูร'],
    matchRegex: /\bace\b|\bace32\b|เอซีอี|demon hunter|demon touch|สัมผัสอสูร|เดมอนทัช/i
  },
  {
    id: 'w-m416',
    name: 'M416',
    thaiName: 'M416 (เอ็ม4)',
    category: 'ar',
    categoryLabel: 'AR',
    localIcon: '/images/weapons/m416.png',
    keywords: ['m416', 'm4', 'เอ็ม4', 'กลาเซีย', 'glacier', 'ฟักทอง', 'the fool', 'ตือโป๊ยก่าย', 'zhu bajie', 'phoenix', 'no signal', 'techno', 'time keeper'],
    matchRegex: /\bm416\b|\bm4\b|กลาเซีย|glacier|ฟักทอง|the fool|ตือโป๊ยก่าย|no signal/i
  },
  {
    id: 'w-m762',
    name: 'Beryl M762',
    thaiName: 'Beryl M762 (เบอริล 762)',
    category: 'ar',
    categoryLabel: 'AR',
    localIcon: '/images/weapons/beryl-m762.png',
    keywords: ['m762', 'beryl', '762', 'เบอริล', 'เกียร์เฮด', 'gear head', 'มังกรฟ้า', 'azure dragon', 'เมดูซ่า', 'medusa', 'สุคุนะ', 'sukuna', 'darkest depths'],
    matchRegex: /\bm762\b|beryl|\b762\b|เบอริล|เกียร์เฮด|มังกรฟ้า|azure dragon|เมดูซ่า/i
  },
  {
    id: 'w-akm',
    name: 'AKM',
    thaiName: 'AKM (เอเค)',
    category: 'ar',
    categoryLabel: 'AR',
    localIcon: '/images/weapons/akm.png',
    keywords: ['akm', 'ak', 'เอเค', 'santa', 'ซานต้า'],
    matchRegex: /\bakm\b|\bak\b|เอเค/i
  },
  {
    id: 'w-groza',
    name: 'Groza',
    thaiName: 'Groza (โกซ่า)',
    category: 'ar',
    categoryLabel: 'AR',
    localIcon: '/images/weapons/groza.png',
    keywords: ['groza', 'โกซ่า', 'absolute zero', 'แอบโซลูท'],
    matchRegex: /\bgroza\b|โกซ่า|absolute zero/i
  },
  {
    id: 'w-scar',
    name: 'SCAR-L',
    thaiName: 'SCAR-L (สการ์)',
    category: 'ar',
    categoryLabel: 'AR',
    localIcon: '/images/weapons/scar-l.png',
    keywords: ['scar-l', 'scar', 'สการ์'],
    matchRegex: /scar-l|\bscar\b|สการ์/i
  },
  {
    id: 'w-qbz',
    name: 'QBZ',
    thaiName: 'QBZ (คิวบีแซด)',
    category: 'ar',
    categoryLabel: 'AR',
    localIcon: '/images/weapons/qbz.png',
    keywords: ['qbz', 'คิวบีแซด'],
    matchRegex: /\bqbz\b|คิวบีแซด/i
  },
  {
    id: 'w-k2',
    name: 'K2',
    thaiName: 'K2 (เคทู)',
    category: 'ar',
    categoryLabel: 'AR',
    localIcon: '/images/weapons/k2.png',
    keywords: ['k2', 'เคทู'],
    matchRegex: /\bk2\b|เคทู/i
  },

  // ==================== DMR (Designated Marksman Rifles) ====================
  {
    id: 'w-dragunov',
    name: 'Dragunov',
    thaiName: 'Dragunov (ดรากูนอฟ)',
    category: 'dmr',
    categoryLabel: 'DMR',
    localIcon: '/images/weapons/dragunov.png',
    keywords: ['dragunov', 'ดรากูนอฟ', 'ดากูนอฟ', 'ดรากู', 'ดากู', 'svd', 'rest in pink', '德拉古诺夫'],
    matchRegex: /dragunov|ดรากู|ดากู|ดรากูนอฟ|ดากูนอฟ|德拉古诺夫|\bsvd\b|rest in pink/i
  },
  {
    id: 'w-mk12',
    name: 'MK12',
    thaiName: 'MK12 (เอ็มเค12)',
    category: 'dmr',
    categoryLabel: 'DMR',
    localIcon: '/images/weapons/mk12.png',
    keywords: ['mk12', 'mk', 'obscura', 'cyber threat', 'hocus focus', 'โฮคัส', 'bunny patrol', 'เงามืด', 'shadow lord'],
    matchRegex: /\bmk12\b|\bmk\b|เอ็มเค12|obscura|โฮคัส|เจ้าแห่งเงามืด/i
  },
  {
    id: 'w-mini14',
    name: 'Mini14',
    thaiName: 'Mini14 (มินิ14)',
    category: 'dmr',
    categoryLabel: 'DMR',
    localIcon: '/images/weapons/mini14.png',
    keywords: ['mini14', 'mini', 'มินิ', 'yule sleigh', 'cute aggression', 'คริสต์มาส', 'sha wujing', 'ซัวเจ๋ง'],
    matchRegex: /\bmini14\b|\bmini\b|มินิ14|มินิ|คริสต์มาส mini|yule sleigh/i
  },
  {
    id: 'w-slr',
    name: 'SLR',
    thaiName: 'SLR (เอสแอลอาร์)',
    category: 'dmr',
    categoryLabel: 'DMR',
    localIcon: '/images/weapons/slr.png',
    keywords: ['slr', 'เอสแอลอาร์', 'buzzkill', 'deadly dollhouse', 'pretend prototype', 'บัสคิล'],
    matchRegex: /\bslr\b|เอสแอลอาร์|buzzkill|dollhouse|บัสคิล/i
  },
  {
    id: 'w-sks',
    name: 'SKS',
    thaiName: 'SKS (เอสเคเอส)',
    category: 'dmr',
    categoryLabel: 'DMR',
    localIcon: '/images/weapons/sks.png',
    keywords: ['sks', 'black tortoise', 'เต่าดำ'],
    matchRegex: /\bsks\b|เอสเคเอส|เต่าดำ/i
  },
  {
    id: 'w-mk14',
    name: 'Mk14',
    thaiName: 'Mk14 (เอ็มเค14)',
    category: 'dmr',
    categoryLabel: 'DMR',
    localIcon: '/images/weapons/mk14.png',
    keywords: ['mk14', 'mk14 ebr'],
    matchRegex: /\bmk14\b/i
  },

  // ==================== SR (Sniper Rifles) ====================
  {
    id: 'w-m24',
    name: 'M24',
    thaiName: 'M24 (เอ็ม24)',
    category: 'sr',
    categoryLabel: 'SR',
    localIcon: '/images/weapons/m24.png',
    keywords: ['m24', 'sun wukong', 'ซุนหงอคง', 'over the rainbow', 'doll cannon', 'หงอคง', 'สายรุ้ง'],
    matchRegex: /\bm24\b|หงอคง|ซุนหงอคง|doll cannon|wukong|over the rainbow/i
  },
  {
    id: 'w-kar98k',
    name: 'Kar98k',
    thaiName: 'Kar98k (คาร์98 / 98k)',
    category: 'sr',
    categoryLabel: 'SR',
    localIcon: '/images/weapons/kar98k.png',
    keywords: ['kar98k', 'kar98', '98k', 'cosmic caliber', 'tiger hunter', 'midnight menace', 'พลังจักรวาล', 'เสือดำ'],
    matchRegex: /\bkar98k\b|\bkar98\b|\b98k\b|คาร์98|พลังจักรวาล|เสือดำ|cosmic caliber/i
  },
  {
    id: 'w-awm',
    name: 'AWM',
    thaiName: 'AWM (เอดับ)',
    category: 'sr',
    categoryLabel: 'SR',
    localIcon: '/images/weapons/awm.png',
    keywords: ['awm', 'faded ghost', 'ผี', 'เมดูซ่า awm', 'gear head awm'],
    matchRegex: /\bawm\b|เอดับ|faded ghost/i
  },

  // ==================== SMG & LMG ====================
  {
    id: 'w-mp5k',
    name: 'MP5K',
    thaiName: 'MP5K (เอ็มพี5)',
    category: 'smg',
    categoryLabel: 'SMG',
    localIcon: '/images/weapons/mp5k.png',
    keywords: ['mp5k', 'mp5', 'zero-g', 'ซีโร่จี'],
    matchRegex: /\bmp5k\b|\bmp5\b|zero-g/i
  },
  {
    id: 'w-vector',
    name: 'Vector',
    thaiName: 'Vector (เวกเตอร์)',
    category: 'smg',
    categoryLabel: 'SMG',
    localIcon: '/images/weapons/vector.png',
    keywords: ['vector', 'เวกเตอร์'],
    matchRegex: /\bvector\b|เวกเตอร์/i
  },
  {
    id: 'w-p90',
    name: 'P90',
    thaiName: 'P90 (พี90)',
    category: 'smg',
    categoryLabel: 'SMG',
    localIcon: '/images/weapons/p90.png',
    keywords: ['p90', 'พี90'],
    matchRegex: /\bp90\b|พี90/i
  },
  {
    id: 'w-ump',
    name: 'UMP45',
    thaiName: 'UMP (ยูเอ็มพี)',
    category: 'smg',
    categoryLabel: 'SMG',
    localIcon: '/images/weapons/ump45.png',
    keywords: ['ump45', 'ump', 'js9'],
    matchRegex: /\bump45\b|\bump\b|\bjs9\b/i
  },
  {
    id: 'w-m249',
    name: 'M249',
    thaiName: 'M249 (ปืนร้อย)',
    category: 'smg',
    categoryLabel: 'LMG',
    localIcon: '/images/weapons/m249.png',
    keywords: ['m249', 'cerberus', 'ปืนร้อย'],
    matchRegex: /\bm249\b|ปืนร้อย|cerberus/i
  },

  // ==================== Shotguns & Melee ====================
  {
    id: 'w-dbs',
    name: 'DBS',
    thaiName: 'DBS (ดีบีเอส)',
    category: 'other',
    categoryLabel: 'SG',
    localIcon: '/images/weapons/dbs.png',
    keywords: ['dbs', 'atlantis'],
    matchRegex: /\bdbs\b|atlantis/i
  },
  {
    id: 'w-s1897',
    name: 'S1897',
    thaiName: 'S1897 (ลูกซองยาว)',
    category: 'other',
    categoryLabel: 'SG',
    localIcon: '/images/weapons/s1897.png',
    keywords: ['s1897', 'sun scorched'],
    matchRegex: /\bs1897\b/i
  },
  {
    id: 'w-pan',
    name: 'Pan',
    thaiName: 'Pan (กระทะ)',
    category: 'other',
    categoryLabel: 'Melee',
    localIcon: '/images/weapons/pan.png',
    keywords: ['pan', 'กระทะ', 'siren', 'void pan', 'tang sanzang'],
    matchRegex: /\bpan\b|กระทะ|siren pan|tang sanzang/i
  }
];

export const WEAPON_MAP = new Map(PUBG_BASE_WEAPONS.map((w) => [w.id, w]));

/**
 * Checks if an account contains/possesses a specific base weapon model.
 */
export function isWeaponMatchingAccount(weapon, account) {
  if (!weapon || !account) return false;

  const fullCorpus = [
    account.title,
    account.title_th,
    account.title_en,
    account.gunLevel,
    account.gunLevel_th,
    account.gunLevel_en,
    account.details,
    account.details_th,
    account.details_en,
    account.subtitle,
    account.subtitle_th,
    account.subtitle_en,
    (account.tags || []).join(' ')
  ].filter(Boolean).join(' ').toLowerCase();

  if (weapon.matchRegex && weapon.matchRegex.test(fullCorpus)) {
    return true;
  }

  if (Array.isArray(weapon.keywords)) {
    return weapon.keywords.some((kw) => fullCorpus.includes(kw.toLowerCase()));
  }

  return false;
}

/**
 * Filters accounts by multiple selected weapon models.
 * @param {Array} accounts List of accounts
 * @param {Array<string>} selectedWeaponIds Array of weapon IDs (e.g. ['w-aug', 'w-ace32', 'w-m24', 'w-dragunov'])
 * @param {'and'|'or'} matchMode 'and' requires account to have ALL selected weapons, 'or' requires AT LEAST ONE
 */
export function filterAccountsByWeapons(accounts, selectedWeaponIds = [], matchMode = 'and') {
  if (!Array.isArray(selectedWeaponIds) || selectedWeaponIds.length === 0) {
    return accounts;
  }

  const weapons = selectedWeaponIds.map((id) => WEAPON_MAP.get(id)).filter(Boolean);
  if (weapons.length === 0) return accounts;

  return accounts.filter((acc) => {
    if (matchMode === 'or') {
      return weapons.some((w) => isWeaponMatchingAccount(w, acc));
    }
    // Default: 'and' mode (account must possess ALL selected weapons)
    return weapons.every((w) => isWeaponMatchingAccount(w, acc));
  });
}
