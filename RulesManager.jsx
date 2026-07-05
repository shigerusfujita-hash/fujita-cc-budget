import React, { useState } from 'react';
import { Trash2, Plus } from 'lucide-react';

export default function RulesManager({
  rules,
  categories,
  budget,
  onUpdateBudget,
  onAddRule,
  onDeleteRule,
  onUpdateCategoryType,
  onAddCategory,
}) {
  const [newRule, setNewRule] = useState({
    scope: 'tokyu',
    matchType: 'contains',
    pattern: '',
    category: categories[0]?.name || '',
  });
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryType, setNewCategoryType] = useState('経常');

  const sortedRules = [...rules].sort((a, b) => b.priority - a.priority);

  return (
    <div>
      <div className="page-header">
        <h1>カテゴリ・ルール管理</h1>
        <p>東急カードの店名→カテゴリ マッピングルールと、経常/特別費の分類定義を管理します。</p>
      </div>

      <div className="card">
        <div className="section-label">予算設定</div>
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            経常費用 上限(万円/月)
            <input
              type="number"
              style={{ width: 100 }}
              value={budget.regularLimitAmount}
              onChange={(e) => onUpdateBudget({ regularLimitAmount: Number(e.target.value) || 0 })}
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            特別費 管理方法
            <select
              value={budget.specialLimitType}
              onChange={(e) =>
                onUpdateBudget({
                  specialLimitType: e.target.value,
                  specialLimitAmount: e.target.value === 'annual' ? 60 : 5,
                })
              }
            >
              <option value="monthly">月次目安</option>
              <option value="annual">年間予算</option>
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            特別費 上限({budget.specialLimitType === 'annual' ? '万円/年' : '万円/月'})
            <input
              type="number"
              style={{ width: 100 }}
              value={budget.specialLimitAmount}
              onChange={(e) => onUpdateBudget({ specialLimitAmount: Number(e.target.value) || 0 })}
            />
          </label>
        </div>
      </div>

      <div className="card">
        <div className="section-label">ルールを追加</div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            対象
            <select
              value={newRule.scope}
              onChange={(e) => setNewRule({ ...newRule, scope: e.target.value })}
            >
              <option value="tokyu">東急カード</option>
              <option value="rakuten">楽天カード</option>
              <option value="all">両方</option>
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            一致方法
            <select
              value={newRule.matchType}
              onChange={(e) => setNewRule({ ...newRule, matchType: e.target.value })}
            >
              <option value="contains">店名に含む</option>
              <option value="exact">完全一致</option>
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, flex: 1 }}>
            店名パターン
            <input
              type="text"
              value={newRule.pattern}
              onChange={(e) => setNewRule({ ...newRule, pattern: e.target.value })}
              placeholder="例: コナミスポーツ"
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            カテゴリ
            <select
              value={newRule.category}
              onChange={(e) => setNewRule({ ...newRule, category: e.target.value })}
            >
              {categories.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <button
            className="btn primary"
            disabled={!newRule.pattern.trim()}
            onClick={() => {
              const category = categories.find((c) => c.name === newRule.category);
              onAddRule({
                ...newRule,
                pattern: newRule.pattern.trim(),
                expenseType: category?.expenseType || '経常',
              });
              setNewRule({ ...newRule, pattern: '' });
            }}
          >
            <Plus size={14} /> 追加
          </button>
        </div>
      </div>

      <div className="card">
        <div className="section-label">登録済みルール({sortedRules.length}件)</div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>優先度</th>
                <th>対象</th>
                <th>一致方法</th>
                <th>パターン</th>
                <th>カテゴリ</th>
                <th>由来</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {sortedRules.map((r) => (
                <tr key={r.id}>
                  <td>{r.priority}</td>
                  <td>{r.scope === 'all' ? '両方' : r.scope === 'tokyu' ? '東急' : '楽天'}</td>
                  <td>{r.matchType === 'contains' ? '含む' : '完全一致'}</td>
                  <td>{r.pattern}</td>
                  <td>{r.category}</td>
                  <td>
                    <span className={'pill ' + (r.source === 'learned' ? 'brass' : 'neutral')}>
                      {r.source === 'learned' ? '学習' : '初期'}
                    </span>
                  </td>
                  <td>
                    <button className="btn small" onClick={() => onDeleteRule(r.id)}>
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="section-label">カテゴリ一覧と経常/特別の分類</div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>カテゴリ</th>
                <th>分類</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.name}>
                  <td>{c.name}</td>
                  <td>
                    <select
                      value={c.expenseType}
                      onChange={(e) => onUpdateCategoryType(c.name, e.target.value)}
                    >
                      <option value="経常">経常費用</option>
                      <option value="特別">特別費</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <hr className="hairline" />

        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, flex: 1 }}>
            新しいカテゴリ名
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="例: 医療費(歯科)"
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            分類
            <select value={newCategoryType} onChange={(e) => setNewCategoryType(e.target.value)}>
              <option value="経常">経常費用</option>
              <option value="特別">特別費</option>
            </select>
          </label>
          <button
            className="btn primary"
            disabled={!newCategoryName.trim()}
            onClick={() => {
              onAddCategory({ name: newCategoryName.trim(), expenseType: newCategoryType, system: false });
              setNewCategoryName('');
            }}
          >
            <Plus size={14} /> カテゴリ追加
          </button>
        </div>
      </div>
    </div>
  );
}
