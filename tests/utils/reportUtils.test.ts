import { describe, expect, it } from "vitest";
import type { Transaction } from "../../src/features/Transactions/types/transactionTypes";
import {
  formatReportPeriod,
  getReportRange,
  getReportTotals,
  shiftReportDate,
} from "../../src/utils/reportUtils";

const transaction = (
  overrides: Partial<Transaction> = {}
): Transaction => ({
  id: "tx-1",
  type: "income",
  walletId: "wallet-1",
  title: "Test",
  amount: 100,
  categoryId: "category-1",
  date: new Date(2026, 0, 15, 12),
  createdAt: new Date(2026, 0, 15),
  updatedAt: new Date(2026, 0, 15),
  currency: "EGP",
  status: "completed",
  ...overrides,
});

describe("getReportRange", () => {
  it("creates daily boundaries", () => {
    const date = new Date(2026, 0, 15, 12);
    const range = getReportRange("daily", date);

    expect(range.start).toEqual(new Date(2026, 0, 15, 0, 0, 0, 0));
    expect(range.end).toEqual(new Date(2026, 0, 15, 23, 59, 59, 999));
  });

  it("creates a Sunday-to-Saturday weekly range", () => {
    const range = getReportRange("weekly", new Date(2026, 0, 14, 12));

    expect(range.start.getDate()).toBe(11);
    expect(range.end.getDate()).toBe(17);
  });

  it("creates monthly boundaries", () => {
    const range = getReportRange("monthly", new Date(2026, 1, 10));

    expect(range.start).toEqual(new Date(2026, 1, 1, 0, 0, 0, 0));
    expect(range.end).toEqual(new Date(2026, 1, 28, 23, 59, 59, 999));
  });
});

describe("getReportTotals", () => {
  it("totals completed income and expenses inside the range", () => {
    const range = getReportRange("monthly", new Date(2026, 0, 15));
    const transactions = [
      transaction({ amount: 500 }),
      transaction({ id: "tx-2", type: "expense", amount: 125 }),
      transaction({ id: "tx-3", type: "transfer", amount: 999 }),
      transaction({ id: "tx-4", amount: 300, status: "pending" }),
      transaction({ id: "tx-5", amount: 300, date: "2025-12-31T12:00:00.000Z" }),
    ];

    expect(getReportTotals(transactions, range)).toEqual({
      income: 500,
      expenses: 125,
      net: 375,
      transactionCount: 2,
    });
  });

  it("ignores invalid dates", () => {
    const range = getReportRange("daily", new Date(2026, 0, 15));
    const transactions = [
      transaction({ date: "2026-01-15T10:00:00", amount: 75 }),
      transaction({ id: "tx-2", date: "not-a-date", amount: 100 }),
    ];

    expect(getReportTotals(transactions, range)).toEqual({
      income: 75,
      expenses: 0,
      net: 75,
      transactionCount: 1,
    });
  });
});

describe("shiftReportDate", () => {
  it("shifts dates for every report period", () => {
    const date = new Date(2026, 0, 15);

    expect(shiftReportDate("daily", date, 1).getDate()).toBe(16);
    expect(shiftReportDate("weekly", date, -1).getDate()).toBe(8);
    expect(shiftReportDate("monthly", date, 1).getMonth()).toBe(1);
  });
});

describe("formatReportPeriod", () => {
  it("formats daily, weekly, and monthly ranges", () => {
    expect(formatReportPeriod("daily", getReportRange("daily", new Date(2026, 0, 15)))).toContain("2026");
    expect(formatReportPeriod("weekly", getReportRange("weekly", new Date(2026, 0, 15)))).toContain("–");
    expect(formatReportPeriod("monthly", getReportRange("monthly", new Date(2026, 0, 15)))).toContain("2026");
  });
});
