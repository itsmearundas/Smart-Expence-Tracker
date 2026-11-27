export const CATEGORIES = [
  'Food & dining',
  'Transport',
  'Housing',
  'Utilities',
  'Shopping',
  'Health',
  'Entertainment',
  'Other',
];

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function isValidDate(value) {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function isValidMonth(value) {
  return typeof value === 'string' && MONTH_PATTERN.test(value);
}

export function validateExpense(input) {
  const errors = {};
  const amount = typeof input?.amount === 'number' ? input.amount : Number(input?.amount);
  const description = typeof input?.description === 'string' ? input.description.trim() : '';
  const category = typeof input?.category === 'string' ? input.category : '';
  const date = typeof input?.date === 'string' ? input.date : '';

  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000 || Math.round(amount * 100) !== amount * 100) {
    errors.amount = 'Enter an amount greater than 0 and no more than 1,000,000, with up to 2 decimal places.';
  }
  if (description.length === 0 || description.length > 80) {
    errors.description = 'Enter a description between 1 and 80 characters.';
  }
  if (!CATEGORIES.includes(category)) {
    errors.category = 'Choose a valid category.';
  }
  if (!isValidDate(date)) {
    errors.date = 'Enter a valid date.';
  }

  return {
    errors,
    value: { amount, description, category, date },
  };
}
