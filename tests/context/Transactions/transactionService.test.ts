import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  type Ref = { path: string; id: string };
  type Data = Record<string, unknown>;
  type Writes = { set: [Ref, Data][]; update: [Ref, Data][]; delete: [Ref][] };
  const makeSnapshot = (data: Data) => ({ exists: () => true, data: () => data });
  const snapshots = new Map<string, ReturnType<typeof makeSnapshot>>();
  const operations: Writes = { set: [], update: [], delete: [] };
  let activeWrites: Writes | null = null;
  const tx = {
    get: vi.fn(async (ref: Ref) => snapshots.get(ref.path) ?? { exists: () => false, data: () => ({}) }),
    set: vi.fn((ref: Ref, data: Data) => activeWrites?.set.push([ref, data])),
    update: vi.fn((ref: Ref, data: Data) => activeWrites?.update.push([ref, data])),
    delete: vi.fn((ref: Ref) => activeWrites?.delete.push([ref])),
  };
  return {
    snapshots,
    operations,
    tx,
    runTransaction: vi.fn(async (_db: unknown, callback: (transaction: typeof tx) => Promise<void>) => {
      const staged: Writes = { set: [], update: [], delete: [] };
      activeWrites = staged;
      try {
        await callback(tx);

        for (const [ref, data] of staged.set) {
          snapshots.set(ref.path, makeSnapshot(data));
        }
        for (const [ref, data] of staged.update) {
          const current = snapshots.get(ref.path);
          if (current) snapshots.set(ref.path, makeSnapshot({ ...current.data(), ...data }));
        }
        for (const [ref] of staged.delete) snapshots.delete(ref.path);

        operations.set.push(...staged.set);
        operations.update.push(...staged.update);
        operations.delete.push(...staged.delete);
      } finally {
        activeWrites = null;
      }
    }),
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
import { MAX_GROUP_TRANSACTIONS } from "../../../src/context/Transactions/transactionHelpers";

const snapshot = (data: Record<string, unknown>) => ({ exists: () => true, data: () => data });
const seedWallet = (id: string, balance: number, currency = "EGP") => {
  mocks.snapshots.set(`wallets/${id}`, snapshot({ balance, currency }));
};
const walletBalance = (id: string) =>
  Number(mocks.snapshots.get(`wallets/${id}`)?.data().balance);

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

  it("rejects the same source and destination wallet before opening a Firestore transaction", async () => {
    await expect(transferMoney("u1", makeTransaction({
      type: "transfer", walletId: "w1", toWalletId: "w1",
    }))).rejects.toThrow("Source and destination wallets must be different");

    expect(mocks.runTransaction).not.toHaveBeenCalled();
    expect(mocks.operations).toEqual({ set: [], update: [], delete: [] });
  });

  it.each([
    ["source", "Source wallet not found", "w1", "w2", "w2"],
    ["destination", "Destination wallet not found", "w1", "w2", "w1"],
  ])("rejects a missing %s wallet without committing writes", async (_label, message, sourceWallet, destinationWallet, existingWallet) => {
    seedWallet(existingWallet, 100);

    await expect(transferMoney("u1", makeTransaction({
      type: "transfer",
      walletId: sourceWallet,
      toWalletId: destinationWallet,
      amount: 25,
    }))).rejects.toThrow(message);

    expect(mocks.operations).toEqual({ set: [], update: [], delete: [] });
  });

  it("preserves the combined wallet balance through a transfer and its reversal", async () => {
    seedWallet("w1", 100);
    seedWallet("w2", 35);
    const openingTotal = walletBalance("w1") + walletBalance("w2");

    await transferMoney("u1", makeTransaction({
      id: "transfer-1",
      type: "transfer",
      walletId: "w1",
      toWalletId: "w2",
      amount: 40,
    }));

    expect([walletBalance("w1"), walletBalance("w2")]).toEqual([60, 75]);
    expect(walletBalance("w1") + walletBalance("w2")).toBe(openingTotal);
    expect(mocks.operations.update).toContainEqual([
      expect.objectContaining({ path: "wallets/w1" }), { balance: 60 },
    ]);
    expect(mocks.operations.update).toContainEqual([
      expect.objectContaining({ path: "wallets/w2" }), { balance: 75 },
    ]);

    await removeTransaction("u1", "transfer-1");

    expect([walletBalance("w1"), walletBalance("w2")]).toEqual([100, 35]);
    expect(walletBalance("w1") + walletBalance("w2")).toBe(openingTotal);
    expect(mocks.snapshots.has("transactions/transfer-1")).toBe(false);
  });

  it("does not commit a transfer if a wallet is missing or the source cannot cover it", async () => {
    seedWallet("w1", 20);
    seedWallet("w2", 10);
    const before = [walletBalance("w1"), walletBalance("w2")];

    await expect(transferMoney("u1", makeTransaction({
      id: "too-large",
      type: "transfer",
      walletId: "w1",
      toWalletId: "w2",
      amount: 25,
    }))).rejects.toThrow("Insufficient balance");

    expect([walletBalance("w1"), walletBalance("w2")]).toEqual(before);
    expect(mocks.snapshots.has("transactions/too-large")).toBe(false);
    expect(mocks.operations).toEqual({ set: [], update: [], delete: [] });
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

  it("edits a transfer into income and restores the former destination balance", async () => {
    seedWallet("w1", 60);
    seedWallet("w2", 90);
    mocks.snapshots.set("transactions/tx1", snapshot({
      id: "tx1", type: "transfer", walletId: "w1", toWalletId: "w2", amount: 40,
    }));

    await editTransaction("u1", makeTransaction({ type: "income", walletId: "w1", amount: 20 }));

    expect([walletBalance("w1"), walletBalance("w2")]).toEqual([120, 50]);
    expect(mocks.operations.update).toContainEqual([
      expect.objectContaining({ path: "transactions/tx1" }),
      expect.objectContaining({ type: "income", amount: 20, toWalletId: null, balanceAfter: 120 }),
    ]);
  });

  it("edits a transfer into an expense and restores the former destination balance", async () => {
    seedWallet("w1", 60);
    seedWallet("w2", 90);
    mocks.snapshots.set("transactions/tx1", snapshot({
      id: "tx1", type: "transfer", walletId: "w1", toWalletId: "w2", amount: 40,
    }));

    await editTransaction("u1", makeTransaction({ type: "expense", walletId: "w1", amount: 20 }));

    expect([walletBalance("w1"), walletBalance("w2")]).toEqual([80, 50]);
    expect(mocks.operations.update).toContainEqual([
      expect.objectContaining({ path: "transactions/tx1" }),
      expect.objectContaining({ type: "expense", amount: 20, toWalletId: null, balanceAfter: 80 }),
    ]);
  });

  it.each([
    ["income", 125],
    ["expense", 75],
  ] as const)("edits an %s into a transfer and keeps the net balance correct", async (oldType, oldBalance) => {
    seedWallet("w1", oldBalance);
    seedWallet("w2", 50);
    mocks.snapshots.set("transactions/tx1", snapshot({
      id: "tx1", type: oldType, walletId: "w1", amount: 25,
    }));

    await editTransaction("u1", makeTransaction({
      type: "transfer", walletId: "w1", toWalletId: "w2", amount: 40,
    }));

    expect([walletBalance("w1"), walletBalance("w2")]).toEqual([60, 90]);
    expect(mocks.operations.update).toContainEqual([
      expect.objectContaining({ path: "transactions/tx1" }),
      expect.objectContaining({ type: "transfer", walletId: "w1", toWalletId: "w2", amount: 40 }),
    ]);
  });

  it("moves an edited transfer to a different source wallet and updates all three balances", async () => {
    seedWallet("w1", 60);
    seedWallet("w2", 90);
    seedWallet("w3", 100);
    mocks.snapshots.set("transactions/tx1", snapshot({
      id: "tx1", type: "transfer", walletId: "w1", toWalletId: "w2", amount: 40,
    }));

    await editTransaction("u1", makeTransaction({
      type: "transfer", walletId: "w3", toWalletId: "w2", amount: 30,
    }));

    expect([walletBalance("w1"), walletBalance("w2"), walletBalance("w3")]).toEqual([100, 80, 70]);
    expect(mocks.operations.update).toContainEqual([
      expect.objectContaining({ path: "wallets/w1" }), { balance: 100 },
    ]);
    expect(mocks.operations.update).toContainEqual([
      expect.objectContaining({ path: "wallets/w3" }), { balance: 70 },
    ]);
  });

  it("rejects edits of missing transactions without writing any records", async () => {
    seedWallet("w1", 100);
    await expect(editTransaction("u1", makeTransaction())).rejects.toThrow("Transaction not found");
    expect(mocks.operations).toEqual({ set: [], update: [], delete: [] });
    expect(walletBalance("w1")).toBe(100);
  });

  it("rolls back wallet and transaction state when editing cannot fund the replacement", async () => {
    seedWallet("w1", 80);
    mocks.snapshots.set("transactions/tx1", snapshot({
      id: "tx1", type: "expense", walletId: "w1", amount: 20,
    }));

    await expect(editTransaction("u1", makeTransaction({
      type: "expense", walletId: "w1", amount: 150,
    }))).rejects.toThrow("Insufficient balance");

    expect(walletBalance("w1")).toBe(80);
    expect(mocks.snapshots.get("transactions/tx1")?.data()).toMatchObject({
      type: "expense", amount: 20, walletId: "w1",
    });
    expect(mocks.operations).toEqual({ set: [], update: [], delete: [] });
  });

  it("reverses a transfer on deletion and rejects insufficient refund balance atomically", async () => {
    seedWallet("w1", 60);
    seedWallet("w2", 90);
    mocks.snapshots.set("transactions/tx1", snapshot({
      id: "tx1", type: "transfer", walletId: "w1", toWalletId: "w2", amount: 40,
    }));

    await removeTransaction("u1", "tx1");
    expect([walletBalance("w1"), walletBalance("w2")]).toEqual([100, 50]);
    expect(mocks.operations.delete).toContainEqual([expect.objectContaining({ path: "transactions/tx1" })]);

    mocks.operations.set.length = 0;
    mocks.operations.update.length = 0;
    mocks.operations.delete.length = 0;
    mocks.snapshots.set("transactions/tx2", snapshot({
      id: "tx2", type: "transfer", walletId: "w1", toWalletId: "w2", amount: 60,
    }));
    seedWallet("w1", 40);
    seedWallet("w2", 50);

    await expect(removeTransaction("u1", "tx2")).rejects.toThrow("destination wallet no longer has enough balance");
    expect([walletBalance("w1"), walletBalance("w2")]).toEqual([40, 50]);
    expect(mocks.snapshots.has("transactions/tx2")).toBe(true);
    expect(mocks.operations).toEqual({ set: [], update: [], delete: [] });
  });

  it.each([
    ["source", "w1", "w2"],
    ["destination", "w2", "w1"],
  ])("rejects deleting a transfer when its %s wallet is missing", async (_label, missingWallet, existingWallet) => {
    seedWallet(existingWallet, 70);
    mocks.snapshots.set("transactions/tx1", snapshot({
      id: "tx1", type: "transfer", walletId: "w1", toWalletId: "w2", amount: 30,
    }));

    await expect(removeTransaction("u1", "tx1")).rejects.toThrow("Wallet not found");
    expect(mocks.snapshots.has("transactions/tx1")).toBe(true);
    expect(mocks.snapshots.has(`wallets/${missingWallet}`)).toBe(false);
    expect(mocks.operations).toEqual({ set: [], update: [], delete: [] });
  });

  it("adds grouped transactions to an existing group and rejects missing or full groups", async () => {
    seedWallet("w1", 100);
    mocks.snapshots.set("groups/g1", snapshot({ transactionIds: ["prior-tx"] }));

    await addTransaction("u1", makeTransaction({ id: "grouped-tx", groupId: "g1" }));

    expect(mocks.snapshots.get("groups/g1")?.data().transactionIds).toEqual(["prior-tx", "grouped-tx"]);
    expect(mocks.snapshots.get("transactions/grouped-tx")?.data()).toMatchObject({ groupId: "g1" });

    mocks.operations.set.length = 0;
    mocks.operations.update.length = 0;
    mocks.operations.delete.length = 0;
    seedWallet("w1", 100);
    await expect(addTransaction("u1", makeTransaction({ id: "no-group", groupId: "missing" })))
      .rejects.toThrow("Transaction group not found");
    expect(mocks.operations).toEqual({ set: [], update: [], delete: [] });
    expect(walletBalance("w1")).toBe(100);

    mocks.snapshots.set("groups/full", snapshot({
      transactionIds: Array.from({ length: MAX_GROUP_TRANSACTIONS }, (_, index) => `tx-${index}`),
    }));
    await expect(addTransaction("u1", makeTransaction({ id: "at-cap", groupId: "full" })))
      .rejects.toThrow(`${MAX_GROUP_TRANSACTIONS}-transaction limit`);
    expect(mocks.snapshots.has("transactions/at-cap")).toBe(false);
    expect(mocks.operations).toEqual({ set: [], update: [], delete: [] });
  });

  it("removes a deleted transaction ID from its group and rejects missing groups atomically", async () => {
    seedWallet("w1", 80);
    mocks.snapshots.set("groups/g1", snapshot({ transactionIds: ["tx1", "tx2"] }));
    mocks.snapshots.set("transactions/tx1", snapshot({
      id: "tx1", type: "expense", walletId: "w1", amount: 20, groupId: "g1",
    }));

    await removeTransaction("u1", "tx1");
    expect(mocks.snapshots.get("groups/g1")?.data().transactionIds).toEqual(["tx2"]);
    expect(walletBalance("w1")).toBe(100);
    expect(mocks.operations.update).toContainEqual([
      expect.objectContaining({ path: "groups/g1" }),
      expect.objectContaining({ transactionIds: ["tx2"] }),
    ]);

    mocks.operations.set.length = 0;
    mocks.operations.update.length = 0;
    mocks.operations.delete.length = 0;
    mocks.snapshots.set("transactions/orphaned", snapshot({
      id: "orphaned", type: "expense", walletId: "w1", amount: 10, groupId: "missing",
    }));
    await expect(removeTransaction("u1", "orphaned")).rejects.toThrow("transaction's group could not be found");
    expect(mocks.snapshots.has("transactions/orphaned")).toBe(true);
    expect(walletBalance("w1")).toBe(100);
    expect(mocks.operations).toEqual({ set: [], update: [], delete: [] });
  });
});
