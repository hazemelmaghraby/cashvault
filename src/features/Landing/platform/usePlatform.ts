import { useState } from "react";
import { detectRuntime } from "./detectRuntime";
import { detectWebDevice } from "./detectWebDevice";
import { detectWebPlatform } from "./detectWebPlatform";
import type { PlatformInfo } from "./platformTypes";

export const usePlatform = (): PlatformInfo => {
  const [platform] = useState<PlatformInfo>(() => {
    const { runtime, nativePlatform } = detectRuntime();

    return {
      runtime,
      nativePlatform,
      webDevice:
        runtime === "web"
          ? detectWebDevice()
          : null,
      webPlatform: runtime === "web" ? detectWebPlatform() : null,
    };
  });

  return platform;
};