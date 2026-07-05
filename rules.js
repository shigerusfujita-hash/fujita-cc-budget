// 店名 → カテゴリ の分類ルール。
// scope: "tokyu" | "rakuten" | "all" -- どちらのカードに適用するか
// matchType: "contains" | "exact"
// priority: 数字が大きいほど優先(手動修正から生まれたルールは高優先度にする)

let ruleIdCounter = 1;
function nextId() {
  return `rule-${Date.now()}-${ruleIdCounter++}`;
}

export const SEED_RULES = [
  {
    id: 'seed-pasmo',
    scope: 'all',
    matchType: 'contains',
    pattern: 'PASMO',
    category: 'PASMOチャージ',
    expenseType: '経常',
    priority: 100,
    source: 'seed',
  },
  {
    id: 'seed-zozo',
    scope: 'tokyu',
    matchType: 'contains',
    pattern: 'ZOZOTOWN',
    category: '衣服',
    expenseType: '経常',
    priority: 10,
    source: 'seed',
  },
  {
    id: 'seed-fitness',
    scope: 'tokyu',
    matchType: 'contains',
    pattern: 'フィットネス&スパ',
    category: 'フィットネス',
    expenseType: '経常',
    priority: 10,
    source: 'seed',
  },
  {
    id: 'seed-kumon',
    scope: 'tokyu',
    matchType: 'contains',
    pattern: '公文式教室',
    category: 'その他教育費',
    expenseType: '経常',
    priority: 10,
    source: 'seed',
  },
  {
    id: 'seed-konami',
    scope: 'tokyu',
    matchType: 'contains',
    pattern: 'コナミスポーツ',
    category: 'その他教育費',
    expenseType: '経常',
    priority: 10,
    source: 'seed',
  },
];

export function loadRules(saved) {
  if (!saved || saved.length === 0) return SEED_RULES;
  const ids = new Set(saved.map((r) => r.id));
  const merged = [...saved];
  SEED_RULES.forEach((r) => {
    if (!ids.has(r.id)) merged.push(r);
  });
  return merged;
}

/**
 * 店名にマッチするルールの中から最優先のものを返す。
 */
export function findMatchingRule(storeName, issuer, rules) {
  const candidates = rules.filter((r) => {
    if (r.scope !== 'all' && r.scope !== issuer) return false;
    if (r.matchType === 'exact') return storeName.trim() === r.pattern.trim();
    return storeName.toUpperCase().includes(r.pattern.toUpperCase());
  });
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.priority - a.priority);
  return candidates[0];
}

/**
 * 手動再分類から「学習ルール」を新規作成する。
 * 店名の完全一致・そのカードのスコープに限定し、優先度は既存ルールより高くする。
 */
export function createLearnedRule({ storeName, issuer, category, expenseType, existingRules }) {
  const maxPriority = existingRules.reduce((m, r) => Math.max(m, r.priority), 0);
  return {
    id: nextId(),
    scope: issuer,
    matchType: 'exact',
    pattern: storeName.trim(),
    category,
    expenseType,
    priority: maxPriority + 1,
    source: 'learned',
  };
}
