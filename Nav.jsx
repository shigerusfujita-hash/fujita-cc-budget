import React from 'react';
import { UploadCloud, LayoutDashboard, BarChart3, ListChecks, Settings } from 'lucide-react';

const ITEMS = [
  { key: 'upload', label: 'CSV取り込み', icon: UploadCloud },
  { key: 'dashboard', label: '月次ダッシュボード', icon: LayoutDashboard },
  { key: 'compare', label: '月間比較', icon: BarChart3 },
  { key: 'transactions', label: '明細・再分類', icon: ListChecks },
  { key: 'rules', label: 'カテゴリ・ルール管理', icon: Settings },
];

export default function Nav({ view, onChange }) {
  return (
    <div className="sidebar">
      <div className="sidebar-title">藤田家 家計簿</div>
      <div className="sidebar-sub">CREDIT CARD LEDGER</div>
      {ITEMS.map(({ key, label, icon: Icon }) => (
        <button
          key={key}
          className={'nav-item' + (view === key ? ' active' : '')}
          onClick={() => onChange(key)}
        >
          <Icon size={16} />
          {label}
        </button>
      ))}
    </div>
  );
}
