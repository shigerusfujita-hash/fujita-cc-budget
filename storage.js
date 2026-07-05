// 家計簿アプリの永続化レイヤー。
// Safari含む通常ブラウザで動かす前提のため localStorage を使用する。
const NS = 'fujita-cc-budget:v1:';

export function loadJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(NS + key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch (e) {
    console.warn('storage load failed', key, e);
    return fallback;
  }
}

export function saveJSON(key, value) {
  try {
    window.localStorage.setItem(NS + key, JSON.stringify(value));
    return true;
  } catch (e) {
    console.error('storage save failed', key, e);
    return false;
  }
}

export function removeKey(key) {
  window.localStorage.removeItem(NS + key);
}

export const KEYS = {
  TRANSACTIONS: 'transactions',
  RULES: 'rules',
  CATEGORIES: 'categories',
  BUDGET: 'budget',
  CSV_TEMPLATES: 'csv-templates',
};
