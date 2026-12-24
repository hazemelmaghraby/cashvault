import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const snapshots = new Map<string, { exists: () => boolean; data: () => Record<string, unknown> }>();
  const operations = { set: [] as unknown[], update: [] as unknown[], delete: [] as unknown[] };
  const tx = {
    get: vi.fn(async (ref: { path: string }) => snapshots.get(ref.path) ?? { exists: () => false, data: () => ({}) }),
    set: vi.fn((...args: unknown[]) => operations.set.push(args)),
    update: vi.fn((...args: unknown[]) => operations.update.push(args)),
    delete: vi.fn((...args: unknown[]) => operations.delete.push(args)),
  };
  return {
    snapshots,
    operations,
    tx,
    runTransaction: vi.fn(async (_db: unknown, callback: (transaction: typeof tx) => Promise<void>) => callback(tx)),
    refs: {
      transaction: (id: string) => ({ path: `transactions/${id}`, id }),
      wallet: (id: string) => ({ path: `wallets/${id}`, id }),
      group: (id: string) => ({ path: `groups/${id}`, id }),
    },
  };
});

vi.mock("firebase/firestore", () => ({
  runTransaction: mocks.runTransaction,
}));
vi.mock("../../../src/firebase/firestore", () => ({ db: {} }));
vi.mock("../../../src/context/Transactions/transactionHelpers", () => ({
  createReceiptId: () => "RCPT-TEST",
  createTransactionId: () => "generated-id",
  MAX_GROUP_TRANSACTIONS: 300,
  userRefs: () => mocks.refs,
}));

import { addTransaction, editTransaction, removeTransaction, transferMoney } from "../../../src/context/Transactions/transactionService";
import type { Transaction } from "../../../src/features/Transactions/types/transactionTypes";

const snapshot = (data: Record<string, unknown>) => ({ exists: () => true, data: () => data });
const makeTransaction = (overrides: Partial<Transaction> = {}): Transaction => ({
  id: "tx1",
  type: "income",
  walletId: "w1",
  title: "Test",
  amount: 25,
  categoryId: "cat",
  date: "2026-01-01",
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
  currency: "USD",
  status: "completed",
  ...overrides,
});

beforeEach(() => {
  mocks.snapshots.clear();
  Object.values(mocks.operations).forEach((list) => { list.length = 0; });
  mocks.tx.get.mockClear();
  mocks.tx.set.mockClear();
  mocks.tx.update.mockClear();
  mocks.tx.delete.mockClear();
  mocks.runTransaction.mockClear();
});

describe("addTransaction", () => {
  it("writes an income transaction and increases wallet balance", async () => {
    mocks.snapshots.set("wallets/w1", snapshot({ balance: 100, currency: "EGP" }));

    await addTransaction("u1", makeTransaction({ currency: "USD" }));

    expect(mocks.operations.set[0]).toEqual([
      expect.objectContaining({ path: "transactions/tx1" }),
      expect.objectContaining({
        id: "tx1", amount: 25, currency: "EGP",
        balanceBefore: 100, balanceAfter: 125, receiptId: "RCPT-TEST",
      }),
    ]);
    expect(mocks.operations.update).toContainEqual([expect.objectContaining({ path: "wallets/w1" }), { balance: 125 }]);
  });

  it("decreases balance for expenses and refuses invalid or unaffordable inputs", async () => {
    mocks.snapshots.set("wallets/w1", snapshot({ balance: 50, currency: "EGP" }));

    await addTransaction("u1", makeTransaction({ type: "expense", amount: 20 }));
    expect(mocks.operations.update).toContainEqual([expect.objectContaining({ path: "wallets/w1" }), { balance: 30 }]);

    await expect(addTransaction("u1", makeTransaction({ type: "transfer" }))).rejects.toThrow("Use transferMoney()");
    await expect(addTransaction("u1", makeTransaction({ amount: 0 }))).rejects.toThrow("greater than zero");
    await expect(addTransaction("u1", makeTransaction({ type: "expense", amount: 99 }))).rejects.toThrow("Insufficient balance");
  });

  it("persists pending status and reports missing wallets", async () => {
    mocks.snapshots.set("wallets/w1", snapshot({ balance: 100, currency: "EGP" }));
    await addTransaction("u1", makeTransaction({ status: "pending" }));
    expect((mocks.operations.set[0] as unknown[])[1]).toMatchObject({ status: "pending" });
    await expect(addTransaction("u1", makeTransaction({ walletId: "missing" }))).rejects.toThrow("Wallet not found");
  });
});

describe("transferMoney", () => {
  it("moves funds between same-currency wallets and records balances", async () => {
    mocks.snapshots.set("wallets/w1", snapshot({ balance: 100, currency: "EGP" }));
    mocks.snapshots.set("wallets/w2", snapshot({ balance: 20, currency: "EGP" }));

    await transferMoney("u1", makeTransaction({
      type: "transfer", walletId: "w1", toWalletId: "w2", amount: 30,
    }));

    expect(mocks.operations.update).toEqual([
      [expect.objectContaining({ path: "wallets/w1" }), { balance: 70 }],
      [expect.objectContaining({ path: "wallets/w2" }), { balance: 50 }],
    ]);
    expect((mocks.operations.set[0] as unknown[])[1]).toMatchObject({
      type: "transfer", balanceBefore: 100, balanceAfter: 70, currency: "EGP",
    });
  });

  it("rejects malformed, cross-currency, and unaffordable transfers", async () => {
    await expect(transferMoney("u1", makeTransaction())).rejects.toThrow("Invalid transaction type");
    await expect(transferMoney("u1", makeTransaction({ type: "transfer" }))).rejects.toThrow("Destination wallet is required");

    mocks.snapshots.set("wallets/w1", snapshot({ balance: 100, currency: "EGP" }));
    mocks.snapshots.set("wallets/w2", snapshot({ balance: 0, currency: "USD" }));
    await expect(transferMoney("u1", makeTransaction({
      type: "transfer", toWalletId: "w2",
    }))).rejects.toThrow("same currency");

    mocks.snapshots.set("wallets/w2", snapshot({ balance: 0, currency: "EGP" }));
    await expect(transferMoney("u1", makeTransaction({
      type: "transfer", toWalletId: "w2", amount: 101,
    }))).rejects.toThrow("Insufficient balance");
  });
});

describe("editTransaction and removeTransaction", () => {
  it("reverses the previous expense and applies the replacement income", async () => {
    mocks.snapshots.set("transactions/tx1", snapshot({
      id: "tx1", type: "expense", walletId: "w1", amount: 20,
    }));
    mocks.snapshots.set("wallets/w1", snapshot({ balance: 80, currency: "EGP" }));

    await editTransaction("u1", makeTransaction({ type: "income", amount: 40 }));

    expect(mocks.operations.update).toContainEqual([expect.objectContaining({ path: "wallets/w1" }), { balance: 140 }]);
    expect(mocks.operations.update).toContainEqual([
      expect.objectContaining({ path: "transactions/tx1" }),
      expect.objectContaining({ type: "income", amount: 40, balanceBefore: 100, balanceAfter: 140 }),
    ]);
  });

  it("restores wallet balance when deleting an expense and handles missing transactions", async () => {
    mocks.snapshots.set("transactions/tx1", snapshot({
      id: "tx1", type: "expense", walletId: "w1", amount: 20,
    }));
    mocks.snapshots.set("wallets/w1", snapshot({ balance: 80 }));

    await removeTransaction("u1", "tx1");

    expect(mocks.operations.update).toContainEqual([expect.objectContaining({ path: "wallets/w1" }), { balance: 100 }]);
    expect(mocks.operations.delete).toEqual([[expect.objectContaining({ path: "transactions/tx1" })]]);
    await expect(removeTransaction("u1", "absent")).rejects.toThrow("Transaction not found");
  });

  it("rejects edits that cannot be funded and ignores empty delete IDs", async () => {
    await expect(editTransaction("u1", makeTransaction({ amount: -1 }))).rejects.toThrow("greater than zero");
    await expect(removeTransaction("u1", "")).resolves.toBeUndefined();
    expect(mocks.runTransaction).not.toHaveBeenCalled();
  });
});
