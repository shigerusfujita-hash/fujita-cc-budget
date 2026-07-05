import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';
import { netBurden, monthKeyOf } from './classify.js';

const PALETTE = ['#c08a28', '#3e7b58', '#1c2b36', '#b23a2e', '#5b6b73', '#8a9a5b'];

export default function MonthlyCompare({ transactions, categories }) {
  const allMonths = useMemo(() => {
    const set = new Set(transactions.map(monthKeyOf).filter((m) => m !== '不明'));
    return Array.from(set).sort();
  }, [transactions]);

  const [selectedMonths, setSelectedMonths] = useState(allMonths.slice(-6));
  const activeMonths = selectedMonths.length ? selectedMonths : allMonths.slice(-6);

  const categoryNames = useMemo(() => categories.map((c) => c.name), [categories]);

  const chartData = useMemo(() => {
    return activeMonths
      .slice()
      .sort()
      .map((m) => {
        const row = { month: m };
        categoryNames.forEach((c) => (row[c] = 0));
        transactions
          .filter((t) => monthKeyOf(t) === m)
          .forEach((t) => {
            row[t.category] = (row[t.category] || 0) + netBurden(t) / 10000;
          });
        Object.keys(row).forEach((k) => {
          if (k !== 'month') row[k] = Math.round(row[k] * 10) / 10;
        });
        return row;
      });
  }, [activeMonths, transactions, categoryNames]);

  const trendData = useMemo(() => {
    return activeMonths
      .slice()
      .sort()
      .map((m) => {
        const monthTx = transactions.filter((t) => monthKeyOf(t) === m);
        const regular = monthTx
          .filter((t) => t.expenseType === '経常')
          .reduce((s, t) => s + netBurden(t), 0);
        const special = monthTx
          .filter((t) => t.expenseType === '特別')
          .reduce((s, t) => s + netBurden(t), 0);
        return { month: m, 経常費用: Math.round((regular / 10000) * 10) / 10, 特別費: Math.round((special / 10000) * 10) / 10 };
      });
  }, [activeMonths, transactions]);

  const topCategories = useMemo(() => {
    const totals = new Map();
    chartData.forEach((row) => {
      categoryNames.forEach((c) => {
        totals.set(c, (totals.get(c) || 0) + (row[c] || 0));
      });
    });
    return Array.from(totals.entries())
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name]) => name);
  }, [chartData, categoryNames]);

  return (
    <div>
      <div className="page-header">
        <h1>月間比較</h1>
        <p>カテゴリ別・経常/特別費の月次推移を比較します。</p>
      </div>

      <div className="card">
        <div className="section-label">表示する月を選択</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {allMonths.map((m) => {
            const active = activeMonths.includes(m);
            return (
              <button
                key={m}
                className={'pill ' + (active ? 'brass' : 'neutral')}
                style={{ border: 'none' }}
                onClick={() =>
                  setSelectedMonths((prev) =>
                    prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
                  )
                }
              >
                {m}
              </button>
            );
          })}
        </div>
      </div>

      <div className="card">
        <div className="section-label">経常費用・特別費の推移(万円)</div>
        <div style={{ width: '100%', height: 240 }}>
          <ResponsiveContainer>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => `${v}万円`} />
              <Legend />
              <Line type="monotone" dataKey="経常費用" stroke="var(--color-brass)" strokeWidth={2} />
              <Line type="monotone" dataKey="特別費" stroke="var(--color-vermilion)" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <div className="section-label">カテゴリ別 月次比較(上位6カテゴリ・万円)</div>
        <div style={{ width: '100%', height: 320 }}>
          <ResponsiveContainer>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => `${v}万円`} />
              <Legend />
              {topCategories.map((c, i) => (
                <Bar key={c} dataKey={c} fill={PALETTE[i % PALETTE.length]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
