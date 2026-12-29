const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("eliad", {
  onSnapshot: cb => ipcRenderer.on("journal:snapshot", (e, s) => cb(s)),
  requestSnapshot: () => ipcRenderer.send("journal:request"),
  loadState: () => ipcRenderer.invoke("state:load"),
  saveState: st => ipcRenderer.send("state:save", st),
  info: () => ipcRenderer.invoke("info"),
  chooseFolder: () => ipcRenderer.invoke("folder:choose"),
  autoFolder: () => ipcRenderer.invoke("folder:auto"),
  notify: (title, body) => ipcRenderer.send("notify", { title, body }),
  brokers: sys => ipcRenderer.invoke("lookup:brokers", sys),
  market: (sys, commodity, need) => ipcRenderer.invoke("lookup:market", sys, commodity, need),
  onNotable: cb => ipcRenderer.on("explore:notable", (e, n) => cb(n)),
  openExternal: url => ipcRenderer.send("open:external", url)
});
