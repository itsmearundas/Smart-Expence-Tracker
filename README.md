# Pennywise — Smart Expense Tracker

Pennywise is a React expense tracker with a small Node.js API. The API validates every write and persists expenses in `data/expenses.json` (kept out of version control).

## Run locally

```sh
npm install
npm run dev
```

The development command starts the Vite app at `http://localhost:5173` and the API at `http://127.0.0.1:3001`. The Vite development server proxies `/api` requests to the API.

## Expense API

- `GET /api/expenses` — list expenses; supports `category`, `from`, `to`, `q`, and `sort=newest|oldest`.
- `POST /api/expenses` — create an expense.
- `PUT /api/expenses/:id` — replace an expense's editable fields.
- `DELETE /api/expenses/:id` — delete an expense.
- `GET /api/summary?month=YYYY-MM` — return a month's total and per-category totals.

Expense writes require a positive amount up to 1,000,000 with at most two decimal places, a description of 1–80 characters, a supported category, and a real calendar date in `YYYY-MM-DD` format. The form applies the same checks before sending the request; the API independently validates the request.

## Checks

```sh
npm test
npm run lint
npm run build
```
