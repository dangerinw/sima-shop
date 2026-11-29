import React, { useState } from 'react';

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
        <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-4 xl:px-5 2xl:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 xl:gap-2.5 2xl:gap-5">
          
          {/* LOGO: PUBG SIAM Official Brand Emblem */}
          <a href="#hero" className="flex items-center gap-1.5 sm:gap-2.5 cursor-pointer shrink-0 group">
            <div className="relative h-9 sm:h-12 w-auto flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
              <img 
                src="/images/pubg-siam-logo.png" 
                alt="PUBG SIAM Logo" 
                className="h-9 sm:h-12 w-auto object-contain drop-shadow-[0_2px_12px_rgba(168,85,247,0.55)]" 
              />
            </div>
            <div className="shrink-0">
              <div className="text-sm sm:text-lg font-black tracking-wider text-white flex items-center gap-1.5 whitespace-nowrap">
                PUBG<span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-fuchsia-400 to-amber-400"> SIAM</span>
                <span className="hidden sm:inline-block text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-gradient-to-r from-purple-500/20 to-amber-500/20 text-amber-300 border border-purple-500/30 shadow-sm">PUBG PC</span>
              </div>
              <p className="hidden 2xl:block text-[10px] text-purple-300/80 -mt-0.5 font-semibold tracking-wide whitespace-nowrap">
                {t.brandSub}
              </p>
            </div>
          </a>

          {/* DESKTOP NAV LINKS (xl and up) - Ultra Compact & No Overflow */}
          <nav className="hidden xl:flex items-center gap-1.5 xl:gap-2 2xl:gap-3 text-xs 2xl:text-sm font-semibold shrink-0">
            <a href="#hero" className="text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap">
              {t.navHome}
            </a>
            <a href="#catalog" className="text-slate-300 hover:text-white transition-colors whitespace-nowrap">
              {t.navCatalog}
            </a>
            <button
              type="button"
              onClick={() => onOpenRules ? onOpenRules('th') : (window.location.hash = '#rules')}
              className="text-slate-300 hover:text-amber-400 transition-colors whitespace-nowrap"
            >
              {t.navRules}
            </button>
            <button
              type="button"
              onClick={() => onOpenRules ? onOpenRules('installment') : (window.location.hash = '#rules')}
              className="text-purple-300 hover:text-purple-200 font-bold transition-all whitespace-nowrap px-1.5 py-0.5 rounded bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 text-[11px] shadow-sm flex items-center gap-1"
              title="ดูกฎการผ่อนไอดีของทางร้าน"
            >
              <span>⚡</span>
              <span>กฎผ่อน</span>
            </button>
            <button
              type="button"
              onClick={onOpenWarranty}
              className="text-amber-300 hover:text-amber-100 font-black transition-all whitespace-nowrap px-2.5 xl:px-3 2xl:px-3.5 py-1 2xl:py-1.5 rounded-xl bg-gradient-to-r from-amber-500/20 via-yellow-500/25 to-amber-500/20 hover:from-amber-500/35 hover:to-yellow-500/35 border-2 border-amber-400/80 hover:border-amber-300 text-xs xl:text-[13px] 2xl:text-sm shadow-md shadow-amber-950/40 hover:scale-105 active:scale-95 flex items-center gap-1.5 tracking-wide ring-1 ring-amber-400/30"
              title="เปิดระบบสร้างใบสัญญากลางแอดมิน / ใบรับประกันการซื้อขายสด / สัญญาผ่อนชำระไอดี A4"
            >
              <span className="text-sm xl:text-base">🛡️</span>
              <span>{t.navContractAdmin || 'ใบสัญญากลางแอดมิน'}</span>
            </button>
            <a href="#gcoin-codes" className="text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap flex items-center gap-1 font-bold">
              <span>🪙</span>
              <span>{t.navGcoinCodes || 'เติม G-Coin & โค้ด'}</span>
            </a>
            <a href="#community" className="text-cyan-300 hover:text-cyan-200 transition-colors whitespace-nowrap flex items-center gap-1 font-bold">
              <span>🎧</span>
              <span>{t.navCommunity || 'หาตี้เล่น TS'}</span>
            </a>
            <a href="#reviews" className="text-slate-300 hover:text-white transition-colors whitespace-nowrap">
              {t.navReviews}
            </a>
            <a href="#features" className="text-slate-300 hover:text-white transition-colors whitespace-nowrap">
              {t.navWarranty}
            </a>
            <a href="#faq" className="text-slate-300 hover:text-white transition-colors whitespace-nowrap">
              {t.navFaq}
            </a>
          </nav>

          {/* RIGHT ACTIONS: Social contact + Language + Currency + Search + Admin + Mobile toggle */}
          <div className="flex items-center gap-1 sm:gap-1.5 2xl:gap-2 shrink-0">
            
            {/* FACEBOOK CONTACT BUTTON */}
            <a 
              href={storeSettings.facebookPageUrl || 'https://www.facebook.com/profile.php?id=61596307388431'} 
              target="_blank" 
              rel="noreferrer" 
              className="hidden sm:inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap bg-blue-500/10 hover:bg-blue-600 hover:text-white text-blue-400 px-2 py-1 rounded-lg border border-blue-500/30 transition-all shadow-sm"
              title="ติดต่อสั่งซื้อผ่าน Facebook: SunsnappZ"
            >
              <span>📘</span>
              <span className="hidden 2xl:inline">Facebook</span>
            </a>

            {/* DISCORD CONTACT BUTTON */}
            <a 
              href={storeSettings.discordInviteUrl || 'https://discord.gg/p9fHwmMUPd'} 
              target="_blank" 
              rel="noreferrer" 
              className="hidden sm:inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap bg-indigo-500/10 hover:bg-indigo-600 hover:text-white text-indigo-400 px-2 py-1 rounded-lg border border-indigo-500/30 transition-all shadow-sm"
              title="ติดต่อสั่งซื้อผ่าน Discord: AWESOMEZ SHOP"
            >
              <span>💜</span>
              <span className="hidden 2xl:inline">Discord</span>
            </a>

            {/* LANGUAGE SWITCHER */}
            <div className="flex bg-slate-900 border border-slate-700/80 rounded-lg p-0.5 text-xs font-semibold shrink-0">
              <button 
                onClick={() => setLang('th')} 
                className={`px-1.5 sm:px-2 py-1 rounded-md transition-all flex items-center gap-1 ${lang === 'th' ? 'bg-amber-500 text-black shadow font-bold' : 'text-slate-400 hover:text-white'}`}
                title="ภาษาไทย"
              >
                <span>🇹🇭</span>
                <span className="hidden sm:inline">TH</span>
              </button>
              <button 
                onClick={() => setLang('en')} 
                className={`px-1.5 sm:px-2 py-1 rounded-md transition-all flex items-center gap-1 ${lang === 'en' ? 'bg-amber-500 text-black shadow font-bold' : 'text-slate-400 hover:text-white'}`}
                title="English"
              >
                <span>🇬🇧</span>
                <span className="hidden sm:inline">EN</span>
              </button>
            </div>

            {/* CURRENCY TOGGLE (Desktop/Tablet) */}
            <div className="hidden sm:flex bg-slate-900 border border-slate-700/80 rounded-lg p-0.5 text-xs font-semibold shrink-0">
              <button 
                onClick={() => setCurrency('THB')} 
                className={`px-2 py-1 rounded-md transition-all ${currency === 'THB' ? 'bg-amber-500 text-black shadow font-bold' : 'text-slate-400 hover:text-white'}`}
              >
                ฿ THB
              </button>
              <button 
                onClick={() => setCurrency('VND')} 
                className={`px-2 py-1 rounded-md transition-all ${currency === 'VND' ? 'bg-amber-500 text-black shadow font-bold' : 'text-slate-400 hover:text-white'}`}
              >
                ₫ VND
              </button>
            </div>

            {/* SEARCH TRIGGER */}
            <button 
              onClick={onSearchFocus} 
              aria-label="Search"
              className="p-1.5 sm:p-2 rounded-xl bg-slate-800/80 border border-slate-700/60 text-slate-300 hover:text-amber-400 transition-colors shrink-0"
              title="ค้นหาไอดี PUBG"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
              </svg>
            </button>

            {/* ADMIN BUTTON (Desktop/Tablet only; mobile users access Admin via Drawer) */}
            <button
              onClick={onOpenAdmin}
              className="hidden md:inline-flex px-2.5 sm:px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500 hover:text-black border border-amber-500/40 text-xs font-bold transition-all items-center gap-1 shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
              title="เข้าสู่หน้าผู้ดูแลระบบ"
            >
              <span>⚙️</span>
              <span>Admin</span>
            </button>

            {/* MOBILE / TABLET MENU TOGGLE BUTTON (Prominent, eye-catching & always guaranteed visible on < xl) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="xl:hidden p-1.5 sm:p-2 rounded-xl bg-purple-600/25 hover:bg-purple-600/45 text-amber-400 hover:text-amber-300 border border-purple-500/50 shadow-md shadow-purple-950/40 flex items-center justify-center transition-all shrink-0 active:scale-95 cursor-pointer ml-0.5"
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
                <span>{t.navRules && t.navRules.startsWith('📜') ? t.navRules : `📜 ${t.navRules}`}</span>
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
                <span>{t.navWarranty && t.navWarranty.startsWith('🛡️') ? t.navWarranty : `🛡️ ${t.navWarranty}`}</span>
              </a>
              <a 
                href="#gcoin-codes" 
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl bg-amber-500/10 text-amber-300 font-bold hover:bg-amber-500/20 flex items-center gap-2.5 transition-colors border border-amber-500/30"
              >
                <span>{t.navGcoinCodes && t.navGcoinCodes.startsWith('🪙') ? t.navGcoinCodes : `🪙 ${t.navGcoinCodes || 'กด Code & เติม G-Coin'}`}</span>
              </a>
              <a 
                href="#community" 
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl bg-blue-500/10 text-cyan-300 font-bold hover:bg-blue-500/20 flex items-center gap-2.5 transition-colors border border-blue-500/30"
              >
                <span>{t.navCommunity && t.navCommunity.startsWith('🎧') ? t.navCommunity : `🎧 ${t.navCommunity || 'หาตี้เล่น PUBG (TeamSpeak)'}`}</span>
              </a>
              <a 
                href="#reviews" 
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl text-slate-200 hover:bg-slate-800/60 hover:text-white flex items-center gap-2.5 transition-colors"
              >
                <span>{t.navReviews && t.navReviews.startsWith('⭐') ? t.navReviews : `⭐ ${t.navReviews}`}</span>
              </a>
              <a 
                href="#faq" 
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl text-slate-200 hover:bg-slate-800/60 hover:text-white flex items-center gap-2.5 transition-colors"
              >
                <span>{t.navFaq && t.navFaq.startsWith('❓') ? t.navFaq : `❓ ${t.navFaq}`}</span>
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

            {/* Mobile Actions: Currency & Admin Access */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-slate-400 font-bold">สกุลเงิน:</span>
                <div className="flex bg-slate-900 border border-slate-700/80 rounded-lg p-0.5 font-bold">
                  <button
                    onClick={() => setCurrency('THB')}
                    className={`px-2.5 py-1 rounded-md transition-all ${currency === 'THB' ? 'bg-amber-500 text-black shadow' : 'text-slate-400'}`}
                  >
                    ฿ THB
                  </button>
                  <button
                    onClick={() => setCurrency('VND')}
                    className={`px-2.5 py-1 rounded-md transition-all ${currency === 'VND' ? 'bg-amber-500 text-black shadow' : 'text-slate-400'}`}
                  >
                    ₫ VND
                  </button>
                </div>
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

      {/* MOBILE STICKY BOTTOM NAVIGATION BAR ⭐ (Thumb-friendly 1-click navigation for mobile) */}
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
            <span className="text-base">🪙</span>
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
