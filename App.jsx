import React, { useEffect, useState } from 'react';
import Nav from './Nav.jsx';
import UploadScreen from './UploadScreen.jsx';
import Dashboard from './Dashboard.jsx';
import MonthlyCompare from './MonthlyCompare.jsx';
import TransactionList from './TransactionList.jsx';
import RulesManager from './RulesManager.jsx';
import { loadJSON, saveJSON, KEYS } from './storage.js';
import { loadCategories, DEFAULT_CATEGORIES } from './categories.js';
import { loadRules } from './rules.js';
import { createLearnedRule } from './rules.js';

const DEFAULT_BUDGET = {
  regularLimitAmount: 30, // 万円/月
  specialLimitType: 'annual', // "monthly" | "annual" -- 特別費は年間予算での管理を基本とする
  specialLimitAmount: 60, // 年間60万円(月次目安は5万円)
};

export default function App() {
  const [view, setView] = useState('upload');
  const [transactions, setTransactions] = useState(() => loadJSON(KEYS.TRANSACTIONS, []));
  const [rules, setRules] = useState(() => loadRules(loadJSON(KEYS.RULES, [])));
  const [categories, setCategories] = useState(() => loadCategories(loadJSON(KEYS.CATEGORIES, DEFAULT_CATEGORIES)));
  const [templates, setTemplates] = useState(() => loadJSON(KEYS.CSV_TEMPLATES, []));
  const [budget, setBudget] = useState(() => loadJSON(KEYS.BUDGET, DEFAULT_BUDGET));

  useEffect(() => saveJSON(KEYS.TRANSACTIONS, transactions), [transactions]);
  useEffect(() => saveJSON(KEYS.RULES, rules), [rules]);
  useEffect(() => saveJSON(KEYS.CATEGORIES, categories), [categories]);
  useEffect(() => saveJSON(KEYS.CSV_TEMPLATES, templates), [templates]);
  useEffect(() => saveJSON(KEYS.BUDGET, budget), [budget]);

  function handleImport(newTxs, newCategories = []) {
    setTransactions((prev) => [...prev, ...newTxs]);
    if (newCategories.length > 0) {
      setCategories((prev) => {
        const known = new Set(prev.map((c) => c.name));
        const additions = newCategories.filter((c) => !known.has(c.name));
        return additions.length > 0 ? [...prev, ...additions] : prev;
      });
    }
  }

  function handleSaveTemplate(tpl) {
    setTemplates((prev) => [...prev, tpl]);
  }

  function handleReclassify(tx, newCategoryName) {
    const category = categories.find((c) => c.name === newCategoryName);
    if (!category) return;

    // 「その他」判定だった明細を手動で直した場合は、学習ルールを作成する
    const shouldLearn = tx.categorySource === 'uncategorized' || tx.categorySource === 'manual';
    let updatedRules = rules;
    if (shouldLearn && tx.storeName) {
      const learned = createLearnedRule({
        storeName: tx.storeName,
        issuer: tx.cardIssuer,
        category: newCategoryName,
        expenseType: category.expenseType,
        existingRules: rules,
      });
      updatedRules = [...rules, learned];
      setRules(updatedRules);
    }

    setTransactions((prev) =>
      prev.map((t) => {
        if (t.id !== tx.id && !(t.storeName === tx.storeName && t.cardIssuer === tx.cardIssuer && shouldLearn)) {
          return t;
        }
        // 学習ルールが作られた場合は、同じ店名の他の明細にも一括反映する
        return {
          ...t,
          category: newCategoryName,
          expenseType: category.expenseType,
          categorySource: shouldLearn ? 'rule-learned' : 'manual',
          isBusinessExpense: newCategoryName === '会社経費',
          reimbursement:
            newCategoryName === '会社経費'
              ? t.reimbursement || { expectedAmount: 0, received: false }
              : null,
        };
      })
    );
  }

  function handleUpdateReimbursement(tx, reimbursement) {
    setTransactions((prev) => prev.map((t) => (t.id === tx.id ? { ...t, reimbursement } : t)));
  }

  function handleAddRule(rule) {
    setRules((prev) => {
      const maxPriority = prev.reduce((m, r) => Math.max(m, r.priority), 0);
      return [
        ...prev,
        {
          id: `rule-${Date.now()}`,
          priority: maxPriority + 1,
          source: 'manual',
          ...rule,
        },
      ];
    });
  }

  function handleDeleteRule(id) {
    setRules((prev) => prev.filter((r) => r.id !== id));
  }

  function handleUpdateCategoryType(name, expenseType) {
    setCategories((prev) => prev.map((c) => (c.name === name ? { ...c, expenseType } : c)));
    setTransactions((prev) =>
      prev.map((t) => (t.category === name ? { ...t, expenseType } : t))
    );
  }

  function handleAddCategory(category) {
    setCategories((prev) => [...prev, category]);
  }

  return (
    <div className="app-shell">
      <Nav view={view} onChange={setView} />
      <div className="main">
        {view === 'upload' && (
          <UploadScreen
            categories={categories}
            rules={rules}
            templates={templates}
            onSaveTemplate={handleSaveTemplate}
            onImport={handleImport}
          />
        )}
        {view === 'dashboard' && (
          <Dashboard transactions={transactions} categories={categories} budget={budget} />
        )}
        {view === 'compare' && (
          <MonthlyCompare transactions={transactions} categories={categories} />
        )}
        {view === 'transactions' && (
          <TransactionList
            transactions={transactions}
            categories={categories}
            onReclassify={handleReclassify}
            onUpdateReimbursement={handleUpdateReimbursement}
          />
        )}
        {view === 'rules' && (
          <RulesManager
            rules={rules}
            categories={categories}
            budget={budget}
            onUpdateBudget={(patch) => setBudget((prev) => ({ ...prev, ...patch }))}
            onAddRule={handleAddRule}
            onDeleteRule={handleDeleteRule}
            onUpdateCategoryType={handleUpdateCategoryType}
            onAddCategory={handleAddCategory}
          />
        )}
      </div>
    </div>
  );
}
