import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  collection: vi.fn(() => "wallet-collection"),
  doc: vi.fn((_db: unknown, ...parts: string[]) => ({ path: parts.join("/") })),
  onSnapshot: vi.fn(),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  deleteDoc: vi.fn(),
  currentUser: { uid: "u1" } as { uid: string } | null,
}));

vi.mock("firebase/firestore", () => ({
  collection: mocks.collection,
  doc: mocks.doc,
  onSnapshot: mocks.onSnapshot,
  setDoc: mocks.setDoc,
  updateDoc: mocks.updateDoc,
  deleteDoc: mocks.deleteDoc,
}));
vi.mock("../../src/firebase/firestore", () => ({ db: {} }));
vi.mock("../../src/context/AuthContext", () => ({ useAuth: () => ({ user: mocks.currentUser }) }));

import { WalletProvider } from "../../src/context/WalletContext";
import { useWallet } from "../../src/hooks/useWallet";

const wrapper = ({ children }: { children: React.ReactNode }) => <WalletProvider>{children}</WalletProvider>;

const wallet = {
  id: "w1",
  name: "Cash",
  balance: 150,
  currency: "EGP",
  color: "#abc",
  type: "cash" as const,
};

beforeEach(() => {
  mocks.collection.mockClear();
  mocks.doc.mockClear();
  mocks.setDoc.mockReset();
  mocks.updateDoc.mockReset();
  mocks.deleteDoc.mockReset();
  mocks.onSnapshot.mockReset();
  mocks.currentUser = { uid: "u1" };
  mocks.onSnapshot.mockImplementation((_ref, next) => {
    next({ docs: [{ id: "w1", data: () => ({ name: "Cash", balance: 150, currency: "EGP", color: "#abc", type: "cash" }) }] });
    return vi.fn();
  });
});

describe("WalletProvider", () => {
  it("subscribes to user wallets and maps snapshot data to state", async () => {
    const { result } = renderHook(() => useWallet(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.wallets).toEqual([{ ...wallet }]);
    expect(mocks.collection).toHaveBeenCalledWith({}, "users", "u1", "wallets");
  });

  it("creates and updates wallet documents with supported wallet attributes", async () => {
    const { result } = renderHook(() => useWallet(), { wrapper });

    await act(async () => {
      await result.current.addWallet(wallet);
      await result.current.updateWallet({ ...wallet, name: "Updated" });
    });

    expect(mocks.setDoc).toHaveBeenCalledWith(
      { path: "users/u1/wallets/w1" },
      expect.objectContaining({ name: "Cash", balance: 150, type: "cash", icon: null })
    );
    expect(mocks.updateDoc).toHaveBeenCalledWith(
      { path: "users/u1/wallets/w1" },
      expect.objectContaining({ name: "Updated", currency: "EGP" })
    );
  });

  it("deletes a wallet and propagates Firestore errors", async () => {
    const { result } = renderHook(() => useWallet(), { wrapper });
    await act(async () => result.current.removeWallet("w1"));
    expect(mocks.deleteDoc).toHaveBeenCalledWith({ path: "users/u1/wallets/w1" });

    mocks.setDoc.mockRejectedValue(new Error("write failed"));
    await expect(result.current.addWallet(wallet)).rejects.toThrow("write failed");
  });

  it("clears state and refuses writes when no user is authenticated", async () => {
    mocks.currentUser = null;
    const { result } = renderHook(() => useWallet(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.wallets).toEqual([]);
    await expect(result.current.addWallet(wallet)).rejects.toThrow("User is not authenticated");
    await expect(result.current.updateWallet(wallet)).rejects.toThrow("User is not authenticated");
    await act(async () => result.current.removeWallet("w1"));
    expect(mocks.onSnapshot).not.toHaveBeenCalled();
  });
});
