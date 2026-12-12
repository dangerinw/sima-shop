import stockCore from '../../scripts/chinaStockCore.js';
import { commitFileToGitHub } from '../lib/githubCommit.mjs';
import { getNetlifyEnv, resolveSyncSecret, verifySyncSecret } from '../lib/syncAuth.mjs';

const { collectChinaStock, resetFirestoreSoldIds } = stockCore;

export default async (req) => {
  const startedAt = Date.now();

  const expectedSecret = resolveSyncSecret();
  const providedSecret = req.headers.get('x-sync-secret') || '';
  if (!verifySyncSecret(providedSecret, expectedSecret)) {
    console.warn('[sync-china-stock-background] Rejected unauthorized trigger (or missing GITHUB_TOKEN/SYNC_SECRET).');
    return;
  }

  const githubToken = getNetlifyEnv('GITHUB_TOKEN');
  if (!githubToken) {
    console.warn('[sync-china-stock-background] GITHUB_TOKEN is not set in Netlify environment variables. Skipping push.');
    return;
  }

  const repoSlug = getNetlifyEnv('GITHUB_REPO', 'dangerinw/sima-shop');
  const [owner, repo] = repoSlug.split('/');
  const branch = getNetlifyEnv('GITHUB_BRANCH', 'main');
  const filePath = getNetlifyEnv('GITHUB_STOCK_PATH', 'new-react-app/public/data/china_stock.json');

  const cnyRateThb = parseFloat(getNetlifyEnv('CNY_RATE_THB', '5.2'));
  const cnyRateVnd = parseFloat(getNetlifyEnv('CNY_RATE_VND', '3700'));
  const markupTier1Percent = parseFloat(getNetlifyEnv('MARKUP_TIER1_PERCENT', '10'));
  const markupTier2Percent = parseFloat(getNetlifyEnv('MARKUP_TIER2_PERCENT', '13'));

  console.log('[sync-china-stock-background] Starting full 3-shop China stock collection...');

  const { accounts, sourceStats, totalTargetPages, totalFailedPages, elapsedMs } = await collectChinaStock({
    fetchAll: true,
    concurrency: 2,
    batchDelayMs: 800,
    mirrorPages: 15,
    cnyRateThb,
    cnyRateVnd,
    markupTier1Percent,
    markupTier2Percent
  });

  console.log(
    '[sync-china-stock-background] Collected accounts:',
    accounts.length,
    'failedPages:',
    `${totalFailedPages}/${totalTargetPages}`,
    'in',
    Math.round(elapsedMs / 1000),
    's',
    JSON.stringify(sourceStats)
  );

  const failureRatio = totalTargetPages > 0 ? totalFailedPages / totalTargetPages : 1;
  if (!Array.isArray(accounts) || accounts.length < 8000 || failureRatio > 0.15) {
    console.error(
      `[sync-china-stock-background] Safety abort: collected ${accounts?.length || 0} accounts (< 8000) or too many failed pages (${totalFailedPages}/${totalTargetPages}). Keeping existing inventory untouched.`
    );
    return;
  }

  const jsonString = JSON.stringify(accounts);
  const result = await commitFileToGitHub({
    token: githubToken,
    owner,
    repo,
    branch,
    filePath,
    contentString: jsonString,
    commitMessage: `chore(stock): cloud auto-sync live China inventory (${accounts.length} accounts) [skip ci]`
  });

  try {
    await resetFirestoreSoldIds(accounts.length);
    console.log('[sync-china-stock-background] Reset Firestore china_sync/sold_ids.');
  } catch (err) {
    console.warn('[sync-china-stock-background] Firestore sold_ids reset failed:', err.message);
  }

  const totalSec = Math.round((Date.now() - startedAt) / 1000);
  console.log('[sync-china-stock-background] Completed in', totalSec, 's:', JSON.stringify(result));
};

export const config = {
  background: true
};
