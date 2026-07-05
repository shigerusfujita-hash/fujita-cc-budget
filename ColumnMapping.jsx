import React, { useMemo, useState } from 'react';
import { toObjectRows } from './csvReader.js';
import { guessColumnMapping, guessNegateAmount } from './columnGuess.js';

const FIELDS = [
  { key: 'date', label: '利用日', required: true },
  { key: 'store', label: '店名・利用先', required: true },
  { key: 'amount', label: '金額', required: true },
  { key: 'holder', label: '利用者(名義)', required: false },
  { key: 'category', label: 'カテゴリ(楽天のみ)', required: false },
];

export default function ColumnMapping({ rawRows, initialHasHeader, issuer, onSave, onCancel }) {
  const [templateName, setTemplateName] = useState(
    issuer === 'tokyu' ? '東急カード(新規フォーマット)' : '楽天カード(新規フォーマット)'
  );
  const [hasHeader, setHasHeader] = useState(initialHasHeader);

  const { headers, rows } = useMemo(() => toObjectRows(rawRows, hasHeader), [rawRows, hasHeader]);

  const [mapping, setMapping] = useState(() => guessColumnMapping(headers, rows, hasHeader));
  const [negateAmount, setNegateAmount] = useState(() =>
    guessNegateAmount(rows, mapping.amount)
  );

  // ヘッダー有無を切り替えたら、列の推測をやり直す
  function handleToggleHeader(next) {
    setHasHeader(next);
    const { headers: h2, rows: r2 } = toObjectRows(rawRows, next);
    const guessed = guessColumnMapping(h2, r2, next);
    setMapping(guessed);
    setNegateAmount(guessNegateAmount(r2, guessed.amount));
  }

  function handleAmountColumnChange(col) {
    setMapping({ ...mapping, amount: col });
    setNegateAmount(guessNegateAmount(rows, col));
  }

  const canSave = mapping.date && mapping.store && mapping.amount && templateName.trim();

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h3 style={{ marginBottom: 4 }}>CSV列の対応付け</h3>
        <p style={{ fontSize: 12.5, color: 'var(--color-ink-soft)', marginTop: 4 }}>
          初めて見るフォーマットのため、列の意味を一度だけ教えてください。テンプレートとして保存し、次回以降は自動で適用されます。
        </p>

        <div className="field-row">
          <label>テンプレート名</label>
          <input
            type="text"
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
            style={{ width: '100%' }}
          />
        </div>

        <div className="field-row">
          <label>先頭行はヘッダー?</label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={hasHeader}
              onChange={(e) => handleToggleHeader(e.target.checked)}
            />
            先頭行を項目名として扱う(東急カードは通常オフ)
          </label>
        </div>

        <hr className="hairline" />

        {FIELDS.map((f) => (
          <div className="field-row" key={f.key}>
            <label>
              {f.label}
              {f.required && <span style={{ color: 'var(--color-vermilion)' }}> *</span>}
            </label>
            <select
              value={mapping[f.key]}
              onChange={(e) =>
                f.key === 'amount'
                  ? handleAmountColumnChange(e.target.value)
                  : setMapping({ ...mapping, [f.key]: e.target.value })
              }
              style={{ width: '100%' }}
            >
              <option value="">(使用しない)</option>
              {headers.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>
        ))}

        {mapping.amount && (
          <div className="field-row">
            <label>金額の符号</label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
              <input
                type="checkbox"
                checked={negateAmount}
                onChange={(e) => setNegateAmount(e.target.checked)}
              />
              支出はマイナス表記になっている(楽天カード等)
            </label>
          </div>
        )}

        <div className="section-label" style={{ marginTop: 16 }}>
          プレビュー(先頭3行 / ヘッダー: {hasHeader ? 'あり' : 'なし'})
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {headers.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 3).map((row, i) => (
                <tr key={i}>
                  {headers.map((h) => (
                    <td key={h}>{String(row[h] ?? '')}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
          <button className="btn" onClick={onCancel}>
            キャンセル
          </button>
          <button
            className="btn primary"
            disabled={!canSave}
            onClick={() =>
              onSave({
                templateName: templateName.trim(),
                mapping: { ...mapping, negateAmount },
                hasHeader,
              })
            }
          >
            このテンプレートで取り込む
          </button>
        </div>
      </div>
    </div>
  );
}

