import { describe, expect, it } from "vitest";
import { CURRENCIES } from "../../src/constants/currencies";
import { PERMISSIONS, ROLE_PERMISSIONS } from "../../src/constants/permissions";
import { mockWallets } from "../../src/features/Wallets/data/mockData";
import { navigation } from "../../src/utils/navigation";
import { ROUTES } from "../../src/utils/Routes";

describe("currencies", () => {
  it("contains unique supported currency codes", () => {
    expect(CURRENCIES.length).toBeGreaterThan(0);
    expect(new Set(CURRENCIES.map((currency) => currency.value)).size).toBe(CURRENCIES.length);
  });
});

describe("permissions", () => {
  it("assigns every owner permission and base permissions to users", () => {
    expect(ROLE_PERMISSIONS.owner).toEqual(expect.arrayContaining(PERMISSIONS as unknown as string[]));
    expect(ROLE_PERMISSIONS.user).toEqual([
      "view_dashboard",
      "manage_wallets",
      "manage_transactions",
      "manage_categories",
    ]);
  });

  it("restricts admin-only permissions from regular users", () => {
    expect(ROLE_PERMISSIONS.user).not.toContain("manage_settings");
    expect(ROLE_PERMISSIONS.admin).toContain("manage_settings");
  });
});

describe("routes and navigation", () => {
  it("defines the primary route paths", () => {
    expect(ROUTES.dashboard).toBe("/dashboard");
    expect(ROUTES.adminDashboard).toBe("/admin/dashboard");
  });

  it("contains navigation entries for every primary application area", () => {
    expect(navigation.map((item) => item.path)).toEqual([
      "/dashboard",
      "/wallets",
      "/transactions",
      "/categories",
      "/drafts",
      "/settings",
      "/reports",
    ]);
  });
});

describe("mock wallets", () => {
  it("provides valid balances and wallet types", () => {
    expect(mockWallets).toHaveLength(3);
    expect(mockWallets.every((wallet) => wallet.balance >= 0)).toBe(true);
    expect(mockWallets.every((wallet) => ["cash", "bank", "e-wallet"].includes(wallet.type))).toBe(true);
  });
});
