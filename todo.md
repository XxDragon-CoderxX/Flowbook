# FlowDesk — Project TODO

## Database & Backend
- [x] Define schema: transactions table (id, userId, type, amount, category, date, notes, createdAt)
- [x] Define schema: invoices table (id, userId, clientName, amount, dueDate, status, notes, createdAt)
- [x] Define schema: categories table (id, userId, name, type, color)
- [x] Generate and apply DB migrations
- [x] tRPC: transactions.list (filtered by type, category, date range)
- [x] tRPC: transactions.create
- [x] tRPC: transactions.delete
- [x] tRPC: transactions.cashFlowSummary (today, this week, this month)
- [x] tRPC: invoices.list
- [x] tRPC: invoices.create
- [x] tRPC: invoices.updateStatus
- [x] tRPC: invoices.delete
- [x] tRPC: categories.list
- [x] tRPC: categories.create
- [x] tRPC: categories.seed (default categories per user)

## Frontend — Layout & Navigation
- [x] DashboardLayout with sidebar: Overview, Transactions, Invoices
- [x] App.tsx routes: /, /transactions, /invoices
- [x] Elegant color palette and typography (index.css)
- [x] Responsive sidebar with icons and active state

## Frontend — Overview Page
- [x] Cash flow summary cards: Today, This Week, This Month (income, expenses, net)
- [x] Bar chart: income vs expenses over last 6 months
- [x] Line chart: net balance trend over last 6 months
- [x] Recent transactions list (last 5)

## Frontend — Transactions Page
- [x] Quick-add transaction form (amount, type, category, date, notes)
- [x] Transaction history list with pagination
- [x] Filters: by type (income/expense), category, date range
- [x] Delete transaction

## Frontend — Invoices Page
- [x] Invoice creation form (clientName, amount, dueDate, notes)
- [x] Invoice list with status badges (draft, sent, paid, overdue)
- [x] Update invoice status inline
- [x] Delete invoice

## Quality & Polish
- [x] Seed sample data for demo
- [x] Loading skeletons and empty states
- [x] Error handling and toast notifications
- [x] Vitest unit tests for backend procedures
- [x] Final checkpoint
