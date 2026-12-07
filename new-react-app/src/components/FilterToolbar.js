import React, { useState, useEffect } from 'react';
import filterCategoriesData from '../data/filterCategories.json';
import { WEAPON_MAP } from '../data/pubgWeapons';
import { getCurrencySymbol } from '../utils/currency';

const POPULAR_QUICK_WEAPONS = [
  'w-aug',
  'w-ace32',
  'w-m24',
  'w-dragunov',
  'w-m416',
  'w-m762',
  'w-mk12',
  'w-awm',
  'w-kar98k',
  'w-akm',
  'w-mini14',
  'w-slr',
  'w-groza',
  'w-mp5k',
  'w-m249',
  'w-pan'
];

const allFilterItemsMap = new Map();
filterCategoriesData.forEach((cat) => {
  cat.items.forEach((it) => {
    if (!allFilterItemsMap.has(it.id)) {
      allFilterItemsMap.set(it.id, it);
    }
  });
});

export default function FilterToolbar({
  activeCategory,
  setActiveCategory,
  packageSubFilter = 'all',
  setPackageSubFilter,
  activeRegion,
  setActiveRegion,
  searchQuery,
  setSearchQuery,
  selectedTags = [],
  setSelectedTags,
  selectedTag,
  setSelectedTag,
  sortBy,
  setSortBy,
  searchInputRef,
  counts,
  t,
  lang = 'th',
  onRefreshStock,
  isStockRefreshing,
  lastStockUpdated,
  totalAccountsCount,
  onOpenItemFilter,
  selectedItemIds = [],
  selectedCharacterLevels = {},
  onRemoveSelectedItem,
  onClearItemFilter,
  selectedWeaponIds = [],
  onToggleWeapon,
  onClearWeapons,
  weaponMatchMode = 'and',
  onSetWeaponMatchMode,
  currency = 'THB',
  priceRange = { min: '', max: '' },
  setPriceRange
}) {
  const currencySymbol = getCurrencySymbol(currency);

  const [localMin, setLocalMin] = useState(
    priceRange?.min !== undefined && priceRange?.min !== null ? String(priceRange.min) : ''
  );
  const [localMax, setLocalMax] = useState(
    priceRange?.max !== undefined && priceRange?.max !== null ? String(priceRange.max) : ''
  );

  useEffect(() => {
    setLocalMin(priceRange?.min !== undefined && priceRange?.min !== null ? String(priceRange.min) : '');
    setLocalMax(priceRange?.max !== undefined && priceRange?.max !== null ? String(priceRange.max) : '');
  }, [priceRange?.min, priceRange?.max]);

  const handleApplyPrice = (minVal = localMin, maxVal = localMax) => {
    let finalMin = minVal !== '' && minVal !== null && !isNaN(Number(minVal)) ? Number(minVal) : '';
    let finalMax = maxVal !== '' && maxVal !== null && !isNaN(Number(maxVal)) ? Number(maxVal) : '';

    if (finalMin !== '' && finalMax !== '' && finalMin > finalMax) {
      const temp = finalMin;
      finalMin = finalMax;
      finalMax = temp;
      setLocalMin(String(finalMin));
      setLocalMax(String(finalMax));
    }

    if (setPriceRange) {
      setPriceRange({ min: finalMin, max: finalMax });
    }
  };

  const handleClearPrice = () => {
    setLocalMin('');
    setLocalMax('');
    if (setPriceRange) {
      setPriceRange({ min: '', max: '' });
    }
  };

  const isPriceActive = (priceRange?.min !== '' && priceRange?.min !== null && priceRange?.min !== undefined) ||
                        (priceRange?.max !== '' && priceRange?.max !== null && priceRange?.max !== undefined);

  const getActivePriceLabel = () => {
    const hasMin = priceRange?.min !== '' && priceRange?.min !== null && priceRange?.min !== undefined;
    const hasMax = priceRange?.max !== '' && priceRange?.max !== null && priceRange?.max !== undefined;
    if (hasMin && hasMax) {
      return `${Number(priceRange.min).toLocaleString()} - ${Number(priceRange.max).toLocaleString()} ${currencySymbol}`;
    }
    if (hasMin) {
      return `≥ ${Number(priceRange.min).toLocaleString()} ${currencySymbol}`;
    }
    if (hasMax) {
      return `≤ ${Number(priceRange.max).toLocaleString()} ${currencySymbol}`;
    }
    return '';
  };

  const thbPresets = [
    { label: t.priceAllPreset || 'ทุกราคา', min: '', max: '' },
    { label: '< 1,000฿', min: '', max: 1000 },
    { label: '1,000 - 5,000฿', min: 1000, max: 5000 },
    { label: '5,000 - 10,000฿', min: 5000, max: 10000 },
    { label: '10,000 - 30,000฿', min: 10000, max: 30000 },
    { label: '10,000 - 50,000฿', min: 10000, max: 50000 },
    { label: '30,000 - 50,000฿', min: 30000, max: 50000 },
    { label: '> 50,000฿', min: 50000, max: '' },
  ];

  const vndPresets = [
    { label: t.priceAllPreset || 'Tất cả', min: '', max: '' },
    { label: '< 700k₫', min: '', max: 700000 },
    { label: '700k - 3.5M₫', min: 700000, max: 3500000 },
    { label: '3.5M - 7M₫', min: 3500000, max: 7000000 },
    { label: '7M - 20M₫', min: 7000000, max: 20000000 },
    { label: '7M - 35M₫', min: 7000000, max: 35000000 },
    { label: '35M - 50M₫', min: 35000000, max: 50000000 },
    { label: '> 50M₫', min: 50000000, max: '' },
  ];

  const cnyPresets = [
    { label: t.priceAllPreset || '全部', min: '', max: '' },
    { label: '< ¥200', min: '', max: 200 },
    { label: '¥200 - ¥1,000', min: 200, max: 1000 },
    { label: '¥1,000 - ¥2,000', min: 1000, max: 2000 },
    { label: '¥2,000 - ¥6,000', min: 2000, max: 6000 },
    { label: '¥6,000 - ¥10,000', min: 6000, max: 10000 },
    { label: '> ¥10,000', min: 10000, max: '' },
  ];

  const pricePresets = currency === 'CNY' ? cnyPresets : (currency === 'VND' ? vndPresets : thbPresets);

  const handleSelectPreset = (p) => {
    setLocalMin(p.min !== '' ? String(p.min) : '');
    setLocalMax(p.max !== '' ? String(p.max) : '');
    if (setPriceRange) {
      setPriceRange({ min: p.min, max: p.max });
    }
  };

  const isPresetActive = (p) => {
    const curMin = priceRange?.min !== '' && priceRange?.min !== null && priceRange?.min !== undefined ? Number(priceRange.min) : '';
    const curMax = priceRange?.max !== '' && priceRange?.max !== null && priceRange?.max !== undefined ? Number(priceRange.max) : '';
    const pMin = p.min !== '' ? Number(p.min) : '';
    const pMax = p.max !== '' ? Number(p.max) : '';
    if (pMin === '' && pMax === '' && curMin === '' && curMax === '') return true;
    return pMin === curMin && pMax === curMax;
  };
  const quickTags = [
    { id: 'Progressive', label: t.tagProgressive },
    { id: 'RankReady', label: t.tagRankReady },
    { id: 'BAPE', label: t.tagBape },
    { id: 'Budget', label: currency === 'CNY' ? (lang === 'th' ? '💰 ไอดีงบประหยัด (< ¥120)' : '💰 Budget (< ¥120)') : t.tagBudget },
  ];

  // Resolve current selected tags supporting both array selectedTags and legacy selectedTag
  const currentSelectedTags = Array.isArray(selectedTags) && selectedTags.length > 0
    ? selectedTags
    : (Array.isArray(selectedTag)
      ? selectedTag
      : (selectedTag ? [selectedTag] : []));

  const handleToggleTag = (tagId) => {
    const isSelected = currentSelectedTags.includes(tagId);
    const nextTags = isSelected
      ? currentSelectedTags.filter((id) => id !== tagId)
      : [...currentSelectedTags, tagId];

    if (setSelectedTags) {
      setSelectedTags(nextTags);
    }
    if (setSelectedTag) {
      setSelectedTag(nextTags);
    }
  };

  const handleClearTags = () => {
    if (setSelectedTags) {
      setSelectedTags([]);
    }
    if (setSelectedTag) {
      setSelectedTag([]);
    }
    if (setActiveRegion) {
      setActiveRegion('all');
    }
    handleClearPrice();
  };

  const selectedItems = (selectedItemIds || [])
    .map((id) => allFilterItemsMap.get(id))
    .filter(Boolean);

  return (
    <section id="catalog" className="py-8 bg-slate-900/60 border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        
        {/* Main Controls: Category Tabs Row + Spacious Search / Filter Row */}
        <div className="flex flex-col gap-3">
          
          {/* Row 1: Category Filter Tabs */}
          <div className="flex flex-wrap items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs sm:text-[13px] font-bold gap-1">
            <button 
              onClick={() => setActiveCategory('all')} 
              className={`px-3 py-2 rounded-lg transition-all whitespace-nowrap ${activeCategory === 'all' ? 'bg-amber-500 text-black shadow' : 'text-slate-400 hover:text-white'}`}
            >
              {t.catAll} ({counts.all})
            </button>
            <button 
              onClick={() => setActiveCategory('progressive')} 
              className={`px-3 py-2 rounded-lg transition-all whitespace-nowrap ${activeCategory === 'progressive' ? 'bg-amber-500 text-black shadow' : 'text-slate-400 hover:text-white'}`}
            >
              {t.catProgressive} ({counts.progressive})
            </button>
            <button 
              onClick={() => setActiveCategory('rank-ready')} 
              className={`px-3 py-2 rounded-lg transition-all whitespace-nowrap ${activeCategory === 'rank-ready' ? 'bg-amber-500 text-black shadow' : 'text-slate-400 hover:text-white'}`}
            >
              {t.catRankReady} ({counts.rankReady})
            </button>
            <button 
              onClick={() => setActiveCategory('rare-skins')} 
              className={`px-3 py-2 rounded-lg transition-all whitespace-nowrap ${activeCategory === 'rare-skins' ? 'bg-amber-500 text-black shadow' : 'text-slate-400 hover:text-white'}`}
            >
              {t.catRareSkins} ({counts.rareSkins})
            </button>
            <button 
              onClick={() => setActiveCategory('smurf')} 
              className={`px-3 py-2 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${activeCategory === 'smurf' ? 'bg-amber-500 text-black shadow' : 'text-slate-400 hover:text-white'}`}
            >
              <span>🐔</span>
              <span>{t.catSmurf || 'คลังแพ็กเกจจีน & กล่องสุ่ม'}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[11px] font-bold ${activeCategory === 'smurf' ? 'bg-black/20 text-black' : 'bg-slate-800 text-slate-300'}`}>
                {counts.smurf || 0}
              </span>
            </button>
          </div>

          {/* Row 2: Wide Search Box + Item Image Filter + Sort */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Search Box (Full comfortable width) */}
            <div className="relative flex-1 min-w-0">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-amber-400/80">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                </svg>
              </div>
              <input 
                ref={searchInputRef}
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full pl-11 pr-10 py-3 rounded-xl bg-slate-950 border border-slate-700/80 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 text-sm text-white placeholder-slate-400 outline-none transition-all shadow-inner"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-white text-xs cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {/* Item Image Filter Button ⭐ (Noctis-style filter) */}
              <button
                type="button"
                onClick={onOpenItemFilter}
                className={`flex-1 sm:flex-initial justify-center px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 border shadow-lg cursor-pointer shrink-0 ${
                  selectedItemIds && selectedItemIds.length > 0
                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-black border-amber-400 ring-2 ring-amber-400/50 shadow-amber-500/25'
                    : 'bg-slate-950 hover:bg-slate-850 text-amber-400 border-amber-500/40 hover:border-amber-400'
                }`}
                title="เปิดตัวกรองไอเทมและสกินแบบเลือกดูจากรูปภาพ (Progressive, ซูเปอร์คาร์, เสื้อผ้าแรร์)"
              >
                <span className="text-base">🎯</span>
                <span>{lang === 'th' ? 'กรองด้วยรูปไอเทม' : 'Filter by Item'}</span>
                {selectedItemIds && selectedItemIds.length > 0 ? (
                  <span className="w-5 h-5 rounded-full bg-black text-amber-400 text-xs font-black flex items-center justify-center">
                    {selectedItemIds.length}
                  </span>
                ) : (
                  <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded font-mono border border-amber-500/30">
                    240+ รูป
                  </span>
                )}
              </button>

              {/* Sorting Dropdown */}
              <select 
                value={sortBy} 
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-200 font-semibold outline-none focus:border-amber-500 cursor-pointer shrink-0"
              >
                <option value="newest">{t.sortNewest}</option>
                <option value="price-asc">{t.sortPriceAsc}</option>
                <option value="price-desc">{t.sortPriceDesc}</option>
              </select>
            </div>
          </div>

        </div>

        {/* Quick Weapon Models Filter Bar ⭐ (AUG, ACE32, M24, Dragunov...) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs bg-slate-950/60 p-2 rounded-2xl border border-slate-850">
          <div className="flex items-center gap-1.5 shrink-0 px-2 py-1 text-slate-400 font-bold">
            <span className="text-amber-400 text-sm">🔫</span>
            <span className="whitespace-nowrap">{lang === 'th' ? 'เลือกรุ่นปืนด่วน:' : 'Quick Guns:'}</span>
          </div>

          {POPULAR_QUICK_WEAPONS.map((wid) => {
            const w = WEAPON_MAP.get(wid);
            if (!w) return null;
            const isSelected = selectedWeaponIds.includes(wid);
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => onToggleWeapon && onToggleWeapon(w.id)}
                className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all flex items-center gap-1.5 border text-xs cursor-pointer shrink-0 ${
                  isSelected
                    ? 'bg-amber-400 text-black border-amber-300 shadow-md shadow-amber-500/25 scale-[1.03] ring-1 ring-amber-300'
                    : 'bg-slate-900/90 text-slate-300 border-slate-800 hover:border-slate-750 hover:bg-slate-850 hover:text-white'
                }`}
                title={`ค้นหาไอดีที่มีปืน ${w.name} (${w.thaiName})`}
              >
                {w.localIcon && (
                  <img src={w.localIcon} alt={w.name} className="w-4 h-4 object-contain brightness-110" />
                )}
                <span>{w.name}</span>
                {isSelected && <span className="font-black text-black">✓</span>}
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenItemFilter}
            className="px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all flex items-center gap-1 bg-gradient-to-r from-amber-500/20 to-purple-500/20 text-amber-300 border border-amber-500/40 hover:border-amber-400 hover:text-white text-xs cursor-pointer shrink-0 shadow-sm"
          >
            <span>+</span>
            <span>{lang === 'th' ? 'เลือกปืน/หมวดปืนเพิ่มเติม 🎯' : 'More Weapons 🎯'}</span>
          </button>
        </div>

        {/* Hybrid Showcase Banner for Smurf Accounts & Workshop Crates ⭐ */}
        {activeCategory === 'smurf' ? (
          <div className="flex flex-col gap-2.5 animate-in fade-in">
            <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/20 via-purple-900/30 to-slate-950 border border-amber-500/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg shadow-amber-500/5">
              <div className="flex items-center gap-3">
                <span className="text-2xl p-2 rounded-xl bg-amber-500/20 border border-amber-500/40">📦</span>
                <div>
                  <div className="text-xs sm:text-sm font-bold text-amber-300 flex items-center gap-2">
                    <span>{lang === 'th' ? `คลังแพ็กเกจไอดีจีนพรีเมียม & กล่องสุ่ม (${counts.smurf || 245} แพ็กเกจ)` : `Chinese Premium Packages & Crates (${counts.smurf || 245} Items)`}</span>
                    <span className="px-2 py-0.5 rounded-md bg-amber-500 text-black text-[10px] font-extrabold uppercase">
                      PUBG SIAM DIRECT
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    {lang === 'th' ? 'มีครบทั้งรูปจริงตารางสกินทุกแพ็กเกจ, ปืนเติบโต Progressive 1-5 กระบอก, ซูเปอร์คาร์, Medusa งูขาว, ตั๋วดำ และไอดีไก่ ส่งมอบออโต้ 24 ชม.' : 'All 241 authentic packages with real infographic spec sheets: Progressive, Supercars & Smurf'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white text-xs font-bold border border-slate-700 transition-all cursor-pointer whitespace-nowrap self-end sm:self-auto"
              >
                {lang === 'th' ? '✕ แสดงไอดีทั้งหมด' : '✕ Show All Accounts'}
              </button>
            </div>

            {/* Sub-Category Filter Pills ⭐ */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
              {[
                { id: 'all', label_th: `🔥 ทั้งหมด (${counts.smurf || 245})`, label_en: `🔥 All (${counts.smurf || 245})` },
                { id: 'progressive', label_th: '🎮 ปืนเติบโต Progressive (111)', label_en: '🎮 Progressive (111)' },
                { id: 'smurf', label_th: '🛡️ ไอดีไก่ & พร้อมแข่ง (39)', label_en: '🛡️ Smurf & Rank (39)' },
                { id: 'car', label_th: '🚗 รถหรู Porsche / Martin (33)', label_en: '🚗 Supercars (33)' },
                { id: 'rare', label_th: '🐍 สกินแรร์ Medusa / ชุดดัง (29)', label_en: '🐍 Rare Skins (29)' },
                { id: 'tickets', label_th: '🎫 ตั๋วดำ 1,000+ ใบ (15)', label_en: '🎫 1000 Tickets (15)' },
                { id: 'vault', label_th: '💰 GB สูง & เกิร์ลกรุ๊ป (14)', label_en: '💰 High-GB & Idol (14)' },
                { id: 'crate', label_th: '📦 กล่องสุ่ม & CDK (4)', label_en: '📦 Crates & CDK (4)' }
              ].map((sub) => {
                const isActive = (packageSubFilter || 'all') === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setPackageSubFilter && setPackageSubFilter(sub.id)}
                    className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all border text-[11px] sm:text-xs cursor-pointer ${
                      isActive
                        ? 'bg-amber-400 text-black border-amber-300 shadow-md shadow-amber-500/20 scale-[1.02]'
                        : 'bg-slate-900/90 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {lang === 'th' ? sub.label_th : sub.label_en}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-purple-950/20 to-slate-950/80 border border-amber-500/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm hover:border-amber-500/40 transition-all">
            <div className="flex items-center gap-3">
              <span className="text-2xl p-1.5 sm:p-2 rounded-xl bg-amber-500/15 border border-amber-500/30">📦</span>
              <div>
                <div className="text-xs sm:text-sm font-bold text-amber-300 flex items-center gap-2">
                  <span>{lang === 'th' ? `คลังแพ็กเกจไอดีจีนพรีเมียม & กล่องสุ่ม (${counts.smurf || 245} รายการ)` : `Chinese Premium Packages & Crates (${counts.smurf || 245} Items)`}</span>
                  <span className="hidden sm:inline-block px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-400 text-[10px] font-bold border border-amber-500/30">
                    24H Auto Delivery
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {lang === 'th' ? 'มีรูปตารางจริงทุกแพ็กเกจ: ปืนเติบโต Progressive, รถ Porsche / Martin, งูขาว Medusa, ตั๋วดำ และไอดีไก่ ส่งมอบออโต้ 24 ชม.' : 'Authentic China packages with real images: Progressive, Porsche, Medusa & Smurf'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveCategory('smurf')}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs transition-all shadow-md shadow-amber-500/20 hover:scale-[1.02] flex items-center gap-1.5 cursor-pointer whitespace-nowrap self-end sm:self-auto"
            >
              <span>{lang === 'th' ? 'เลือกดูแพ็กเกจจีน & กล่องสุ่ม' : 'View China Packages'}</span>
              <span className="px-1.5 py-0.2 rounded-full bg-black/20 text-black text-[10px] font-black">
                {counts.smurf || 245}
              </span>
              <span>→</span>
            </button>
          </div>
        )}

        {/* Active Weapon Filter Tags Bar ⭐ */}
        {selectedWeaponIds.length > 0 && (
          <div className="p-3 rounded-2xl bg-gradient-to-r from-amber-950/40 via-slate-950 to-slate-950 border border-amber-500/50 flex items-center gap-2 flex-wrap shadow-xl animate-in fade-in">
            <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5 shrink-0">
              <span>🔫</span>
              <span>{lang === 'th' ? 'รุ่นปืนที่เลือกกรอง:' : 'Selected Guns:'}</span>
            </span>

            {selectedWeaponIds.map((wid) => {
              const w = WEAPON_MAP.get(wid);
              if (!w) return null;
              return (
                <span
                  key={w.id}
                  className="inline-flex items-center gap-1.5 pl-2 pr-2 py-1 rounded-xl bg-amber-500/20 border border-amber-500/60 text-amber-200 text-xs font-bold shadow-sm"
                >
                  {w.localIcon && (
                    <img src={w.localIcon} alt={w.name} className="w-5 h-5 object-contain" />
                  )}
                  <span>{w.name}</span>
                  <span className="text-[10px] text-amber-400/80 font-normal">({w.categoryLabel})</span>
                  <button
                    type="button"
                    onClick={() => onToggleWeapon && onToggleWeapon(w.id)}
                    className="w-4 h-4 rounded-full bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white flex items-center justify-center text-[10px] transition-colors ml-0.5 cursor-pointer"
                    title={`ลบปืน ${w.name}`}
                  >
                    ✕
                  </button>
                </span>
              );
            })}

            {/* Match Mode Switcher (AND vs OR) */}
            {selectedWeaponIds.length >= 2 && (
              <div className="inline-flex items-center gap-1 bg-slate-900 px-2 py-0.5 rounded-lg border border-slate-800 text-[11px]">
                <button
                  type="button"
                  onClick={() => onSetWeaponMatchMode && onSetWeaponMatchMode('and')}
                  className={`px-2 py-0.5 rounded font-bold cursor-pointer transition-all ${
                    weaponMatchMode === 'and'
                      ? 'bg-amber-400 text-black shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="ต้องมีครบทุกปืนที่เลือกในไอดีเดียว"
                >
                  ✓ มีครบทุกปืน (AND)
                </button>
                <button
                  type="button"
                  onClick={() => onSetWeaponMatchMode && onSetWeaponMatchMode('or')}
                  className={`px-2 py-0.5 rounded font-bold cursor-pointer transition-all ${
                    weaponMatchMode === 'or'
                      ? 'bg-amber-400 text-black shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="มีปืนใดปืนหนึ่งก็ค้นพบ"
                >
                  ○ มีปืนใดปืนหนึ่ง (OR)
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClearWeapons}
              className="text-xs text-rose-400 hover:underline px-2 py-1 font-semibold cursor-pointer"
            >
              {lang === 'th' ? 'ล้างรุ่นปืนทั้งหมด' : 'Clear guns'}
            </button>
          </div>
        )}

        {/* Active Selected Item Chips Row ⭐ */}
        {selectedItems.length > 0 && (
          <div className="p-3 rounded-2xl bg-slate-950/95 border border-amber-500/40 flex items-center gap-2 flex-wrap shadow-xl animate-in fade-in">
            <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5 shrink-0">
              <span>🎯</span>
              <span>{lang === 'th' ? 'ไอเทมที่เลือกกรอง:' : 'Selected Items:'}</span>
            </span>

            {selectedItems.map((it) => {
              const charLv = selectedCharacterLevels?.[it.id];
              return (
                <span
                  key={it.id}
                  className="inline-flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-xl bg-amber-500/15 border border-amber-500/50 text-amber-300 text-xs font-bold shadow-sm"
                >
                  {it.localIcon && (
                    <img
                      src={it.localIcon}
                      alt={it.name}
                      className="w-5 h-5 object-contain"
                    />
                  )}
                  <span>{lang === 'th' && it.thaiName ? it.thaiName : it.name}</span>
                  {charLv && (
                    <span className="px-1.5 py-0.2 rounded bg-purple-500/30 border border-purple-400/60 text-purple-200 text-[10px] font-black font-mono">
                      Lv.{charLv}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onRemoveSelectedItem && onRemoveSelectedItem(it.id)}
                    className="w-4 h-4 rounded-full bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white flex items-center justify-center text-[10px] transition-colors ml-0.5 cursor-pointer"
                    title="ลบตัวกรองไอเทมนี้"
                  >
                    ✕
                  </button>
                </span>
              );
            })}

            <button
              type="button"
              onClick={onClearItemFilter}
              className="text-xs text-rose-400 hover:underline px-2 py-1 font-semibold cursor-pointer"
            >
              {lang === 'th' ? 'ล้างทั้งหมด' : 'Clear all'}
            </button>

            <button
              type="button"
              onClick={onOpenItemFilter}
              className="text-xs text-amber-400 hover:text-amber-300 hover:underline px-2 py-1 font-semibold flex items-center gap-1 cursor-pointer"
            >
              <span>+</span>
              <span>{lang === 'th' ? 'เลือกไอเทมเพิ่ม' : 'Add more items'}</span>
            </button>
          </div>
        )}

        {/* Price Range Filter Row ⭐ (Custom Min-Max inputs + Presets) */}
        <div className="p-2.5 sm:p-3 rounded-2xl bg-slate-950/80 border border-slate-800/80 flex flex-col gap-2.5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            {/* Left: Custom Inputs */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-amber-400 font-bold flex items-center gap-1.5 shrink-0">
                <span>💰</span>
                <span>{t.priceRangeTitle || 'ช่วงราคา:'}</span>
              </span>

              <div className="inline-flex items-center gap-1.5 bg-slate-900/90 px-2.5 py-1 rounded-xl border border-slate-800 focus-within:border-amber-500/70 shadow-sm transition-all">
                <span className="text-amber-400/90 font-bold font-mono text-xs">{currencySymbol}</span>
                <input
                  type="number"
                  min="0"
                  step="500"
                  placeholder={t.priceMinPlaceholder || 'ต่ำสุด'}
                  value={localMin}
                  onChange={(e) => setLocalMin(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleApplyPrice()}
                  className="w-18 sm:w-24 bg-transparent text-white placeholder-slate-600 text-xs focus:outline-none font-mono"
                  title="ใส่ราคาต่ำสุด เช่น 10000"
                />
                <span className="text-slate-600 font-bold">-</span>
                <input
                  type="number"
                  min="0"
                  step="500"
                  placeholder={t.priceMaxPlaceholder || 'สูงสุด'}
                  value={localMax}
                  onChange={(e) => setLocalMax(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleApplyPrice()}
                  className="w-18 sm:w-24 bg-transparent text-white placeholder-slate-600 text-xs focus:outline-none font-mono"
                  title="ใส่ราคาสูงสุด เช่น 50000"
                />
                <button
                  type="button"
                  onClick={() => handleApplyPrice()}
                  className="ml-1 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-[11px] transition-all cursor-pointer shadow-sm active:scale-95"
                  title="คลิกเพื่อกรองช่วงราคานี้"
                >
                  {t.priceFilterBtn || 'กรองราคา'}
                </button>
                {isPriceActive && (
                  <button
                    type="button"
                    onClick={handleClearPrice}
                    className="w-5 h-5 rounded-full bg-slate-800 hover:bg-rose-600 text-slate-400 hover:text-white flex items-center justify-center text-[10px] transition-colors cursor-pointer"
                    title="ล้างตัวกรองราคา"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Active Price Badge */}
              {isPriceActive && (
                <span className="inline-flex items-center gap-1.5 pl-2.5 pr-2 py-1 rounded-xl bg-amber-500/20 border border-amber-500/60 text-amber-300 text-xs font-bold animate-in fade-in shadow-sm">
                  <span>{getActivePriceLabel()}</span>
                  <button
                    type="button"
                    onClick={handleClearPrice}
                    className="w-4 h-4 rounded-full bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white flex items-center justify-center text-[10px] transition-colors cursor-pointer"
                    title="ล้างตัวกรองช่วงราคานี้"
                  >
                    ✕
                  </button>
                </span>
              )}
            </div>

            {/* Right: Presets */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 flex-wrap">
              <span className="text-[11px] text-slate-500 font-medium shrink-0">
                {t.pricePopularBudgets || 'งบยอดนิยม:'}
              </span>
              {pricePresets.map((p) => {
                const isActive = isPresetActive(p);
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => handleSelectPreset(p)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all cursor-pointer shrink-0 border ${
                      isActive
                        ? 'bg-amber-500 text-black border-amber-500 font-bold shadow-md shadow-amber-500/20 scale-[1.02]'
                        : 'bg-slate-900/90 text-slate-300 border-slate-800 hover:bg-slate-800 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Region Country Filter Pills ⭐ with Live Real-time Stock Sync */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-800/60 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-400 font-semibold whitespace-nowrap">{t.filterRegionTitle}</span>
            
            <button
              onClick={() => setActiveRegion('all')}
              className={`px-3 py-1 rounded-lg border transition-all ${
                activeRegion === 'all'
                  ? 'bg-amber-500 text-black border-amber-500 font-bold shadow'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              🌐 {t.regionAll}
            </button>

            <button
              onClick={() => setActiveRegion('th')}
              className={`px-3 py-1 rounded-lg border transition-all flex items-center gap-1 ${
                activeRegion === 'th'
                  ? 'bg-blue-600 text-white border-blue-500 font-bold shadow'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-blue-500/50 hover:text-blue-300'
              }`}
            >
              <span>🇹🇭</span>
              <span>{t.regionTH}</span>
            </button>

            <button
              onClick={() => setActiveRegion('cn')}
              className={`px-3 py-1 rounded-lg border transition-all flex items-center gap-1 ${
                activeRegion === 'cn'
                  ? 'bg-rose-600 text-white border-rose-500 font-bold shadow'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-rose-500/50 hover:text-rose-300'
              }`}
            >
              <span>🇨🇳</span>
              <span>{t.regionCN}</span>
            </button>

            <button
              onClick={() => setActiveRegion('vn')}
              className={`px-3 py-1 rounded-lg border transition-all flex items-center gap-1 ${
                activeRegion === 'vn'
                  ? 'bg-emerald-600 text-white border-emerald-500 font-bold shadow'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-emerald-500/50 hover:text-emerald-300'
              }`}
            >
              <span>🇻🇳</span>
              <span>{t.regionVN}</span>
            </button>
          </div>

          {/* Real-time Live Stock Sync Indicator & Refresh Button */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 text-[11px]">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="font-semibold">{t.liveStock || 'สต็อกสด:'}</span>
              <span className="font-mono font-bold text-white">{(totalAccountsCount || 0).toLocaleString()}</span>
              {lastStockUpdated && (
                <span className="text-[10px] text-emerald-300/80 hidden md:inline font-mono">
                  • {lastStockUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              )}
            </div>

            {onRefreshStock && (
              <button
                type="button"
                onClick={onRefreshStock}
                disabled={isStockRefreshing}
                className="px-3 py-1 rounded-lg bg-slate-950 hover:bg-amber-500/10 border border-slate-800 hover:border-amber-500/50 text-slate-300 hover:text-amber-400 text-[11px] font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                title="คลิกเพื่อรีเฟรชอัปเดตสต็อกไอดีจีนล่าสุดทันที"
              >
                <span className={`text-xs ${isStockRefreshing ? 'animate-spin inline-block' : ''}`}>🔄</span>
                <span>{isStockRefreshing ? (t.refreshing || 'กำลังดึงล่าสุด...') : (t.refreshStock || 'รีเฟรชสต็อก')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Quick Tag Filter Pills (Multi-Select) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs no-scrollbar flex-wrap">
          <span className="text-slate-500 font-semibold whitespace-nowrap">{t.popularTags}</span>
          {quickTags.map((tag) => {
            const isActive = currentSelectedTags.includes(tag.id);
            return (
              <button 
                key={tag.id}
                type="button"
                onClick={() => handleToggleTag(tag.id)}
                className={`px-3 py-1.5 rounded-lg border whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  isActive 
                    ? 'bg-amber-500 text-black border-amber-500 font-bold shadow-md shadow-amber-500/25 scale-[1.02]' 
                    : 'bg-slate-800/80 text-slate-300 border-slate-700/60 hover:bg-amber-500/20 hover:text-amber-400 hover:border-amber-500/40'
                }`}
                title={isActive ? `คลิกเพื่อยกเลิกการเลือก ${tag.label}` : `คลิกเพื่อเลือก ${tag.label}`}
              >
                <span>{tag.label}</span>
                {isActive && (
                  <span className="w-3.5 h-3.5 rounded-full bg-black/25 text-black flex items-center justify-center text-[10px] font-black">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
          {(currentSelectedTags.length > 0 || activeRegion !== 'all' || isPriceActive) && (
            <button 
              type="button"
              onClick={handleClearTags}
              className="px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-amber-400 text-xs underline whitespace-nowrap transition-colors flex items-center gap-1 cursor-pointer shrink-0"
            >
              <span>✕</span>
              <span>{t.clearFilters || 'ล้างตัวกรอง'}</span>
              {currentSelectedTags.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-slate-800 text-amber-400 border border-slate-700 text-[10px] font-bold">
                  {currentSelectedTags.length}
                </span>
              )}
            </button>
          )}
        </div>

      </div>
    </section>
  );
}
