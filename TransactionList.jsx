import React, { useMemo, useState } from 'react';
import { toMan } from './BudgetGauge.jsx';
import { netBurden, monthKeyOf } from './classify.js';

export default function TransactionList({
  transactions,
  categories,
  onReclassify,
  onUpdateReimbursement,
}) {
  const months = useMemo(() => {
    const set = new Set(transactions.map(monthKeyOf).filter((m) => m !== '不明'));
    return Array.from(set).sort().reverse();
  }, [transactions]);

  const [month, setMonth] = useState('all');
  const [holderFilter, setHolderFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [onlyOther, setOnlyOther] = useState(false);

  const holders = useMemo(
    () => Array.from(new Set(transactions.map((t) => t.cardHolder).filter(Boolean))),
    [transactions]
  );

  const filtered = useMemo(() => {
    return transactions
      .filter((t) => month === 'all' || monthKeyOf(t) === month)
      .filter((t) => holderFilter === 'all' || t.cardHolder === holderFilter)
      .filter((t) => categoryFilter === 'all' || t.category === categoryFilter)
      .filter((t) => !onlyOther || t.category === 'その他' || t.categorySource === 'uncategorized')
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [transactions, month, holderFilter, categoryFilter, onlyOther]);

  return (
    <div>
      <div className="page-header">
        <h1>明細・再分類</h1>
        <p>「その他」に分類された明細を正しいカテゴリに直せます。一度直すと同じ店名は次回から自動で分類されます。</p>
      </div>

      <div className="card">
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <select value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="all">全期間</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <select value={holderFilter} onChange={(e) => setHolderFilter(e.target.value)}>
            <option value="all">名義: すべて</option>
            {holders.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="all">カテゴリ: すべて</option>
            {categories.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
            <input type="checkbox" checked={onlyOther} onChange={(e) => setOnlyOther(e.target.checked)} />
            「その他」のみ表示
          </label>
          <span className="pill neutral" style={{ marginLeft: 'auto' }}>
            {filtered.length}件
          </span>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>日付</th>
                <th>カード</th>
                <th>名義</th>
                <th>店名</th>
                <th style={{ textAlign: 'right' }}>金額</th>
                <th>カテゴリ</th>
                <th>種別</th>
                <th>会社経費管理</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => (
                <TxRow
                  key={t.id}
                  tx={t}
                  categories={categories}
                  onReclassify={onReclassify}
                  onUpdateReimbursement={onUpdateReimbursement}
                />
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="empty-state">
                    該当する明細がありません。
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function TxRow({ tx, categories, onReclassify, onUpdateReimbursement }) {
  const wasUncertain = tx.categorySource === 'uncategorized';
  return (
    <tr>
      <td>{tx.date}</td>
      <td>{tx.cardLabel}</td>
      <td>{tx.cardHolder || '-'}</td>
      <td>{tx.storeName}</td>
      <td className="num" style={{ textAlign: 'right' }}>
        {toMan(tx.amount)}万円
      </td>
      <td>
        <select
          value={tx.category}
          onChange={(e) => onReclassify(tx, e.target.value)}
          style={{
            borderColor: wasUncertain ? 'var(--color-vermilion)' : undefined,
          }}
        >
          {categories.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
      </td>
      <td>
        <span className={'pill ' + (tx.expenseType === '経常' ? 'brass' : 'neutral')}>
          {tx.expenseType}
        </span>
      </td>
      <td>
        {tx.isBusinessExpense ? (
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--color-ink-soft)' }}>回収予定(円)</span>
            <input
              type="number"
              style={{ width: 90 }}
              value={tx.reimbursement?.expectedAmount ?? 0}
              onChange={(e) =>
                onUpdateReimbursement(tx, {
                  ...tx.reimbursement,
                  expectedAmount: Number(e.target.value) || 0,
                })
              }
            />
            <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11 }}>
              <input
                type="checkbox"
                checked={!!tx.reimbursement?.received}
                onChange={(e) =>
                  onUpdateReimbursement(tx, { ...tx.reimbursement, received: e.target.checked })
                }
              />
              回収済
            </label>
          </div>
        ) : (
          <span style={{ color: 'var(--color-ink-soft)', fontSize: 11 }}>-</span>
        )}
      </td>
    </tr>
  );
}
