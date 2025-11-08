"use client";

import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "expenses-v1";

function loadExpenses() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((e) => ({
      ...e,
      amount: Number(e.amount) || 0
    }));
  } catch {
    return [];
  }
}

function saveExpenses(expenses) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

function formatCurrency(amount) {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

function getMonthKey(dateStr) {
  const d = new Date(dateStr);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function Page() {
  const [expenses, setExpenses] = useState([]);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [filterMonth, setFilterMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  useEffect(() => {
    setExpenses(loadExpenses());
  }, []);

  useEffect(() => {
    saveExpenses(expenses);
  }, [expenses]);

  const totals = useMemo(() => {
    const total = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const monthTotal = expenses
      .filter((e) => getMonthKey(e.date) === filterMonth)
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);
    return { total, monthTotal };
  }, [expenses, filterMonth]);

  const filtered = useMemo(() => {
    return expenses
      .filter((e) => (filterMonth ? getMonthKey(e.date) === filterMonth : true))
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [expenses, filterMonth]);

  function resetForm() {
    setDate(new Date().toISOString().slice(0, 10));
    setCategory("");
    setDescription("");
    setAmount("");
  }

  function addExpense(e) {
    e.preventDefault();
    const amt = parseFloat(String(amount).replace(/,/g, ""));
    if (!isFinite(amt) || amt <= 0) return;
    const newItem = {
      id: crypto.randomUUID(),
      date,
      category: category || "General",
      description: description || "",
      amount: +amt.toFixed(2)
    };
    setExpenses((prev) => [newItem, ...prev]);
    resetForm();
  }

  function removeExpense(id) {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }

  function clearAll() {
    if (!confirm("Clear all expenses?")) return;
    setExpenses([]);
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(expenses, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `expenses-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJson(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const data = JSON.parse(String(fr.result || "[]"));
        if (Array.isArray(data)) {
          setExpenses(
            data
              .filter((d) => d && d.date && d.amount != null)
              .map((d) => ({
                id: d.id || crypto.randomUUID(),
                date: d.date,
                category: d.category || "General",
                description: d.description || "",
                amount: Number(d.amount) || 0
              }))
          );
        }
      } catch {}
      event.target.value = "";
    };
    fr.readAsText(file);
  }

  return (
    <div className="page">
      <section className="summary">
        <div className="card">
          <div className="card-label">This Month</div>
          <div className="card-value">{formatCurrency(totals.monthTotal)}</div>
        </div>
        <div className="card">
          <div className="card-label">All Time</div>
          <div className="card-value">{formatCurrency(totals.total)}</div>
        </div>
        <div className="card">
          <div className="card-label">Items</div>
          <div className="card-value">{expenses.length}</div>
        </div>
      </section>

      <section className="controls">
        <form className="form" onSubmit={addExpense}>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          <input type="text" placeholder="Category" value={category} onChange={(e) => setCategory(e.target.value)} />
          <input type="text" placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
          <input
            type="number"
            step="0.01"
            min="0"
            placeholder="Amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          <button type="submit" className="primary">
            Add
          </button>
        </form>

        <div className="toolbar">
          <label className="month-filter">
            <span>Month</span>
            <input
              type="month"
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
            />
          </label>
          <div className="spacer" />
          <input id="importFile" type="file" accept="application/json" onChange={importJson} hidden />
          <button onClick={exportJson}>Export</button>
          <label htmlFor="importFile" className="button-like">Import</label>
          <button className="danger" onClick={clearAll}>Clear</button>
        </div>
      </section>

      <section className="table-section">
        <table>
          <thead>
            <tr>
              <th style={{width: 120}}>Date</th>
              <th style={{width: 140}}>Category</th>
              <th>Description</th>
              <th style={{width: 140, textAlign: 'right'}}>Amount</th>
              <th style={{width: 80}}></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((e) => (
              <tr key={e.id}>
                <td>{e.date}</td>
                <td>{e.category}</td>
                <td className="muted">{e.description}</td>
                <td style={{textAlign: 'right'}}>{formatCurrency(e.amount)}</td>
                <td>
                  <button className="link danger" onClick={() => removeExpense(e.id)}>Delete</button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="empty">No expenses yet</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
