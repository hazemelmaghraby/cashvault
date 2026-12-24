export type AppRuntime = "web" | "electron" | "capacitor";

export type NativePlatform = "android" | "ios" | "unknown";

export type WebDevice = "desktop" | "mobile" | "tablet";

export type WebPlatform =
  | "android"
  | "ios"
  | "windows"
  | "macos"
  | "linux"
  | "unknown";

export interface PlatformInfo {
  runtime: AppRuntime;
  nativePlatform: NativePlatform | null;
  webDevice: WebDevice | null;
  webPlatform: WebPlatform | null;
}