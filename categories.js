// カテゴリマスタ初期値。
// 楽天カードのカテゴリ列は「そのまま利用」する方針のため、ここでは
// (1)実データに現れる可能性が高い代表的なカテゴリ、(2)特別費として明確に
// 分離しておきたいカテゴリ、(3)新設カテゴリ(フィットネス/PASMOチャージ等)
// のみを初期登録する。それ以外の楽天カテゴリ(食費・電車・WEBサービス等)は
// 初回取り込み時に自動的にマスタへ追加される(デフォルトは経常費用)。
export const DEFAULT_CATEGORIES = [
  // --- 経常費用 ---
  { name: '外食', expenseType: '経常', system: true },
  { name: '美容', expenseType: '経常', system: true },
  { name: '交際費', expenseType: '経常', system: true },
  { name: '水道光熱費', expenseType: '経常', system: true },
  { name: 'その他教育費', expenseType: '経常', system: false },
  { name: 'フィットネス', expenseType: '経常', system: false },
  { name: 'PASMOチャージ', expenseType: '経常', system: false },
  { name: 'その他', expenseType: '経常', system: true },
  // --- 特別費 ---
  { name: '家具', expenseType: '特別', system: true },
  { name: '旅行', expenseType: '特別', system: true },
  { name: '固定資産税・都市計画税', expenseType: '特別', system: true },
  { name: '自動車税・自動車重量税', expenseType: '特別', system: true },
  { name: '年会費', expenseType: '特別', system: true },
  { name: '会社経費', expenseType: '特別', system: true },
  { name: 'その他特別費', expenseType: '特別', system: false },
];

export function loadCategories(saved) {
  if (!saved || saved.length === 0) return DEFAULT_CATEGORIES;
  // 保存済みにデフォルトの新規カテゴリが無ければマージする(バージョンアップ対応)
  const names = new Set(saved.map((c) => c.name));
  const merged = [...saved];
  DEFAULT_CATEGORIES.forEach((c) => {
    if (!names.has(c.name)) merged.push(c);
  });
  return merged;
}
