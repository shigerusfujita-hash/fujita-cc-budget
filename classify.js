import { findMatchingRule } from './rules.js';

let txIdCounter = 1;
function nextTxId() {
  return `tx-${Date.now()}-${txIdCounter++}`;
}

function toNumber(raw) {
  if (raw === null || raw === undefined) return 0;
  const normalized = String(raw).normalize('NFKC');
  const cleaned = normalized.replace(/[¥,\s円]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function normalizeText(raw) {
  // 東急カードの店名は全角英字("ＰＡＳＭＯ")で来ることがあるため、
  // NFKC正規化で半角に揃えてからルール照合・表示に使う。
  return (raw ?? '').toString().normalize('NFKC').trim();
}

function toISODate(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  // よくある表記ゆれを吸収: 2026/07/04, 2026-07-04, 2026年7月4日
  const m1 = s.match(/^(\d{4})[/\-年](\d{1,2})[/\-月](\d{1,2})/);
  if (m1) {
    const [, y, mo, d] = m1;
    return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  }
  return '';
}

/**
 * CSVの生行データを、列マッピングテンプレートに従って Transaction 配列に変換する。
 *
 * mapping = { date, store, amount, holder, category(任意) }
 * issuer = "tokyu" | "rakuten"
 */
export function buildTransactions({ rows, mapping, issuer, cardLabel, categories, rules }) {
  const categoryByName = new Map(categories.map((c) => [c.name, c]));
  const newCategoryNames = new Map(); // CSV由来で未知のカテゴリを収集し、呼び出し元でマスタに自動登録する

  const transactions = rows
    .map((row) => {
      const storeName = normalizeText(row[mapping.store]);
      const rawAmount = toNumber(row[mapping.amount]);
      // negateAmount: true の場合「マイナス=支出」表記(楽天カード等)なので符号を反転して
      // 「プラス=支出」に統一する。返金等でCSV側が逆符号の行があれば、結果的にマイナスの
      // 支出(=差し引き)として自然に集計される。
      const amount = mapping.negateAmount ? -rawAmount : rawAmount;
      const date = toISODate(row[mapping.date]);
      const holder = mapping.holder ? normalizeText(row[mapping.holder]) : '';
      const csvCategory = mapping.category ? normalizeText(row[mapping.category]) : '';

      if (!storeName && !amount) return null; // 空行ガード

      let category = '';
      let expenseType = '経常';
      let categorySource = 'manual';

      // 1. 楽天など、CSV自体にカテゴリが入っている場合はそのまま使う(仕様どおり)。
      //    マスタ未登録のカテゴリ名でも「その他」に落とさず、そのカテゴリ名を採用する。
      //    (未登録分は呼び出し元でカテゴリマスタに自動追加する)
      if (csvCategory) {
        category = csvCategory;
        expenseType = categoryByName.get(csvCategory)?.expenseType ?? '経常';
        categorySource = 'csv';
        if (!categoryByName.has(csvCategory)) {
          newCategoryNames.set(csvCategory, { name: csvCategory, expenseType: '経常', system: false });
        }
      }

      // 2. PASMOなどの共通ルール、および東急カードの店名ルールを適用
      //    (CSVカテゴリがあっても、PASMOのような優先ルールで上書きする)
      const rule = findMatchingRule(storeName, issuer, rules);
      if (rule && (!category || rule.priority >= 100 || rule.source === 'learned')) {
        category = rule.category;
        expenseType = rule.expenseType;
        categorySource = rule.source === 'learned' ? 'rule-learned' : 'rule-seed';
        if (!categoryByName.has(category) && !newCategoryNames.has(category)) {
          newCategoryNames.set(category, { name: category, expenseType, system: false });
        }
      }

      // 3. どちらでも決まらなければ「その他」に落とす
      if (!category) {
        category = 'その他';
        expenseType = categoryByName.get('その他')?.expenseType ?? '経常';
        categorySource = 'uncategorized';
      }

      return {
        id: nextTxId(),
        date,
        cardIssuer: issuer,
        cardLabel: cardLabel || (issuer === 'tokyu' ? '東急カード' : '楽天カード'),
        cardHolder: holder,
        storeName,
        amount,
        category,
        expenseType,
        categorySource,
        isBusinessExpense: category === '会社経費',
        reimbursement:
          category === '会社経費'
            ? { expectedAmount: 0, received: false }
            : null,
      };
    })
    .filter(Boolean);

  return { transactions, newCategories: Array.from(newCategoryNames.values()) };
}

/** 取引1件あたりの「家計への純負担額」。会社経費は回収予定額を差し引く。 */
export function netBurden(tx) {
  if (tx.isBusinessExpense && tx.reimbursement) {
    return Math.max(0, tx.amount - (tx.reimbursement.expectedAmount || 0));
  }
  return tx.amount;
}

export function monthKeyOf(tx) {
  return tx.date ? tx.date.slice(0, 7) : '不明';
}
