import fs from 'fs';
import path from 'path';
import {
  isCharacterLevelMatchingAccount,
  isSkinWithLevelMatchingAccount,
  extractAccountCharacterLevels
} from './pubgSkinMatcher';

const HANNA = '33f48865-658e-4ecc-b531-a179440c3878';
const DORIAN = '7bd5fedb-f120-411b-a9e8-2a15f0f86357';
const EVE = 'f39eb62e-7481-4fe5-8f0a-96230ee0b268';

test('matches per-character Contender levels independently without gun level leakage', () => {
  const sample = {
    title_th: 'Lv.10 M416 Lv.5 ฮันน่า Hanna Lv.4 โดเรียน Dorian',
    gunLevel_th: 'Lv.10 M416 | Lv.5 ฮันน่า Hanna | Lv.4 โดเรียน Dorian'
  };

  expect(Array.from(extractAccountCharacterLevels(sample, HANNA))).toEqual([5]);
  expect(Array.from(extractAccountCharacterLevels(sample, DORIAN))).toEqual([4]);

  expect(isCharacterLevelMatchingAccount(HANNA, 5, sample)).toBe(true);
  expect(isCharacterLevelMatchingAccount(HANNA, 4, sample)).toBe(false);
  expect(isCharacterLevelMatchingAccount(DORIAN, 4, sample)).toBe(true);
  expect(isCharacterLevelMatchingAccount(DORIAN, 5, sample)).toBe(false);
});

test('word-bounds EVE so Level/Seven/Event never false-match and captures EVE Lv.6', () => {
  const nonEve = {
    title_th: 'Lv.5 Level 10 M416 Seven Server Event',
    gunLevel_th: ''
  };
  expect(
    isSkinWithLevelMatchingAccount({ id: EVE, name: 'EVE', keywords: ['eve'] }, null, nonEve)
  ).toBe(false);

  const realEve6 = {
    title_th: 'Lv.6 อีฟ Eve Lv.762 Beryl',
    gunLevel_th: ''
  };
  expect(isCharacterLevelMatchingAccount(EVE, 6, realEve6)).toBe(true);
  expect(isCharacterLevelMatchingAccount(EVE, 5, realEve6)).toBe(false);
});

test('matches real china_stock.json Contender levels accurately', () => {
  const jsonPath = path.resolve(__dirname, '../../public/data/china_stock.json');
  const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const arr = Array.isArray(raw) ? raw : (raw.accounts || raw.data || []);

  const hanna5 = arr.filter((acc) => isCharacterLevelMatchingAccount(HANNA, 5, acc)).length;
  const dorian5 = arr.filter((acc) => isCharacterLevelMatchingAccount(DORIAN, 5, acc)).length;
  const eve6 = arr.filter((acc) => isCharacterLevelMatchingAccount(EVE, 6, acc)).length;

  expect(hanna5).toBeGreaterThanOrEqual(90);
  expect(dorian5).toBeGreaterThanOrEqual(60);
  expect(eve6).toBeGreaterThanOrEqual(100);
});
