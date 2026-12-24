import { describe, expect, it, vi } from "vitest";
import type { Transaction } from "../../../src/features/Transactions/types/transactionTypes";
import type { Wallet } from "../../../src/features/Wallets/types/walletTypes";
import { buildReportData, normalizeReportDate } from "../../../src/utils/Reports/reportCalculations";

const makeTransaction = (
  overrides: Partial<Transaction>
): Transaction => ({
  id: "tx",
  type: "income",
  walletId: "w1",
  title: "Transaction",
  amount: 100,
  categoryId: "food",
  date: new Date(2026, 0, 15, 12),
  createdAt: new Date(2026, 0, 15),
  updatedAt: new Date(2026, 0, 15),
  currency: "EGP",
  status: "completed",
  ...overrides,
});

describe("normalizeReportDate", () => {
  it("normalizes Date, string, and Firestore timestamp values", () => {
    const date = new Date(2026, 0, 15);
    expect(normalizeReportDate(date)).toBe(date);
    expect(normalizeReportDate("2026-01-15T12:00:00Z")).toEqual(new Date("2026-01-15T12:00:00Z"));
    expect(normalizeReportDate({ toDate: () => date })).toBe(date);
  });
});

describe("buildReportData", () => {
  it("calculates totals, breakdowns, stats, and wallet movements", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.123456789);

    const wallets: Wallet[] = [
      { id: "w1", name: "Cash", balance: 800, currency: "EGP", color: "#0f0", type: "cash" },
      { id: "w2", name: "Bank", balance: 1200, currency: "EGP", color: "#00f", type: "bank" },
    ];
    const transactions = [
      makeTransaction({ id: "income", amount: 500, categoryId: "salary", walletId: "w1" }),
      makeTransaction({ id: "expense", type: "expense", amount: 200, categoryId: "food", walletId: "w1" }),
      makeTransaction({
        id: "transfer",
        type: "transfer",
        amount: 100,
        walletId: "w1",
        toWalletId: "w2",
        categoryId: "transfer",
      }),
      makeTransaction({ id: "pending", amount: 50, status: "pending", walletId: "w1" }),
      makeTransaction({ id: "cancelled", amount: 30, status: "cancelled", walletId: "w1" }),
    ];

    const report = buildReportData({
      transactions,
      wallets,
      categories: [
        { id: "salary", name: "Salary" },
        { id: "food", name: "Food" },
        { id: "transfer", name: "Transfer" },
      ],
      period: "monthly",
      startDate: new Date(2026, 0, 1),
      endDate: new Date(2026, 0, 31, 23, 59, 59),
      accountHolder: "Hazem",
      currency: "EGP",
    });

    expect(report.accountHolder).toBe("Hazem");
    expect(report.totalIncome).toBe(500);
    expect(report.totalExpenses).toBe(200);
    expect(report.totalTransfers).toBe(100);
    expect(report.transactionStats).toEqual({
      total: 5,
      income: 1,
      expenses: 1,
      transfers: 1,
      pending: 1,
      cancelled: 1,
    });
    expect(report.incomeBreakdown[0]).toMatchObject({
      categoryId: "salary",
      categoryName: "Salary",
      amount: 500,
      percentage: 100,
      transactionCount: 1,
    });
    expect(report.expenseBreakdown[0]).toMatchObject({
      categoryId: "food",
      categoryName: "Food",
      percentage: 100,
    });
    expect(report.topExpenseCategories).toHaveLength(1);
    expect(report.openingBalance).toBe(2000);
    expect(report.closingBalance).toBe(2000);
    expect(report.reportId).toMatch(/^RPT-20260131-[A-Z0-9]{4}$/);
  });

  it("excludes out-of-period and unknown-category transactions safely", () => {
    const report = buildReportData({
      transactions: [
        makeTransaction({ id: "old", date: new Date(2025, 11, 31), amount: 900 }),
        makeTransaction({ id: "unknown", categoryId: "missing", amount: 125 }),
      ],
      wallets: [],
      categories: [],
      period: "daily",
      startDate: new Date(2026, 0, 15),
      endDate: new Date(2026, 0, 15, 23, 59, 59),
      accountHolder: "User",
      currency: "USD",
    });

    expect(report.totalIncome).toBe(125);
    expect(report.incomeBreakdown[0]).toMatchObject({
      categoryName: "Unknown",
      percentage: 100,
    });
  });
});
