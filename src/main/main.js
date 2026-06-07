const { app, BrowserWindow, Tray, Menu, globalShortcut, clipboard, nativeImage, ipcMain, systemPreferences } = require("electron");
const path = require("path");
const Store = require("electron-store");
const { v4: uuidv4 } = require("uuid");

const store = new Store({
  name: "clipboard-data",
  defaults: {
    history: [],
    favorites: [],
    settings: {
      maxHistory: 1000,
      autoStart: true,
      autoCleanDays: 0
    }
  }
});

let mainWindow = null;
let tray = null;
let clipboardWatcher = null;
let lastClipboardContent = null;
let lastContentHash = null;

function getContentHash(content) {
  if (!content) return null;
  if (typeof content === "string") return "text:" + content;
  if (Buffer.isBuffer(content)) return "image:" + content.length + ":" + content.slice(0, 64).toString("base64");
  return "unknown:" + Date.now();
}

function getClipboardContent() {
  const text = clipboard.readText();
  if (text && text.trim().length > 0) {
    return { type: "text", content: text };
  }
  const image = clipboard.readImage();
  if (!image.isEmpty()) {
    const png = image.toPNG();
    if (png.length > 0) {
      return { type: "image", content: png.toString("base64"), size: png.length };
    }
  }
  const rtf = clipboard.readRTF();
  if (rtf && rtf.trim().length > 0) {
    return { type: "text", content: rtf };
  }
  return null;
}

function watchClipboard() {
  if (clipboardWatcher) clearInterval(clipboardWatcher);

  clipboardWatcher = setInterval(() => {
    try {
      const content = getClipboardContent();
      if (!content) return;

      const hash = content.type === "image"
        ? "image:" + content.size
        : "text:" + content.content.substring(0, 200);

      if (hash === lastContentHash) return;
      lastContentHash = hash;
      lastClipboardContent = content;

      const entry = {
        id: uuidv4(),
        type: content.type,
        content: content.content,
        createdAt: new Date().toISOString(),
        favorited: false
      };

      const history = store.get("history", []);
      history.unshift(entry);

      const maxHistory = store.get("settings.maxHistory", 1000);
      const autoCleanDays = store.get("settings.autoCleanDays", 0);

      let trimmed = history;

      if (autoCleanDays > 0) {
        const cutoff = Date.now() - autoCleanDays * 24 * 60 * 60 * 1000;
        trimmed = trimmed.filter(e => new Date(e.createdAt).getTime() > cutoff);
      }

      if (trimmed.length > maxHistory) {
        trimmed = trimmed.slice(0, maxHistory);
      }

      store.set("history", trimmed);

      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("clipboard-update", entry);
      }
    } catch (e) {
      console.error("Clipboard watch error:", e);
    }
  }, 500);
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 720,
    minWidth: 900,
    minHeight: 500,
    titleBarStyle: "hiddenInset",
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL("http://localhost:5173");
  } else {
    mainWindow.loadFile(path.join(__dirname, "../../dist/index.html"));
  }

  mainWindow.on("close", (e) => {
    if (!app.isQuitting) {
      e.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });
}

function createTray() {
  const iconPath = path.join(__dirname, "../../assets/tray-icon.png");
  try {
    tray = new Tray(iconPath);
  } catch (e) {
    const emptyIcon = nativeImage.createEmpty();
    tray = new Tray(emptyIcon);
  }

  const contextMenu = Menu.buildFromTemplate([
    {
      label: "显示主窗口",
      click: () => {
        if (!mainWindow || mainWindow.isDestroyed()) {
          createMainWindow();
        } else {
          mainWindow.show();
          mainWindow.focus();
        }
      }
    },
    { type: "separator" },
    {
      label: "最近记录",
      enabled: false
    },
    {
      label: "加载中...",
      enabled: false,
      id: "recent-item"
    },
    { type: "separator" },
    {
      label: "清空历史",
      click: () => {
        store.set("history", []);
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send("history-cleared");
        }
      }
    },
    { type: "separator" },
    {
      label: "退出",
      click: () => {
        app.isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setContextMenu(contextMenu);
  tray.setToolTip("剪贴板历史");

  tray.on("click", () => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      createMainWindow();
    } else if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      mainWindow.show();
      mainWindow.focus();
    }
  });

  updateTrayMenu();
  setInterval(updateTrayMenu, 5000);
}

function updateTrayMenu() {
  if (!tray) return;
  try {
    const history = store.get("history", []);
    const contextMenu = Menu.buildFromTemplate([
      { label: "显示主窗口", click: () => { mainWindow.show(); mainWindow.focus(); } },
      { type: "separator" },
      { label: "最近记录", enabled: false },
      ...history.slice(0, 5).map((entry, i) => ({
        label: getEntrySummary(entry).slice(0, 40),
        click: () => {
          pasteEntry(entry);
        }
      })),
      { type: "separator" },
      { label: "清空历史", click: () => { store.set("history", []); if (mainWindow) mainWindow.webContents.send("history-cleared"); } },
      { type: "separator" },
      { label: "退出", click: () => { app.isQuitting = true; app.quit(); } }
    ]);
    tray.setContextMenu(contextMenu);
  } catch (e) {}
}

function getEntrySummary(entry) {
  if (entry.type === "image") return "图片";
  const text = entry.content || "";
  return text.substring(0, 50).replace(/\n/g, " ").trim() || "空内容";
}

function pasteEntry(entry) {
  if (entry.type === "image") {
    const img = nativeImage.createFromBuffer(Buffer.from(entry.content, "base64"));
    clipboard.writeImage(img);
  } else {
    clipboard.writeText(entry.content);
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.hide();
  }
}

// IPC handlers
ipcMain.handle("get-history", () => store.get("history", []));
ipcMain.handle("get-favorites", () => store.get("favorites", []));
ipcMain.handle("get-settings", () => store.get("settings", {}));

ipcMain.handle("add-favorite", (_, entry) => {
  const favs = store.get("favorites", []);
  if (!favs.find(f => f.id === entry.id)) {
    favs.unshift({ ...entry, favorited: true });
    store.set("favorites", favs);
  }
  const history = store.get("history", []);
  const idx = history.findIndex(h => h.id === entry.id);
  if (idx >= 0) {
    history[idx].favorited = true;
    store.set("history", history);
  }
  return favs;
});

ipcMain.handle("remove-favorite", (_, id) => {
  const favs = store.get("favorites", []).filter(f => f.id !== id);
  store.set("favorites", favs);
  const history = store.get("history", []);
  const idx = history.findIndex(h => h.id === id);
  if (idx >= 0) {
    history[idx].favorited = false;
    store.set("history", history);
  }
  return favs;
});

ipcMain.handle("update-settings", (_, settings) => {
  store.set("settings", { ...store.get("settings", {}), ...settings });
  return store.get("settings", {});
});

ipcMain.handle("delete-entry", (_, id) => {
  const history = store.get("history", []).filter(h => h.id !== id);
  store.set("history", history);
  const favs = store.get("favorites", []).filter(f => f.id !== id);
  store.set("favorites", favs);
  return history;
});

ipcMain.handle("clear-history", () => {
  store.set("history", []);
  store.set("favorites", []);
  return [];
});

ipcMain.handle("search-history", (_, query) => {
  const history = store.get("history", []);
  if (!query || query.trim() === "") return history;
  const q = query.toLowerCase();
  return history.filter(e => {
    if (e.type !== "text") return false;
    return (e.content || "").toLowerCase().includes(q);
  });
});

ipcMain.handle("paste-entry", (_, id) => {
  const history = store.get("history", []);
  const entry = history.find(h => h.id === id);
  if (!entry) {
    const favs = store.get("favorites", []);
    const favEntry = favs.find(f => f.id === id);
    if (favEntry) {
      pasteEntry(favEntry);
      return true;
    }
    return false;
  }
  pasteEntry(entry);
  return true;
});

app.whenReady().then(() => {
  try {
    globalShortcut.register("CommandOrControl+Shift+V", () => {
      if (!mainWindow || mainWindow.isDestroyed()) createMainWindow();
      else if (mainWindow.isVisible()) mainWindow.hide();
      else { mainWindow.show(); mainWindow.focus(); }
    });
  } catch (e) {
    console.error("Shortcut registration failed:", e);
  }

  createTray();
  createMainWindow();
  watchClipboard();

  app.on("activate", () => {
    if (mainWindow) mainWindow.show();
  });
});

app.on("window-all-closed", () => {});

app.on("before-quit", () => {
  app.isQuitting = true;
  if (clipboardWatcher) clearInterval(clipboardWatcher);
  globalShortcut.unregisterAll();
});
