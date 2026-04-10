import { getDb } from "./db";
import { categories, transactions, invoices } from "../drizzle/schema";
import { eq } from "drizzle-orm";

export async function seedDemoData(userId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;

  // Check if user already has data
  const existingTxns = await db
    .select()
    .from(transactions)
    .where(eq(transactions.userId, userId))
    .limit(1);
  if (existingTxns.length > 0) return; // Already seeded

  // Get or create categories
  const existingCats = await db
    .select()
    .from(categories)
    .where(eq(categories.userId, userId));

  let cats = existingCats;
  if (cats.length === 0) {
    await db.insert(categories).values([
      { userId, name: "Sales", type: "income", color: "#22c55e" },
      { userId, name: "Services", type: "income", color: "#3b82f6" },
      { userId, name: "Supplies", type: "expense", color: "#f59e0b" },
      { userId, name: "Rent", type: "expense", color: "#ef4444" },
      { userId, name: "Utilities", type: "expense", color: "#8b5cf6" },
      { userId, name: "Other", type: "both", color: "#6b7280" },
    ]);
    cats = await db.select().from(categories).where(eq(categories.userId, userId));
  }

  const catMap = Object.fromEntries(cats.map((c) => [c.name, c]));

  // Seed transactions — last 6 months
  const now = new Date();
  const txnData = [];

  for (let m = 5; m >= 0; m--) {
    const monthStart = new Date(now.getFullYear(), now.getMonth() - m, 1);

    // Income entries
    txnData.push({
      userId,
      type: "income" as const,
      amount: String(2000 + Math.floor(Math.random() * 1500)),
      categoryId: catMap["Sales"]?.id ?? null,
      categoryName: "Sales",
      date: new Date(monthStart.getFullYear(), monthStart.getMonth(), 5).getTime(),
      notes: "Monthly product sales",
    });
    txnData.push({
      userId,
      type: "income" as const,
      amount: String(800 + Math.floor(Math.random() * 600)),
      categoryId: catMap["Services"]?.id ?? null,
      categoryName: "Services",
      date: new Date(monthStart.getFullYear(), monthStart.getMonth(), 15).getTime(),
      notes: "Consulting services",
    });

    // Expense entries
    txnData.push({
      userId,
      type: "expense" as const,
      amount: String(1200),
      categoryId: catMap["Rent"]?.id ?? null,
      categoryName: "Rent",
      date: new Date(monthStart.getFullYear(), monthStart.getMonth(), 1).getTime(),
      notes: "Monthly rent",
    });
    txnData.push({
      userId,
      type: "expense" as const,
      amount: String(150 + Math.floor(Math.random() * 100)),
      categoryId: catMap["Utilities"]?.id ?? null,
      categoryName: "Utilities",
      date: new Date(monthStart.getFullYear(), monthStart.getMonth(), 10).getTime(),
      notes: "Electricity & internet",
    });
    txnData.push({
      userId,
      type: "expense" as const,
      amount: String(200 + Math.floor(Math.random() * 200)),
      categoryId: catMap["Supplies"]?.id ?? null,
      categoryName: "Supplies",
      date: new Date(monthStart.getFullYear(), monthStart.getMonth(), 20).getTime(),
      notes: "Business supplies",
    });
  }

  await db.insert(transactions).values(txnData);

  // Seed invoices
  const invoiceData = [
    {
      userId,
      clientName: "Acme Corporation",
      amount: "4500.00",
      dueDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 14).getTime(),
      status: "sent" as const,
      notes: "Website redesign project — Phase 1",
    },
    {
      userId,
      clientName: "Green Leaf Café",
      amount: "1200.00",
      dueDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7).getTime(),
      status: "draft" as const,
      notes: "Monthly social media management",
    },
    {
      userId,
      clientName: "Metro Auto Shop",
      amount: "850.00",
      dueDate: new Date(now.getFullYear(), now.getMonth() - 1, 15).getTime(),
      status: "overdue" as const,
      notes: "Accounting software setup",
    },
    {
      userId,
      clientName: "Sunrise Salon",
      amount: "2200.00",
      dueDate: new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime(),
      status: "paid" as const,
      notes: "Branding package — logo & materials",
    },
    {
      userId,
      clientName: "Harbor Fitness",
      amount: "3800.00",
      dueDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 21).getTime(),
      status: "sent" as const,
      notes: "Mobile app development — Q2",
    },
  ];

  await db.insert(invoices).values(invoiceData);
}
