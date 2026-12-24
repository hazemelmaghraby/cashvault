import { Capacitor } from "@capacitor/core";
import type { AppRuntime, NativePlatform } from "./platformTypes";

export const detectRuntime = (): {
  runtime: AppRuntime;
  nativePlatform: NativePlatform | null;
} => {
  // Electron
  if (
    window.cashVaultEnvironment?.runtime === "electron" ||
    window.cashVaultDesktop?.isDesktop === true
  ) {
    return {
      runtime: "electron",
      nativePlatform: null,
    };
  }

  // Capacitor
  if (Capacitor.isNativePlatform()) {
    const platform = Capacitor.getPlatform();

    return {
      runtime: "capacitor",
      nativePlatform:
        platform === "android" || platform === "ios"
          ? platform
          : "unknown",
    };
  }

  // Regular browser
  return {
    runtime: "web",
    nativePlatform: null,
  };
};