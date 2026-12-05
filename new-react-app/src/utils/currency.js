// Shared currency conversion & formatting utilities across storefront components

export const CURRENCY_OPTIONS = [
  { code: 'THB', symbol: '฿', label: '฿ THB', shortLabel: 'THB', nameTh: 'บาทไทย (THB)', nameEn: 'Thai Baht (THB)' },
  { code: 'CNY', symbol: '¥', label: '¥ CNY', shortLabel: 'CNY', nameTh: 'หยวนจีน (CNY)', nameEn: 'Chinese Yuan (CNY)' },
  { code: 'VND', symbol: '₫', label: '₫ VND', shortLabel: 'VND', nameTh: 'ดองเวียดนาม (VND)', nameEn: 'Vietnamese Dong (VND)' }
];

export function getCurrencySymbol(currency = 'THB') {
  if (currency === 'CNY') return '¥';
  if (currency === 'VND') return '₫';
  return '฿';
}

export function getNumericPrice({ vnd = 0, thb = 0, currency = 'THB', cnyRateThb = 5.2 }) {
  const thbNum = Number(thb || 0);
  const vndNum = Number(vnd || 0);
  const rate = Number(cnyRateThb || 5.2) > 0 ? Number(cnyRateThb || 5.2) : 5.2;

  if (currency === 'CNY') {
    if (thbNum <= 0) return 0;
    return Math.max(1, Math.round(thbNum / rate));
  }
  if (currency === 'VND') {
    return Math.round(vndNum);
  }
  return Math.round(thbNum);
}

export function formatCurrencyPrice({ vnd = 0, thb = 0, currency = 'THB', cnyRateThb = 5.2 }) {
  const amount = getNumericPrice({ vnd, thb, currency, cnyRateThb });
  if (currency === 'CNY') {
    return `¥${amount.toLocaleString()}`;
  }
  if (currency === 'VND') {
    return `${amount.toLocaleString()} ₫`;
  }
  return `฿${amount.toLocaleString()}`;
}
