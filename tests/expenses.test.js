import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, test } from 'node:test';
import { CATEGORIES, isValidDate, validateExpense } from '../shared/expenses.js';
import { createApiServer } from '../server/api.js';
import { createExpenseStore } from '../server/storage.js';
import { requestJson } from '../src/api.js';

const temporaryDirectories = [];
const validExpense = {
  description: 'Market groceries',
  amount: 32.5,
  category: CATEGORIES[0],
  date: '2026-11-25',
};

async function startTestServer() {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'pennywise-test-'));
  temporaryDirectories.push(directory);
  const store = await createExpenseStore(path.join(directory, 'expenses.json'));
  const server = createApiServer(store);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  return {
    server,
    url: `http://127.0.0.1:${address.port}`,
  };
}

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })));
});

test('expense validation rejects invalid dates, amount precision, and unsupported categories', () => {
  assert.equal(isValidDate('2024-02-29'), true);
  assert.equal(isValidDate('2026-02-29'), false);
  const { errors } = validateExpense({
    ...validExpense,
    amount: 1.239,
    category: 'Unlisted category',
    date: '2026-02-29',
  });
  assert.deepEqual(Object.keys(errors).sort(), ['amount', 'category', 'date']);
});

test('client reports an actionable message for empty API error responses', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: false,
    status: 500,
    text: async () => '',
  });

  try {
    await assert.rejects(
      requestJson('/api/expenses'),
      /expense service is unavailable.*npm run dev/i,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('expense store keeps records after reopening its JSON file', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'pennywise-store-'));
  temporaryDirectories.push(directory);
  const filePath = path.join(directory, 'expenses.json');
  const store = await createExpenseStore(filePath);
  const { value } = validateExpense(validExpense);
  const created = await store.create(value);
  const reopened = await createExpenseStore(filePath);
  assert.deepEqual(await reopened.list(), [created]);
});

test('expense API validates CRUD operations, filters, sorting, and monthly category totals', async (t) => {
  const { server, url } = await startTestServer();
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));

  const invalid = await fetch(`${url}/api/expenses`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...validExpense, amount: -5 }),
  });
  assert.equal(invalid.status, 400);
  assert.ok((await invalid.json()).fields.amount);

  const createdResponse = await fetch(`${url}/api/expenses`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(validExpense),
  });
  assert.equal(createdResponse.status, 201);
  const { expense } = await createdResponse.json();
  assert.ok(expense.id);

  const secondExpense = { ...validExpense, description: 'Bus pass', amount: 12.25, category: 'Transport', date: '2026-11-27' };
  const secondResponse = await fetch(`${url}/api/expenses`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(secondExpense),
  });
  assert.equal(secondResponse.status, 201);
  const { expense: newerExpense } = await secondResponse.json();

  const summaryResponse = await fetch(`${url}/api/summary?month=2026-11`);
  assert.deepEqual(await summaryResponse.json(), {
    month: '2026-11',
    total: 44.75,
    count: 2,
    categories: [
      { category: CATEGORIES[0], total: 32.5 },
      { category: 'Transport', total: 12.25 },
    ],
  });

  const filteredResponse = await fetch(`${url}/api/expenses?category=${encodeURIComponent(CATEGORIES[0])}&from=2026-11-01&to=2026-11-30&q=market&sort=oldest`);
  assert.deepEqual((await filteredResponse.json()).expenses.map((item) => item.id), [expense.id]);
  const newest = await fetch(`${url}/api/expenses?sort=newest`);
  assert.deepEqual((await newest.json()).expenses.map((item) => item.id), [newerExpense.id, expense.id]);
  const oldest = await fetch(`${url}/api/expenses?sort=oldest`);
  assert.deepEqual((await oldest.json()).expenses.map((item) => item.id), [expense.id, newerExpense.id]);
  const invalidFilter = await fetch(`${url}/api/expenses?from=2026-12-01&to=2026-11-01`);
  assert.equal(invalidFilter.status, 400);

  const updatedResponse = await fetch(`${url}/api/expenses/${expense.id}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...validExpense, amount: 40 }),
  });
  assert.equal((await updatedResponse.json()).expense.amount, 40);

  const deletedResponse = await fetch(`${url}/api/expenses/${expense.id}`, { method: 'DELETE' });
  assert.equal(deletedResponse.status, 200);
  const deletedList = await fetch(`${url}/api/expenses`);
  assert.deepEqual((await deletedList.json()).expenses.map((item) => item.id), [newerExpense.id]);
  await fetch(`${url}/api/expenses/${newerExpense.id}`, { method: 'DELETE' });
});
