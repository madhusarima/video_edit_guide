const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  isDesktop: true,
  getSettings: () => ipcRenderer.invoke("settings:get"),
  saveSettings: (patch) => ipcRenderer.invoke("settings:save", patch),
  getWindowState: () => ipcRenderer.invoke("window:state"),
  setFloat: (on) => ipcRenderer.invoke("window:float", on),
  setCorner: (corner) => ipcRenderer.invoke("window:corner", corner),
  minimize: () => ipcRenderer.invoke("window:minimize"),
  close: () => ipcRenderer.invoke("window:close"),
});
