import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@capacitor/core", () => ({
  Capacitor: {
    isNativePlatform: vi.fn(() => false),
    getPlatform: vi.fn(() => "web"),
  },
}));

import { Capacitor } from "@capacitor/core";
import { detectRuntime } from "../../../../src/features/Landing/platform/detectRuntime";
import { detectWebDevice } from "../../../../src/features/Landing/platform/detectWebDevice";
import { detectWebPlatform } from "../../../../src/features/Landing/platform/detectWebPlatform";
import { APK_DOWNLOAD_URL, WINDOWS_DOWNLOAD_URL } from "../../../../src/features/Landing/platform/downloadUrls";

const setNavigator = (values: { userAgent?: string; platform?: string; maxTouchPoints?: number }) => {
  Object.defineProperty(window.navigator, "userAgent", {
    configurable: true,
    value: values.userAgent ?? "",
  });
  Object.defineProperty(window.navigator, "platform", {
    configurable: true,
    value: values.platform ?? "",
  });
  Object.defineProperty(window.navigator, "maxTouchPoints", {
    configurable: true,
    value: values.maxTouchPoints ?? 0,
  });
};

afterEach(() => {
  vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);
  vi.mocked(Capacitor.getPlatform).mockReturnValue("web");
});

describe("detectRuntime", () => {
  it("detects Electron environment", () => {
    const electronWindow = window as typeof window & {
      cashVaultEnvironment?: { runtime: "electron" };
    };
    electronWindow.cashVaultEnvironment = { runtime: "electron" };
    expect(detectRuntime()).toEqual({ runtime: "electron", nativePlatform: null });
    delete electronWindow.cashVaultEnvironment;
  });

  it("detects Capacitor platforms", () => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
    vi.mocked(Capacitor.getPlatform).mockReturnValue("android");
    expect(detectRuntime()).toEqual({ runtime: "capacitor", nativePlatform: "android" });
  });

  it("falls back to web", () => {
    expect(detectRuntime()).toEqual({ runtime: "web", nativePlatform: null });
  });
});

describe("detectWebPlatform", () => {
  it.each([
    ["Android mobile", "Mozilla/5.0 Android Mobile", "", "android"],
    ["iPhone", "Mozilla/5.0 iPhone", "iPhone", "ios"],
    ["Windows", "Mozilla/5.0 Windows NT", "Win32", "windows"],
    ["macOS", "Mozilla/5.0 Macintosh", "MacIntel", "macos"],
    ["Linux", "Mozilla/5.0 Linux", "Linux x86_64", "linux"],
  ])("detects %s", (_label, userAgent, platform, expected) => {
    setNavigator({ userAgent, platform });
    expect(detectWebPlatform()).toBe(expected);
  });

  it("detects iPadOS with desktop user-agent via touch points", () => {
    setNavigator({ userAgent: "Mozilla/5.0 Macintosh", platform: "MacIntel", maxTouchPoints: 5 });
    expect(detectWebPlatform()).toBe("ios");
  });
});

describe("detectWebDevice", () => {
  it("detects desktop, tablet, and mobile devices", () => {
    setNavigator({ userAgent: "Mozilla/5.0 Windows", platform: "Win32" });
    expect(detectWebDevice()).toBe("desktop");
    setNavigator({ userAgent: "Mozilla/5.0 iPad", platform: "iPad" });
    expect(detectWebDevice()).toBe("tablet");
    setNavigator({ userAgent: "Mozilla/5.0 Android Mobile", platform: "Linux" });
    expect(detectWebDevice()).toBe("mobile");
  });
});

describe("download URLs", () => {
  it("points to the latest APK and Windows installer", () => {
    expect(APK_DOWNLOAD_URL).toContain("/releases/latest/download/CashVault.apk");
    expect(WINDOWS_DOWNLOAD_URL).toContain("CashVault.Setup.0.6.0.exe");
  });
});
