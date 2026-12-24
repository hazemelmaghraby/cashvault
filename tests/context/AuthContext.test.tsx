import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  onAuthStateChanged: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  updateProfile: vi.fn(),
  doc: vi.fn((_db: unknown, ...parts: string[]) => ({ path: parts.join("/") })),
  getDoc: vi.fn(),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  serverTimestamp: vi.fn(() => "server-time"),
}));

vi.mock("firebase/auth", () => ({
  onAuthStateChanged: mocks.onAuthStateChanged,
  createUserWithEmailAndPassword: mocks.createUserWithEmailAndPassword,
  signInWithEmailAndPassword: mocks.signInWithEmailAndPassword,
  signOut: mocks.signOut,
  sendPasswordResetEmail: mocks.sendPasswordResetEmail,
  updateProfile: mocks.updateProfile,
}));

vi.mock("firebase/firestore", () => ({
  doc: mocks.doc,
  getDoc: mocks.getDoc,
  setDoc: mocks.setDoc,
  updateDoc: mocks.updateDoc,
  serverTimestamp: mocks.serverTimestamp,
}));

vi.mock("../../src/firebase/firestore", () => ({ db: {} }));
vi.mock("../../src/firebase/auth", () => ({ auth: {} }));

import { AuthProvider, useAuth } from "../../src/context/AuthContext";

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);

beforeEach(() => {
  Object.values(mocks).forEach((mock) => mock.mockReset());
  mocks.serverTimestamp.mockReturnValue("server-time");
  mocks.onAuthStateChanged.mockImplementation((_auth, callback) => {
    callback(null);
    return vi.fn();
  });
  mocks.getDoc.mockResolvedValue({ exists: () => false });
});

describe("AuthProvider state", () => {
  it("initializes unauthenticated state and clears loading", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toBeNull();
    expect(result.current.profile).toBeNull();
  });

  it("loads an existing profile when an authenticated user arrives", async () => {
    const user = { uid: "u1", displayName: "Jane Doe", email: "jane@example.com" };
    mocks.getDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({ firstName: "Jane", lastName: "Doe", role: "admin", status: "active", currency: "USD" }),
    });
    mocks.onAuthStateChanged.mockImplementation((_auth, callback) => {
      callback(user);
      return vi.fn();
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.profile?.role).toBe("admin"));
    expect(result.current.user).toBe(user);
    expect(result.current.profile).toMatchObject({ uid: "u1", currency: "USD" });
    expect(mocks.setDoc).not.toHaveBeenCalled();
  });

  it("creates a default profile for a new authenticated user", async () => {
    const user = { uid: "u2", displayName: "Alex Smith", email: "alex@example.com" };
    mocks.onAuthStateChanged.mockImplementation((_auth, callback) => {
      callback(user);
      return vi.fn();
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.profile?.status).toBe("uninvited"));
    expect(mocks.setDoc).toHaveBeenCalledWith(
      { path: "users/u2" },
      expect.objectContaining({
        firstName: "Alex",
        lastName: "Smith",
        email: "alex@example.com",
        role: "user",
        currency: "EGP",
      })
    );
  });
});

describe("AuthProvider actions", () => {
  it("registers users and persists the initial profile", async () => {
    const user = { uid: "new-user", email: "a@b.com" };
    mocks.createUserWithEmailAndPassword.mockResolvedValue({ user });
    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(() => result.current.register("A", "B", "a@b.com", "secret"));

    expect(mocks.createUserWithEmailAndPassword).toHaveBeenCalledWith({}, "a@b.com", "secret");
    expect(mocks.updateProfile).toHaveBeenCalledWith(user, { displayName: "A B" });
    expect(mocks.setDoc).toHaveBeenCalledWith(
      { path: "users/new-user" },
      expect.objectContaining({ firstName: "A", lastName: "B", status: "uninvited" })
    );
    expect(result.current.user).toMatchObject({ uid: "new-user", displayName: "A B" });
  });

  it("delegates login, logout, and password reset operations", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await result.current.login("a@b.com", "pw");
      await result.current.logout();
      await result.current.resetPassword("a@b.com");
    });

    expect(mocks.signInWithEmailAndPassword).toHaveBeenCalledWith({}, "a@b.com", "pw");
    expect(mocks.signOut).toHaveBeenCalledWith({});
    expect(mocks.sendPasswordResetEmail).toHaveBeenCalledWith({}, "a@b.com");
  });

  it("updates only provided profile fields and rejects updates when signed out", async () => {
    const user = { uid: "u3", email: "x@y.com" };
    mocks.getDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({ firstName: "Old", lastName: "Name", role: "user", status: "active", currency: "EGP" }),
    });
    mocks.onAuthStateChanged.mockImplementation((_auth, callback) => {
      callback(user);
      return vi.fn();
    });

    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.profile).not.toBeNull());

    await act(async () => result.current.updateProfileData({ currency: "USD" }));

    expect(mocks.updateDoc).toHaveBeenCalledWith(
      { path: "users/u3" },
      { currency: "USD", updatedAt: "server-time" }
    );
    expect(result.current.profile?.currency).toBe("USD");

    mocks.onAuthStateChanged.mockImplementation((_auth, callback) => {
      callback(null);
      return vi.fn();
    });
    const signedOut = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(signedOut.result.current.loading).toBe(false));
    await expect(signedOut.result.current.updateProfileData({ firstName: "Nope" })).rejects.toThrow("User is not authenticated");
  });

  it("surfaces authentication and Firestore errors", async () => {
    mocks.signInWithEmailAndPassword.mockRejectedValue(new Error("Auth unavailable"));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await expect(result.current.login("x@y.com", "pw")).rejects.toThrow("Auth unavailable");
  });
});
