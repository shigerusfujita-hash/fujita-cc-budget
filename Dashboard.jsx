import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import BudgetGauge, { toMan } from './BudgetGauge.jsx';
import { netBurden, monthKeyOf } from './classify.js';
import { CheckCircle2, AlertCircle } from 'lucide-react';

export default function Dashboard({ transactions, categories, budget }) {
  const months = useMemo(() => {
    const set = new Set(transactions.map(monthKeyOf).filter((m) => m !== '不明'));
    return Array.from(set).sort().reverse();
  }, [transactions]);

  const [month, setMonth] = useState(months[0] || '');
  const activeMonth = months.includes(month) ? month : months[0] || '';

  const monthTx = useMemo(
    () => transactions.filter((t) => monthKeyOf(t) === activeMonth),
    [transactions, activeMonth]
  );

  const { regularYen, specialYen, byCategory, cardTotal, classifiedTotal } = useMemo(() => {
    let regular = 0;
    let special = 0;
    let cardSum = 0;
    let classifiedSum = 0;
    const cat = new Map();

    monthTx.forEach((t) => {
      const burden = netBurden(t);
      cardSum += t.amount;
      classifiedSum += t.amount; // 検算は「請求額ベース」で行う(回収前提を混ぜない)
      if (t.expenseType === '経常') regular += burden;
      else special += burden;

      const prev = cat.get(t.category) || 0;
      cat.set(t.category, prev + burden);
    });

    const byCategoryArr = Array.from(cat.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    return {
      regularYen: regular,
      specialYen: special,
      byCategory: byCategoryArr,
      cardTotal: cardSum,
      classifiedTotal: classifiedSum,
    };
  }, [monthTx]);

  const yearToDateSpecialYen = useMemo(() => {
    if (budget.specialLimitType !== 'annual' || !activeMonth) return specialYen;
    const year = activeMonth.slice(0, 4);
    return transactions
      .filter((t) => monthKeyOf(t).startsWith(year) && monthKeyOf(t) <= activeMonth && t.expenseType === '特別')
      .reduce((s, t) => s + netBurden(t), 0);
  }, [transactions, activeMonth, budget.specialLimitType, specialYen]);

  const specialGaugeYen = budget.specialLimitType === 'annual' ? yearToDateSpecialYen : specialYen;
  const specialLimitYen = budget.specialLimitAmount;

  const diff = cardTotal - classifiedTotal;

  if (!activeMonth) {
    return (
      <div>
        <div className="page-header">
          <h1>月次ダッシュボード</h1>
        </div>
        <div className="card empty-state">まだ取り込まれた明細がありません。まずはCSV取り込みを行ってください。</div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1>月次ダッシュボード</h1>
          <p>経常費用・特別費の予算に対する進捗を確認します。</p>
        </div>
        <select value={activeMonth} onChange={(e) => setMonth(e.target.value)}>
          {months.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <div className="card">
        <BudgetGauge
          title={`経常費用(月次上限 ${budget.regularLimitAmount}万円)`}
          spentYen={regularYen}
          limitYen={budget.regularLimitAmount * 10000}
        />
        <hr className="hairline" />
        <BudgetGauge
          title={
            budget.specialLimitType === 'annual'
              ? `特別費(${activeMonth.slice(0, 4)}年 年初来累計 / 年間上限${budget.specialLimitAmount}万円)`
              : `特別費(月次目安 ${budget.specialLimitAmount}万円)`
          }
          spentYen={specialGaugeYen}
          limitYen={specialLimitYen * 10000}
          note={
            budget.specialLimitType === 'annual'
              ? `当月単体の特別費: ${toMan(specialYen)}万円`
              : undefined
          }
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="section-label">カテゴリ別内訳(万円・純負担ベース)</div>
          <div style={{ width: '100%', height: Math.max(220, byCategory.length * 28) }}>
            <ResponsiveContainer>
              <BarChart
                data={byCategory.map((c) => ({ ...c, man: Math.round((c.value / 10000) * 10) / 10 }))}
                layout="vertical"
                margin={{ left: 24 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => `${v}万円`} />
                <Bar dataKey="man" fill="var(--color-brass)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="section-label">カード合計と分類合計の検算</div>
          {diff === 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--color-moss)' }}>
              <CheckCircle2 size={18} />
              一致しています(差異 0円)
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--color-vermilion)' }}>
              <AlertCircle size={18} />
              差異があります({toMan(diff)}万円)
            </div>
          )}
          <hr className="hairline" />
          <table>
            <tbody>
              <tr>
                <td>カード請求ベース合計</td>
                <td className="num" style={{ textAlign: 'right' }}>{toMan(cardTotal)}万円</td>
              </tr>
              <tr>
                <td>カテゴリ分類の合計</td>
                <td className="num" style={{ textAlign: 'right' }}>{toMan(classifiedTotal)}万円</td>
              </tr>
              <tr className="total-row">
                <td>経常費用(純負担)</td>
                <td className="num" style={{ textAlign: 'right' }}>{toMan(regularYen)}万円</td>
              </tr>
              <tr className="total-row">
                <td>特別費(純負担)</td>
                <td className="num" style={{ textAlign: 'right' }}>{toMan(specialYen)}万円</td>
              </tr>
            </tbody>
          </table>
          <p style={{ fontSize: 11, color: 'var(--color-ink-soft)', marginTop: 10 }}>
            ※ 会社経費は回収予定額を差し引いた「純負担額」を経常/特別集計に使用しています。カード請求ベース合計は回収前の全額です。
          </p>
        </div>
      </div>
    </div>
  );
}
