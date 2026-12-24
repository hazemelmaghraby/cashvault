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
  unsubscribers: [] as ReturnType<typeof vi.fn>[],
  refs: {
    transactions: (userId: string) => `transactions-ref:${userId}`,
    groups: (userId: string) => `groups-ref:${userId}`,
  },
}));

vi.mock("firebase/firestore", () => ({ onSnapshot: mocks.onSnapshot }));
vi.mock("../../src/context/AuthContext", () => ({ useAuth: () => ({ user: mocks.user }) }));
vi.mock("../../src/context/Transactions/transactionHelpers", () => ({
  userRefs: (userId: string) => ({
    transactions: () => mocks.refs.transactions(userId),
    groups: () => mocks.refs.groups(userId),
  }),
}));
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
  mocks.unsubscribers.length = 0;
  Object.values(mocks.transactionService).forEach((mock) => mock.mockReset());
  Object.values(mocks.groupService).forEach((mock) => mock.mockReset());
  Object.values(mocks.adminService).forEach((mock) => mock.mockReset());
  mocks.onSnapshot.mockImplementation((ref: string, callback: (snapshot: unknown) => void) => {
    if (ref.startsWith("transactions-ref:")) {
      const userId = ref.split(":")[1];
      callback({
        docs: [{
          id: userId === "u1" ? "tx1" : "tx2",
          data: () => ({ title: userId === "u1" ? "Income" : "New user income", type: "income" }),
        }],
      });
    } else {
      const userId = ref.split(":")[1];
      callback({
        docs: [
          {
            id: userId === "u1" ? "g1" : "g3",
            data: () => ({ name: userId === "u1" ? "Older" : "New user's group", date: new Date(2026, 0, 1) }),
          },
          ...(userId === "u1" ? [{
            id: "g2",
            data: () => ({ name: "Newer", date: { toDate: () => new Date(2026, 1, 1) } }),
          }] : []),
        ],
      });
    }
    const unsubscribe = vi.fn();
    mocks.unsubscribers.push(unsubscribe);
    return unsubscribe;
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
    const transfer: Transaction = {
      ...transaction, type: "transfer", toWalletId: "w2",
    };
    const commands = [
      () => result.current.createTransactionGroup("Group"),
      () => result.current.addTransactionToGroup("tx1", "g1"),
      () => result.current.deleteTransactionGroup("g1"),
      () => result.current.addTransaction(transaction),
      () => result.current.transferMoney(transfer),
      () => result.current.editTransaction(transaction),
      () => result.current.clearAllWalletsBalances(),
      () => result.current.clearTransactions(),
    ];
    for (const command of commands) {
      expect(command).toThrow("User is not authenticated");
    }

    await act(async () => result.current.removeTransaction("tx1"));
    expect(mocks.onSnapshot).not.toHaveBeenCalled();
    expect(mocks.transactionService.removeTransaction).not.toHaveBeenCalled();
  });

  it("routes authenticated context actions to their Firebase services", async () => {
    const { result } = renderHook(() => useTransaction(), { wrapper });

    await act(async () => {
      await result.current.createTransactionGroup("Monthly budget", "Recurring household costs", "2026-01-01");
      await result.current.addTransaction(transaction);
      await result.current.transferMoney({ ...transaction, id: "transfer", type: "transfer", toWalletId: "w2" });
      await result.current.editTransaction(transaction);
      await result.current.removeTransaction("tx");
      await result.current.addTransactionToGroup("tx", "g1");
      await result.current.deleteTransactionGroup("g1");
      await result.current.clearAllWalletsBalances();
      await result.current.clearTransactions();
    });

    expect(mocks.groupService.createTransactionGroup).toHaveBeenCalledWith(
      "u1", "Monthly budget", "Recurring household costs", "2026-01-01",
    );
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

  it("reports Firestore subscription errors and ends the loading state", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.onSnapshot.mockImplementation((_ref, _next, onError) => {
      onError(new Error("subscription unavailable"));
      return vi.fn();
    });

    const { result } = renderHook(() => useTransaction(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(consoleError).toHaveBeenCalledWith("Failed to load transactions:", expect.any(Error));
    expect(consoleError).toHaveBeenCalledWith("Failed to load transaction groups:", expect.any(Error));
  });

  it("unsubscribes from both Firestore listeners when unmounted", async () => {
    const { unmount } = renderHook(() => useTransaction(), { wrapper });
    await waitFor(() => expect(mocks.unsubscribers).toHaveLength(2));

    unmount();

    expect(mocks.unsubscribers).toHaveLength(2);
    expect(mocks.unsubscribers.every((unsubscribe) => unsubscribe.mock.calls.length === 1)).toBe(true);
  });

  it("re-subscribes and replaces state when the authenticated user changes", async () => {
    const { result, rerender } = renderHook(() => useTransaction(), { wrapper });
    await waitFor(() => expect(result.current.transactions[0]?.id).toBe("tx1"));
    expect(result.current.groups.map((group) => group.name)).toEqual(["Newer", "Older"]);

    mocks.user = { uid: "u2" };
    rerender();

    await waitFor(() => expect(result.current.transactions[0]?.id).toBe("tx2"));
    expect(result.current.transactions[0]?.title).toBe("New user income");
    expect(result.current.groups.map((group) => group.name)).toEqual(["New user's group"]);
    expect(mocks.unsubscribers.slice(0, 2).every((unsubscribe) => unsubscribe.mock.calls.length === 1)).toBe(true);
    expect(mocks.onSnapshot).toHaveBeenCalledWith("transactions-ref:u2", expect.any(Function), expect.any(Function));
  });
});
