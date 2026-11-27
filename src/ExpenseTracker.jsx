import { useCallback, useEffect, useMemo, useState } from 'react';
import Header from './header.jsx';
import { CATEGORIES, validateExpense } from '../shared/expenses.js';
import { requestJson } from './api.js';
import './ExpenseTracker.css';

const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const currentMonth = () => today().slice(0, 7);
const emptyForm = () => ({ description: '', amount: '', category: CATEGORIES[0], date: today() });
const currency = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' });

function ExpenseTracker() {
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState({ total: 0, count: 0, categories: [] });
  const [filters, setFilters] = useState({ category: 'all', from: '', to: '', q: '', sort: 'newest' });
  const [month, setMonth] = useState(currentMonth);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState('');
  const [formError, setFormError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const filterQuery = useMemo(() => {
    const query = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) query.set(key, value);
    });
    return query.toString();
  }, [filters]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      requestJson(`/api/expenses?${filterQuery}`, { signal: controller.signal }),
      requestJson(`/api/summary?month=${encodeURIComponent(month)}`, { signal: controller.signal }),
    ])
      .then(([expenseResult, summaryResult]) => {
        setExpenses(expenseResult.expenses);
        setSummary(summaryResult);
        setPageError('');
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setPageError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filterQuery, month, refreshKey]);

  const resetForm = useCallback(() => {
    setForm(emptyForm());
    setEditingId(null);
    setFieldErrors({});
    setFormError('');
  }, []);

  function openNewForm() {
    resetForm();
    setFormOpen(true);
  }

  function editExpense(expense) {
    setEditingId(expense.id);
    setForm({
      description: expense.description,
      amount: String(expense.amount),
      category: expense.category,
      date: expense.date,
    });
    setFieldErrors({});
    setFormError('');
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function submitExpense(event) {
    event.preventDefault();
    const { errors, value } = validateExpense(form);
    setFieldErrors(errors);
    setFormError('');
    if (Object.keys(errors).length) return;

    setSaving(true);
    try {
      await requestJson(editingId ? `/api/expenses/${encodeURIComponent(editingId)}` : '/api/expenses', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(value),
      });
      setFormOpen(false);
      resetForm();
      setRefreshKey((key) => key + 1);
    } catch (error) {
      setFieldErrors(error.fields || {});
      setFormError(error.fields ? 'Please check the highlighted fields.' : error.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteExpense(expense) {
    if (!window.confirm(`Delete "${expense.description}"? This can’t be undone.`)) return;
    setPageError('');
    try {
      await requestJson(`/api/expenses/${encodeURIComponent(expense.id)}`, { method: 'DELETE' });
      setRefreshKey((key) => key + 1);
    } catch (error) {
      setPageError(error.message);
    }
  }

  function updateFilter(event) {
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  return (
    <div className="home-page expenses-page">
      <Header />
      <main className="expenses-main">
        <div className="expenses-heading">
          <div>
            <p className="eyebrow">YOUR SPENDING, AT A GLANCE</p>
            <h1>Expenses</h1>
            <p className="expenses-subtitle">Keep track of the little things and the bigger picture.</p>
          </div>
          <button className="button button-primary add-expense-button" onClick={openNewForm} type="button">
            <span aria-hidden="true">＋</span> Add expense
          </button>
        </div>

        {pageError && <p className="tracker-alert" role="alert">{pageError}</p>}

        {formOpen && (
          <section className="expense-form-card" aria-labelledby="expense-form-title">
            <div className="expense-form-heading">
              <div>
                <p className="eyebrow">{editingId ? 'UPDATE YOUR RECORD' : 'ADD TO YOUR TRACKER'}</p>
                <h2 id="expense-form-title">{editingId ? 'Edit expense' : 'New expense'}</h2>
              </div>
              <button className="icon-button" onClick={() => { setFormOpen(false); resetForm(); }} type="button" aria-label="Close expense form">×</button>
            </div>
            <form className="expense-form" onSubmit={submitExpense} noValidate>
              <label className="form-field form-description">
                Description
                <input
                  autoFocus
                  maxLength="80"
                  name="description"
                  onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                  placeholder="e.g. Weekly groceries"
                  value={form.description}
                  aria-invalid={Boolean(fieldErrors.description)}
                  aria-describedby={fieldErrors.description ? 'error-description' : undefined}
                />
                {fieldErrors.description && <span className="field-error" id="error-description">{fieldErrors.description}</span>}
              </label>
              <label className="form-field">
                Amount
                <span className="amount-input-wrap"><span aria-hidden="true">$</span><input
                  inputMode="decimal"
                  name="amount"
                  onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))}
                  placeholder="0.00"
                  type="number"
                  min="0.01"
                  max="1000000"
                  step="0.01"
                  value={form.amount}
                  aria-invalid={Boolean(fieldErrors.amount)}
                  aria-describedby={fieldErrors.amount ? 'error-amount' : undefined}
                /></span>
                {fieldErrors.amount && <span className="field-error" id="error-amount">{fieldErrors.amount}</span>}
              </label>
              <label className="form-field">
                Category
                <select
                  name="category"
                  onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
                  value={form.category}
                  aria-invalid={Boolean(fieldErrors.category)}
                  aria-describedby={fieldErrors.category ? 'error-category' : undefined}
                >
                  {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
                </select>
                {fieldErrors.category && <span className="field-error" id="error-category">{fieldErrors.category}</span>}
              </label>
              <label className="form-field">
                Date
                <input
                  name="date"
                  onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))}
                  type="date"
                  value={form.date}
                  aria-invalid={Boolean(fieldErrors.date)}
                  aria-describedby={fieldErrors.date ? 'error-date' : undefined}
                />
                {fieldErrors.date && <span className="field-error" id="error-date">{fieldErrors.date}</span>}
              </label>
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <div className="form-actions">
                <button className="button button-primary" disabled={saving} type="submit">{saving ? 'Saving…' : editingId ? 'Save changes' : 'Add expense'}</button>
                <button className="cancel-button" onClick={() => { setFormOpen(false); resetForm(); }} type="button">Cancel</button>
              </div>
            </form>
          </section>
        )}

        <section className="summary-section" aria-labelledby="summary-heading">
          <div className="summary-title-row">
            <div>
              <p className="eyebrow">MONTHLY OVERVIEW</p>
              <h2 id="summary-heading">Your summary</h2>
            </div>
            <label className="month-picker">Month
              <input aria-label="Summary month" max={currentMonth()} onChange={(event) => setMonth(event.target.value)} type="month" value={month} />
            </label>
          </div>
          <div className="summary-grid">
            <article className="summary-total-card">
              <span className="summary-icon" aria-hidden="true">$</span>
              <p>Total spent</p>
              <strong>{currency.format(summary.total)}</strong>
              <small>{summary.count} {summary.count === 1 ? 'expense' : 'expenses'} this month</small>
            </article>
            <article className="category-summary">
              <h3>By category</h3>
              {summary.categories.length ? (
                <ul>
                  {summary.categories.map((item) => (
                    <li key={item.category}>
                      <span className="category-name"><i className="category-dot" />{item.category}</span>
                      <strong>{currency.format(item.total)}</strong>
                    </li>
                  ))}
                </ul>
              ) : <p className="empty-summary">No expenses for this month yet.</p>}
            </article>
          </div>
        </section>

        <section className="expense-list-section" aria-labelledby="expense-list-heading">
          <div className="list-heading">
            <div>
              <p className="eyebrow">YOUR RECORDS</p>
              <h2 id="expense-list-heading">All expenses</h2>
            </div>
            <label className="search-field">
              <span className="visually-hidden">Search expenses</span>
              <span aria-hidden="true">⌕</span>
              <input name="q" onChange={updateFilter} placeholder="Search expenses" type="search" value={filters.q} />
            </label>
          </div>
          <div className="expense-filters">
            <label>Category
              <select name="category" onChange={updateFilter} value={filters.category}>
                <option value="all">All categories</option>
                {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
              </select>
            </label>
            <label>From
              <input name="from" onChange={updateFilter} type="date" value={filters.from} />
            </label>
            <label>To
              <input name="to" onChange={updateFilter} type="date" value={filters.to} />
            </label>
            <label>Sort by
              <select name="sort" onChange={updateFilter} value={filters.sort}>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </label>
          </div>
          {loading ? <p className="list-status" role="status">Loading expenses…</p> : expenses.length ? (
            <div className="expense-list">
              {expenses.map((expense) => (
                <article className="expense-row" key={expense.id}>
                  <span className="expense-category-icon" aria-hidden="true">{expense.category.slice(0, 1)}</span>
                  <div className="expense-details">
                    <strong>{expense.description}</strong>
                    <span>{expense.category} <i aria-hidden="true">·</i> {new Date(`${expense.date}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  </div>
                  <strong className="expense-amount">−{currency.format(expense.amount)}</strong>
                  <div className="expense-actions">
                    <button className="row-action" onClick={() => editExpense(expense)} type="button" aria-label={`Edit ${expense.description}`}>Edit</button>
                    <button className="row-action delete-action" onClick={() => deleteExpense(expense)} type="button" aria-label={`Delete ${expense.description}`}>Delete</button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-expenses">
              <span aria-hidden="true">◎</span>
              <h3>No expenses found</h3>
              <p>{filterQuery ? 'Try adjusting your filters, or add a new expense.' : 'Add your first expense to start seeing where your money goes.'}</p>
              {!filterQuery && <button className="text-link" onClick={openNewForm} type="button">Add your first expense →</button>}
            </div>
          )}
        </section>
      </main>
      <footer className="site-footer"><a className="brand" href="/" aria-label="Pennywise home"><span className="brand-mark" aria-hidden="true">$</span><span>Pennywise</span></a><p>Make every little choice count.</p></footer>
    </div>
  );
}

export default ExpenseTracker;
