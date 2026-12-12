import React from 'react';
import { translateChinesePubgTitle } from '../services/chinaSync/chinaAccountParser';
import { formatCurrencyPrice } from '../utils/currency';
import { getProxiedChinaImageUrl, attachProxyFallback } from '../utils/chinaImage';

export default function AccountCard({ account, currency, lang, t, onSelect, cnyRateThb = 5.2 }) {
  const formatPrice = (vnd, thb) => formatCurrencyPrice({ vnd, thb, currency, cnyRateThb });

  const displayCode = account.bianhao || account.id?.replace(/^CN-/, '') || account.id;
  const isPackageOrSmurf = account.isSmurf || account.category === 'smurf' || account.isCustomLocal || String(account.id).startsWith('CN-XF53') || String(account.id).startsWith('CN-SMURF');
  const rawTitle = lang === 'th' ? (account.title_th || account.title) : (account.title_en || account.title);
  const title = (isPackageOrSmurf || lang !== 'th') ? rawTitle : translateChinesePubgTitle(rawTitle);
  const subtitle = (isPackageOrSmurf || lang !== 'th')
    ? (lang === 'th' ? account.subtitle_th : account.subtitle_en) || rawTitle
    : (lang === 'th' 
        ? translateChinesePubgTitle(account.subtitle_th || `ไอดีจีนแท้ [รหัส #${displayCode}] ปลอดภัย 100% ประกันมือ 1 แท้`) 
        : (account.subtitle_en || `Authentic Steam [Code #${displayCode}] with Warranty`));
  const playtime = lang === 'th' ? (account.playtime_th || '1,000+ ชม.') : (account.playtime_en || '1,000+ hrs');
  const rawGun = lang === 'th' ? (account.gunLevel_th || 'ปืนอัปเกรด Progressive') : (account.gunLevel_en || 'Progressive Weapons');
  const gunLevel = (isPackageOrSmurf || lang !== 'th') ? rawGun : translateChinesePubgTitle(rawGun);
  const warranty = lang === 'th' ? (account.warranty_th || 'มีประกันมือ 1 แท้ (ปลอดภัย 100% ไม่ดึงคืน)') : (account.warranty_en || '1st Hand Owner Warranty');
  const rawCoverImage = account.coverImg || account.images?.[0];
  const coverImage = getProxiedChinaImageUrl(rawCoverImage, account);

  // Determine if account is pulled from external API vs posted by our shop
  const isApiStock = Boolean(
    !account.isCustomLocal && (
      account.sourceShop ||
      account.sourceKey ||
      account.rawId ||
      account.rmbPrice ||
      account.bianhao ||
      (account.region === 'cn' && !account.isCustomLocal)
    )
  );

  const isChineseOrPackage = Boolean(
    account.region === 'cn' ||
    account.category === 'smurf' ||
    account.isSmurf ||
    String(account.id).startsWith('CN-') ||
    account.chineseSkuName ||
    account.allowInstallment === false ||
    isApiStock
  );

  // Accounts eligible for installment MUST be Thai accounts we posted ourselves, NEVER Chinese packages/API
  const canInstallment = isChineseOrPackage
    ? false
    : (account.allowInstallment !== undefined ? Boolean(account.allowInstallment) : true);

  // Region Badge Helper
  const getRegionBadge = (region) => {
    switch (region) {
      case 'th':
        return {
          flag: '🇹🇭',
          label: lang === 'th' ? 'ไอดีไทย' : 'Thailand',
          color: 'bg-blue-500/20 text-blue-300 border-blue-500/40'
        };
      case 'cn':
        return {
          flag: '🇨🇳',
          label: lang === 'th' ? 'ไอดีจีน' : 'China',
          color: 'bg-rose-500/20 text-rose-300 border-rose-500/40'
        };
      case 'vn':
        return {
          flag: '🇻🇳',
          label: lang === 'th' ? 'ไอดีเวียดนาม' : 'Vietnam',
          color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
        };
      default:
        return {
          flag: '🌐',
          label: 'Global',
          color: 'bg-slate-500/20 text-slate-300 border-slate-500/40'
        };
    }
  };

  const regionInfo = getRegionBadge(account.region);

  return (
    <div 
      onClick={() => onSelect && onSelect(account)}
      className="card-hover bg-[#111723] rounded-2xl border border-slate-800/90 overflow-hidden flex flex-col transition-all cursor-pointer group"
    >
      {/* Card Header & Thumbnail (รูปหน้าคลังหลัก 1) */}
      <div className={`relative aspect-video ${coverImage ? 'bg-black' : `bg-gradient-to-br ${account.accentColor}`} p-4 flex flex-col justify-between overflow-hidden group`}>
        
        {/* Real Cover Image (รูปหน้าคลังหลัก สกิน 20 ช่อง) ⭐ */}
        {coverImage && (
          <img
            src={coverImage}
            alt={title}
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-90"
            loading="lazy"
            onError={(e) => attachProxyFallback(e, rawCoverImage, account)}
          />
        )}
        
        {/* Dark overlay for high contrast text */}
        {coverImage && (
          <div className="absolute inset-0 bg-gradient-to-t from-[#111723] via-black/40 to-black/60 pointer-events-none"></div>
        )}

        <div className="flex items-center justify-between z-10 gap-2">
          
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="px-2 py-0.5 rounded-md text-[11px] font-extrabold border bg-amber-500/20 text-amber-400 border-amber-500/30 flex items-center gap-1 shadow-sm backdrop-blur-md">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
              STEAM PC
            </span>

            {/* Region Country Badge ⭐ */}
            <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold border flex items-center gap-1 shadow-sm backdrop-blur-md ${regionInfo.color}`}>
              <span>{regionInfo.flag}</span>
              <span>{regionInfo.label}</span>
            </span>

            {/* Smurf / Crate Badge ⭐ */}
            {(account.category === 'smurf' || account.isSmurf || (account.priceTHB && account.priceTHB <= 150)) && (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-black border flex items-center gap-1 shadow-sm backdrop-blur-md bg-amber-500/25 text-amber-300 border-amber-500/50">
                <span>🐔</span>
                <span>{lang === 'th' ? 'ไอดีไก่ / กล่องสุ่ม' : 'Smurf / Crate'}</span>
              </span>
            )}

            {/* Installment / Cash-Only Badge ⭐ */}
            {canInstallment ? (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-black border flex items-center gap-1 shadow-sm backdrop-blur-md bg-purple-600/30 text-purple-200 border-purple-400/50">
                <span>⚡</span>
                <span>ผ่อนได้</span>
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold border flex items-center gap-1 shadow-sm backdrop-blur-md bg-slate-900/80 text-slate-300 border-slate-700/80">
                <span>💵</span>
                <span>สดเท่านั้น</span>
              </span>
            )}

            {/* Video Review Badge ⭐ */}
            {(account.videoUrl || account.video_url) && (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-black border flex items-center gap-1 shadow-sm backdrop-blur-md bg-rose-500/20 text-rose-300 border-rose-500/40">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
                <span>🎬 มีคลิป</span>
              </span>
            )}
          </div>

          {/* Account Code Display */}
          <span className="px-2 py-0.5 rounded bg-black/80 text-amber-300 text-[11px] font-mono font-bold backdrop-blur-md border border-amber-500/40 shadow">
            #{displayCode}
          </span>
        </div>

        <div className="z-10">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-black/70 text-slate-300 border border-slate-700/60 backdrop-blur-sm">
              🖼️ คลังสกิน 20 ช่อง
            </span>
          </div>
          <h3 className="font-extrabold text-white text-base sm:text-lg leading-snug line-clamp-1 drop-shadow-md">
            {title}
          </h3>
          <p className="text-xs text-slate-200 line-clamp-1 mt-0.5 drop-shadow">
            {subtitle}
          </p>
        </div>

        {/* Ambient subtle glow */}
        <div className="absolute -right-6 -bottom-6 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none"></div>
      </div>

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
        {/* Steam Specific Feature Badges */}
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700/60 font-medium">
            🎯 {gunLevel}
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700/60 font-medium">
            ⏱️ {playtime}
          </span>
          {(() => {
            const rankStr = String(account.rank || '');
            const isStarter = rankStr.includes('ไม่ถึงเวล 80') || rankStr.includes('ยังลงแรงค์ไม่ได้') || rankStr.includes('ไอดีเริ่มต้น') || rankStr.includes('ยังไม่ปลด Plus') || rankStr.includes('F2P');
            if (isStarter) {
              return (
                <span className="px-2 py-0.5 rounded border font-medium bg-sky-950/40 text-sky-300 border-sky-600/40">
                  🌱 {translateChinesePubgTitle(account.rank)}
                </span>
              );
            }
            return (
              <span className={`px-2 py-0.5 rounded border font-medium ${
                (rankStr.includes('Rank Ready') || rankStr.includes('Tier'))
                  ? 'bg-amber-950/40 text-amber-300 border-amber-500/40'
                  : 'bg-slate-800 text-slate-300 border-slate-700/60'
              }`}>
                🎖️ {translateChinesePubgTitle(account.rank || 'แรงค์ Tier 4 (Rank Ready)')}
              </span>
            );
          })()}
          <span className="px-2 py-0.5 rounded bg-emerald-950/60 text-emerald-400 border border-emerald-800/40 font-medium">
            🛡️ {warranty}
          </span>
        </div>

        {/* Price & Action Row */}
        <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-500 line-through">
              {formatPrice(account.originalPriceVND, account.originalPriceTHB)}
            </span>
            <div className="text-lg font-black text-amber-400">
              {formatPrice(account.priceVND, account.priceTHB)}
            </div>
          </div>
          <button 
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect && onSelect(account);
            }}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs transition-all shadow"
          >
            {t.btnCardDetails}
          </button>
        </div>
      </div>
    </div>
  );
}
