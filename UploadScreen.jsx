import React, { useState, useRef } from 'react';
import { UploadCloud, FileCheck2 } from 'lucide-react';
import { parseCSVRaw, guessHasHeader, toObjectRows, headerFingerprint } from './csvReader.js';
import { buildTransactions } from './classify.js';
import ColumnMapping from './ColumnMapping.jsx';
import { toMan } from './BudgetGauge.jsx';

export default function UploadScreen({ categories, rules, templates, onSaveTemplate, onImport }) {
  const [issuer, setIssuer] = useState('tokyu');
  const [cardLabel, setCardLabel] = useState('');
  const [dragging, setDragging] = useState(false);
  const [pending, setPending] = useState(null); // { rawRows, hasHeaderGuess, fingerprint }
  const [lastResult, setLastResult] = useState(null);
  const inputRef = useRef(null);

  async function handleFile(file) {
    if (!file) return;
    const { rows: rawRows } = await parseCSVRaw(file);
    if (rawRows.length === 0) return;

    const hasHeaderGuess = guessHasHeader(rawRows);
    const { headers } = toObjectRows(rawRows, hasHeaderGuess);
    const firstDataRow = hasHeaderGuess ? rawRows[1] : rawRows[0];
    const fingerprint = headerFingerprint(headers, hasHeaderGuess, firstDataRow);
    const existingTemplate = templates.find(
      (t) => t.fingerprint === fingerprint && t.issuer === issuer
    );

    if (existingTemplate) {
      const { rows } = toObjectRows(rawRows, existingTemplate.hasHeader);
      finishImport(rows, existingTemplate.mapping);
    } else {
      setPending({ rawRows, hasHeaderGuess, fingerprint });
    }
  }

  function finishImport(rows, mapping) {
    const { transactions: txs, newCategories } = buildTransactions({
      rows,
      mapping,
      issuer,
      cardLabel,
      categories,
      rules,
    });
    onImport(txs, newCategories);
    const total = txs.reduce((s, t) => s + t.amount, 0);
    const dates = txs.map((t) => t.date).filter(Boolean).sort();
    setLastResult({
      count: txs.length,
      total,
      from: dates[0],
      to: dates[dates.length - 1],
      uncategorized: txs.filter((t) => t.categorySource === 'uncategorized').length,
    });
    setPending(null);
  }

  function handleMappingSave({ templateName, mapping, hasHeader }) {
    onSaveTemplate({
      id: `tpl-${Date.now()}`,
      name: templateName,
      issuer,
      fingerprint: pending.fingerprint,
      mapping,
      hasHeader,
    });
    const { rows } = toObjectRows(pending.rawRows, hasHeader);
    finishImport(rows, mapping);
  }

  return (
    <div>
      <div className="page-header">
        <h1>CSV取り込み</h1>
        <p>東急カード・楽天カードの明細CSVをアップロードします。データはブラウザ内にのみ保存されます。</p>
      </div>

      <div className="card">
        <div className="section-label">カード情報</div>
        <div style={{ display: 'flex', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            発行会社
            <select value={issuer} onChange={(e) => setIssuer(e.target.value)}>
              <option value="tokyu">東急カード</option>
              <option value="rakuten">楽天カード</option>
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
            カード名義・呼び名(任意, 例: 滋 ClubQ / 裕香 楽天)
            <input
              type="text"
              value={cardLabel}
              onChange={(e) => setCardLabel(e.target.value)}
              placeholder="未入力の場合は発行会社名を使用"
            />
          </label>
        </div>

        <div
          className={'dropzone' + (dragging ? ' drag' : '')}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          onClick={() => inputRef.current?.click()}
        >
          <UploadCloud size={28} style={{ marginBottom: 8 }} />
          <div>CSVファイルをドラッグ&ドロップ、またはクリックして選択</div>
          <input
            ref={inputRef}
            type="file"
            accept=".csv"
            style={{ display: 'none' }}
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
        </div>
      </div>

      {lastResult && (
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <FileCheck2 color="var(--color-moss)" />
            <strong>取り込み完了</strong>
          </div>
          <hr className="hairline" />
          <div style={{ display: 'flex', gap: 32 }}>
            <div>
              <div className="section-label">件数</div>
              {lastResult.count}件
            </div>
            <div>
              <div className="section-label">合計金額</div>
              <span className="num">{toMan(lastResult.total)}万円</span>
            </div>
            <div>
              <div className="section-label">期間</div>
              {lastResult.from} 〜 {lastResult.to}
            </div>
            <div>
              <div className="section-label">「その他」件数</div>
              {lastResult.uncategorized}件
              {lastResult.uncategorized > 0 && (
                <span style={{ color: 'var(--color-ink-soft)', fontSize: 11 }}>
                  {' '}
                  (明細・再分類画面で振り分けてください)
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="section-label">保存済みテンプレート</div>
        {templates.length === 0 ? (
          <div style={{ color: 'var(--color-ink-soft)', fontSize: 13 }}>まだありません。</div>
        ) : (
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {templates.map((t) => (
              <li key={t.id} style={{ fontSize: 13, marginBottom: 4 }}>
                <span className="pill neutral">{t.issuer === 'tokyu' ? '東急' : '楽天'}</span>{' '}
                {t.name}
              </li>
            ))}
          </ul>
        )}
      </div>

      {pending && (
        <ColumnMapping
          rawRows={pending.rawRows}
          initialHasHeader={pending.hasHeaderGuess}
          issuer={issuer}
          onCancel={() => setPending(null)}
          onSave={handleMappingSave}
        />
      )}
    </div>
  );
}
