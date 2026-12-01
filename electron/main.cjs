
const {
  app,
  BrowserWindow,
  ipcMain,
  Notification,
  shell,
} = require("electron");

const path = require("node:path");

let mainWindow;

const isDev = !app.isPackaged;

app.setAppUserModelId("com.cashvault.desktop");

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1000,
    minHeight: 650,

    title: "CashVault",

    backgroundColor: "#0b0b0b",

    show: false,

    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),

      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  if (isDev) {
    mainWindow.loadURL("http://127.0.0.1:5173");
  } else {
    mainWindow.loadFile(
      path.join(__dirname, "../dist/index.html")
    );
  }

  // Prevent websites from opening inside the application.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) {
      shell.openExternal(url);
    }

    return { action: "deny" };
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

// Native Windows notification
ipcMain.handle("desktop:notify", (_, { title, body }) => {
  if (!Notification.isSupported()) {
    return false;
  }

  new Notification({
    title,
    body,
  }).show();

  return true;
});

// Focus the application window
ipcMain.handle("desktop:focus", () => {
  if (!mainWindow) {
    createWindow();
    return;
  }

  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }

  mainWindow.show();
  mainWindow.focus();
});