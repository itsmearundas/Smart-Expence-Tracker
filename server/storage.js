import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export async function createExpenseStore(filePath) {
  await mkdir(path.dirname(filePath), { recursive: true });

  let expenses;
  try {
    const saved = await readFile(filePath, 'utf8');
    expenses = JSON.parse(saved);
    if (!Array.isArray(expenses)) {
      throw new Error('Expense data must be a JSON array.');
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    expenses = [];
  }

  let pendingWrite = Promise.resolve();
  async function save(nextExpenses) {
    const temporaryPath = `${filePath}.tmp`;
    await writeFile(temporaryPath, `${JSON.stringify(nextExpenses, null, 2)}\n`, 'utf8');
    await rename(temporaryPath, filePath);
  }
  function update(mutator) {
    const operation = pendingWrite.then(async () => {
      const { next, result } = mutator(expenses);
      await save(next);
      expenses = next;
      return result;
    });
    pendingWrite = operation.catch(() => {});
    return operation;
  }

  return {
    async list() {
      await pendingWrite;
      return expenses;
    },
    create(value) {
      const expense = { id: randomUUID(), ...value, createdAt: new Date().toISOString() };
      return update((current) => ({ next: [...current, expense], result: expense }));
    },
    update(id, value) {
      return update((current) => {
        const index = current.findIndex((expense) => expense.id === id);
        if (index === -1) return { next: current, result: null };
        const expense = { ...current[index], ...value, updatedAt: new Date().toISOString() };
        const next = [...current];
        next[index] = expense;
        return { next, result: expense };
      });
    },
    delete(id) {
      return update((current) => {
        const next = current.filter((expense) => expense.id !== id);
        return { next, result: next.length !== current.length };
      });
    },
  };
}
