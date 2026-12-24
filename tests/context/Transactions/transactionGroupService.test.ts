import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const snapshots = new Map<string, { exists: () => boolean; data: () => Record<string, unknown> }>();
  const writes = { set: [] as unknown[], update: [] as unknown[], delete: [] as unknown[] };
  const refs = {
    group: (id: string) => ({ path: `groups/${id}`, id }),
    transaction: (id: string) => ({ path: `transactions/${id}`, id }),
    wallet: (id: string) => ({ path: `wallets/${id}`, id }),
  };
  const tx = {
    get: vi.fn(async (ref: { path: string }) => snapshots.get(ref.path) ?? { exists: () => false, data: () => ({}) }),
    update: vi.fn((...args: unknown[]) => writes.update.push(args)),
    delete: vi.fn((...args: unknown[]) => writes.delete.push(args)),
  };
  return {
    snapshots, writes, refs, tx,
    setDoc: vi.fn(async (...args: unknown[]) => writes.set.push(args)),
    runTransaction: vi.fn(async (_db: unknown, callback: (transaction: typeof tx) => Promise<void>) => callback(tx)),
  };
});

vi.mock("firebase/firestore", () => ({
  runTransaction: mocks.runTransaction,
  setDoc: mocks.setDoc,
}));
vi.mock("../../../src/firebase/firestore", () => ({ db: {} }));
vi.mock("../../../src/context/Transactions/transactionHelpers", () => ({
  FIRESTORE_BATCH_LIMIT: 500,
  MAX_GROUP_TRANSACTIONS: 300,
  userRefs: () => mocks.refs,
}));

import {
  addTransactionToGroup,
  createTransactionGroup,
  deleteTransactionGroup,
} from "../../../src/context/Transactions/transactionGroupService";

const snapshot = (data: Record<string, unknown>) => ({ exists: () => true, data: () => data });

beforeEach(() => {
  mocks.snapshots.clear();
  Object.values(mocks.writes).forEach((list) => { list.length = 0; });
  mocks.tx.get.mockClear();
  mocks.tx.update.mockClear();
  mocks.tx.delete.mockClear();
  mocks.setDoc.mockClear();
  mocks.runTransaction.mockClear();
  vi.stubGlobal("crypto", { randomUUID: () => "new-group" });
});

describe("createTransactionGroup", () => {
  it("trims fields and saves an empty group with a generated ID", async () => {
    const id = await createTransactionGroup("u1", "  Monthly  ", "  bills  ", "2026-01-01");

    expect(id).toBe("new-group");
    expect(mocks.setDoc).toHaveBeenCalledWith(
      expect.objectContaining({ path: "groups/new-group" }),
      expect.objectContaining({
        name: "Monthly",
        description: "bills",
        date: "2026-01-01",
        transactionIds: [],
      })
    );
  });

  it("rejects empty names", async () => {
    await expect(createTransactionGroup("u1", "  ")).rejects.toThrow("Group name is required");
    expect(mocks.setDoc).not.toHaveBeenCalled();
  });
});

describe("addTransactionToGroup", () => {
  it("adds a transaction and updates both group references", async () => {
    mocks.snapshots.set("transactions/tx1", snapshot({ id: "tx1" }));
    mocks.snapshots.set("groups/g1", snapshot({ transactionIds: [] }));

    await addTransactionToGroup("u1", "tx1", "g1");

    expect(mocks.writes.update).toHaveLength(2);
    expect(mocks.writes.update).toContainEqual([
      expect.objectContaining({ path: "transactions/tx1" }),
      expect.objectContaining({ groupId: "g1" }),
    ]);
    expect(mocks.writes.update).toContainEqual([
      expect.objectContaining({ path: "groups/g1" }),
      expect.objectContaining({ transactionIds: ["tx1"] }),
    ]);
  });

  it("rejects invalid IDs, missing documents, and transactions assigned elsewhere", async () => {
    await expect(addTransactionToGroup("u1", "", "g1")).rejects.toThrow("Transaction ID is required");
    await expect(addTransactionToGroup("u1", "tx1", "")).rejects.toThrow("Group ID is required");

    mocks.snapshots.set("transactions/tx1", snapshot({ id: "tx1", groupId: "another" }));
    mocks.snapshots.set("groups/g1", snapshot({ transactionIds: [] }));
    await expect(addTransactionToGroup("u1", "tx1", "g1")).rejects.toThrow("already belongs");

    mocks.snapshots.clear();
    await expect(addTransactionToGroup("u1", "tx1", "g1")).rejects.toThrow("Transaction not found");
  });

  it("does not duplicate already grouped IDs or exceed the group cap", async () => {
    mocks.snapshots.set("transactions/tx1", snapshot({ id: "tx1", groupId: "g1" }));
    mocks.snapshots.set("groups/g1", snapshot({ transactionIds: ["tx1"] }));
    await addTransactionToGroup("u1", "tx1", "g1");
    expect(mocks.writes.update).toHaveLength(1);

    mocks.writes.update.length = 0;
    mocks.snapshots.set("transactions/tx-new", snapshot({ id: "tx-new" }));
    mocks.snapshots.set("groups/g1", snapshot({ transactionIds: Array.from({ length: 300 }, (_, i) => `tx${i}`) }));
    await expect(addTransactionToGroup("u1", "tx-new", "g1")).rejects.toThrow("300-transaction limit");
  });
});

describe("deleteTransactionGroup", () => {
  it("reverses grouped expenses, deletes members, and deletes the group", async () => {
    mocks.snapshots.set("groups/g1", snapshot({ transactionIds: ["tx1"] }));
    mocks.snapshots.set("transactions/tx1", snapshot({
      id: "tx1", groupId: "g1", type: "expense", walletId: "w1", amount: 25,
    }));
    mocks.snapshots.set("wallets/w1", snapshot({ balance: 75 }));

    await deleteTransactionGroup("u1", "g1");

    expect(mocks.writes.update).toContainEqual([expect.objectContaining({ path: "wallets/w1" }), { balance: 100 }]);
    expect(mocks.writes.delete).toEqual([
      [expect.objectContaining({ path: "transactions/tx1" })],
      [expect.objectContaining({ path: "groups/g1" })],
    ]);
  });

  it("refuses deletion when a grouped transaction or wallet is missing", async () => {
    mocks.snapshots.set("groups/g1", snapshot({ transactionIds: ["missing"] }));
    await expect(deleteTransactionGroup("u1", "g1")).rejects.toThrow("could not be found");
    expect(mocks.writes.delete).toHaveLength(0);

    mocks.snapshots.set("groups/g1", snapshot({ transactionIds: ["tx1"] }));
    mocks.snapshots.set("transactions/tx1", snapshot({
      id: "tx1", groupId: "g1", type: "income", walletId: "gone", amount: 10,
    }));
    await expect(deleteTransactionGroup("u1", "g1")).rejects.toThrow("wallet used by this group");
  });
});
