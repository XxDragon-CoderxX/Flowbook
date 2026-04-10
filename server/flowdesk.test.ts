import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock the db module
vi.mock("./db", () => ({
  ensureDefaultCategories: vi.fn().mockResolvedValue(undefined),
  getCategoriesByUser: vi.fn().mockResolvedValue([
    { id: 1, userId: 1, name: "Sales", type: "income", color: "#22c55e", createdAt: new Date() },
    { id: 2, userId: 1, name: "Supplies", type: "expense", color: "#f59e0b", createdAt: new Date() },
  ]),
  createCategory: vi.fn().mockResolvedValue(undefined),
  getTransactionsByUser: vi.fn().mockResolvedValue([
    {
      id: 1,
      userId: 1,
      type: "income",
      amount: "1500.00",
      categoryId: 1,
      categoryName: "Sales",
      date: Date.now(),
      notes: "Monthly sales",
      createdAt: new Date(),
    },
  ]),
  createTransaction: vi.fn().mockResolvedValue(undefined),
  deleteTransaction: vi.fn().mockResolvedValue(undefined),
  getCashFlowSummary: vi.fn().mockResolvedValue({ income: 1500, expenses: 300, net: 1200 }),
  getMonthlyData: vi.fn().mockResolvedValue([
    { month: "2026-01", income: 2000, expenses: 800 },
    { month: "2026-02", income: 2500, expenses: 1000 },
  ]),
  getInvoicesByUser: vi.fn().mockResolvedValue([
    {
      id: 1,
      userId: 1,
      clientName: "Acme Corp",
      amount: "5000.00",
      dueDate: Date.now() + 7 * 24 * 60 * 60 * 1000,
      status: "sent",
      notes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ]),
  createInvoice: vi.fn().mockResolvedValue(undefined),
  updateInvoiceStatus: vi.fn().mockResolvedValue(undefined),
  deleteInvoice: vi.fn().mockResolvedValue(undefined),
  upsertUser: vi.fn().mockResolvedValue(undefined),
  getUserByOpenId: vi.fn().mockResolvedValue(undefined),
}));

function makeCtx(): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "test-user",
      email: "test@example.com",
      name: "Test User",
      loginMethod: "manus",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

describe("categories", () => {
  it("lists categories for authenticated user", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.categories.list();
    expect(result).toHaveLength(2);
    expect(result[0].name).toBe("Sales");
  });

  it("creates a new category", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.categories.create({
      name: "Consulting",
      type: "income",
      color: "#3b82f6",
    });
    expect(result.success).toBe(true);
  });
});

describe("transactions", () => {
  it("lists transactions for authenticated user", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.transactions.list({});
    expect(result).toHaveLength(1);
    expect(result[0].type).toBe("income");
  });

  it("creates a new transaction", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.transactions.create({
      type: "income",
      amount: 500,
      date: Date.now(),
      notes: "Test income",
    });
    expect(result.success).toBe(true);
  });

  it("deletes a transaction", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.transactions.delete({ id: 1 });
    expect(result.success).toBe(true);
  });

  it("returns cash flow summary with today/thisWeek/thisMonth", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.transactions.cashFlowSummary();
    expect(result).toHaveProperty("today");
    expect(result).toHaveProperty("thisWeek");
    expect(result).toHaveProperty("thisMonth");
    expect(result.today.income).toBe(1500);
    expect(result.today.net).toBe(1200);
  });

  it("returns monthly data", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.transactions.monthlyData({ months: 6 });
    expect(result).toHaveLength(2);
    expect(result[0].month).toBe("2026-01");
  });
});

describe("invoices", () => {
  it("lists invoices for authenticated user", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.invoices.list();
    expect(result).toHaveLength(1);
    expect(result[0].clientName).toBe("Acme Corp");
  });

  it("creates a new invoice", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.invoices.create({
      clientName: "New Client",
      amount: 2500,
      dueDate: Date.now() + 30 * 24 * 60 * 60 * 1000,
      notes: "Web design project",
    });
    expect(result.success).toBe(true);
  });

  it("updates invoice status", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.invoices.updateStatus({ id: 1, status: "paid" });
    expect(result.success).toBe(true);
  });

  it("deletes an invoice", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.invoices.delete({ id: 1 });
    expect(result.success).toBe(true);
  });

  it("rejects invalid invoice status", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(
      caller.invoices.updateStatus({ id: 1, status: "pending" as any })
    ).rejects.toThrow();
  });
});

describe("auth.logout", () => {
  it("clears session cookie and returns success", async () => {
    const ctx = makeCtx();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.logout();
    expect(result.success).toBe(true);
  });
});
