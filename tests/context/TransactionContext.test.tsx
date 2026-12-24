import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  user: { uid: "u1" } as { uid: string } | null,
  onSnapshot: vi.fn(),
  transactionService: {
    addTransaction: vi.fn(),
    transferMoney: vi.fn(),
    editTransaction: vi.fn(),
    removeTransaction: vi.fn(),
  },
  groupService: {
    createTransactionGroup: vi.fn(),
    addTransactionToGroup: vi.fn(),
    deleteTransactionGroup: vi.fn(),
  },
  adminService: {
    clearAllWalletsBalances: vi.fn(),
    clearTransactions: vi.fn(),
  },
  refs: {
    transactions: () => "transactions-ref",
    groups: () => "groups-ref",
  },
}));

vi.mock("firebase/firestore", () => ({ onSnapshot: mocks.onSnapshot }));
vi.mock("../../src/context/AuthContext", () => ({ useAuth: () => ({ user: mocks.user }) }));
vi.mock("../../src/context/Transactions/transactionHelpers", () => ({ userRefs: () => mocks.refs }));
vi.mock("../../src/context/Transactions/transactionService", () => mocks.transactionService);
vi.mock("../../src/context/Transactions/transactionGroupService", () => mocks.groupService);
vi.mock("../../src/context/Transactions/transactionClearService", () => mocks.adminService);

import { TransactionProvider } from "../../src/context/TransactionContext";
import { useTransaction } from "../../src/hooks/useTransaction";
import type { Transaction } from "../../src/features/Transactions/types/transactionTypes";

const wrapper = ({ children }: { children: React.ReactNode }) => <TransactionProvider>{children}</TransactionProvider>;
const transaction: Transaction = {
  id: "tx",
  type: "income",
  walletId: "w1",
  title: "Test",
  amount: 10,
  categoryId: "cat",
  date: "2026-01-01",
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
  currency: "EGP",
  status: "completed",
};

beforeEach(() => {
  mocks.user = { uid: "u1" };
  mocks.onSnapshot.mockReset();
  Object.values(mocks.transactionService).forEach((mock) => mock.mockReset());
  Object.values(mocks.groupService).forEach((mock) => mock.mockReset());
  Object.values(mocks.adminService).forEach((mock) => mock.mockReset());
  mocks.onSnapshot.mockImplementation((ref: string, callback: (snapshot: unknown) => void) => {
    if (ref === "transactions-ref") {
      callback({ docs: [{ id: "tx1", data: () => ({ title: "Income", type: "income" }) }] });
    } else {
      callback({
        docs: [
          { id: "g1", data: () => ({ name: "Older", date: new Date(2026, 0, 1) }) },
          { id: "g2", data: () => ({ name: "Newer", date: { toDate: () => new Date(2026, 1, 1) } }) },
        ],
      });
    }
    return vi.fn();
  });
});

describe("TransactionProvider state", () => {
  it("subscribes to transactions and groups and sorts groups newest first", async () => {
    const { result } = renderHook(() => useTransaction(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.transactions).toEqual([
      { id: "tx1", title: "Income", type: "income" },
    ]);
    expect(result.current.groups.map((group) => group.name)).toEqual(["Newer", "Older"]);
    expect(result.current.groups[0].date).toEqual(new Date(2026, 1, 1));
  });

  it("clears state and transaction commands enforce authentication", async () => {
    mocks.user = null;
    const { result } = renderHook(() => useTransaction(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.transactions).toEqual([]);
    expect(result.current.groups).toEqual([]);
    expect(() => result.current.addTransaction(transaction)).toThrow("User is not authenticated");
    expect(() => result.current.createTransactionGroup("Group")).toThrow("User is not authenticated");
    await act(async () => result.current.removeTransaction("tx1"));
    expect(mocks.onSnapshot).not.toHaveBeenCalled();
    expect(mocks.transactionService.removeTransaction).not.toHaveBeenCalled();
  });

  it("routes authenticated context actions to their Firebase services", async () => {
    const { result } = renderHook(() => useTransaction(), { wrapper });

    await act(async () => {
      await result.current.addTransaction(transaction);
      await result.current.transferMoney({ ...transaction, id: "transfer", type: "transfer", toWalletId: "w2" });
      await result.current.editTransaction(transaction);
      await result.current.removeTransaction("tx");
      await result.current.addTransactionToGroup("tx", "g1");
      await result.current.deleteTransactionGroup("g1");
      await result.current.clearAllWalletsBalances();
      await result.current.clearTransactions();
    });

    expect(mocks.transactionService.addTransaction).toHaveBeenCalledWith("u1", transaction);
    expect(mocks.transactionService.transferMoney).toHaveBeenCalledWith("u1", {
      ...transaction, id: "transfer", type: "transfer", toWalletId: "w2",
    });
    expect(mocks.transactionService.editTransaction).toHaveBeenCalledWith("u1", transaction);
    expect(mocks.transactionService.removeTransaction).toHaveBeenCalledWith("u1", "tx");
    expect(mocks.groupService.addTransactionToGroup).toHaveBeenCalledWith("u1", "tx", "g1");
    expect(mocks.groupService.deleteTransactionGroup).toHaveBeenCalledWith("u1", "g1");
    expect(mocks.adminService.clearAllWalletsBalances).toHaveBeenCalledWith("u1");
    expect(mocks.adminService.clearTransactions).toHaveBeenCalledWith("u1");
  });
});
