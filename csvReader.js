import Papa from 'papaparse';

// 東急/楽天カードのCSVはShift-JIS書き出しのことが多いため、
// UTF-8として厳密デコードを試し、失敗したらShift-JISにフォールバックする。
async function decodeFileText(file) {
  const buf = await file.arrayBuffer();
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch (e) {
    try {
      return new TextDecoder('shift-jis').decode(buf);
    } catch (e2) {
      // 最終手段: 文字化けを許容してUTF-8で読む
      return new TextDecoder('utf-8').decode(buf);
    }
  }
}

/**
 * CSVファイルを「生の行(配列の配列)」としてパースする。
 * 東急カードのようにヘッダー行が存在しないCSVもあるため、
 * ここではヘッダーの有無を仮定しない。
 */
export async function parseCSVRaw(file) {
  const text = await decodeFileText(file);
  const result = Papa.parse(text, { skipEmptyLines: true });
  const rows = result.data.filter((r) => r.some((cell) => (cell ?? '').toString().trim() !== ''));
  return { rows, errors: result.errors };
}

/** 1行目が日付そのものに見える場合はヘッダー無しと推測する(東急カード形式)。 */
export function guessHasHeader(rows) {
  if (!rows || rows.length === 0) return true;
  const first = rows[0];
  const looksLikeDate = (v) => /^\d{4}[/\-]\d{1,2}[/\-]\d{1,2}/.test((v ?? '').toString().trim());
  if (first.some(looksLikeDate)) return false;
  return true;
}

/**
 * 生の行データを、ヘッダーの有無に応じて {headers, rows(オブジェクト配列)} に変換する。
 * ヘッダーが無い場合は "列1","列2"... という名前を割り当てる。
 */
export function toObjectRows(rawRows, hasHeader) {
  if (rawRows.length === 0) return { headers: [], rows: [] };
  const width = Math.max(...rawRows.map((r) => r.length));
  const headers = hasHeader
    ? rawRows[0].map((h, i) => (h ?? '').toString().trim() || `列${i + 1}`)
    : Array.from({ length: width }, (_, i) => `列${i + 1}`);
  const dataRows = hasHeader ? rawRows.slice(1) : rawRows;
  const rows = dataRows.map((r) => {
    const obj = {};
    headers.forEach((h, i) => {
      obj[h] = r[i] ?? '';
    });
    return obj;
  });
  return { headers, rows };
}

/**
 * ヘッダーの並びから「フォーマット指紋」を作る。
 * 同一フォーマットのCSVを次回以降自動認識するために使う。
 * ヘッダー無しCSVの場合は列数+先頭行の値パターンを指紋に使う。
 */
export function headerFingerprint(headers, hasHeader, firstDataRow) {
  if (hasHeader) {
    return 'H:' + headers.map((h) => h.trim()).sort().join('|');
  }
  return 'N:' + headers.length + ':' + (firstDataRow ? firstDataRow.length : 0);
}

