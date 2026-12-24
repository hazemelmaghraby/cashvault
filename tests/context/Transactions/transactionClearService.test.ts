import { beforeEach, describe, expect, it, vi } from "vitest";

const getDocsMock = vi.fn();
const batchDeleteMock = vi.fn();
const batchUpdateMock = vi.fn();
const commitMock = vi.fn();

vi.mock("firebase/firestore", () => ({
  getDocs: (...args: unknown[]) => getDocsMock(...args),
  writeBatch: vi.fn(() => ({
    delete: (...args: unknown[]) => batchDeleteMock(...args),
    update: (...args: unknown[]) => batchUpdateMock(...args),
    commit: (...args: unknown[]) => commitMock(...args),
  })),
}));

vi.mock("../../../src/firebase/firestore", () => ({
  db: { name: "test-db" },
}));

vi.mock("../../../src/context/Transactions/transactionHelpers", () => ({
  FIRESTORE_BATCH_LIMIT: 500,
  userRefs: vi.fn((userId: string) => ({
    wallets: () => ({ kind: "wallets", userId }),
    transactions: () => ({ kind: "transactions", userId }),
    groups: () => ({ kind: "groups", userId }),
  })),
}));

import { clearAllWalletsBalances, clearTransactions } from "../../../src/context/Transactions/transactionClearService";

beforeEach(() => {
  getDocsMock.mockReset();
  batchDeleteMock.mockReset();
  batchUpdateMock.mockReset();
  commitMock.mockReset();
  commitMock.mockResolvedValue(undefined);
});

describe("clearAllWalletsBalances", () => {
  it("does nothing when no wallets exist", async () => {
    getDocsMock.mockResolvedValue({ empty: true });

    await clearAllWalletsBalances("user-1");

    expect(batchUpdateMock).not.toHaveBeenCalled();
    expect(commitMock).not.toHaveBeenCalled();
  });

  it("sets every wallet balance to zero", async () => {
    getDocsMock.mockResolvedValue({
      empty: false,
      forEach: (callback: (doc: { ref: string }) => void) => {
        callback({ ref: "wallet-1" });
        callback({ ref: "wallet-2" });
      },
    });

    await clearAllWalletsBalances("user-1");

    expect(batchUpdateMock).toHaveBeenNthCalledWith(1, "wallet-1", { balance: 0 });
    expect(batchUpdateMock).toHaveBeenNthCalledWith(2, "wallet-2", { balance: 0 });
    expect(commitMock).toHaveBeenCalledOnce();
  });
});

describe("clearTransactions", () => {
  it("deletes transaction and group documents in batches", async () => {
    getDocsMock
      .mockResolvedValueOnce({
        docs: [{ ref: "tx-1" }, { ref: "tx-2" }],
      })
      .mockResolvedValueOnce({
        docs: [{ ref: "group-1" }],
      });

    await clearTransactions("user-1");

    expect(batchDeleteMock).toHaveBeenCalledWith("tx-1");
    expect(batchDeleteMock).toHaveBeenCalledWith("tx-2");
    expect(batchDeleteMock).toHaveBeenCalledWith("group-1");
    expect(commitMock).toHaveBeenCalledOnce();
  });

  it("propagates Firestore read and commit errors", async () => {
    getDocsMock.mockRejectedValueOnce(new Error("read failed"));
    await expect(clearTransactions("user-1")).rejects.toThrow("read failed");

    getDocsMock
      .mockResolvedValueOnce({ docs: [{ ref: "tx-1" }] })
      .mockResolvedValueOnce({ docs: [] });
    commitMock.mockRejectedValueOnce(new Error("commit failed"));
    await expect(clearTransactions("user-1")).rejects.toThrow("commit failed");
  });
});
