import type { WebPlatform } from "./platformTypes";

export const detectWebPlatform = (): WebPlatform => {
  if (typeof navigator === "undefined") {
    return "unknown";
  }

  const userAgent = navigator.userAgent;
  const platform = navigator.platform;

  if (/android/i.test(userAgent)) {
    return "android";
  }

  if (
    /iPhone|iPad|iPod/i.test(userAgent) ||
    (platform === "MacIntel" && navigator.maxTouchPoints > 1)
  ) {
    return "ios";
  }

  if (/Windows/i.test(userAgent) || /Win/i.test(platform)) {
    return "windows";
  }

  if (/Mac/i.test(userAgent) || /Mac/i.test(platform)) {
    return "macos";
  }

  if (/Linux/i.test(userAgent) || /Linux/i.test(platform)) {
    return "linux";
  }

  return "unknown";
};
