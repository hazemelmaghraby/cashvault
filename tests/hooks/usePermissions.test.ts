import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  profile: null as { role: "user" | "moderator" | "staff" | "admin" | "owner" } | null,
}));

vi.mock("../../src/context/AuthContext", () => ({
  useAuth: () => ({ profile: mocks.profile }),
}));

import { usePermissions } from "../../src/hooks/usePermissions";

describe("usePermissions", () => {
  it("denies every permission without a profile", () => {
    mocks.profile = null;
    const { result } = renderHook(() => usePermissions());

    expect(result.current.can("view_dashboard")).toBe(false);
    expect(result.current.can("manage_settings")).toBe(false);
  });

  it.each([
    ["owner", "manage_settings", true],
    ["admin", "manage_users", true],
    ["staff", "view_users", true],
    ["staff", "manage_users", false],
    ["user", "manage_wallets", true],
    ["user", "view_users", false],
    ["moderator", "moderate_content", true],
  ] as const)("checks %s permission %s", (role, permission, expected) => {
    mocks.profile = { role };
    const { result } = renderHook(() => usePermissions());

    expect(result.current.can(permission)).toBe(expected);
  });
});
