import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  Category,
  InsertCategory,
  InsertInvoice,
  InsertTransaction,
  InsertUser,
  Invoice,
  Transaction,
  categories,
  invoices,
  transactions,
  users,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─── Users ─────────────────────────────────────────────────────────────────────

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;

  for (const field of textFields) {
    const value = user[field];
    if (value === undefined) continue;
    const normalized = value ?? null;
    values[field] = normalized;
    updateSet[field] = normalized;
  }

  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }

  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ─── Categories ────────────────────────────────────────────────────────────────

const DEFAULT_CATEGORIES: Omit<InsertCategory, "userId">[] = [
  { name: "Sales", type: "income", color: "#22c55e" },
  { name: "Services", type: "income", color: "#3b82f6" },
  { name: "Supplies", type: "expense", color: "#f59e0b" },
  { name: "Rent", type: "expense", color: "#ef4444" },
  { name: "Utilities", type: "expense", color: "#8b5cf6" },
  { name: "Other", type: "both", color: "#6b7280" },
];

export async function ensureDefaultCategories(userId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  const existing = await db.select().from(categories).where(eq(categories.userId, userId));
  if (existing.length > 0) return;
  await db.insert(categories).values(DEFAULT_CATEGORIES.map((c) => ({ ...c, userId })));
}

export async function getCategoriesByUser(userId: number): Promise<Category[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(categories).where(eq(categories.userId, userId));
}

export async function createCategory(data: InsertCategory): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.insert(categories).values(data);
}

// ─── Transactions ──────────────────────────────────────────────────────────────

export interface TransactionFilters {
  type?: "income" | "expense";
  categoryId?: number;
  dateFrom?: number;
  dateTo?: number;
}

export async function getTransactionsByUser(
  userId: number,
  filters: TransactionFilters = {}
): Promise<Transaction[]> {
  const db = await getDb();
  if (!db) return [];

  const conditions = [eq(transactions.userId, userId)];
  if (filters.type) conditions.push(eq(transactions.type, filters.type));
  if (filters.categoryId) conditions.push(eq(transactions.categoryId, filters.categoryId));
  if (filters.dateFrom) conditions.push(gte(transactions.date, filters.dateFrom));
  if (filters.dateTo) conditions.push(lte(transactions.date, filters.dateTo));

  return db
    .select()
    .from(transactions)
    .where(and(...conditions))
    .orderBy(desc(transactions.date));
}

export async function createTransaction(data: InsertTransaction): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.insert(transactions).values(data);
}

export async function deleteTransaction(id: number, userId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.delete(transactions).where(and(eq(transactions.id, id), eq(transactions.userId, userId)));
}

export interface CashFlowSummary {
  income: number;
  expenses: number;
  net: number;
}

export async function getCashFlowSummary(
  userId: number,
  dateFrom: number,
  dateTo: number
): Promise<CashFlowSummary> {
  const db = await getDb();
  if (!db) return { income: 0, expenses: 0, net: 0 };

  const rows = await db
    .select({
      type: transactions.type,
      total: sql<string>`SUM(${transactions.amount})`,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        gte(transactions.date, dateFrom),
        lte(transactions.date, dateTo)
      )
    )
    .groupBy(transactions.type);

  let income = 0;
  let expenses = 0;
  for (const row of rows) {
    const val = parseFloat(row.total ?? "0");
    if (row.type === "income") income = val;
    else expenses = val;
  }
  return { income, expenses, net: income - expenses };
}

export interface MonthlyData {
  month: string; // "YYYY-MM"
  income: number;
  expenses: number;
}

export async function getMonthlyData(userId: number, months: number = 6): Promise<MonthlyData[]> {
  const db = await getDb();
  if (!db) return [];

  const now = new Date();
  const startDate = new Date(now.getFullYear(), now.getMonth() - months + 1, 1);
  const startMs = startDate.getTime();

  type RawRow = { type: string; month: string; total: string };
  const [rawRows] = await db.execute(
    sql`SELECT type, DATE_FORMAT(FROM_UNIXTIME(date / 1000), '%Y-%m') as month, SUM(amount) as total
        FROM transactions
        WHERE userId = ${userId} AND date >= ${startMs}
        GROUP BY type, DATE_FORMAT(FROM_UNIXTIME(date / 1000), '%Y-%m')`
  ) as unknown as [RawRow[], unknown];

  // Build a map
  const map: Record<string, MonthlyData> = {};
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    map[key] = { month: key, income: 0, expenses: 0 };
  }
  for (const row of rawRows) {
    if (!map[row.month]) continue;
    const val = parseFloat(row.total ?? "0");
    if (row.type === "income") map[row.month].income = val;
    else map[row.month].expenses = val;
  }
  return Object.values(map);
}

// ─── Invoices ──────────────────────────────────────────────────────────────────

export async function getInvoicesByUser(userId: number): Promise<Invoice[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(invoices).where(eq(invoices.userId, userId)).orderBy(desc(invoices.createdAt));
}

export async function createInvoice(data: InsertInvoice): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.insert(invoices).values(data);
}

export async function updateInvoiceStatus(
  id: number,
  userId: number,
  status: "draft" | "sent" | "paid" | "overdue"
): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db
    .update(invoices)
    .set({ status })
    .where(and(eq(invoices.id, id), eq(invoices.userId, userId)));
}

export async function deleteInvoice(id: number, userId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.delete(invoices).where(and(eq(invoices.id, id), eq(invoices.userId, userId)));
}
