// src/types/electron.d.ts

export {};

declare global {
  interface Window {
    cashVaultDesktop?: {
      isDesktop: true;
      notify: (title: string, body: string) => Promise<boolean>;
      focus: () => Promise<void>;
    };
    cashVaultEnvironment?: {
      runtime: "electron";
    };
  }
}