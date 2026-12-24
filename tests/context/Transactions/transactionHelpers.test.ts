import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("firebase/firestore", () => ({
  collection: vi.fn((_db, ...segments) => ({ type: "collection", path: segments.join("/") })),
  doc: vi.fn((_db, ...segments) => ({ id: segments.at(-1), type: "doc", path: segments.join("/") })),
}));

vi.mock("../../../src/firebase/firestore", () => ({
  db: { name: "test-db" },
}));

import { collection, doc } from "firebase/firestore";
import {
  createReceiptId,
  createTransactionId,
  FIRESTORE_BATCH_LIMIT,
  MAX_GROUP_TRANSACTIONS,
  userRefs,
} from "../../../src/context/Transactions/transactionHelpers";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.123456);
});

describe("transaction helpers", () => {
  it("defines safe batching and grouping limits", () => {
    expect(MAX_GROUP_TRANSACTIONS).toBe(300);
    expect(FIRESTORE_BATCH_LIMIT).toBe(500);
  });

  it("creates a receipt ID with date and random suffix", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-02-03T12:00:00Z"));

    expect(createReceiptId()).toMatch(/^RCPT-20260203-[A-Z0-9]{6}$/);
    vi.useRealTimers();
  });

  it("creates transaction IDs from crypto.randomUUID", () => {
    vi.stubGlobal("crypto", { randomUUID: vi.fn(() => "generated-id") });
    expect(createTransactionId()).toBe("generated-id");
  });

  it("creates all user-scoped Firestore references", () => {
    const refs = userRefs("user-1");

    expect(refs.transactions()).toMatchObject({ type: "collection", path: "users/user-1/transactions" });
    expect(refs.transaction("tx-1")).toMatchObject({ id: "tx-1", type: "doc" });
    expect(refs.groups()).toMatchObject({ type: "collection", path: "users/user-1/transactionGroups" });
    expect(refs.group("group-1")).toMatchObject({ id: "group-1", type: "doc" });
    expect(refs.wallets()).toMatchObject({ type: "collection", path: "users/user-1/wallets" });
    expect(refs.wallet("wallet-1")).toMatchObject({ id: "wallet-1", type: "doc" });
    expect(collection).toHaveBeenCalled();
    expect(doc).toHaveBeenCalled();
  });
});
