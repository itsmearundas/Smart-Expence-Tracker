import { createServer } from 'node:http';
import { CATEGORIES, isValidDate, isValidMonth, validateExpense } from '../shared/expenses.js';

const MAX_BODY_BYTES = 16_384;

function send(response, status, payload) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(payload));
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      const error = new Error('Request body is too large.');
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    const error = new Error('Request body must be valid JSON.');
    error.status = 400;
    throw error;
  }
}

function filterExpenses(expenses, searchParams) {
  const category = searchParams.get('category') || 'all';
  const from = searchParams.get('from') || '';
  const to = searchParams.get('to') || '';
  const query = (searchParams.get('q') || '').trim().toLowerCase();
  const sort = searchParams.get('sort') || 'newest';
  const errors = {};

  if (category !== 'all' && !CATEGORIES.includes(category)) errors.category = 'Choose a valid category.';
  if (from && !isValidDate(from)) errors.from = 'Enter a valid start date.';
  if (to && !isValidDate(to)) errors.to = 'Enter a valid end date.';
  if (from && to && from > to) errors.range = 'Start date must be on or before end date.';
  if (query.length > 100) errors.q = 'Search text must be 100 characters or fewer.';
  if (!['newest', 'oldest'].includes(sort)) errors.sort = 'Choose newest or oldest.';
  if (Object.keys(errors).length) return { errors };

  const matching = expenses.filter((expense) => (
    (category === 'all' || expense.category === category)
    && (!from || expense.date >= from)
    && (!to || expense.date <= to)
    && (!query || `${expense.description} ${expense.category}`.toLowerCase().includes(query))
  ));
  matching.sort((first, second) => (
    sort === 'newest'
      ? second.date.localeCompare(first.date) || second.createdAt.localeCompare(first.createdAt)
      : first.date.localeCompare(second.date) || first.createdAt.localeCompare(second.createdAt)
  ));
  return { matching };
}

export function createApiServer(store) {
  return createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost');
    const { pathname } = url;
    try {
      if (request.method === 'GET' && pathname === '/api/expenses') {
        const { matching, errors } = filterExpenses(await store.list(), url.searchParams);
        if (errors) return send(response, 400, { error: 'Invalid filters.', fields: errors });
        return send(response, 200, { expenses: matching });
      }

      if (request.method === 'GET' && pathname === '/api/summary') {
        const month = url.searchParams.get('month') || '';
        if (!isValidMonth(month)) return send(response, 400, { error: 'Choose a valid month.', fields: { month: 'Use YYYY-MM.' } });
        const expenses = (await store.list()).filter((expense) => expense.date.startsWith(month));
        const totals = new Map();
        let total = 0;
        for (const expense of expenses) {
          const cents = Math.round(expense.amount * 100);
          total += cents;
          totals.set(expense.category, (totals.get(expense.category) || 0) + cents);
        }
        return send(response, 200, {
          month,
          total: total / 100,
          count: expenses.length,
          categories: [...totals].map(([category, cents]) => ({ category, total: cents / 100 }))
            .sort((first, second) => second.total - first.total),
        });
      }

      if (request.method === 'POST' && pathname === '/api/expenses') {
        const input = await readJson(request);
        const { errors, value } = validateExpense(input);
        if (Object.keys(errors).length) return send(response, 400, { error: 'Please correct the expense details.', fields: errors });
        return send(response, 201, { expense: await store.create(value) });
      }

      const expenseMatch = pathname.match(/^\/api\/expenses\/([^/]+)$/);
      if (expenseMatch && ['PUT', 'DELETE'].includes(request.method)) {
        const id = decodeURIComponent(expenseMatch[1]);
        if (request.method === 'DELETE') {
          if (!await store.delete(id)) return send(response, 404, { error: 'Expense not found.' });
          return send(response, 200, { deleted: true });
        }
        const input = await readJson(request);
        const { errors, value } = validateExpense(input);
        if (Object.keys(errors).length) return send(response, 400, { error: 'Please correct the expense details.', fields: errors });
        const expense = await store.update(id, value);
        if (!expense) return send(response, 404, { error: 'Expense not found.' });
        return send(response, 200, { expense });
      }

      return send(response, 404, { error: 'Not found.' });
    } catch (error) {
      if (error.status) return send(response, error.status, { error: error.message });
      console.error('Expense API request failed:', error);
      return send(response, 500, { error: 'The request could not be completed. Please try again.' });
    }
  });
}
