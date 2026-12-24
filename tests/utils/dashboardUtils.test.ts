import { afterEach, describe, expect, it, vi } from "vitest";
import type { Transaction } from "../../src/features/Transactions/types/transactionTypes";
import { getMonthlyFinancialData, getRecentTransactions } from "../../src/utils/dashboardUtils";

const transaction = (
  id: string,
  date: string,
  type: "income" | "expense" | "transfer",
  amount: number
): Transaction => ({
  id,
  type,
  walletId: "wallet",
  title: id,
  amount,
  categoryId: "category",
  date,
  createdAt: date,
  updatedAt: date,
  currency: "EGP",
  status: "completed",
});

afterEach(() => {
  vi.useRealTimers();
});

describe("getRecentTransactions", () => {
  it("returns the five newest transactions without mutating input", () => {
    const input = [
      transaction("old", "2025-01-01T00:00:00Z", "income", 10),
      transaction("new", "2026-01-01T00:00:00Z", "expense", 20),
      transaction("middle", "2025-08-01T00:00:00Z", "income", 30),
    ];

    expect(getRecentTransactions(input).map((item) => item.id)).toEqual(["new", "middle", "old"]);
    expect(input[0].id).toBe("old");
  });
});

describe("getMonthlyFinancialData", () => {
  it("builds six months and aggregates matching income and expenses", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 15));

    const data = getMonthlyFinancialData([
      transaction("income", "2026-05-10T12:00:00Z", "income", 400),
      transaction("expense", "2026-05-11T12:00:00Z", "expense", 150),
      transaction("outside", "2025-05-10T12:00:00Z", "income", 900),
    ]);

    expect(data).toHaveLength(6);
    expect(data[5]).toMatchObject({ monthIndex: 5, income: 0, expenses: 0 });
    expect(data[5 - 1]).toMatchObject({ monthIndex: 4, income: 400, expenses: 150 });
  });
});
