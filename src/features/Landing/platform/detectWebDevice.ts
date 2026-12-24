import type { WebDevice } from "./platformTypes";

export const detectWebDevice = (): WebDevice => {
  const ua = navigator.userAgent;

  if (/iPad|Tablet/i.test(ua)) {
    return "tablet";
  }

  if (/Android/i.test(ua) && !/Mobile/i.test(ua)) {
    return "tablet";
  }

  if (
    /Mobile|iPhone|iPod|Android/i.test(ua)
  ) {
    return "mobile";
  }

  return "desktop";
};