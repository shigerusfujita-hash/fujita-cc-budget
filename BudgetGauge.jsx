import React from 'react';
import { Check, AlertTriangle } from 'lucide-react';

// 万円単位で表示する共通フォーマッタ
export function toMan(yen, digits = 1) {
  return (yen / 10000).toLocaleString('ja-JP', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export default function BudgetGauge({ title, spentYen, limitYen, note }) {
  const ratio = limitYen > 0 ? spentYen / limitYen : 0;
  const over = spentYen > limitYen;
  const pct = Math.min(100, ratio * 100);

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
      <div className={'hanko ' + (over ? 'warn' : 'ok')}>
        <div style={{ textAlign: 'center' }}>
          {over ? <AlertTriangle size={18} /> : <Check size={18} />}
          <div className="hanko-label">{over ? '超過' : '順調'}</div>
        </div>
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span className="section-label" style={{ marginBottom: 0 }}>
            {title}
          </span>
          <span className="num" style={{ fontSize: 13 }}>
            <strong>{toMan(spentYen)}</strong>万円 / {toMan(limitYen, 0)}万円
          </span>
        </div>
        <div className="gauge-track">
          <div
            className={'gauge-fill ' + (over ? 'warn' : 'ok')}
            style={{ width: pct + '%' }}
          />
        </div>
        {note && (
          <div style={{ fontSize: 11, color: 'var(--color-ink-soft)', marginTop: 6 }}>{note}</div>
        )}
      </div>
    </div>
  );
}
