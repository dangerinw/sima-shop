import React, { useState, useMemo, useEffect } from 'react';
import filterCategoriesData from '../data/filterCategories.json';
import {
  PUBG_BASE_WEAPONS,
  WEAPON_CATEGORIES,
  isWeaponMatchingAccount
} from '../data/pubgWeapons';
import {
  isSkinWithLevelMatchingAccount,
  UPGRADEABLE_CHARACTERS,
  getUpgradeableCharacterConfig,
  extractAccountCharacterLevels
} from '../utils/pubgSkinMatcher';

export default function ItemFilterModal({
  isOpen,
  onClose,
  selectedItemIds = [],
  onApplyFilter,
  selectedCharacterLevels = {},
  onApplyCharacterLevels,
  selectedWeaponIds = [],
  onApplyWeapons,
  weaponMatchMode = 'and',
  onSetWeaponMatchMode,
  accounts = [],
  lang = 'th'
}) {
  // Navigation mode: 'weapons' (Base weapons without skins) | 'skins' (Noctis specific skins)
  const [filterMode, setFilterMode] = useState('weapons');

  // Weapons Filter Local State
  const [selectedWIds, setSelectedWIds] = useState(selectedWeaponIds || []);
  const [activeWeaponCategory, setActiveWeaponCategory] = useState('all');
  const [localMatchMode, setLocalMatchMode] = useState(weaponMatchMode || 'and');

  // Skins Filter Local State
  const [selectedIds, setSelectedIds] = useState(selectedItemIds || []);
  const [localCharLevels, setLocalCharLevels] = useState(selectedCharacterLevels || {});
  const [activeCategoryId, setActiveCategoryId] = useState('all');

  // Shared Search Query
  const [searchQuery, setSearchQuery] = useState('');

  // Sync state when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedWIds(selectedWeaponIds || []);
      setSelectedIds(selectedItemIds || []);
      setLocalCharLevels(selectedCharacterLevels || {});
      setLocalMatchMode(weaponMatchMode || 'and');
      setSearchQuery('');
      // If user had selected skins but no weapons, open skins tab; otherwise default to weapons
      if (selectedItemIds?.length > 0 && (!selectedWeaponIds || selectedWeaponIds.length === 0)) {
        setFilterMode('skins');
      } else {
        setFilterMode('weapons');
      }
    }
  }, [isOpen, selectedItemIds, selectedCharacterLevels, selectedWeaponIds, weaponMatchMode]);

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose && onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Flatten all skin items across all categories for global search
  const allSkinItems = useMemo(() => {
    const map = new Map();
    filterCategoriesData.forEach((cat) => {
      cat.items.forEach((item) => {
        if (!map.has(item.id)) {
          map.set(item.id, {
            ...item,
            categoryName: cat.name,
            categoryNameTh: cat.categoryNameTh,
            categoryIcon: cat.localIcon
          });
        }
      });
    });
    return Array.from(map.values());
  }, []);

  // Pre-calculate live account match count for each base weapon
  const weaponMatchCounts = useMemo(() => {
    const counts = {};
    PUBG_BASE_WEAPONS.forEach((w) => {
      counts[w.id] = accounts.filter((acc) => isWeaponMatchingAccount(w, acc)).length;
    });
    return counts;
  }, [accounts]);

  // Pre-calculate live per-character & per-level match counts for upgradeable Contender characters
  const characterMatchStats = useMemo(() => {
    const stats = {};
    const skinById = new Map(allSkinItems.map((it) => [it.id, it]));
    const charEntries = Object.values(UPGRADEABLE_CHARACTERS).map((cfg) => ({
      cfg,
      filterObj: skinById.get(cfg.id)
    }));

    charEntries.forEach(({ cfg }) => {
      stats[cfg.id] = { any: 0, byLevel: {} };
      cfg.levels.forEach((lv) => {
        stats[cfg.id].byLevel[lv] = 0;
      });
    });

    accounts.forEach((acc) => {
      charEntries.forEach(({ cfg, filterObj }) => {
        if (filterObj && isSkinWithLevelMatchingAccount(filterObj, null, acc)) {
          stats[cfg.id].any += 1;
          const foundLvs = extractAccountCharacterLevels(acc, cfg.id);
          foundLvs.forEach((lv) => {
            if (stats[cfg.id].byLevel[lv] !== undefined) {
              stats[cfg.id].byLevel[lv] += 1;
            }
          });
        }
      });
    });

    return stats;
  }, [accounts, allSkinItems]);

  // Filtered Weapons list based on active category and search
  const displayedWeapons = useMemo(() => {
    let list = activeWeaponCategory === 'all'
      ? PUBG_BASE_WEAPONS
      : PUBG_BASE_WEAPONS.filter((w) => w.category === activeWeaponCategory);

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = PUBG_BASE_WEAPONS.filter((w) => {
        const nameMatch = (w.name || '').toLowerCase().includes(q);
        const thMatch = (w.thaiName || '').toLowerCase().includes(q);
        const catMatch = (w.categoryLabel || '').toLowerCase().includes(q);
        const kwMatch = (w.keywords || []).some((kw) => kw.toLowerCase().includes(q));
        return nameMatch || thMatch || catMatch || kwMatch;
      });
    }

    return list;
  }, [activeWeaponCategory, searchQuery]);

  // Filtered Skins list based on active category and search
  const displayedSkins = useMemo(() => {
    let list = activeCategoryId === 'all'
      ? allSkinItems
      : (filterCategoriesData.find((c) => c.id === activeCategoryId)?.items || []);

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = allSkinItems.filter((item) => {
        const nameMatch = (item.name || '').toLowerCase().includes(q);
        const thMatch = (item.thaiName || '').toLowerCase().includes(q);
        const cnMatch = (item.chineseName || '').toLowerCase().includes(q);
        const catMatch = (item.categoryName || '').toLowerCase().includes(q) || (item.categoryNameTh || '').toLowerCase().includes(q);
        const kwMatch = (item.keywords || []).some((kw) => kw.toLowerCase().includes(q));
        return nameMatch || thMatch || cnMatch || catMatch || kwMatch;
      });
    }

    return list;
  }, [activeCategoryId, searchQuery, allSkinItems]);

  // Toggle Weapon Selection
  const handleToggleWeapon = (weaponId) => {
    setSelectedWIds((prev) => {
      if (prev.includes(weaponId)) {
        return prev.filter((id) => id !== weaponId);
      }
      return [...prev, weaponId];
    });
  };

  // Toggle Skin Selection
  const handleToggleSkin = (itemId) => {
    setSelectedIds((prev) => {
      if (prev.includes(itemId)) {
        setLocalCharLevels((lvPrev) => {
          if (!lvPrev[itemId]) return lvPrev;
          const next = { ...lvPrev };
          delete next[itemId];
          return next;
        });
        return prev.filter((id) => id !== itemId);
      }
      return [...prev, itemId];
    });
  };

  // Select specific level for an upgradeable Contender character (e.g., Dorian Lv.5, Hanna Lv.4)
  const handleSelectCharacterLevel = (e, itemId, levelVal) => {
    e.stopPropagation();
    setSelectedIds((prev) => (prev.includes(itemId) ? prev : [...prev, itemId]));
    setLocalCharLevels((prev) => {
      const next = { ...prev };
      if (!levelVal || prev[itemId] === levelVal) {
        delete next[itemId];
      } else {
        next[itemId] = levelVal;
      }
      return next;
    });
  };

  // Clear all selections (weapons, skins, and character levels)
  const handleClearAll = () => {
    setSelectedWIds([]);
    setSelectedIds([]);
    setLocalCharLevels({});
  };

  // Confirm and Apply Filters
  const handleConfirm = () => {
    if (onApplyWeapons) {
      onApplyWeapons(selectedWIds, localMatchMode);
    }
    if (onSetWeaponMatchMode) {
      onSetWeaponMatchMode(localMatchMode);
    }
    if (onApplyCharacterLevels) {
      onApplyCharacterLevels(localCharLevels);
    }
    if (onApplyFilter) {
      onApplyFilter(selectedIds);
    }
    onClose && onClose();
  };

  // Selected item objects for skins
  const selectedSkins = useMemo(() => {
    const set = new Set(selectedIds);
    return allSkinItems.filter((it) => set.has(it.id));
  }, [selectedIds, allSkinItems]);

  // Selected weapon objects
  const selectedWeapons = useMemo(() => {
    const set = new Set(selectedWIds);
    return PUBG_BASE_WEAPONS.filter((w) => set.has(w.id));
  }, [selectedWIds]);

  // Calculate live matching accounts for the combined selection
  const matchingAccountsCount = useMemo(() => {
    if (selectedWIds.length === 0 && selectedIds.length === 0) {
      return accounts.length;
    }

    return accounts.filter((acc) => {
      // 1. Weapon check
      if (selectedWIds.length > 0) {
        const weaponMatches = selectedWeapons.map((w) => isWeaponMatchingAccount(w, acc));
        if (localMatchMode === 'or') {
          if (!weaponMatches.some(Boolean)) return false;
        } else {
          // 'and' mode: account must possess ALL selected weapons
          if (!weaponMatches.every(Boolean)) return false;
        }
      }

      // 2. Skin + Character Level check (if any specific skins/characters selected)
      if (selectedIds.length > 0) {
        const skinMatches = selectedSkins.every((skin) =>
          isSkinWithLevelMatchingAccount(skin, localCharLevels[skin.id], acc)
        );
        if (!skinMatches) return false;
      }

      return true;
    }).length;
  }, [selectedWIds, selectedWeapons, localMatchMode, selectedIds, selectedSkins, localCharLevels, accounts]);

  if (!isOpen) return null;

  const totalSelections = selectedWIds.length + selectedIds.length;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="bg-[#0e1422] border border-amber-500/40 rounded-3xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl relative overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* MODAL TOP HEADER */}
        <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-950/95 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-xl shrink-0 shadow-inner">
              🎯
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-black text-white truncate">
                  {lang === 'th' ? 'เลือกกรองไอดีตามรุ่นปืน & รูปภาพไอเทม' : 'Filter by Guns & Item Skins'}
                </h3>
                {selectedWIds.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500 text-black shadow">
                    🔫 {selectedWIds.length} {lang === 'th' ? 'รุ่นปืน' : 'guns'}
                  </span>
                )}
                {selectedIds.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-500 text-white shadow">
                    🎨 {selectedIds.length} {lang === 'th' ? 'สกิน' : 'skins'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5 hidden sm:block">
                {lang === 'th'
                  ? 'เลือกรุ่นปืนหลัก (AUG, ACE32, M24, Dragunov...), กรองจากประเภทปืน หรือเลือกตามสกินเฉพาะ เพื่อค้นหาไอดีที่ต้องการได้ทันที'
                  : 'Select weapon models, categories (AR, DMR, SR), or specific skins to filter matching accounts'}
              </p>
            </div>
          </div>

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors shrink-0 shadow cursor-pointer"
            title="ปิดหน้าต่าง"
          >
            ✕
          </button>
        </div>

        {/* DUAL MODE SELECTOR TABS ⭐ */}
        <div className="bg-[#101728] border-b border-slate-800 px-3 sm:px-5 py-2 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            {/* Mode 1: Base Weapons */}
            <button
              type="button"
              onClick={() => {
                setFilterMode('weapons');
                setSearchQuery('');
              }}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 border cursor-pointer ${
                filterMode === 'weapons'
                  ? 'bg-amber-500 text-black border-amber-400 shadow-md shadow-amber-500/20 scale-[1.02]'
                  : 'bg-slate-900/90 hover:bg-slate-800 text-slate-300 border-slate-700/80 hover:text-white'
              }`}
            >
              <span>🔫</span>
              <span>{lang === 'th' ? 'เลือกรุ่นปืน & ประเภทปืน (Base Weapons)' : 'Base Weapons & Categories'}</span>
              {selectedWIds.length > 0 && (
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                  filterMode === 'weapons' ? 'bg-black text-amber-400' : 'bg-amber-500 text-black'
                }`}>
                  {selectedWIds.length}
                </span>
              )}
            </button>

            {/* Mode 2: Specific Skins */}
            <button
              type="button"
              onClick={() => {
                setFilterMode('skins');
                setSearchQuery('');
              }}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 border cursor-pointer ${
                filterMode === 'skins'
                  ? 'bg-amber-500 text-black border-amber-400 shadow-md shadow-amber-500/20 scale-[1.02]'
                  : 'bg-slate-900/90 hover:bg-slate-800 text-slate-300 border-slate-700/80 hover:text-white'
              }`}
            >
              <span>🎨</span>
              <span>{lang === 'th' ? 'เลือกตามสกิน & ไอเทมเฉพาะ (239 รายการ)' : 'Specific Skins & Items (239)'}</span>
              {selectedIds.length > 0 && (
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                  filterMode === 'skins' ? 'bg-black text-amber-400' : 'bg-amber-500 text-black'
                }`}>
                  {selectedIds.length}
                </span>
              )}
            </button>
          </div>

          {/* Quick Clear Button if any selections */}
          {totalSelections > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="text-xs text-rose-400 hover:text-rose-300 underline font-semibold flex items-center gap-1 cursor-pointer"
            >
              <span>🗑️</span>
              <span>{lang === 'th' ? 'ล้างที่เลือกทั้งหมด' : 'Clear all'}</span>
            </button>
          )}
        </div>

        {/* SEARCH & CATEGORY TOOLBAR (DYNAMIC PER MODE) */}
        <div className="p-3 sm:p-4 border-b border-slate-800/90 bg-[#121929]/90 space-y-3">
          {/* Quick Search Input */}
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
              🔍
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                filterMode === 'weapons'
                  ? (lang === 'th' ? 'ค้นหารุ่นปืน (เช่น AUG, ACE32, M24, ดรากูนอฟ, M416, Kar98k, AWM, MK12)...' : 'Search weapon name (AUG, ACE32, M24, Dragunov, M416)...')
                  : (lang === 'th' ? 'ค้นหาชื่อสกิน, รถ, เสื้อผ้า (เช่น Glacier, BAPE, Bugatti, สโมกชมพู, เมดูซ่า)...' : 'Search skin name, weapon, car...')
              }
              className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-950/90 border border-slate-700/80 text-white placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 shadow-inner"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white w-5 h-5 rounded-full bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          {/* MODE 1: WEAPON CATEGORY PILLS & LOGIC TOGGLE */}
          {filterMode === 'weapons' && (
            <div className="space-y-2.5">
              {/* Category horizontal scrolling pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none text-xs">
                {WEAPON_CATEGORIES.map((cat) => {
                  const isActive = activeWeaponCategory === cat.id && !searchQuery;
                  const catCount = cat.id === 'all'
                    ? PUBG_BASE_WEAPONS.length
                    : PUBG_BASE_WEAPONS.filter((w) => w.category === cat.id).length;

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setActiveWeaponCategory(cat.id);
                        setSearchQuery('');
                      }}
                      className={`px-3.5 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all flex items-center gap-1.5 border shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-amber-500 text-black border-amber-400 shadow-md scale-[1.02]'
                          : 'bg-slate-900/90 text-slate-300 border-slate-700/80 hover:bg-slate-850 hover:text-white'
                      }`}
                    >
                      <span>{cat.icon}</span>
                      <span>{lang === 'th' ? cat.name_th : cat.name_en}</span>
                      <span className="text-[10px] opacity-70">({catCount})</span>
                    </button>
                  );
                })}
              </div>

              {/* Match Mode Selector (AND vs OR) when 2 or more weapons selected */}
              {selectedWIds.length >= 2 && (
                <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-950/80 border border-amber-500/30 text-xs flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-amber-400 font-bold">🎯 เงื่อนไขการเลือกหลายปืน:</span>
                    <span className="text-slate-400 hidden sm:inline">
                      {localMatchMode === 'and' ? '(ต้องมีครบทุกปืนในไอดีเดียว)' : '(มีปืนใดปืนหนึ่งก็ค้นหาเจอ)'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setLocalMatchMode('and')}
                      className={`px-3 py-1 rounded-md font-bold text-[11px] transition-all cursor-pointer ${
                        localMatchMode === 'and'
                          ? 'bg-amber-500 text-black shadow'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      ✓ มีครบทุกปืนที่เลือก (AND)
                    </button>
                    <button
                      type="button"
                      onClick={() => setLocalMatchMode('or')}
                      className={`px-3 py-1 rounded-md font-bold text-[11px] transition-all cursor-pointer ${
                        localMatchMode === 'or'
                          ? 'bg-amber-500 text-black shadow'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      ○ มีปืนใดปืนหนึ่ง (OR)
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* MODE 2: SKIN CATEGORY PILLS */}
          {filterMode === 'skins' && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none text-xs">
              {/* All Pill */}
              <button
                type="button"
                onClick={() => {
                  setActiveCategoryId('all');
                  setSearchQuery('');
                }}
                className={`px-3.5 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all flex items-center gap-1.5 border shrink-0 cursor-pointer ${
                  activeCategoryId === 'all' && !searchQuery
                    ? 'bg-amber-500 text-black border-amber-400 shadow-md scale-[1.02]'
                    : 'bg-slate-900/90 text-slate-300 border-slate-700/80 hover:bg-slate-850 hover:text-white'
                }`}
              >
                <span>🔥</span>
                <span>{lang === 'th' ? 'ทั้งหมด (All Skins)' : 'All Skins'}</span>
                <span className="text-[10px] opacity-75">({allSkinItems.length})</span>
              </button>

              {/* Skin Category Pills with Icons */}
              {filterCategoriesData.map((cat) => {
                const isActive = activeCategoryId === cat.id && !searchQuery;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setActiveCategoryId(cat.id);
                      setSearchQuery('');
                    }}
                    className={`px-3.5 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all flex items-center gap-1.5 border shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-amber-500 text-black border-amber-400 shadow-md scale-[1.02]'
                        : 'bg-slate-900/90 text-slate-300 border-slate-700/80 hover:bg-slate-850 hover:text-white'
                    }`}
                  >
                    {cat.localIcon ? (
                      <img
                        src={cat.localIcon}
                        alt={cat.name}
                        className="w-4 h-4 object-contain brightness-110"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <span>{cat.badge || '🎮'}</span>
                    )}
                    <span>{lang === 'th' ? cat.categoryNameTh : cat.name}</span>
                    <span className="text-[10px] opacity-70">({cat.items.length})</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* TILES GRID CONTAINER */}
        <div className="p-3 sm:p-5 overflow-y-auto flex-1 bg-[#0a0f1a] scrollbar-thin scrollbar-thumb-amber-500/50 scrollbar-track-slate-900">
          
          {/* ===================== VIEW 1: BASE WEAPONS GRID ===================== */}
          {filterMode === 'weapons' && (
            <div>
              {displayedWeapons.length === 0 ? (
                <div className="py-16 text-center text-slate-400 space-y-2">
                  <span className="text-4xl block">🔍</span>
                  <p className="text-sm font-semibold">
                    {lang === 'th' ? 'ไม่พบรุ่นปืนที่ตรงกับคำค้นหา' : 'No weapons match your search'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-xs text-amber-400 hover:underline cursor-pointer"
                  >
                    {lang === 'th' ? 'ล้างคำค้นหา' : 'Clear search'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                  {displayedWeapons.map((weapon) => {
                    const isSelected = selectedWIds.includes(weapon.id);
                    const matchCnt = weaponMatchCounts[weapon.id] || 0;

                    return (
                      <button
                        key={weapon.id}
                        type="button"
                        onClick={() => handleToggleWeapon(weapon.id)}
                        className={`group relative flex flex-col items-center justify-between p-3 rounded-2xl border text-center transition-all cursor-pointer overflow-hidden ${
                          isSelected
                            ? 'bg-amber-500/15 border-amber-400 text-white shadow-[0_0_16px_rgba(245,158,11,0.35)] ring-2 ring-amber-400/70 scale-[1.02]'
                            : 'bg-[#121929]/90 border-slate-800 hover:border-slate-600 hover:bg-slate-800/80 text-slate-300'
                        }`}
                      >
                        {/* Selected Golden Ambient Haze */}
                        {isSelected && (
                          <span className="absolute inset-0 bg-gradient-to-t from-amber-500/25 via-transparent to-transparent pointer-events-none" />
                        )}

                        {/* Top Status & Checkmark Badges */}
                        <div className="w-full flex items-center justify-between gap-1 z-10 mb-1">
                          {/* Match Count Badge */}
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/70 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                            <span>{matchCnt > 0 ? `${matchCnt.toLocaleString()} ไอดี` : 'แรร์'}</span>
                          </span>

                          <div className="flex items-center gap-1">
                            {/* Category Badge (AR, DMR, SR, etc.) */}
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 border border-slate-700 uppercase">
                              {weapon.categoryLabel}
                            </span>

                            {/* Selection Checkmark */}
                            <span
                              className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-black transition-all ${
                                isSelected
                                  ? 'bg-amber-400 text-black shadow-md scale-110'
                                  : 'border border-slate-700 bg-slate-900/60 text-transparent'
                              }`}
                            >
                              ✓
                            </span>
                          </div>
                        </div>

                        {/* Weapon Image */}
                        <div className="w-full h-24 sm:h-28 flex items-center justify-center my-1 relative overflow-hidden">
                          {weapon.localIcon ? (
                            <img
                              src={weapon.localIcon}
                              alt={weapon.name}
                              loading="lazy"
                              className="w-full h-full object-contain drop-shadow-md group-hover:scale-110 transition-transform duration-200"
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-xl bg-slate-800/80 flex items-center justify-center text-3xl">
                              🔫
                            </div>
                          )}
                        </div>

                        {/* Weapon Name & Thai Alias */}
                        <div className="w-full z-10 mt-1">
                          <div className="text-xs sm:text-sm font-black text-white group-hover:text-amber-300 transition-colors">
                            {weapon.name}
                          </div>
                          <div className="text-[10px] text-amber-400/90 line-clamp-1 font-medium mt-0.5">
                            {weapon.thaiName}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ===================== VIEW 2: SPECIFIC SKINS GRID ===================== */}
          {filterMode === 'skins' && (
            <div>
              {displayedSkins.length === 0 ? (
                <div className="py-16 text-center text-slate-400 space-y-2">
                  <span className="text-4xl block">🔍</span>
                  <p className="text-sm font-semibold">
                    {lang === 'th' ? 'ไม่พบไอเทมที่ตรงกับคำค้นหา' : 'No items match your search'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-xs text-amber-400 hover:underline cursor-pointer"
                  >
                    {lang === 'th' ? 'ล้างคำค้นหา' : 'Clear search'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                  {displayedSkins.map((item) => {
                    const isSelected = selectedIds.includes(item.id);
                    const imgSrc = item.localIcon || item.iconUrl;
                    const charCfg = getUpgradeableCharacterConfig(item.id);
                    const activeCharLv = localCharLevels[item.id] || null;
                    const charStats = charCfg ? characterMatchStats[item.id] : null;
                    const displayCount = charCfg
                      ? activeCharLv
                        ? charStats?.byLevel?.[activeCharLv] || 0
                        : charStats?.any || 0
                      : item.matchCount || 0;

                    return (
                      <div
                        key={item.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleToggleSkin(item.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleToggleSkin(item.id);
                          }
                        }}
                        className={`group relative flex flex-col items-center justify-between p-3 rounded-2xl border text-center transition-all cursor-pointer overflow-hidden ${
                          isSelected
                            ? 'bg-amber-500/15 border-amber-400 text-white shadow-[0_0_16px_rgba(245,158,11,0.3)] ring-2 ring-amber-400/60 scale-[1.02]'
                            : 'bg-[#121929]/90 border-slate-800 hover:border-slate-600 hover:bg-slate-800/80 text-slate-300'
                        }`}
                      >
                        {/* Selected Golden Ambient Haze */}
                        {isSelected && (
                          <span className="absolute inset-0 bg-gradient-to-t from-amber-500/20 via-transparent to-transparent pointer-events-none" />
                        )}

                        {/* Top Status & Checkmark Badges */}
                        <div className="w-full flex items-center justify-between gap-1 z-10 mb-1">
                          {/* Match Count Badge */}
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/60 text-amber-400 border border-amber-500/30">
                            {displayCount > 0 ? `${displayCount.toLocaleString()} ไอดี` : 'แรร์'}
                          </span>

                          {/* Selection Checkmark */}
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-black transition-all ${
                              isSelected
                                ? 'bg-amber-400 text-black shadow-md scale-110'
                                : 'border border-slate-700 bg-slate-900/60 text-transparent'
                            }`}
                          >
                            ✓
                          </span>
                        </div>

                        {/* Item Image */}
                        <div className="w-full h-24 sm:h-28 flex items-center justify-center my-1 relative overflow-hidden">
                          {imgSrc ? (
                            <img
                              src={imgSrc}
                              alt={item.name}
                              loading="lazy"
                              className="w-full h-full object-contain drop-shadow-md group-hover:scale-110 transition-transform duration-200"
                              onError={(e) => {
                                if (e.currentTarget.src !== ('https://noctismarket.online' + item.iconUrl)) {
                                  e.currentTarget.src = 'https://noctismarket.online' + item.iconUrl;
                                }
                              }}
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-xl bg-slate-800/80 flex items-center justify-center text-2xl">
                              🎮
                            </div>
                          )}
                        </div>

                        {/* Item Name */}
                        <div className="w-full z-10 mt-1">
                          <div className="text-xs font-bold text-white line-clamp-1 group-hover:text-amber-300 transition-colors flex items-center justify-center gap-1">
                            <span>{lang === 'th' && item.thaiName ? item.thaiName : item.name}</span>
                            {activeCharLv && (
                              <span className="px-1.5 py-0.2 rounded bg-purple-500/30 border border-purple-400/60 text-purple-200 text-[10px] font-black">
                                Lv.{activeCharLv}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 line-clamp-1 font-mono mt-0.5">
                            {item.name}
                          </div>
                        </div>

                        {/* Per-Character Level Filter Pills (Contender Upgradeable Characters) ⭐ */}
                        {charCfg && (
                          <div
                            className="w-full z-20 mt-2 pt-2 border-t border-slate-800/90 space-y-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="text-[9px] font-bold text-purple-300/90 uppercase tracking-wider">
                              {lang === 'th' ? 'เลือกเลเวลตัวละคร' : 'Character Level'}
                            </div>
                            <div className="flex flex-wrap items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={(e) => handleSelectCharacterLevel(e, item.id, null)}
                                className={`px-1.5 py-0.5 rounded text-[9px] font-bold border transition-all cursor-pointer ${
                                  isSelected && !activeCharLv
                                    ? 'bg-amber-400 text-black border-amber-300 shadow'
                                    : 'bg-slate-900/90 text-slate-300 border-slate-700 hover:border-slate-500'
                                }`}
                                title={lang === 'th' ? 'ทุกระดับ (ทั้งหมด)' : 'All levels'}
                              >
                                {lang === 'th' ? 'ทั้งหมด' : 'All'}
                              </button>
                              {charCfg.levels.map((lv) => {
                                const lvCnt = charStats?.byLevel?.[lv] || 0;
                                const isLvActive = activeCharLv === lv;
                                return (
                                  <button
                                    key={lv}
                                    type="button"
                                    onClick={(e) => handleSelectCharacterLevel(e, item.id, lv)}
                                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-black border transition-all cursor-pointer ${
                                      isLvActive
                                        ? 'bg-purple-500 text-white border-purple-300 shadow shadow-purple-500/40 scale-105'
                                        : lvCnt > 0
                                        ? 'bg-slate-900/90 text-slate-200 border-slate-700 hover:border-purple-400/70 hover:text-purple-200'
                                        : 'bg-slate-950/70 text-slate-500 border-slate-800/80 opacity-60 hover:opacity-100'
                                    }`}
                                    title={`${charCfg.name} Lv.${lv} (${lvCnt.toLocaleString()} ${lang === 'th' ? 'ไอดี' : 'accounts'})`}
                                  >
                                    Lv.{lv}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* BOTTOM ACTION BAR */}
        <div className="p-3 sm:p-4 border-t border-slate-800 bg-slate-950/95 flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Clear Button */}
          <button
            type="button"
            onClick={handleClearAll}
            disabled={totalSelections === 0}
            className={`w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 border ${
              totalSelections > 0
                ? 'bg-slate-900 hover:bg-slate-800 text-rose-400 border-rose-500/40 hover:border-rose-400 cursor-pointer shadow-sm'
                : 'bg-slate-900/50 text-slate-600 border-slate-800 cursor-not-allowed'
            }`}
          >
            <span>🗑️</span>
            <span>{lang === 'th' ? 'ล้างการเลือกทั้งหมด' : 'Clear All'}</span>
          </button>

          {/* Center Info Status */}
          <div className="text-center text-xs text-slate-300 space-y-0.5">
            {totalSelections > 0 ? (
              <div>
                <span>{lang === 'th' ? 'เลือกแล้ว:' : 'Selected:'} </span>
                {selectedWIds.length > 0 && (
                  <strong className="text-amber-400 font-bold mr-1.5">
                    {selectedWIds.length} {lang === 'th' ? 'รุ่นปืน' : 'guns'}
                    {selectedWIds.length >= 2 ? ` (${localMatchMode === 'and' ? 'มีครบทุกปืน' : 'มีปืนใดปืนหนึ่ง'})` : ''}
                  </strong>
                )}
                {selectedIds.length > 0 && (
                  <strong className="text-purple-400 font-bold mr-1.5">
                    {selectedIds.length} {lang === 'th' ? 'สกิน' : 'skins'}
                    {Object.keys(localCharLevels).length > 0 && (
                      <span className="ml-1 text-purple-300 font-mono text-[11px]">
                        ({selectedSkins
                          .filter((s) => localCharLevels[s.id])
                          .map((s) => `${s.name} Lv.${localCharLevels[s.id]}`)
                          .join(', ')})
                      </span>
                    )}
                  </strong>
                )}
                <span>(พบ <strong className="text-emerald-400 font-bold mx-0.5">{matchingAccountsCount.toLocaleString()}</strong> ไอดีที่ตรงเงื่อนไข)</span>
              </div>
            ) : (
              <span className="text-slate-500">
                {lang === 'th'
                  ? 'ยังไม่ได้เลือกรุ่นปืนหรือไอเทม (คลิกเพื่อเลือกปืน เช่น AUG, ACE32, M24, ดรากูนอฟ)'
                  : 'No weapons or items selected yet'}
              </span>
            )}
          </div>

          {/* Confirm Button */}
          <button
            type="button"
            onClick={handleConfirm}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-black text-xs sm:text-sm shadow-lg shadow-amber-500/20 hover:scale-[1.02] transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>✓</span>
            <span>
              {lang === 'th'
                ? `ยืนยันการกรอง (${totalSelections})`
                : `Apply Filter (${totalSelections})`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
