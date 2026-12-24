import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Transaction } from "../../src/features/Transactions/types/transactionTypes";
import type { Wallet } from "../../src/features/Wallets/types/walletTypes";
import { useCurrencyTotals } from "../../src/hooks/useCurrencyTotals";

vi.mock("../../src/utils/currency", () => ({
  convertCurrency: vi.fn(async (amount: number, from: string, to: string) =>
    from === to ? amount : amount * 2
  ),
}));

describe("useCurrencyTotals", () => {
  it("calculates wallet, income, and expense totals in the account currency", async () => {
    const wallets: Wallet[] = [
      { id: "w1", name: "Cash", balance: 100, currency: "EGP", color: "#fff", type: "cash" },
      { id: "w2", name: "Bank", balance: 50, currency: "USD", color: "#fff", type: "bank" },
    ];
    const transactions: Transaction[] = [
      {
        id: "i1", type: "income", walletId: "w1", title: "Salary", amount: 300,
        categoryId: "salary", date: new Date(), createdAt: new Date(), updatedAt: new Date(),
        currency: "USD", status: "completed",
      },
      {
        id: "e1", type: "expense", walletId: "w1", title: "Food", amount: 40,
        categoryId: "food", date: new Date(), createdAt: new Date(), updatedAt: new Date(),
        currency: "EGP", status: "completed",
      },
    ];

    const { result } = renderHook(() => useCurrencyTotals(wallets, transactions, "EGP"));

    await waitFor(() => {
      expect(result.current).toEqual([200, 600, 40]);
    });
  });

  it("returns zero totals for empty inputs", async () => {
    const { result } = renderHook(() => useCurrencyTotals([], [], "EGP"));
    await waitFor(() => {
      expect(result.current).toEqual([0, 0, 0]);
    });
  });
});
