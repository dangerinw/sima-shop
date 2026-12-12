import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import HeroBanner from './components/HeroBanner';
import FilterToolbar from './components/FilterToolbar';
import AccountCard from './components/AccountCard';
import AccountModal from './components/AccountModal';
import ItemFilterModal from './components/ItemFilterModal';
import filterCategoriesData from './data/filterCategories.json';
import FeaturesSection from './components/FeaturesSection';
import CountryRulesSection from './components/CountryRulesSection';
import CountryRulesModal from './components/CountryRulesModal';
import CustomerReviewsSection from './components/CustomerReviewsSection';
import GcoinCodeServicesSection from './components/GcoinCodeServicesSection';
import CommunitySection from './components/CommunitySection';
import Footer from './components/Footer';
import Pagination from './components/Pagination';
import AdminDashboard from './components/admin/AdminDashboard';
import AdminLoginModal from './components/admin/AdminLoginModal';
import WarrantyForm from './components/WarrantyForm';
import ReviewImportModal from './components/ReviewImportModal';
import { mockAccounts } from './data/mockAccounts';
import { smurfAccounts } from './data/smurfAccounts';
import { mockOrders } from './data/mockOrders';
import { translations } from './data/translations';
import { getStoredSettings, saveStoredSettings } from './data/defaultSettings';
import { dbService } from './services/dbService';
import { getNumericPrice } from './utils/currency';
import { isSkinWithLevelMatchingAccount } from './utils/pubgSkinMatcher';
import { WEAPON_MAP, isWeaponMatchingAccount } from './data/pubgWeapons';
import { calculateTieredPrice } from './services/chinaSync/chinaAccountParser';

// Shared check for whether an account is genuinely Rank Ready (Plus unlocked / Tier >= 2+ verified)
function isAccountRankReady(account, fullText) {
  if (!account) return false;
  const rankStr = String(account.rank || '');
  const rankLower = rankStr.toLowerCase();
  const isNotRankReady =
    (rankStr && (
      rankStr.includes('ไม่ถึงเวล 80') ||
      rankStr.includes('ยังลงแรงค์ไม่ได้') ||
      rankStr.includes('ไอดีเริ่มต้น') ||
      rankStr.includes('ยังไม่ปลด Plus') ||
      rankStr.includes('เช็กสถานะ') ||
      rankStr.includes('ยังไม่ระบุ') ||
      rankStr.includes('เช็กเวล 80') ||
      rankStr.includes('Survival Tier 1') ||
      rankStr.includes('CDK') ||
      rankStr.includes('กล่อง')
    )) ||
    rankLower.includes('check rank') ||
    fullText.includes('带初始') ||
    fullText.includes('初始') ||
    fullText.includes('withinit') ||
    fullText.includes('chushi') ||
    fullText.includes('白号') ||
    fullText.includes('自抽') ||
    fullText.includes('不可排') ||
    fullText.includes('不能排') ||
    fullText.includes('未排位') ||
    fullText.includes('未满80') ||
    fullText.includes('免费版') ||
    /\bf2p\b/i.test(fullText);

  if (isNotRankReady) return false;

  const hasRankReadyTag = Array.isArray(account.tags) && account.tags.some(
    (t) => String(t).toLowerCase().replace(/[-_\s]/g, '') === 'rankready'
  );

  return (
    account.category === 'rank-ready' ||
    hasRankReadyTag ||
    rankLower.includes('rank ready') ||
    fullText.includes('rank ready') ||
    fullText.includes('พร้อมแรงค์') ||
    fullText.includes('diamond') ||
    fullText.includes('master')
  );
}

// Cross-shop deduplication key helper for Chinese accounts
function getCnDedupKey(acc) {
  if (!acc) return '';
  // Smurf and Crate accounts are unique distinct products and must NEVER be deduped by shared images
  if (acc.category === 'smurf' || acc.isSmurf) {
    return 'SMURF_' + (acc.bianhao || acc.id);
  }
  if (acc.coverImg && !acc.coverImg.includes('hot-deal-showcase')) {
    const mImg = acc.coverImg.match(/([0-9a-zA-Z_-]+\.(png|jpg|jpeg|webp))/i);
    if (mImg && !mImg[1].toLowerCase().startsWith('default')) return 'IMG_' + mImg[1].toLowerCase();
  }
  if (acc.id) return 'ID_' + acc.id;
  if (acc.rawBianhao) return 'RAW_' + acc.rawBianhao.trim();
  return acc.id;
}

function App() {
  const [currency, setCurrency] = useState(() => {
    try {
      const saved = localStorage.getItem('sima_currency');
      return saved || 'THB';
    } catch (_) {
      return 'THB';
    }
  });
  const [lang, setLang] = useState(() => {
    try {
      const saved = localStorage.getItem('sima_lang');
      return saved || 'th';
    } catch (_) {
      return 'th';
    }
  });

  const handleSetCurrency = (newCurr) => {
    setCurrency(newCurr);
    try {
      localStorage.setItem('sima_currency', newCurr);
    } catch (_) {}
  };

  const handleSetLang = (newLang) => {
    setLang(newLang);
    try {
      localStorage.setItem('sima_lang', newLang);
    } catch (_) {}
  };
  const [viewMode, setViewMode] = useState('store'); // 'store' | 'admin'
  const [activeCategory, setActiveCategory] = useState('all');
  const [packageSubFilter, setPackageSubFilter] = useState('all');
  const [activeRegion, setActiveRegion] = useState('all'); // 'all' | 'th' | 'cn' | 'vn'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [sortBy, setSortBy] = useState('newest');
  const [selectedAccount, setSelectedAccount] = useState(null);

  // Backward-compatibility wrappers for selectedTag
  const selectedTag = selectedTags[0] || '';
  const setSelectedTag = (val) => {
    if (Array.isArray(val)) {
      setSelectedTags(val);
    } else if (typeof val === 'function') {
      setSelectedTags(val);
    } else if (!val) {
      setSelectedTags([]);
    } else {
      setSelectedTags([val]);
    }
  };

  // Item Image Filter States ⭐ (Noctis-style filter + per-character level filter)
  const [selectedItemIds, setSelectedItemIds] = useState([]);
  const [selectedCharacterLevels, setSelectedCharacterLevels] = useState({});
  const [isItemFilterOpen, setIsItemFilterOpen] = useState(false);

  // Base Weapons Filter States ⭐ (AUG, ACE32, M24, Dragunov, etc.)
  const [selectedWeaponIds, setSelectedWeaponIds] = useState([]);
  const [weaponMatchMode, setWeaponMatchMode] = useState('and'); // 'and' | 'or'

  const handleToggleWeapon = useCallback((weaponId) => {
    setSelectedWeaponIds((prev) => {
      if (prev.includes(weaponId)) {
        return prev.filter((id) => id !== weaponId);
      }
      return [...prev, weaponId];
    });
    setCurrentPage(1);
  }, []);

  const handleClearWeapons = useCallback(() => {
    setSelectedWeaponIds([]);
    setCurrentPage(1);
  }, []);

  // Price Range Filter States ⭐ (Min - Max e.g. 10000 - 50000)
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });

  // Reset price range when switching currency to prevent currency mismatch
  useEffect(() => {
    setPriceRange({ min: '', max: '' });
  }, [currency]);

  // Country Trading Rules Modal States ⭐ (China, Thailand, Vietnam)
  const [isRulesModalOpen, setIsRulesModalOpen] = useState(false);
  const [rulesCountry, setRulesCountry] = useState('th');

  // Warranty Form State ⭐ (A4 Guarantee Certificate & Installment Contract)
  const [warrantyAccount, setWarrantyAccount] = useState(null);
  const [warrantyDocType, setWarrantyDocType] = useState('cash');

  const handleOpenWarranty = useCallback((acc = null, docType = 'cash') => {
    // If foreign account (China, Vietnam, etc.), strictly enforce cash purchase only (no installment)
    const isForeign = acc && ((acc.region && acc.region !== 'th') || (acc.country && acc.country !== 'th'));
    const safeDocType = isForeign ? 'cash' : docType;
    setWarrantyAccount(acc);
    setWarrantyDocType(safeDocType);
    setViewMode('warranty');
  }, []);

  const handleOpenRules = useCallback((country = 'th') => {
    setRulesCountry(country);
    setIsRulesModalOpen(true);
  }, []);

  // Hash route listener for direct deep-linking (#installment, #warranty, #rules-installment)
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash;
      if (hash === '#installment') {
        handleOpenWarranty(null, 'installment');
      } else if (hash === '#warranty') {
        handleOpenWarranty(null, 'cash');
      } else if (hash === '#rules-installment') {
        handleOpenRules('installment');
      }
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, [handleOpenWarranty, handleOpenRules]);

  const allFilterItemsMap = useMemo(() => {
    const map = new Map();
    filterCategoriesData.forEach((cat) => {
      cat.items.forEach((it) => {
        if (!map.has(it.id)) map.set(it.id, it);
      });
    });
    return map;
  }, []);

  const selectedFilterItems = useMemo(() => {
    return selectedItemIds.map((id) => allFilterItemsMap.get(id)).filter(Boolean);
  }, [selectedItemIds, allFilterItemsMap]);

  // Store Settings (PromptPay, VietQR, Cloud DB, Announcement)
  const [storeSettings, setStoreSettings] = useState(() => getStoredSettings());
  const [reviewImportItems, setReviewImportItems] = useState(null);

  const handleUpdateStoreSettings = (newSettings) => {
    setStoreSettings(newSettings);
    saveStoredSettings(newSettings);
    dbService.updateSettings(newSettings);
    if (newSettings.useCloudDb) {
      dbService.saveSettings(newSettings);
    }
  };

  const handleRefreshCloudReviews = useCallback(async () => {
    try {
      const cloudSettings = await dbService.getSettings();
      if (cloudSettings) {
        setStoreSettings((prev) => {
          const next = {
            ...prev,
            fbReviewsPostUrl: cloudSettings.fbReviewsPostUrl || prev.fbReviewsPostUrl,
            customReviews:
              Array.isArray(cloudSettings.customReviews) && cloudSettings.customReviews.length > 0
                ? cloudSettings.customReviews
                : prev.customReviews,
            reviewsCommentsCount:
              cloudSettings.reviewsCommentsCount ||
              (Array.isArray(cloudSettings.customReviews) ? cloudSettings.customReviews.length : prev.reviewsCommentsCount),
            reviewsReactionsCount: cloudSettings.reviewsReactionsCount ?? prev.reviewsReactionsCount
          };
          saveStoredSettings(next);
          return next;
        });
        if (Array.isArray(cloudSettings.customReviews) && cloudSettings.customReviews.length > 0) {
          try {
            localStorage.setItem('sima_custom_reviews', JSON.stringify(cloudSettings.customReviews));
          } catch (_) {}
        }
      }
    } catch (err) {
      console.warn('Cloud reviews refresh skipped:', err);
    }
  }, []);

  // Listen for Bookmarklet #importReviews=... hash payloads (No Facebook API required)
  useEffect(() => {
    const parseImportHash = () => {
      try {
        const hash = window.location.hash || '';
        const prefix = '#importReviews=';
        if (!hash.startsWith(prefix)) return;
        const encoded = hash.slice(prefix.length);
        const parsed = JSON.parse(decodeURIComponent(encoded));
        if (Array.isArray(parsed)) {
          setReviewImportItems(parsed);
          window.history.replaceState(null, '', window.location.pathname + window.location.search + '#reviews');
        }
      } catch (err) {
        console.warn('Invalid #importReviews hash payload:', err);
      }
    };
    parseImportHash();
    window.addEventListener('hashchange', parseImportHash);
    return () => window.removeEventListener('hashchange', parseImportHash);
  }, []);

  // Sync state with Cloud DB / Storage when enabled (Preserves China Stock permanently!)
  useEffect(() => {
    dbService.updateSettings(storeSettings);
    if (storeSettings.useCloudDb) {
      dbService.getAccounts().then((cloudAccounts) => {
        if (Array.isArray(cloudAccounts) && cloudAccounts.length > 0) {
          setAccounts((prev) => {
            // Preserve all China accounts from static stock, never overwrite with Cloud DB!
            const chinaAccounts = prev.filter((a) => a.region === 'cn');
            const map = new Map();
            // 1. Add cloud accounts (Thai / VN / Custom accounts)
            cloudAccounts.forEach((a) => {
              if (a.region !== 'cn') {
                map.set(a.id, a);
              }
            });
            // 2. Always keep all China accounts from china_stock.json
            chinaAccounts.forEach((a) => map.set(a.id, a));
            return Array.from(map.values());
          });
        }
      });
      dbService.getOrders().then((cloudOrders) => {
        if (Array.isArray(cloudOrders) && cloudOrders.length > 0) {
          setOrders(cloudOrders);
        }
      });
      dbService.getSoldChinaIds().then((cloudSoldIds) => {
        if (Array.isArray(cloudSoldIds) && cloudSoldIds.length > 0) {
          setSoldAccountIds((prev) => Array.from(new Set([...prev, ...cloudSoldIds])));
        }
      });
      handleRefreshCloudReviews();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeSettings.useCloudDb, storeSettings.supabaseUrl, storeSettings.supabaseAnonKey]);

  // Purge any legacy falsely marked sold IDs from local storage
  const [soldAccountIds, setSoldAccountIds] = useState(() => {
    try {
      localStorage.removeItem('sima_sold_ids');
      return [];
    } catch (_) {
      return [];
    }
  });
  const soldIdsSet = useMemo(() => new Set(soldAccountIds), [soldAccountIds]);

  // Live Real-Time Stock Refresh State & Controls
  const [isStockRefreshing, setIsStockRefreshing] = useState(false);
  const [lastStockUpdated, setLastStockUpdated] = useState(() => new Date());

  // Dynamic Tiered/Flat Price Markup Calculator for CN accounts honoring Admin settings
  const calculateCnPricing = useCallback((acc) => {
    if (!acc.rmbPrice) return acc;
    const priceInfo = calculateTieredPrice(acc.rmbPrice, {
      cnyRateThb: Number(storeSettings.chinaCnyRateThb || 5.2),
      cnyRateVnd: Number(storeSettings.chinaCnyRateVnd || 3700),
      markupMode: storeSettings.chinaMarkupMode || 'tiered',
      markupThreshold: Number(storeSettings.chinaMarkupThreshold || 100000),
      markupTier1Percent: Number(storeSettings.chinaMarkupTier1Percent ?? 10),
      markupTier2Percent: Number(storeSettings.chinaMarkupTier2Percent ?? 13),
      markupPercent: Number(storeSettings.chinaMarkupPercent ?? 10)
    });

    return {
      ...acc,
      priceTHB: priceInfo.priceTHB,
      priceVND: priceInfo.priceVND,
      originalPriceTHB: priceInfo.originalPriceTHB,
      originalPriceVND: priceInfo.originalPriceVND,
      markupAppliedPercent: priceInfo.activeMarkupPercent,
      profitTHB: priceInfo.profitTHB,
      isSold: Boolean(acc.isSold || soldAccountIds.includes(acc.id))
    };
  }, [
    storeSettings.chinaCnyRateThb,
    storeSettings.chinaCnyRateVnd,
    storeSettings.chinaMarkupMode,
    storeSettings.chinaMarkupThreshold,
    storeSettings.chinaMarkupTier1Percent,
    storeSettings.chinaMarkupTier2Percent,
    storeSettings.chinaMarkupPercent,
    soldAccountIds
  ]);

  // Ref to track if static stock has already been loaded + throttle background live arrivals
  const hasLoadedStaticStockRef = useRef(false);
  const lastLiveFetchRef = useRef(0);

  // Unified China Stock Sync & Auto-Refresh Function (Bandwidth-optimized: CDN-first + smart caching)
  const refreshChinaStock = useCallback(async (isSilent = true, loadStatic = false) => {
    if (!isSilent) setIsStockRefreshing(true);
    try {
      const isExplicitRefresh = !isSilent && loadStatic;
      lastLiveFetchRef.current = Date.now();

      // 1. Fetch static stock via GitHub Fastly CDN first (0 bytes host bandwidth!), fallback to /data/china_stock.json
      let staticPromise = Promise.resolve(null);
      if (loadStatic || !hasLoadedStaticStockRef.current) {
        const cacheBust = isExplicitRefresh ? `?v=${Date.now()}` : '';
        const fetchOpts = isExplicitRefresh ? { cache: 'reload' } : { cache: 'default' };
        const cdnUrl = `https://raw.githubusercontent.com/dangerinw/sima-shop/main/new-react-app/public/data/china_stock.json${cacheBust}`;
        const localUrl = `/data/china_stock.json${cacheBust}`;

        staticPromise = fetch(cdnUrl, fetchOpts)
          .then((res) => (res.ok ? res.json() : Promise.reject(new Error('CDN failed'))))
          .catch(() => fetch(localUrl, fetchOpts).then((r) => (r.ok ? r.json() : null)))
          .then((data) => {
            if (Array.isArray(data) && data.length > 0) {
              hasLoadedStaticStockRef.current = true;
              return data;
            }
            return null;
          })
          .catch(() => null);
      }

      // 2. Query live serverless proxy for new arrivals (Lightweight ~10-20KB only!)
      const liveParams = new URLSearchParams({
        pages: '2',
        cnyRateThb: String(storeSettings.chinaCnyRateThb || 5.2),
        mode: String(storeSettings.chinaMarkupMode || 'tiered'),
        threshold: String(storeSettings.chinaMarkupThreshold || 100000),
        tier1: String(storeSettings.chinaMarkupTier1Percent ?? 10),
        tier2: String(storeSettings.chinaMarkupTier2Percent ?? 13),
        markupPercent: String(storeSettings.chinaMarkupPercent ?? 10)
      });
      const livePromise = fetch(`/api/china-live-arrivals?${liveParams.toString()}`)
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null);

      const [staticStock, liveResult] = await Promise.all([staticPromise, livePromise]);

      const baseList = Array.isArray(staticStock) && staticStock.length > 0 ? staticStock : [];
      const liveItems = Array.isArray(liveResult?.items) ? liveResult.items : [];

      if (baseList.length > 0 || liveItems.length > 0) {
        setAccounts((prev) => {
          const map = new Map();
          const seenCnKeys = new Set();

          const addAccountDedup = (acc) => {
            if (!acc || !acc.id) return;
            if (acc.region === 'cn') {
              const dedupKey = getCnDedupKey(acc);
              if (dedupKey) {
                if (seenCnKeys.has(dedupKey)) return;
                seenCnKeys.add(dedupKey);
              }
            }
            map.set(acc.id, acc);
          };

          // 0. Guarantee all authoritative smurfAccounts (Xiafei 245 packages) are always cleanly added
          smurfAccounts.forEach((s) => {
            map.set(s.id, s);
          });

          // 1. Preserve local / Thai / VN custom accounts (excluding previous smurfs, which are authoritatively provided by smurfAccounts)
          prev.forEach((a) => {
            const isSmurf = a.category === 'smurf' || a.isSmurf || String(a.id).startsWith('CN-XF53') || String(a.id).startsWith('CN-SMURF');
            if (!isSmurf && (a.region !== 'cn' || a.isCustomLocal)) {
              addAccountDedup(a);
            }
          });

          // 2. Prepend live arrivals if available (exclude China accounts < 500 THB unless smurf)
          liveItems.forEach((acc) => {
            const priced = calculateCnPricing(acc);
            const isSmurf = priced.category === 'smurf' || priced.isSmurf || String(priced.id).startsWith('CN-XF53') || String(priced.id).startsWith('CN-SMURF');
            if (!isSmurf && (priced.region !== 'cn' || Number(priced.priceTHB) >= 500)) {
              addAccountDedup(priced);
            }
          });

          // 3. Add base stock accounts if static stock was just loaded (exclude China accounts < 500 THB unless smurf)
          if (baseList.length > 0) {
            baseList.forEach((acc) => {
              const priced = calculateCnPricing(acc);
              const isSmurf = priced.category === 'smurf' || priced.isSmurf || String(priced.id).startsWith('CN-XF53') || String(priced.id).startsWith('CN-SMURF');
              if (!isSmurf && (priced.region !== 'cn' || Number(priced.priceTHB) >= 500)) {
                addAccountDedup(priced);
              }
            });
          } else {
            // Keep existing China stock intact when only updating live arrivals
            prev.forEach((a) => {
              if (a.region === 'cn') {
                addAccountDedup(a);
              }
            });
          }

          return Array.from(map.values());
        });
        setLastStockUpdated(new Date());
      }
    } catch (err) {
      console.warn('Auto-refresh stock failed:', err);
    } finally {
      setIsStockRefreshing(false);
    }
  }, [calculateCnPricing, storeSettings.chinaCnyRateThb, storeSettings.chinaMarkupMode, storeSettings.chinaMarkupThreshold, storeSettings.chinaMarkupTier1Percent, storeSettings.chinaMarkupTier2Percent, storeSettings.chinaMarkupPercent]);

  // Auto-refresh lifecycle: Initial fetch (with static stock) + Interval (live arrivals every 10 mins)
  useEffect(() => {
    // 1. Initial Load: Load static stock once + live arrivals
    refreshChinaStock(true, true);

    // 2. Continuous Background Interval: Check ONLY lightweight live arrivals every 10 minutes
    const timer = setInterval(() => {
      refreshChinaStock(true, false);
    }, 600 * 1000);

    // 3. Auto-refresh on tab return ONLY if >= 5 minutes have elapsed since last check
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && (Date.now() - lastLiveFetchRef.current >= 300 * 1000)) {
        refreshChinaStock(true, false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [refreshChinaStock]);

  // Live China upstream search fallback so colliding/fresh listings (e.g. "Mao") appear immediately on search
  const liveSearchCacheRef = useRef(new Map());
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2 || activeRegion === 'th' || activeRegion === 'vn') return;

    const normalizedKey = q.toLowerCase();
    if (liveSearchCacheRef.current.has(normalizedKey)) return;

    const timer = setTimeout(async () => {
      try {
        const searchParams = new URLSearchParams({
          q,
          cnyRateThb: String(storeSettings.chinaCnyRateThb || 5.2),
          mode: String(storeSettings.chinaMarkupMode || 'tiered'),
          threshold: String(storeSettings.chinaMarkupThreshold || 100000),
          tier1: String(storeSettings.chinaMarkupTier1Percent ?? 10),
          tier2: String(storeSettings.chinaMarkupTier2Percent ?? 13),
          markupPercent: String(storeSettings.chinaMarkupPercent ?? 10)
        });
        const res = await fetch(`/api/china-search?${searchParams.toString()}`);
        if (!res.ok) return;
        const data = await res.json();
        const liveHits = Array.isArray(data?.items) ? data.items : [];
        liveSearchCacheRef.current.set(normalizedKey, true);
        if (liveHits.length === 0) return;

        setAccounts((prev) => {
          const map = new Map();
          const seenCnKeys = new Set();
          prev.forEach((a) => {
            if (!a || !a.id) return;
            map.set(a.id, a);
            if (a.region === 'cn') {
              const dk = getCnDedupKey(a);
              if (dk) seenCnKeys.add(dk);
            }
          });

          let added = 0;
          liveHits.forEach((acc) => {
            const priced = calculateCnPricing(acc);
            if (Number(priced.priceTHB) < 500) return;
            const dk = getCnDedupKey(priced);
            if (dk && seenCnKeys.has(dk)) return;
            if (map.has(priced.id)) {
              const existing = map.get(priced.id);
              if (existing && String(existing.rawId) === String(priced.rawId)) return;
              priced.id = priced.rawId ? `${priced.id}-${priced.rawId}` : `${priced.id}-${map.size}`;
            }
            if (dk) seenCnKeys.add(dk);
            map.set(priced.id, priced);
            added++;
          });

          return added > 0 ? Array.from(map.values()) : prev;
        });
      } catch (_) {}
    }, 450);

    return () => clearTimeout(timer);
  }, [
    searchQuery,
    activeRegion,
    calculateCnPricing,
    storeSettings.chinaCnyRateThb,
    storeSettings.chinaMarkupMode,
    storeSettings.chinaMarkupThreshold,
    storeSettings.chinaMarkupTier1Percent,
    storeSettings.chinaMarkupTier2Percent,
    storeSettings.chinaMarkupPercent
  ]);

  // Admin Authentication State
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(() => {
    return sessionStorage.getItem('sima_admin_auth') === 'true';
  });
  const [showAdminLoginModal, setShowAdminLoginModal] = useState(false);

  // State for inventory & orders with LocalStorage persistence for Real Data
  const [accounts, setAccounts] = useState(() => {
    try {
      const saved = localStorage.getItem('sima_accounts');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Auto-purge legacy mock items (PC-1006, PC-1005) if present from earlier testing
        if (Array.isArray(parsed)) {
          if (parsed.some((a) => a.id === 'PC-1006' || a.id === 'PC-1005')) {
            localStorage.setItem('sima_accounts', JSON.stringify(mockAccounts));
            return mockAccounts;
          }
          // Strip out any legacy cached smurf / package accounts so they never duplicate with smurfAccounts
          const nonSmurfParsed = parsed.filter((a) => !(a.isSmurf || a.category === 'smurf' || String(a.id).startsWith('CN-XF53') || String(a.id).startsWith('CN-SMURF')));
          const parsedIds = new Set(nonSmurfParsed.map((a) => a.id));
          const missingMocks = mockAccounts.filter((m) => !m.isSmurf && m.category !== 'smurf' && !parsedIds.has(m.id));
          const merged = [...smurfAccounts, ...nonSmurfParsed, ...missingMocks];

          return merged.map((acc) => {
            if (acc.id === 'PC-1001' && (!acc.coverImg || !acc.images || acc.images.length === 0)) {
              return {
                ...acc,
                coverImg: '/images/hot-deal-showcase.jpg',
                images: ['/images/hot-deal-showcase.jpg']
              };
            }
            return acc;
          });
        }
        return parsed;
      }
      const mockIds = new Set(mockAccounts.map((a) => a.id));
      const missingSmurfs = smurfAccounts.filter((s) => !mockIds.has(s.id));
      return [...missingSmurfs, ...mockAccounts];
    } catch (e) {
      return [...smurfAccounts, ...mockAccounts];
    }
  });

  const [orders, setOrders] = useState(() => {
    try {
      const saved = localStorage.getItem('sima_orders');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Auto-purge legacy demo orders (ORD-8821, ORD-8820, ORD-8818) from browser cache
        if (Array.isArray(parsed) && parsed.some((o) => o.orderId === 'ORD-8821' || o.orderId === 'ORD-8820' || o.orderId === 'ORD-8818')) {
          localStorage.setItem('sima_orders', JSON.stringify([]));
          return [];
        }
        return parsed;
      }
      return [];
    } catch (e) {
      return [];
    }
  });

  // Automatically persist changes to LocalStorage so data never vanishes on refresh
  // NOTE: Exclude China stock from localStorage to keep within 5MB browser quota and maintain 60 FPS
  useEffect(() => {
    try {
      const localOnly = accounts.filter((a) => a.region !== 'cn' || a.isCustomLocal || a.category === 'smurf' || a.isSmurf);
      localStorage.setItem('sima_accounts', JSON.stringify(localOnly));
    } catch (e) {
      console.warn('[LocalStorage] Quota exceeded, applying safe image fallback for local persistence:', e);
      try {
        const lightOnly = accounts
          .filter((a) => a.region !== 'cn' || a.isCustomLocal)
          .map((acc) => ({
            ...acc,
            images: (acc.images || []).slice(0, 1)
          }));
        localStorage.setItem('sima_accounts', JSON.stringify(lightOnly));
      } catch (_) {}
    }
  }, [accounts]);

  useEffect(() => {
    try {
      localStorage.setItem('sima_orders', JSON.stringify(orders));
    } catch (e) {}
  }, [orders]);

  const searchInputRef = useRef(null);
  const catalogSectionRef = useRef(null);

  // Storefront Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);

  // Reset pagination to page 1 whenever any filter, search query, or price range changes
  useEffect(() => {
    setCurrentPage(1);
  }, [activeCategory, packageSubFilter, activeRegion, selectedTags, searchQuery, sortBy, selectedItemIds, selectedWeaponIds, weaponMatchMode, priceRange.min, priceRange.max]);

  // Current translation dictionary
  const t = useMemo(() => {
    const base = translations[lang] || translations.th;
    if (storeSettings.announcementText) {
      return { ...base, announcement: storeSettings.announcementText };
    }
    return base;
  }, [lang, storeSettings.announcementText]);

  // Focus search input when navbar search button is clicked
  const handleSearchFocus = () => {
    if (searchInputRef.current) {
      searchInputRef.current.focus();
      searchInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  // Hot Deal Account for the Hero section spotlight
  const hotAccount = useMemo(() => {
    return (
      accounts.find((item) => item.isHot && !item.isSold && (item.coverImg || item.images?.length > 0)) ||
      accounts.find((item) => item.isHot && !item.isSold) ||
      accounts[0]
    );
  }, [accounts]);

  // Calculate real delivered count (completed orders + base count)
  const realDeliveredCount = useMemo(() => {
    const completedOrders = orders.filter((o) => o.status === 'completed' || !o.status).length;
    const base = Number(storeSettings.baseDeliveredCount || 1850);
    return base + completedOrders;
  }, [orders, storeSettings.baseDeliveredCount]);

  // Category item counts (optimized single pass over accounts)
  const categoryCounts = useMemo(() => {
    let all = 0;
    let progressive = 0;
    let rankReady = 0;
    let rareSkins = 0;
    let smurf = 0;
    for (let i = 0; i < accounts.length; i++) {
      const a = accounts[i];
      if (a.isSold || soldIdsSet.has(a.id)) continue;
      
      const fullText = [
        a.title,
        a.title_th,
        a.title_en,
        a.gunLevel,
        a.gunLevel_th,
        a.gunLevel_en,
        a.rank,
        a.rank_th,
        a.rank_en,
        a.details,
        a.details_th,
        (a.tags || []).join(' ')
      ].filter(Boolean).join(' ').toLowerCase();

      const isSmurf = a.category === 'smurf' || a.isSmurf || a.category === 'chicken';

      if (isSmurf) {
        smurf++;
      } else {
        all++;
        if (a.category === 'progressive' || fullText.includes('progressive') || fullText.includes('lv.') || fullText.includes('max') || fullText.includes('ปืนอัปเกรด')) progressive++;
        if (isAccountRankReady(a, fullText)) {
          rankReady++;
        }
        if (a.category === 'rare-skins' || fullText.includes('แรร์') || fullText.includes('bape') || fullText.includes('shroud') || fullText.includes('ทรงจีน') || fullText.includes('urus') || fullText.includes('aston') || fullText.includes('cayenne') || fullText.includes('lambo')) rareSkins++;
      }
    }
    return { all, progressive, rankReady, rareSkins, smurf };
  }, [accounts, soldIdsSet]);

  // Filtered & Sorted accounts for Storefront
  const filteredAccounts = useMemo(() => {
    const seenCnKeys = new Set();
    let result = accounts.filter((item) => {
      // Hide sold accounts in storefront
      if (item.isSold || soldIdsSet.has(item.id)) return false;

      // Identify whether this item is a Smurf or Crate / Workshop item
      const isSmurfItem = item.category === 'smurf' || item.isSmurf || item.category === 'chicken';

      // Hybrid View Filtering Logic:
      // When in 'smurf' category view -> Show only smurf/crate items (regardless of region or low price)
      if (activeCategory === 'smurf') {
        if (!isSmurfItem) return false;
        if (packageSubFilter && packageSubFilter !== 'all') {
          if (item.packageCategory !== packageSubFilter) return false;
        }
      } else {
        // Exclude Chinese accounts under 500 THB if they are not smurf items
        if (item.region === 'cn' && Number(item.priceTHB) < 500 && !isSmurfItem) return false;
        // In other specific categories or default 'all', keep smurf items out of the main list unless searched
        if (isSmurfItem && !searchQuery) return false;
      }

      // Eliminate cross-shop duplicate listings
      if (item.region === 'cn') {
        const k = getCnDedupKey(item);
        if (k) {
          if (seenCnKeys.has(k)) return false;
          seenCnKeys.add(k);
        }
      }

      // 1. Country / Region match (all | th | cn | vn)
      if (activeRegion !== 'all') {
        const itemReg = String(item.region || 'th').toLowerCase();
        if (itemReg !== activeRegion.toLowerCase()) return false;
      }

      // 2. Category match (supports direct category + tags + keyword heuristics for custom accounts)
      if (activeCategory !== 'all' && activeCategory !== 'smurf') {
        const matchesDirect = item.category === activeCategory;
        const tagList = Array.isArray(item.tags)
          ? item.tags.map((t) => String(t).toLowerCase().replace(/[-_\s]/g, ''))
          : typeof item.tags === 'string'
          ? item.tags.toLowerCase().replace(/[-_\s]/g, '').split(',')
          : [];
        const normActive = activeCategory.toLowerCase().replace(/[-_\s]/g, '');
        const matchesTag = tagList.includes(normActive);

        const fullText = [
          item.title,
          item.title_th,
          item.title_en,
          item.gunLevel,
          item.gunLevel_th,
          item.gunLevel_en,
          item.rank,
          item.rank_th,
          item.rank_en,
          item.details,
          item.details_th,
          item.details_en,
          item.subtitle,
          item.subtitle_th,
          item.subtitle_en,
          item.description
        ].filter(Boolean).join(' ').toLowerCase();

        const matchesKeywords = 
          (activeCategory === 'progressive' && (fullText.includes('progressive') || fullText.includes('lv.') || fullText.includes('max') || fullText.includes('ปืนอัปเกรด') || fullText.includes('เติบโต') || fullText.includes('ปืนโต') || fullText.includes('chroma'))) ||
          (activeCategory === 'rank-ready' && isAccountRankReady(item, fullText)) ||
          (activeCategory === 'rare-skins' && (fullText.includes('แรร์') || fullText.includes('bape') || fullText.includes('shroud') || fullText.includes('ชุดแรร์') || fullText.includes('ทรงจีน') || fullText.includes('มัมมี่') || fullText.includes('urus') || fullText.includes('aston') || fullText.includes('cayenne') || fullText.includes('lambo')));

        if (!matchesDirect && !matchesTag && !matchesKeywords) return false;
      }

      // 3. Quick Tag filter (Multi-Select Support)
      if (selectedTags && selectedTags.length > 0) {
        const tagList = Array.isArray(item.tags)
          ? item.tags.map((t) => String(t).toLowerCase().replace(/[-_\s]/g, ''))
          : typeof item.tags === 'string'
          ? item.tags.toLowerCase().replace(/[-_\s]/g, '').split(',')
          : [];

        const fullText = [
          item.title,
          item.title_th,
          item.title_en,
          item.gunLevel,
          item.gunLevel_th,
          item.gunLevel_en,
          item.rank,
          item.rank_th,
          item.rank_en,
          item.warranty,
          item.warranty_th,
          item.warranty_en,
          item.binding,
          item.binding_th,
          item.binding_en,
          item.details,
          item.details_th,
          item.details_en
        ].filter(Boolean).join(' ').toLowerCase();

        const matchesAllTags = selectedTags.every((tagId) => {
          const targetTag = String(tagId).toLowerCase().replace(/[-_\s]/g, '');
          if (targetTag === 'rankready') {
            return isAccountRankReady(item, fullText);
          }
          const matchesDirect = tagList.includes(targetTag);

          const matchesTagHeuristics =
            (targetTag === 'progressive' && (
              item.category === 'progressive' ||
              fullText.includes('progressive') ||
              fullText.includes('lv.') ||
              fullText.includes('max') ||
              fullText.includes('ปืนอัปเกรด') ||
              fullText.includes('เติบโต')
            )) ||
            (targetTag === 'originalmail' && (
              fullText.includes('มือ 1') ||
              fullText.includes('มือ1') ||
              fullText.includes('ประกัน') ||
              fullText.includes('1st hand') ||
              fullText.includes('warranty')
            )) ||
            (targetTag === 'bape' && (
              item.category === 'rare-skins' ||
              tagList.includes('rareskins') ||
              fullText.includes('bape') ||
              fullText.includes('shroud') ||
              fullText.includes('ทรงจีน') ||
              fullText.includes('มัมมี่')
            )) ||
            (targetTag === 'budget' && (
              (item.priceTHB && item.priceTHB <= 800) ||
              item.category === 'budget'
            ));

          return matchesDirect || matchesTagHeuristics;
        });

        if (!matchesAllTags) return false;
      }

      // 4. Comprehensive Corpus for Item Image Filter & Multi-Keyword Search
      const fullCorpus = [
        item.id,
        item.bianhao,
        item.rawBianhao,
        item.rawId,
        item.title,
        item.rawTitle,
        item.title_th,
        item.title_en,
        item.gunLevel,
        item.gunLevel_th,
        item.gunLevel_en,
        item.subtitle,
        item.subtitle_th,
        item.subtitle_en,
        item.details,
        item.details_th,
        item.details_en,
        item.description,
        item.rank,
        item.binding,
        item.binding_th,
        item.binding_en,
        item.warranty,
        item.warranty_th,
        item.warranty_en,
        (item.tags || []).join(' '),
        (item.skinItemIds || []).join(' '),
        Array.isArray(item.skinItems) ? item.skinItems.map((it) => `${it.id} ${it.name} ${it.thaiName || ''}`).join(' ') : ''
      ].filter(Boolean).join(' ').toLowerCase();

      // 4.5. Base Weapon Model Filter ⭐ (Select multiple weapons: AUG, ACE32, M24, Dragunov, etc.)
      if (selectedWeaponIds && selectedWeaponIds.length > 0) {
        const weaponMatches = selectedWeaponIds.map((wid) => {
          const wObj = WEAPON_MAP.get(wid);
          return wObj ? isWeaponMatchingAccount(wObj, item) : false;
        });

        if (weaponMatchMode === 'or') {
          if (!weaponMatches.some(Boolean)) return false;
        } else {
          // Default 'and' mode: account must possess ALL selected weapons
          if (!weaponMatches.every(Boolean)) return false;
        }
      }

      // 5. Item image / skin + character level filter ⭐ (Noctis-style filter with Smart Fuzzy Alias Matcher)
      if (selectedFilterItems.length > 0) {
        const matchEveryItem = selectedFilterItems.every((selItem) => {
          return isSkinWithLevelMatchingAccount(selItem, selectedCharacterLevels[selItem.id], item);
        });
        if (!matchEveryItem) return false;
      }

      // 5.5. Price Range Filter ⭐ (Min - Max e.g. 10000 - 50000)
      const cnyRate = Number(storeSettings?.chinaCnyRateThb || 5.2);
      const activePrice = getNumericPrice({ vnd: item.priceVND, thb: item.priceTHB, currency, cnyRateThb: cnyRate });
      if (priceRange.min !== '' && priceRange.min !== null && !isNaN(Number(priceRange.min))) {
        if (activePrice < Number(priceRange.min)) return false;
      }
      if (priceRange.max !== '' && priceRange.max !== null && !isNaN(Number(priceRange.max))) {
        if (activePrice > Number(priceRange.max)) return false;
      }

      // 6. Multi-term Search match (supports multiple guns/skins: "AUG M416", "AUG, Beryl", "หมูชมพู กระทิงทอง", "AWM Kar98")
      if (searchQuery.trim()) {
        const terms = searchQuery.toLowerCase().split(/[\s,+/|]+/).map((t) => t.replace(/^#/, '').trim()).filter(Boolean);
        if (terms.length > 0) {
          const allMatched = terms.every((term) => {
            if (fullCorpus.includes(term)) return true;
            // Support pasted China listing badges with trailing Chinese status text (e.g. "AJ-9058异地令牌上")
            const mixedCodeMatch = term.match(/^([a-z0-9_-]{4,})[\u4e00-\u9fa5]+$/i);
            if (mixedCodeMatch && fullCorpus.includes(mixedCodeMatch[1])) return true;
            // Smart Gun & Skin Aliases
            if ((term === 'm4' || term === 'm416') && (fullCorpus.includes('m416') || fullCorpus.includes('หมูชมพู') || fullCorpus.includes('กลาเซีย') || fullCorpus.includes('ฟักทอง') || fullCorpus.includes('glacier'))) return true;
            if (term === 'aug' && (fullCorpus.includes('aug') || fullCorpus.includes('มิโนทอร์') || fullCorpus.includes('นีออน') || fullCorpus.includes('กระทิงทอง') || fullCorpus.includes('ระเบิดศึก') || fullCorpus.includes('minotaur'))) return true;
            if ((term === 'ace' || term === 'ace32' || term === 'เอซีอี' || term === 'เอซ32') && (fullCorpus.includes('ace') || fullCorpus.includes('demon') || fullCorpus.includes('สัมผัสอสูร'))) return true;
            if ((term === 'm24' || term === 'เอ็ม24') && (fullCorpus.includes('m24') || fullCorpus.includes('หงอคง') || fullCorpus.includes('doll cannon') || fullCorpus.includes('wukong') || fullCorpus.includes('สายรุ้ง'))) return true;
            if ((term === 'dragunov' || term === 'ดรากูนอฟ' || term === 'ดากูนอฟ' || term === 'ดรากู' || term === 'ดากู' || term === 'svd') && (fullCorpus.includes('dragunov') || fullCorpus.includes('ดรากู') || fullCorpus.includes('ดากู') || fullCorpus.includes('德拉古诺夫') || fullCorpus.includes('svd') || fullCorpus.includes('rest in pink'))) return true;
            if ((term === 'beryl' || term === '762' || term === 'm762') && (fullCorpus.includes('beryl') || fullCorpus.includes('m762') || fullCorpus.includes('กิเลนไฟ') || fullCorpus.includes('762') || fullCorpus.includes('เมดูซ่า') || fullCorpus.includes('gear head'))) return true;
            if ((term === 'mk12' || term === 'mk') && (fullCorpus.includes('mk12') || fullCorpus.includes('เงามืด') || fullCorpus.includes('shadow lord') || fullCorpus.includes('โฮคัส'))) return true;
            if (term === 'awm' && (fullCorpus.includes('awm') || fullCorpus.includes('เมดูซ่า') || fullCorpus.includes('ฟันเฟือง') || fullCorpus.includes('gear head'))) return true;
            if ((term === '98k' || term === 'kar98' || term === 'kar98k') && (fullCorpus.includes('kar98') || fullCorpus.includes('98k') || fullCorpus.includes('จักรวาล'))) return true;
            if ((term === 'mini' || term === 'mini14') && (fullCorpus.includes('mini') || fullCorpus.includes('yule') || fullCorpus.includes('คริสต์มาส'))) return true;
            if (term === 'slr' && (fullCorpus.includes('slr') || fullCorpus.includes('buzzkill') || fullCorpus.includes('dollhouse'))) return true;
            if (term === 'akm' && (fullCorpus.includes('akm') || fullCorpus.includes('ak') || fullCorpus.includes('เอเค'))) return true;
            if (term === 'groza' && (fullCorpus.includes('groza') || fullCorpus.includes('โกซ่า') || fullCorpus.includes('absolute'))) return true;
            if ((term === 'mp5' || term === 'mp5k') && (fullCorpus.includes('mp5') || fullCorpus.includes('zero-g'))) return true;
            if (term === 'm249' && (fullCorpus.includes('m249') || fullCorpus.includes('ปืนร้อย') || fullCorpus.includes('cerberus'))) return true;
            if ((term === 'กระทะ' || term === 'pan') && (fullCorpus.includes('pan') || fullCorpus.includes('กระทะ'))) return true;
            if (term === 'ar' && (fullCorpus.includes('aug') || fullCorpus.includes('m416') || fullCorpus.includes('beryl') || fullCorpus.includes('762') || fullCorpus.includes('ace') || fullCorpus.includes('akm') || fullCorpus.includes('groza') || fullCorpus.includes('scar'))) return true;
            if (term === 'dmr' && (fullCorpus.includes('dragunov') || fullCorpus.includes('ดรากู') || fullCorpus.includes('ดากู') || fullCorpus.includes('mk12') || fullCorpus.includes('mini') || fullCorpus.includes('slr') || fullCorpus.includes('sks'))) return true;
            if ((term === 'sr' || term === 'sniper') && (fullCorpus.includes('m24') || fullCorpus.includes('kar98') || fullCorpus.includes('98k') || fullCorpus.includes('awm') || fullCorpus.includes('สไน'))) return true;
            if (term === 'หมู' && (fullCorpus.includes('หมูชมพู') || fullCorpus.includes('หมูทองคำ') || fullCorpus.includes('pigsy'))) return true;
            if (term === 'กระทิง' && (fullCorpus.includes('กระทิงทอง') || fullCorpus.includes('มิโนทอร์') || fullCorpus.includes('minotaur'))) return true;
            if (term === 'มัมมี่' && (fullCorpus.includes('มัมมี่ดำ') || fullCorpus.includes('มัมมี่ขาว') || fullCorpus.includes('ผ้าพันแผล') || fullCorpus.includes('mummy'))) return true;
            if ((term === 'รถ' || term === 'car') && (fullCorpus.includes('urus') || fullCorpus.includes('cayenne') || fullCorpus.includes('aston') || fullCorpus.includes('lambo') || fullCorpus.includes('lamborghini') || fullCorpus.includes('porsche') || fullCorpus.includes('รถ'))) return true;
            if (term === 'ไทย' && (fullCorpus.includes('ไทย') || item.region === 'th')) return true;
            if (term === 'จีน' && (fullCorpus.includes('จีน') || item.region === 'cn')) return true;
            if (term === 'เวียดนาม' && (fullCorpus.includes('เวียดนาม') || item.region === 'vn')) return true;
            return false;
          });

          if (!allMatched) return false;
        }
      }

      return true;
    });

    // Sorting (fast comparison)
    const cnyRate = Number(storeSettings?.chinaCnyRateThb || 5.2);
    return result.sort((a, b) => {
      if (sortBy === 'price-asc') {
        return getNumericPrice({ vnd: a.priceVND, thb: a.priceTHB, currency, cnyRateThb: cnyRate })
          - getNumericPrice({ vnd: b.priceVND, thb: b.priceTHB, currency, cnyRateThb: cnyRate });
      }
      if (sortBy === 'price-desc') {
        return getNumericPrice({ vnd: b.priceVND, thb: b.priceTHB, currency, cnyRateThb: cnyRate })
          - getNumericPrice({ vnd: a.priceVND, thb: a.priceTHB, currency, cnyRateThb: cnyRate });
      }
      return a.id === b.id ? 0 : (b.id > a.id ? 1 : -1);
    });
  }, [accounts, soldIdsSet, activeCategory, packageSubFilter, activeRegion, selectedTags, searchQuery, sortBy, currency, selectedFilterItems, selectedCharacterLevels, selectedWeaponIds, weaponMatchMode, priceRange, storeSettings?.chinaCnyRateThb]);

  // Storefront Pagination Calculations
  const totalPages = Math.max(1, Math.ceil(filteredAccounts.length / pageSize));

  // Ensure current page doesn't exceed total pages
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const paginatedAccounts = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredAccounts.slice(startIndex, startIndex + pageSize);
  }, [filteredAccounts, currentPage, pageSize]);

  const handlePageChange = (newPage) => {
    const target = Math.max(1, Math.min(newPage, totalPages));
    setCurrentPage(target);
    if (catalogSectionRef.current) {
      catalogSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handlePageSizeChange = (newSize) => {
    setPageSize(newSize);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setActiveCategory('all');
    setActiveRegion('all');
    setSelectedTags([]);
    setSearchQuery('');
    setSortBy('newest');
    setSelectedItemIds([]);
    setSelectedCharacterLevels({});
  };

  // Inventory Management Handlers
  const handleAddAccount = (newAccount) => {
    setAccounts([newAccount, ...accounts]);
    dbService.saveAccount(newAccount);
  };

  const handleAddBatchAccounts = async (newAccountsList) => {
    if (!Array.isArray(newAccountsList) || newAccountsList.length === 0) return;
    setAccounts((prev) => [...newAccountsList, ...prev]);
    for (const acc of newAccountsList) {
      await dbService.saveAccount(acc);
    }
  };

  const handleUpdateAccount = (updatedAccount) => {
    setAccounts(
      accounts.map((acc) => (acc.id === updatedAccount.id ? updatedAccount : acc))
    );
    dbService.saveAccount(updatedAccount);
  };

  const handleDeleteAccount = (accountId) => {
    setAccounts(accounts.filter((acc) => acc.id !== accountId));
    dbService.deleteAccount(accountId);
  };

  const handleToggleSold = (accountId) => {
    let targetAcc = null;
    let nextSoldStatus = false;
    setAccounts(
      accounts.map((acc) => {
        if (acc.id === accountId) {
          nextSoldStatus = !acc.isSold;
          targetAcc = { ...acc, isSold: nextSoldStatus };
          return targetAcc;
        }
        return acc;
      })
    );
    setSoldAccountIds((prev) => {
      if (nextSoldStatus) {
        return prev.includes(accountId) ? prev : [...prev, accountId];
      } else {
        return prev.filter((id) => id !== accountId);
      }
    });
    if (targetAcc) {
      dbService.saveAccount(targetAcc);
    }
  };

  const handleMarkSold = useCallback((accountId) => {
    let targetAcc = null;
    setAccounts((prev) =>
      prev.map((acc) => {
        if (acc.id === accountId) {
          targetAcc = { ...acc, isSold: true };
          return targetAcc;
        }
        return acc;
      })
    );
    setSoldAccountIds((prev) => (prev.includes(accountId) ? prev : [...prev, accountId]));
    if (String(accountId).startsWith('CN-') || (targetAcc && targetAcc.region === 'cn')) {
      dbService.markChinaAccountSold(accountId);
    } else if (targetAcc) {
      dbService.saveAccount(targetAcc);
    }
  }, []);

  const handleUpdateOrderStatus = (orderId, newStatus) => {
    setOrders(
      orders.map((ord) => (ord.orderId === orderId ? { ...ord, status: newStatus } : ord))
    );
    dbService.updateOrderStatus(orderId, newStatus);
  };

  const handleClearAllAccounts = () => {
    setAccounts([]);
  };

  const handleResetDefaultAccounts = () => {
    setAccounts(mockAccounts);
  };

  const handleBuySuccess = (accountId, newOrder) => {
    // 1. Add order to order history
    setOrders([newOrder, ...orders]);
    dbService.saveOrder(newOrder);

    // 2. Mark account as sold in inventory
    let soldAcc = null;
    setAccounts(
      accounts.map((acc) => {
        if (acc.id === accountId) {
          soldAcc = { ...acc, isSold: true };
          return soldAcc;
        }
        return acc;
      })
    );
    setSoldAccountIds((prev) => (prev.includes(accountId) ? prev : [...prev, accountId]));
    if (soldAcc) {
      dbService.saveAccount(soldAcc);
    }
  };

  const handleClearOrders = () => {
    setOrders([]);
  };

  const handleResetOrders = () => {
    setOrders(mockOrders);
  };

  // Restore Backup handler
  const handleRestoreBackup = (backupData) => {
    if (backupData.accounts && Array.isArray(backupData.accounts)) {
      setAccounts((prev) => {
        const chinaAccounts = prev.filter((a) => a.region === 'cn');
        const map = new Map();
        // 1. Add custom / Thai / VN / backup accounts
        backupData.accounts.forEach((a) => map.set(a.id, a));
        // 2. Preserve all existing China accounts if not in backup
        chinaAccounts.forEach((a) => {
          if (!map.has(a.id)) {
            map.set(a.id, a);
          }
        });
        return Array.from(map.values());
      });
    }
    if (backupData.orders && Array.isArray(backupData.orders)) {
      setOrders(backupData.orders);
    }
    if (backupData.settings) {
      handleUpdateStoreSettings(backupData.settings);
    }
  };

  // Admin Authentication Actions
  const handleOpenAdmin = () => {
    if (isAdminLoggedIn) {
      setViewMode('admin');
    } else {
      setShowAdminLoginModal(true);
    }
  };

  const handleAdminLoginSuccess = () => {
    setIsAdminLoggedIn(true);
    sessionStorage.setItem('sima_admin_auth', 'true');
    setShowAdminLoginModal(false);
    setViewMode('admin');
  };

  const handleAdminLogout = () => {
    setIsAdminLoggedIn(false);
    sessionStorage.removeItem('sima_admin_auth');
    setViewMode('store');
  };

  const handleSaveMergedReviews = async (mergedReviews) => {
    const updatedSettings = {
      ...storeSettings,
      customReviews: mergedReviews,
      reviewsCommentsCount: mergedReviews.length
    };
    handleUpdateStoreSettings(updatedSettings);
    try {
      localStorage.setItem('sima_custom_reviews', JSON.stringify(mergedReviews));
    } catch (_) {}
  };

  const reviewImportModalEl = (
    <ReviewImportModal
      isOpen={Array.isArray(reviewImportItems)}
      initialItems={reviewImportItems || []}
      existingReviews={storeSettings?.customReviews || []}
      isAdminLoggedIn={isAdminLoggedIn}
      onAdminUnlock={() => {
        setIsAdminLoggedIn(true);
        sessionStorage.setItem('sima_admin_auth', 'true');
      }}
      onSaveMergedReviews={handleSaveMergedReviews}
      onClose={() => setReviewImportItems(null)}
    />
  );

  // IF ADMIN VIEW MODE (Double-check auth)
  if (viewMode === 'admin') {
    if (!isAdminLoggedIn) {
      setViewMode('store');
      setShowAdminLoginModal(true);
      return null;
    }

    return (
      <>
        <AdminDashboard
          accounts={accounts}
          onAddAccount={handleAddAccount}
          onAddBatchAccounts={handleAddBatchAccounts}
          onUpdateAccount={handleUpdateAccount}
          onDeleteAccount={handleDeleteAccount}
          onToggleSold={handleToggleSold}
          onClearAllAccounts={handleClearAllAccounts}
          onResetDefaultAccounts={handleResetDefaultAccounts}
          orders={orders}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onClearOrders={handleClearOrders}
          onResetOrders={handleResetOrders}
          currency={currency}
          lang={lang}
          onSwitchToStore={() => setViewMode('store')}
          onLogout={handleAdminLogout}
          onOpenWarranty={handleOpenWarranty}
          storeSettings={storeSettings}
          onUpdateStoreSettings={handleUpdateStoreSettings}
          onRestoreBackup={handleRestoreBackup}
          onOpenReviewImporter={(items) => setReviewImportItems(items)}
        />
        {reviewImportModalEl}
      </>
    );
  }

  // IF WARRANTY VIEW MODE (A4 Document Generator)
  if (viewMode === 'warranty') {
    return (
      <WarrantyForm
        initialAccount={warrantyAccount}
        initialDocType={warrantyDocType}
        storeSettings={storeSettings}
        onBack={() => {
          setWarrantyAccount(null);
          setViewMode(isAdminLoggedIn ? 'admin' : 'store');
        }}
      />
    );
  }

  // STOREFRONT VIEW MODE
  return (
    <div className="min-h-screen flex flex-col bg-[#0b0f17] text-slate-100 font-sans pb-16 sm:pb-0 overflow-x-clip">
      {/* Navbar with Contact Admin buttons, Language/Currency Switchers, and Admin Login */}
      <Navbar 
        currency={currency} 
        setCurrency={handleSetCurrency}
        lang={lang}
        setLang={handleSetLang}
        t={t}
        onSearchFocus={handleSearchFocus}
        onOpenAdmin={handleOpenAdmin}
        onOpenRules={handleOpenRules}
        onOpenWarranty={handleOpenWarranty}
        storeSettings={storeSettings}
      />

      {/* Hero Presentation & Daily Highlight */}
      <HeroBanner 
        currency={currency}
        lang={lang}
        t={t}
        onOpenAccount={(acc) => setSelectedAccount(acc)} 
        hotAccount={hotAccount} 
        deliveredCount={realDeliveredCount}
        storeSettings={storeSettings}
        onOpenRules={handleOpenRules}
      />

      {/* Interactive Filter Toolbar with Region & Category Filter */}
      <FilterToolbar
        activeCategory={activeCategory}
        setActiveCategory={setActiveCategory}
        packageSubFilter={packageSubFilter}
        setPackageSubFilter={setPackageSubFilter}
        activeRegion={activeRegion}
        setActiveRegion={setActiveRegion}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedTags={selectedTags}
        setSelectedTags={setSelectedTags}
        selectedTag={selectedTag}
        setSelectedTag={setSelectedTag}
        sortBy={sortBy}
        setSortBy={setSortBy}
        searchInputRef={searchInputRef}
        counts={categoryCounts}
        t={t}
        lang={lang}
        onRefreshStock={() => refreshChinaStock(false, true)}
        isStockRefreshing={isStockRefreshing}
        lastStockUpdated={lastStockUpdated}
        totalAccountsCount={accounts.filter((a) => !a.isSold && !soldIdsSet.has(a.id) && (activeRegion === 'all' || a.region === activeRegion)).length}
        onOpenItemFilter={() => setIsItemFilterOpen(true)}
        selectedItemIds={selectedItemIds}
        selectedCharacterLevels={selectedCharacterLevels}
        onRemoveSelectedItem={(id) => {
          setSelectedItemIds((prev) => prev.filter((i) => i !== id));
          setSelectedCharacterLevels((prev) => {
            if (!prev[id]) return prev;
            const next = { ...prev };
            delete next[id];
            return next;
          });
        }}
        onClearItemFilter={() => {
          setSelectedItemIds([]);
          setSelectedCharacterLevels({});
        }}
        selectedWeaponIds={selectedWeaponIds}
        onToggleWeapon={handleToggleWeapon}
        onClearWeapons={handleClearWeapons}
        weaponMatchMode={weaponMatchMode}
        onSetWeaponMatchMode={setWeaponMatchMode}
        currency={currency}
        priceRange={priceRange}
        setPriceRange={setPriceRange}
      />

      {/* Main Account Catalog */}
      <main ref={catalogSectionRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 w-full">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <span>{t.catalogTitle}</span>
              <span className="text-xs bg-slate-800 text-amber-400 px-2.5 py-0.5 rounded-full border border-slate-700 font-mono">
                {filteredAccounts.length.toLocaleString()} {t.accountsCount}
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {t.catalogSubtitle}
            </p>
          </div>
        </div>

        {/* Cards Grid */}
        {filteredAccounts.length > 0 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {paginatedAccounts.map((account) => (
                <AccountCard
                  key={account.id}
                  account={account}
                  currency={currency}
                  lang={lang}
                  t={t}
                  cnyRateThb={storeSettings?.chinaCnyRateThb || 5.2}
                  onSelect={(acc) => setSelectedAccount(acc)}
                />
              ))}
            </div>

            {/* Pagination Controls */}
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredAccounts.length}
              pageSize={pageSize}
              pageSizeOptions={[24, 48, 96]}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
              lang={lang}
              t={t}
            />
          </>
        ) : (
          /* Empty Search State */
          <div className="py-16 text-center bg-slate-900/30 rounded-3xl border border-slate-800/80">
            <div className="w-16 h-16 rounded-2xl bg-slate-800/60 border border-slate-700 flex items-center justify-center mx-auto mb-4 text-slate-400 text-2xl">
              🔍
            </div>
            <h3 className="text-lg font-bold text-white mb-1">{t.emptyTitle}</h3>
            <p className="text-xs text-slate-400 mb-5 max-w-sm mx-auto">
              {t.emptySubtitle}
            </p>
            <button 
              onClick={handleResetFilters}
              className="px-5 py-2.5 rounded-xl bg-slate-800 text-amber-400 hover:bg-slate-700 text-xs font-bold border border-slate-700 transition-colors shadow-md"
            >
              {t.emptyResetBtn}
            </button>
          </div>
        )}
      </main>

      {/* Country Rules & Regulations Section (China, Thailand, Vietnam in TH & EN) */}
      <CountryRulesSection lang={lang} t={t} onOpenWarranty={handleOpenWarranty} />

      {/* Special Partner Services: Code Item & G-Coin Top-up (All New Code PUBG) ⭐ */}
      <GcoinCodeServicesSection lang={lang} t={t} />

      {/* PUBG Community & TeamSpeak 3 Find Squad Section (id="community") ⭐ */}
      <CommunitySection lang={lang} t={t} />

      {/* Verified Customer Reviews & Facebook Testimonials (id="reviews") ⭐ */}
      <CustomerReviewsSection
        lang={lang}
        t={t}
        storeSettings={storeSettings}
        onRefreshReviews={handleRefreshCloudReviews}
      />

      {/* Trust & Guarantee Section */}
      <FeaturesSection t={t} />

      {/* Footer */}
      <Footer 
        t={t} 
        storeSettings={storeSettings} 
        onOpenRules={handleOpenRules} 
        onOpenWarranty={handleOpenWarranty} 
        lang={lang} 
      />

      {/* Quick View Account Modal (Contact Admin to Purchase via Facebook/Discord) */}
      <AccountModal
        isOpen={!!selectedAccount}
        account={selectedAccount}
        currency={currency}
        lang={lang}
        t={t}
        onClose={() => setSelectedAccount(null)}
        onBuySuccess={handleBuySuccess}
        onOpenRules={handleOpenRules}
        onOpenWarranty={handleOpenWarranty}
        onMarkSold={handleMarkSold}
        storeSettings={storeSettings}
      />

      {/* Country Trading Rules Modal ⭐ (China, Thailand, Vietnam in TH & EN) */}
      <CountryRulesModal
        isOpen={isRulesModalOpen}
        onClose={() => setIsRulesModalOpen(false)}
        initialCountry={rulesCountry}
        lang={lang}
        onOpenWarranty={handleOpenWarranty}
      />

      {/* Item Image & Base Weapons Filter Modal ⭐ */}
      <ItemFilterModal
        isOpen={isItemFilterOpen}
        onClose={() => setIsItemFilterOpen(false)}
        selectedItemIds={selectedItemIds}
        onApplyFilter={(ids) => {
          setSelectedItemIds(ids);
          setCurrentPage(1);
        }}
        selectedCharacterLevels={selectedCharacterLevels}
        onApplyCharacterLevels={(levels) => {
          setSelectedCharacterLevels(levels || {});
          setCurrentPage(1);
        }}
        selectedWeaponIds={selectedWeaponIds}
        onApplyWeapons={(wIds, mode) => {
          setSelectedWeaponIds(wIds);
          setWeaponMatchMode(mode);
          setCurrentPage(1);
        }}
        weaponMatchMode={weaponMatchMode}
        onSetWeaponMatchMode={setWeaponMatchMode}
        accounts={accounts}
        lang={lang}
      />

      {/* Admin Login Modal */}
      <AdminLoginModal
        isOpen={showAdminLoginModal}
        onClose={() => setShowAdminLoginModal(false)}
        onLoginSuccess={handleAdminLoginSuccess}
      />

      {/* Review Import Modal (Bookmarklet & Paste Import without FB API) */}
      {reviewImportModalEl}
    </div>
  );
}

export default App;
