import React, { useState, useRef, useEffect } from 'react';
import { CURRENCY_OPTIONS } from '../utils/currency';

function CoinIcon({ className = 'w-4 h-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
      <circle cx="12" cy="12" r="9" className="fill-amber-400/20" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v10M14.5 9.5c0-1.1-1.1-2-2.5-2s-2.5.9-2.5 2 1.1 2 2.5 2 2.5.9 2.5 2-1.1 2-2.5 2-2.5-.9-2.5-2" />
    </svg>
  );
}

function HeadsetIcon({ className = 'w-4 h-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 13v-1a8 8 0 0116 0v1" />
      <rect x="3" y="13" width="4" height="7" rx="1.5" />
      <rect x="17" y="13" width="4" height="7" rx="1.5" />
    </svg>
  );
}

function FlagIcon({ lang = 'th', className = 'w-4 h-3 rounded-[2px] shrink-0' }) {
  if (lang === 'en') {
    return (
      <svg className={className} viewBox="0 0 24 16" aria-hidden="true">
        <rect width="24" height="16" fill="#012169" />
        <path d="M0 0L24 16M24 0L0 16" stroke="#FFFFFF" strokeWidth="3" />
        <path d="M0 0L24 16M24 0L0 16" stroke="#C8102E" strokeWidth="1.5" />
        <path d="M12 0V16M0 8H24" stroke="#FFFFFF" strokeWidth="4.5" />
        <path d="M12 0V16M0 8H24" stroke="#C8102E" strokeWidth="2.5" />
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 24 16" aria-hidden="true">
      <rect width="24" height="16" fill="#A51931" />
      <rect y="2.67" width="24" height="10.66" fill="#F4F5F8" />
      <rect y="5.33" width="24" height="5.34" fill="#2D2A4A" />
    </svg>
  );
}

export default function Navbar({
  currency,
  setCurrency,
  lang,
  setLang,
  t,
  onSearchFocus,
  onOpenAdmin,
  onOpenRules,
  onOpenWarranty,
  storeSettings = {}
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null); // 'lang' | 'currency' | null
  const dropdownContainerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownContainerRef.current && !dropdownContainerRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpenDropdown(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const currentCurrencyObj = CURRENCY_OPTIONS.find((c) => c.code === currency) || CURRENCY_OPTIONS[0];
  const cleanGcoinLabel = (t.navGcoinCodes || 'เติม G-Coin & โค้ด').replace(/^🪙\s*/, '');
  const cleanCommunityLabel = (t.navCommunity || 'หาตี้เล่น TS').replace(/^🎧\s*/, '');
  const cleanRulesLabel = (t.navRules || 'กฎซื้อขาย').replace(/^📜\s*/, '');

  return (
    <>
      {/* Top Banner Announcement - Royal Purple & Gold Theme */}
      <div className="bg-gradient-to-r from-purple-950 via-[#181028] to-purple-950 border-b border-purple-500/30 text-white text-[11px] sm:text-xs font-bold py-1.5 px-3 sm:px-4 text-center flex items-center justify-center gap-2 shadow-inner overflow-hidden">
        <span className="inline-block w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0"></span>
        <span className="truncate max-w-[90vw] sm:max-w-none text-slate-200">
          🔥 <strong className="text-amber-400">PUBG SIAM</strong> {t.announcement ? t.announcement.replace(/^🔥\s*PUBG\s*SIAM\s*/i, '') : 'ตลาดซื้อ-ขายไอดี PUBG PC อันดับ 1'}
        </span>
      </div>

      {/* Main Navbar */}
      <header className="sticky top-0 z-40 bg-[#080c14]/95 backdrop-blur-md border-b border-purple-900/40 transition-all">
        <div className="max-w-[1680px] w-full mx-auto px-3 sm:px-4 xl:px-5 h-16 sm:h-[72px] flex items-center justify-between gap-2 xl:gap-3">

          {/* LOGO: PUBG SIAM Official Brand Emblem */}
          <a href="#hero" className="flex items-center gap-2 cursor-pointer shrink-0 group">
            <div className="relative h-9 sm:h-11 w-auto flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
              <img
                src="/images/pubg-siam-logo.png"
                alt="PUBG SIAM Logo"
                className="h-9 sm:h-11 w-auto object-contain drop-shadow-[0_2px_12px_rgba(168,85,247,0.55)]"
              />
            </div>
            <div className="shrink-0">
              <div className="text-sm sm:text-base xl:text-lg font-black tracking-wider text-white flex items-center gap-1.5 whitespace-nowrap">
                PUBG<span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-fuchsia-400 to-amber-400"> SIAM</span>
                <span className="hidden min-[1760px]:inline-block text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-gradient-to-r from-purple-500/20 to-amber-500/20 text-amber-300 border border-purple-500/30 shadow-sm">PUBG PC</span>
              </div>
              <p className="hidden min-[1760px]:block text-[10px] text-purple-300/80 -mt-0.5 font-semibold tracking-wide whitespace-nowrap">
                {t.brandSub}
              </p>
            </div>
          </a>

          {/* DESKTOP NAV LINKS (xl and up) - Guaranteed zero clipping across 1280px, 1440px, 1536px, 1920px */}
          <nav className="hidden xl:flex flex-1 min-w-0 items-center justify-center gap-1.5 2xl:gap-2 min-[1760px]:gap-3 text-[11.5px] 2xl:text-[12.5px] min-[1760px]:text-[13px] font-semibold">
            <a href="#hero" className="text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap px-0.5 2xl:px-1 py-1 shrink-0">
              {t.navHome}
            </a>
            <a href="#catalog" className="text-slate-300 hover:text-white transition-colors whitespace-nowrap px-0.5 2xl:px-1 py-1 shrink-0">
              {t.navCatalog}
            </a>
            <button
              type="button"
              onClick={() => onOpenRules ? onOpenRules('th') : (window.location.hash = '#rules')}
              className="text-slate-300 hover:text-amber-400 transition-colors whitespace-nowrap px-0.5 2xl:px-1 py-1 cursor-pointer shrink-0"
            >
              {cleanRulesLabel}
            </button>
            <button
              type="button"
              onClick={() => onOpenRules ? onOpenRules('installment') : (window.location.hash = '#rules')}
              className="text-purple-300 hover:text-purple-200 font-bold transition-all whitespace-nowrap px-1.5 2xl:px-2 py-1 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 text-[11px] shadow-sm flex items-center gap-1 cursor-pointer shrink-0"
              title="ดูกฎการผ่อนไอดีของทางร้าน"
            >
              <span>⚡</span>
              <span>{lang === 'th' ? 'กฎผ่อน' : 'Installment'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenWarranty}
              className="text-amber-300 hover:text-amber-100 font-black transition-all whitespace-nowrap px-2 2xl:px-2.5 py-1 rounded-xl bg-gradient-to-r from-amber-500/20 via-yellow-500/25 to-amber-500/20 hover:from-amber-500/35 hover:to-yellow-500/35 border border-amber-400/75 hover:border-amber-300 text-[11.5px] 2xl:text-[13px] shadow-md shadow-amber-950/40 flex items-center gap-1 cursor-pointer shrink-0"
              title="เปิดระบบสร้างใบสัญญากลางแอดมิน / ใบรับประกันการซื้อขายสด / สัญญาผ่อนชำระไอดี A4"
            >
              <span>🛡️</span>
              <span className="2xl:hidden">{lang === 'th' ? 'สัญญากลาง' : 'Contract'}</span>
              <span className="hidden 2xl:inline">{t.navContractAdmin || 'ใบสัญญากลางแอดมิน'}</span>
            </button>
            <a href="#gcoin-codes" className="text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap flex items-center gap-1 font-bold px-0.5 2xl:px-1 py-1 shrink-0">
              <CoinIcon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="2xl:hidden">G-Coin</span>
              <span className="hidden 2xl:inline">{cleanGcoinLabel}</span>
            </a>
            <a href="#community" className="text-cyan-300 hover:text-cyan-200 transition-colors whitespace-nowrap flex items-center gap-1 font-bold px-0.5 2xl:px-1 py-1 shrink-0">
              <HeadsetIcon className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="2xl:hidden">{lang === 'th' ? 'ตี้ TS' : 'TS3'}</span>
              <span className="hidden 2xl:inline">{cleanCommunityLabel}</span>
            </a>
            <a href="#reviews" className="text-slate-300 hover:text-white transition-colors whitespace-nowrap px-0.5 2xl:px-1 py-1 shrink-0">
              {t.navReviews}
            </a>
            <a href="#features" className="text-slate-300 hover:text-white transition-colors whitespace-nowrap px-0.5 2xl:px-1 py-1 shrink-0">
              {t.navWarranty}
            </a>
            <a href="#faq" className="text-slate-300 hover:text-white transition-colors whitespace-nowrap px-0.5 2xl:px-1 py-1 shrink-0">
              {t.navFaq}
            </a>
          </nav>

          {/* RIGHT ACTIONS: Social + Language Dropdown + Currency Dropdown + Search + Admin + Mobile toggle */}
          <div ref={dropdownContainerRef} className="flex items-center gap-1.5 sm:gap-2 shrink-0">

            {/* FACEBOOK CONTACT BUTTON */}
            <a
              href={storeSettings.facebookPageUrl || 'https://www.facebook.com/profile.php?id=61596307388431'}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap bg-blue-500/10 hover:bg-blue-600 hover:text-white text-blue-400 px-2 py-1.5 rounded-lg border border-blue-500/30 transition-all shadow-sm"
              title="ติดต่อสั่งซื้อผ่าน Facebook: SunsnappZ"
            >
              <span>📘</span>
              <span className="hidden min-[1760px]:inline">Facebook</span>
            </a>

            {/* DISCORD CONTACT BUTTON */}
            <a
              href={storeSettings.discordInviteUrl || 'https://discord.gg/p9fHwmMUPd'}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap bg-indigo-500/10 hover:bg-indigo-600 hover:text-white text-indigo-400 px-2 py-1.5 rounded-lg border border-indigo-500/30 transition-all shadow-sm"
              title="ติดต่อสั่งซื้อผ่าน Discord: AWESOMEZ SHOP"
            >
              <span>💜</span>
              <span className="hidden min-[1760px]:inline">Discord</span>
            </a>

            {/* LANGUAGE DROPDOWN (TH / EN) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown(openDropdown === 'lang' ? null : 'lang')}
                aria-haspopup="listbox"
                aria-expanded={openDropdown === 'lang'}
                className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700/80 hover:border-amber-500/60 rounded-lg px-2 sm:px-2.5 py-1.5 text-xs font-bold text-slate-100 transition-all cursor-pointer whitespace-nowrap shadow-sm"
                title={lang === 'th' ? 'เปลี่ยนภาษา (ไทย / English)' : 'Switch Language (TH / EN)'}
              >
                <FlagIcon lang={lang} />
                <span>{lang === 'th' ? 'TH' : 'EN'}</span>
                <svg className={`w-3 h-3 text-slate-400 transition-transform ${openDropdown === 'lang' ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {openDropdown === 'lang' && (
                <div
                  role="listbox"
                  className="absolute right-0 mt-1.5 w-36 rounded-xl bg-[#0f1523] border border-slate-700/90 shadow-2xl shadow-black/70 py-1 z-50"
                >
                  {[
                    { code: 'th', label: 'ภาษาไทย (TH)' },
                    { code: 'en', label: 'English (EN)' }
                  ].map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => {
                        setLang(opt.code);
                        setOpenDropdown(null);
                      }}
                      className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        lang === opt.code
                          ? 'bg-amber-500/15 text-amber-300 font-bold'
                          : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <FlagIcon lang={opt.code} />
                        <span>{opt.label}</span>
                      </span>
                      {lang === opt.code && <span className="text-amber-400 font-black">✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* CURRENCY DROPDOWN (THB / CNY / VND) */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setOpenDropdown(openDropdown === 'currency' ? null : 'currency')}
                aria-haspopup="listbox"
                aria-expanded={openDropdown === 'currency'}
                className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700/80 hover:border-amber-500/60 rounded-lg px-2.5 py-1.5 text-xs font-bold text-amber-300 transition-all cursor-pointer whitespace-nowrap shadow-sm"
                title={lang === 'th' ? 'เลือกสกุลเงิน (THB / CNY หยวน / VND)' : 'Select Currency (THB / CNY / VND)'}
              >
                <span className="font-mono text-amber-400">{currentCurrencyObj.symbol}</span>
                <span>{currentCurrencyObj.code}</span>
                <svg className={`w-3 h-3 text-slate-400 transition-transform ${openDropdown === 'currency' ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {openDropdown === 'currency' && (
                <div
                  role="listbox"
                  className="absolute right-0 mt-1.5 w-48 rounded-xl bg-[#0f1523] border border-slate-700/90 shadow-2xl shadow-black/70 py-1 z-50"
                >
                  {CURRENCY_OPTIONS.map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => {
                        setCurrency(opt.code);
                        setOpenDropdown(null);
                      }}
                      className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        currency === opt.code
                          ? 'bg-amber-500/15 text-amber-300 font-bold'
                          : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-md bg-slate-800 border border-slate-700 flex items-center justify-center font-mono text-amber-400 font-black">
                          {opt.symbol}
                        </span>
                        <span>{lang === 'th' ? opt.nameTh : opt.nameEn}</span>
                      </span>
                      {currency === opt.code && <span className="text-amber-400 font-black">✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* SEARCH TRIGGER */}
            <button
              onClick={onSearchFocus}
              aria-label="Search"
              className="p-1.5 sm:p-2 rounded-xl bg-slate-800/80 border border-slate-700/60 text-slate-300 hover:text-amber-400 hover:border-amber-500/50 transition-colors shrink-0 cursor-pointer"
              title="ค้นหาไอดี PUBG"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>

            {/* ADMIN BUTTON (Desktop/Tablet only; mobile users access Admin via Drawer) */}
            <button
              onClick={onOpenAdmin}
              className="hidden md:inline-flex px-2.5 py-1.5 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500 hover:text-black border border-amber-500/40 text-xs font-bold transition-all items-center gap-1 shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
              title="เข้าสู่หน้าผู้ดูแลระบบ"
            >
              <span>⚙️</span>
              <span>Admin</span>
            </button>

            {/* MOBILE / TABLET MENU TOGGLE BUTTON */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="xl:hidden p-1.5 sm:p-2 rounded-xl bg-purple-600/25 hover:bg-purple-600/45 text-amber-400 hover:text-amber-300 border border-purple-500/50 shadow-md shadow-purple-950/40 flex items-center justify-center transition-all shrink-0 active:scale-95 cursor-pointer"
              aria-label="Toggle navigation menu"
              title={mobileMenuOpen ? 'ปิดเมนู' : 'เปิดเมนูหลัก'}
            >
              {mobileMenuOpen ? (
                <svg className="w-5 h-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>

          </div>

        </div>

        {/* MOBILE / TABLET EXPANDABLE DRAWER */}
        {mobileMenuOpen && (
          <div className="xl:hidden bg-[#0a0d16]/98 border-t border-purple-900/40 px-4 pt-3 pb-24 space-y-3 shadow-2xl backdrop-blur-lg max-h-[calc(100vh-4rem)] overflow-y-auto">

            {/* Brand Header inside Mobile Drawer */}
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-gradient-to-r from-purple-950/70 via-[#141229] to-slate-900 border border-purple-500/30 shadow-lg">
              <img
                src="/images/pubg-siam-logo.png"
                alt="PUBG SIAM"
                className="h-12 w-auto object-contain drop-shadow-[0_2px_12px_rgba(168,85,247,0.6)] shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-black text-white">PUBG <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-amber-400">SIAM</span></span>
                  <span className="text-[9px] bg-gradient-to-r from-purple-500 to-amber-500 text-black px-1.5 py-0.2 rounded font-black">PUBG PC</span>
                </div>
                <p className="text-[11px] text-amber-300 font-medium mt-0.5 truncate">ครบจบเรื่อง PUBG • ตลาดไอดีมาตรฐาน</p>
              </div>
            </div>

            <nav className="flex flex-col space-y-1.5 text-sm font-medium">
              <a
                href="#hero"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl bg-amber-500/10 text-amber-400 font-bold flex items-center gap-2.5 border border-amber-500/20"
              >
                <span>🏠</span>
                <span>{t.navHome}</span>
              </a>
              <a
                href="#catalog"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl text-slate-200 hover:bg-slate-800/60 hover:text-white flex items-center gap-2.5 transition-colors"
              >
                <span>🎮</span>
                <span>{t.navCatalog}</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (onOpenRules) onOpenRules('th');
                  else window.location.hash = '#rules';
                }}
                className="px-3.5 py-2.5 rounded-xl text-slate-200 hover:bg-slate-800/60 hover:text-white flex items-center gap-2.5 transition-colors text-left"
              >
                <span>📜</span>
                <span>{cleanRulesLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (onOpenRules) onOpenRules('installment');
                  else window.location.hash = '#rules';
                }}
                className="px-3.5 py-2.5 rounded-xl bg-purple-500/15 text-purple-300 font-bold flex items-center gap-2.5 border border-purple-500/30 text-left transition-colors"
              >
                <span>⚡</span>
                <span>กฎการผ่อนไอดี Sunsnappz (7 ข้อ)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (onOpenWarranty) onOpenWarranty();
                }}
                className="px-3.5 py-3 rounded-xl bg-gradient-to-r from-amber-500/20 via-yellow-500/25 to-amber-500/20 text-amber-300 font-black flex items-center gap-2.5 border-2 border-amber-400/70 text-left text-sm shadow-md transition-all"
              >
                <span className="text-base">🛡️</span>
                <span>ใบสัญญากลางแอดมิน (สร้างใบรับประกัน & สัญญาผ่อน A4)</span>
              </button>
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl text-slate-200 hover:bg-slate-800/60 hover:text-white flex items-center gap-2.5 transition-colors"
              >
                <span>🛡️</span>
                <span>{t.navWarranty}</span>
              </a>
              <a
                href="#gcoin-codes"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl bg-amber-500/10 text-amber-300 font-bold hover:bg-amber-500/20 flex items-center gap-2.5 transition-colors border border-amber-500/30"
              >
                <CoinIcon className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{cleanGcoinLabel}</span>
              </a>
              <a
                href="#community"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl bg-blue-500/10 text-cyan-300 font-bold hover:bg-blue-500/20 flex items-center gap-2.5 transition-colors border border-blue-500/30"
              >
                <HeadsetIcon className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>{cleanCommunityLabel}</span>
              </a>
              <a
                href="#reviews"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl text-slate-200 hover:bg-slate-800/60 hover:text-white flex items-center gap-2.5 transition-colors"
              >
                <span>⭐</span>
                <span>{t.navReviews}</span>
              </a>
              <a
                href="#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl text-slate-200 hover:bg-slate-800/60 hover:text-white flex items-center gap-2.5 transition-colors"
              >
                <span>❓</span>
                <span>{t.navFaq}</span>
              </a>

              {/* Trade Manager Card 1: SunsnappZ in Mobile Menu */}
              <div className="p-3 rounded-2xl bg-slate-900 border border-amber-500/30 flex items-center gap-3">
                <img
                  src="/images/sunsnappz-logo.png"
                  alt="SunsnappZ"
                  className="w-12 h-12 object-contain drop-shadow-[0_2px_8px_rgba(245,158,11,0.3)] shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-black text-white">SunsnappZ</span>
                    <span className="text-[9px] bg-amber-500 text-black px-1.5 py-0.2 rounded font-extrabold">ผู้ดูแลการซื้อขาย</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5 truncate">คนดูแลการซื้อขายอย่างเป็นทางการ</p>
                </div>
              </div>

              {/* Trade Manager Card 2: AWESOMEZ SHOP in Mobile Menu */}
              <div className="p-3 rounded-2xl bg-slate-900 border border-indigo-500/30 flex items-center gap-3">
                <div className="h-10 flex items-center justify-center shrink-0">
                  <img src="/images/awesomez-shop-logo.png" alt="AWESOMEZ SHOP" className="h-6 w-auto object-contain brightness-110" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] bg-indigo-500 text-white px-1.5 py-0.2 rounded font-extrabold">ร้านค้าผู้ดูแล</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5 truncate">ร้านค้าทางการและทีมงานดูแลระบบ</p>
                </div>
              </div>
              <a
                href={storeSettings.discordInviteUrl || 'https://discord.gg/p9fHwmMUPd'}
                target="_blank"
                rel="noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 font-bold flex items-center gap-2.5 transition-colors"
              >
                <span>💜</span>
                <span>Discord Server สั่งซื้อ & ซัพพอร์ต</span>
              </a>
            </nav>

            {/* Mobile Actions: Currency Dropdown & Admin Access */}
            <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <label htmlFor="mobile-currency-select" className="text-slate-400 font-bold">
                  {lang === 'th' ? 'สกุลเงิน:' : 'Currency:'}
                </label>
                <select
                  id="mobile-currency-select"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs font-bold text-amber-300 outline-none focus:border-amber-500 cursor-pointer"
                >
                  {CURRENCY_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.symbol} {opt.code} ({lang === 'th' ? opt.nameTh.split(' ')[0] : opt.nameEn.split(' ')[0]})
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={() => { setMobileMenuOpen(false); onOpenAdmin(); }}
                className="px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500 hover:text-black text-amber-400 border border-amber-500/30 font-bold flex items-center gap-1.5 transition-all shadow-sm"
              >
                <span>⚙️</span>
                <span>Admin Login</span>
              </button>
            </div>
          </div>
        )}

      </header>

      {/* MOBILE STICKY BOTTOM NAVIGATION BAR */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 bg-[#080c14]/95 backdrop-blur-lg border-t border-purple-900/50 sm:hidden shadow-[0_-4px_25px_rgba(0,0,0,0.8)]"
        aria-label="Mobile Bottom Navigation"
      >
        <div className="grid grid-cols-5 h-14 max-w-md mx-auto items-center px-1">
          {/* 1. Home */}
          <a
            href="#hero"
            onClick={() => {
              setMobileMenuOpen(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex flex-col items-center justify-center py-1 text-slate-400 hover:text-amber-400 active:scale-95 transition-all"
          >
            <span className="text-base">🏠</span>
            <span className="text-[10px] font-bold mt-0.5 tracking-tight">{t.navHome || 'หน้าแรก'}</span>
          </a>

          {/* 2. Catalog */}
          <a
            href="#catalog"
            onClick={() => setMobileMenuOpen(false)}
            className="flex flex-col items-center justify-center py-1 text-slate-400 hover:text-amber-400 active:scale-95 transition-all"
          >
            <span className="text-base">🎮</span>
            <span className="text-[10px] font-bold mt-0.5 tracking-tight">{t.navCatalog || 'คลังไอดี'}</span>
          </a>

          {/* 3. A4 Warranty / Contract */}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              if (onOpenWarranty) onOpenWarranty();
            }}
            className="flex flex-col items-center justify-center py-1 text-amber-400 hover:text-amber-300 active:scale-95 transition-all cursor-pointer"
          >
            <span className="text-base">🛡️</span>
            <span className="text-[10px] font-black mt-0.5 tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-yellow-400">
              ใบสัญญา
            </span>
          </button>

          {/* 4. G-Coin Codes */}
          <a
            href="#gcoin-codes"
            onClick={() => setMobileMenuOpen(false)}
            className="flex flex-col items-center justify-center py-1 text-slate-400 hover:text-amber-400 active:scale-95 transition-all"
          >
            <CoinIcon className="w-4 h-4 text-amber-400 my-0.5" />
            <span className="text-[10px] font-bold mt-0.5 tracking-tight">G-Coin</span>
          </a>

          {/* 5. Menu Drawer Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`flex flex-col items-center justify-center py-1 active:scale-95 transition-all cursor-pointer ${
              mobileMenuOpen ? 'text-amber-400 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <div className={`w-7 h-6 rounded-md flex items-center justify-center transition-colors ${
              mobileMenuOpen ? 'bg-amber-500 text-black shadow-md' : 'bg-purple-900/40 border border-purple-500/50 text-amber-300'
            }`}>
              {mobileMenuOpen ? (
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </div>
            <span className="text-[10px] font-bold mt-0.5 tracking-tight">
              {mobileMenuOpen ? 'ปิดเมนู' : 'เมนู'}
            </span>
          </button>
        </div>
      </nav>
    </>
  );
}
