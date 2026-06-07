const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("clipboardAPI", {
  getHistory: () => ipcRenderer.invoke("get-history"),
  getFavorites: () => ipcRenderer.invoke("get-favorites"),
  getSettings: () => ipcRenderer.invoke("get-settings"),
  addFavorite: (entry) => ipcRenderer.invoke("add-favorite", entry),
  removeFavorite: (id) => ipcRenderer.invoke("remove-favorite", id),
  updateSettings: (settings) => ipcRenderer.invoke("update-settings", settings),
  deleteEntry: (id) => ipcRenderer.invoke("delete-entry", id),
  clearHistory: () => ipcRenderer.invoke("clear-history"),
  searchHistory: (query) => ipcRenderer.invoke("search-history", query),
  pasteEntry: (id) => ipcRenderer.invoke("paste-entry", id),
  onClipboardUpdate: (callback) => {
    ipcRenderer.on("clipboard-update", (_, entry) => callback(entry));
    return () => ipcRenderer.removeAllListeners("clipboard-update");
  },
  onHistoryCleared: (callback) => {
    ipcRenderer.on("history-cleared", () => callback());
    return () => ipcRenderer.removeAllListeners("history-cleared");
  }
});
