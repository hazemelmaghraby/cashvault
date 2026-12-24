
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("cashVaultDesktop", {
  isDesktop: true,

  notify: (title, body) =>
    ipcRenderer.invoke("desktop:notify", {
      title,
      body,
    }),

  focus: () =>
    ipcRenderer.invoke("desktop:focus"),
});

contextBridge.exposeInMainWorld("cashVaultEnvironment", {
  runtime: "electron",
});