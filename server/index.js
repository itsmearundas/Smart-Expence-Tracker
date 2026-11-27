import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApiServer } from './api.js';
import { createExpenseStore } from './storage.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 3001;
const store = await createExpenseStore(path.join(root, 'data', 'expenses.json'));
const server = createApiServer(store);

server.listen(port, '127.0.0.1', () => {
  console.log(`Expense API listening at http://127.0.0.1:${port}`);
});
