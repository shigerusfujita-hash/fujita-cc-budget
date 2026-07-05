const DATE_RE = /^\d{4}[/\-]\d{1,2}[/\-]\d{1,2}/;

function sample(rows, header, n = 15) {
  return rows
    .slice(0, n)
    .map((r) => (r[header] ?? '').toString().trim())
    .filter((v) => v !== '');
}

function isNumericColumn(values) {
  if (values.length === 0) return false;
  return values.every((v) => {
    const cleaned = v.replace(/[¥,\s円]/g, '');
    return cleaned !== '' && !isNaN(Number(cleaned));
  });
}

function isDateColumn(values) {
  if (values.length === 0) return false;
  return values.every((v) => DATE_RE.test(v));
}

/**
 * ヘッダー名がある場合は名前から、無い場合(列1,列2...)は値のパターンから
 * 列マッピングの初期値を推測する。
 */
export function guessColumnMapping(headers, rows, hasHeader) {
  if (hasHeader) {
    const guess = (candidates) => headers.find((h) => candidates.some((c) => h.includes(c))) || '';
    return {
      date: guess(['利用日', 'ご利用日', '日付']),
      store: guess(['利用先', 'ご利用店名', '店名', '内容', '摘要']),
      amount: guess(['金額', 'ご利用金額']),
      holder: guess(['利用者', '名義', 'カード名義']),
      category: guess(['カテゴリ']),
    };
  }

  // ヘッダー無し(位置ベースで推測)
  const colStats = headers.map((h) => {
    const values = sample(rows, h);
    return {
      header: h,
      values,
      isDate: isDateColumn(values),
      isNumeric: isNumericColumn(values),
      uniqueCount: new Set(values).size,
      avgLen: values.reduce((s, v) => s + v.length, 0) / (values.length || 1),
    };
  });

  const dateCol = colStats.find((c) => c.isDate)?.header || '';
  const numericCols = colStats.filter((c) => c.isNumeric && c.header !== dateCol);
  const amountCol = numericCols[0]?.header || '';

  // 名義列っぽさ: 数値でも日付でもなく、値の種類が少なく(同じ表記が繰り返し出る)、
  // かつ「ご本人」「ご家族」のような短い定型語であることが多いため、
  // 候補の中では平均文字数が最も短いものを名義列と推測する。
  const holderCandidates = colStats.filter(
    (c) => c.header !== dateCol && c.header !== amountCol && !c.isNumeric && c.uniqueCount > 0 && c.uniqueCount <= 6
  );
  holderCandidates.sort((a, b) => a.avgLen - b.avgLen);
  const holderCol = holderCandidates[0] && holderCandidates[0].avgLen <= 6 ? holderCandidates[0].header : '';

  // 店名列っぽさ: 残った列の中で最も文字列が長い(=情報量が多い)もの
  const storeCandidates = colStats.filter(
    (c) => c.header !== dateCol && c.header !== amountCol && c.header !== holderCol && !c.isNumeric
  );
  storeCandidates.sort((a, b) => b.avgLen - a.avgLen);
  const storeCol = storeCandidates[0]?.header || '';

  return { date: dateCol, store: storeCol, amount: amountCol, holder: holderCol, category: '' };
}

/**
 * 金額列の符号の向き(支出がマイナス表記かどうか)を推測する。
 */
export function guessNegateAmount(rows, amountHeader) {
  if (!amountHeader) return false;
  const values = sample(rows, amountHeader, 30).map((v) => Number(v.replace(/[¥,\s円]/g, '')));
  const negatives = values.filter((v) => v < 0).length;
  return negatives > values.length / 2; // 過半数がマイナスなら「支出=マイナス」と判断
}
