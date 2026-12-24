import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const records = new Map<string, Record<string, unknown>>();
  const transactionWrites: unknown[][] = [];
  const getDocsResults: Array<{ empty: boolean; docs?: Array<{ ref: { path: string } }> }> = [];
  const currentUser: { value: { uid: string } | null } = { value: { uid: "u1" } };
  const firestoreTransaction = {
    get: vi.fn(async (ref: { path: string }) => {
      const data = records.get(ref.path);
      return {
        id: ref.path.split("/").pop(),
        exists: () => !!data,
        data: () => data ?? {},
      };
    }),
    update: vi.fn((...args: unknown[]) => transactionWrites.push(args)),
  };
  return {
    records, transactionWrites, getDocsResults, currentUser, firestoreTransaction,
    collection: vi.fn((_db: unknown, ...parts: string[]) => ({ path: parts.join("/") || "invitations" })),
    doc: vi.fn((_dbOrCollection: unknown, ...parts: string[]) => ({
      id: parts.at(-1) ?? "generated-invitation",
      path: parts.length ? parts.join("/") : "invitations/generated-invitation",
    })),
    onSnapshot: vi.fn(),
    orderBy: vi.fn((...args: unknown[]) => ({ type: "orderBy", args })),
    query: vi.fn((...args: unknown[]) => ({ type: "query", args })),
    serverTimestamp: vi.fn(() => "server-time"),
    setDoc: vi.fn(),
    where: vi.fn((...args: unknown[]) => ({ type: "where", args })),
    getDocs: vi.fn(async () => getDocsResults.shift() ?? { empty: true }),
    limit: vi.fn((value: number) => ({ type: "limit", value })),
    runTransaction: vi.fn(async (_db: unknown, callback: (transaction: typeof firestoreTransaction) => Promise<void>) =>
      callback(firestoreTransaction)
    ),
  };
});

vi.mock("firebase/firestore", () => ({
  collection: mocks.collection,
  doc: mocks.doc,
  onSnapshot: mocks.onSnapshot,
  orderBy: mocks.orderBy,
  query: mocks.query,
  serverTimestamp: mocks.serverTimestamp,
  setDoc: mocks.setDoc,
  where: mocks.where,
  getDocs: mocks.getDocs,
  limit: mocks.limit,
  runTransaction: mocks.runTransaction,
}));
vi.mock("../../src/firebase/firestore", () => ({ db: {} }));
vi.mock("../../src/context/AuthContext", () => ({ useAuth: () => ({ user: mocks.currentUser.value }) }));

import { InvitationProvider } from "../../src/context/InvitationContext";
import { useInvitations } from "../../src/hooks/useInvitations";

const wrapper = ({ children }: { children: React.ReactNode }) => <InvitationProvider>{children}</InvitationProvider>;

const setRoleSnapshots = (role: string | null) => {
  mocks.onSnapshot.mockImplementation((ref: { path: string }, callback: (snapshot: unknown) => void) => {
    if (ref.path === "users/u1") {
      callback({ exists: () => role !== null, data: () => ({ role }) });
    } else {
      callback({ docs: [] });
    }
    return vi.fn();
  });
};

beforeEach(() => {
  mocks.records.clear();
  mocks.transactionWrites.length = 0;
  mocks.getDocsResults.length = 0;
  mocks.currentUser.value = { uid: "u1" };
  mocks.getDocs.mockClear();
  mocks.runTransaction.mockClear();
  mocks.setDoc.mockReset();
  mocks.query.mockClear();
  mocks.onSnapshot.mockReset();
  mocks.firestoreTransaction.get.mockClear();
  mocks.firestoreTransaction.update.mockClear();
  vi.stubGlobal("crypto", {
    getRandomValues: (values: Uint8Array) => {
      values.fill(0);
      return values;
    },
  });
  setRoleSnapshots("admin");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("InvitationProvider permissions and code creation", () => {
  it("only allows owner/admin invitation management", async () => {
    setRoleSnapshots("staff");
    const { result } = renderHook(() => useInvitations(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.canManageInvitations).toBe(false);
    expect(result.current.invitations).toEqual([]);
    await expect(result.current.generateInvitation()).rejects.toThrow("permission");
  });

  it("generates a formatted unique code and retries a collision", async () => {
    mocks.getDocsResults.push({ empty: false }, { empty: true });
    const { result } = renderHook(() => useInvitations(), { wrapper });
    await waitFor(() => expect(result.current.canManageInvitations).toBe(true));

    let invitation!: Awaited<ReturnType<typeof result.current.generateInvitation>>;
    await act(async () => { invitation = await result.current.generateInvitation(); });

    expect(invitation).toMatchObject({
      code: "AAAA-AAAA-AAAA",
      status: "available",
      createdBy: "u1",
      usedBy: null,
      usedAt: null,
    });
    expect(mocks.getDocs).toHaveBeenCalledTimes(2);
    expect(mocks.setDoc).toHaveBeenCalledWith(
      expect.objectContaining({ path: "invitations/generated-invitation" }),
      expect.objectContaining({ code: "AAAA-AAAA-AAAA", createdAt: "server-time" })
    );
  });

  it("fails after repeated code collisions", async () => {
    mocks.getDocsResults.push(...Array.from({ length: 5 }, () => ({ empty: false })));
    const { result } = renderHook(() => useInvitations(), { wrapper });
    await waitFor(() => expect(result.current.canManageInvitations).toBe(true));

    await expect(result.current.generateInvitation()).rejects.toThrow("Unable to generate a unique");
    expect(mocks.setDoc).not.toHaveBeenCalled();
  });
});

describe("InvitationProvider redemption", () => {
  it("normalizes the input and atomically activates the user", async () => {
    mocks.getDocsResults.push({ empty: false, docs: [{ ref: { path: "invitations/code1" } }] });
    mocks.records.set("invitations/code1", { code: "ABCD-EFGH-JK23", status: "available" });
    mocks.records.set("users/u1", { status: "uninvited", role: "user" });
    const { result } = renderHook(() => useInvitations(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => result.current.redeemInvitation("abcd efgh jk23"));

    expect(mocks.where).toHaveBeenCalledWith("code", "==", "ABCD-EFGH-JK23");
    expect(mocks.firestoreTransaction.update).toHaveBeenNthCalledWith(
      1, { path: "invitations/code1" }, { status: "used", usedBy: "u1", usedAt: "server-time" }
    );
    expect(mocks.firestoreTransaction.update).toHaveBeenNthCalledWith(
      2, expect.objectContaining({ path: "users/u1" }), { status: "active", invitationCodeId: "code1" }
    );
  });

  it("validates code shape, availability, profile existence, and eligibility", async () => {
    const { result } = renderHook(() => useInvitations(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    await expect(result.current.redeemInvitation("short")).rejects.toThrow("valid invitation code");

    mocks.getDocsResults.push({ empty: true });
    await expect(result.current.redeemInvitation("ABCDEFGHJK23")).rejects.toThrow("Invalid invitation code");

    mocks.getDocsResults.push({ empty: false, docs: [{ ref: { path: "invitations/code1" } }] });
    mocks.records.set("invitations/code1", { code: "ABCD-EFGH-JK23", status: "available" });
    await expect(result.current.redeemInvitation("ABCDEFGHJK23")).rejects.toThrow("profile could not be found");

    mocks.getDocsResults.push({ empty: false, docs: [{ ref: { path: "invitations/code1" } }] });
    mocks.records.set("users/u1", { status: "active", role: "user" });
    await expect(result.current.redeemInvitation("ABCDEFGHJK23")).rejects.toThrow("not eligible");
  });

  it("requires a signed-in user before redeeming or generating", async () => {
    mocks.currentUser.value = null;
    const { result } = renderHook(() => useInvitations(), { wrapper });

    await expect(result.current.generateInvitation()).rejects.toThrow("not authenticated");
    await expect(result.current.redeemInvitation("ABCDEFGHJK23")).rejects.toThrow("not authenticated");
  });
});
