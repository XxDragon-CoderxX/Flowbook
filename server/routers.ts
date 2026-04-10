import { TRPCError } from "@trpc/server";
import { seedDemoData } from "./seed";
import { z } from "zod";
import {
  createCategory,
  createInvoice,
  createTransaction,
  deleteInvoice,
  deleteTransaction,
  ensureDefaultCategories,
  getCashFlowSummary,
  getCategoriesByUser,
  getInvoicesByUser,
  getMonthlyData,
  getTransactionsByUser,
  updateInvoiceStatus,
} from "./db";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";

// ─── Helpers ───────────────────────────────────────────────────────────────────

function startOfDayUtc(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function startOfWeekUtc(date: Date): number {
  const d = new Date(date);
  const day = d.getDay(); // 0 = Sunday
  d.setDate(d.getDate() - day);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function startOfMonthUtc(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), 1).getTime();
}

// ─── Routers ───────────────────────────────────────────────────────────────────

const categoriesRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    await ensureDefaultCategories(ctx.user.id);
    return getCategoriesByUser(ctx.user.id);
  }),
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1).max(100),
        type: z.enum(["income", "expense", "both"]),
        color: z.string().default("#6366f1"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await createCategory({ ...input, userId: ctx.user.id });
      return { success: true };
    }),
});

const transactionsRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        type: z.enum(["income", "expense"]).optional(),
        categoryId: z.number().optional(),
        dateFrom: z.number().optional(),
        dateTo: z.number().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      return getTransactionsByUser(ctx.user.id, input);
    }),

  create: protectedProcedure
    .input(
      z.object({
        type: z.enum(["income", "expense"]),
        amount: z.number().positive(),
        categoryId: z.number().optional(),
        categoryName: z.string().optional(),
        date: z.number(), // UTC ms
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await createTransaction({
        userId: ctx.user.id,
        type: input.type,
        amount: String(input.amount),
        categoryId: input.categoryId ?? null,
        categoryName: input.categoryName ?? null,
        date: input.date,
        notes: input.notes ?? null,
      });
      return { success: true };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await deleteTransaction(input.id, ctx.user.id);
      return { success: true };
    }),

  cashFlowSummary: protectedProcedure.query(async ({ ctx }) => {
    const now = new Date();
    const endOfDay = now.getTime();

    const [today, thisWeek, thisMonth] = await Promise.all([
      getCashFlowSummary(ctx.user.id, startOfDayUtc(now), endOfDay),
      getCashFlowSummary(ctx.user.id, startOfWeekUtc(now), endOfDay),
      getCashFlowSummary(ctx.user.id, startOfMonthUtc(now), endOfDay),
    ]);

    return { today, thisWeek, thisMonth };
  }),

  monthlyData: protectedProcedure
    .input(z.object({ months: z.number().min(1).max(12).default(6) }))
    .query(async ({ ctx, input }) => {
      return getMonthlyData(ctx.user.id, input.months);
    }),
});

const invoicesRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    return getInvoicesByUser(ctx.user.id);
  }),

  create: protectedProcedure
    .input(
      z.object({
        clientName: z.string().min(1).max(200),
        amount: z.number().positive(),
        dueDate: z.number(), // UTC ms
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await createInvoice({
        userId: ctx.user.id,
        clientName: input.clientName,
        amount: String(input.amount),
        dueDate: input.dueDate,
        status: "draft",
        notes: input.notes ?? null,
      });
      return { success: true };
    }),

  updateStatus: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        status: z.enum(["draft", "sent", "paid", "overdue"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await updateInvoiceStatus(input.id, ctx.user.id, input.status);
      return { success: true };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await deleteInvoice(input.id, ctx.user.id);
      return { success: true };
    }),
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  categories: categoriesRouter,
  transactions: transactionsRouter,
  invoices: invoicesRouter,
  demo: router({
    seed: protectedProcedure.mutation(async ({ ctx }) => {
      await seedDemoData(ctx.user.id);
      return { success: true };
    }),
  }),
});

export type AppRouter = typeof appRouter;
