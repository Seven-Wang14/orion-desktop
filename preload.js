const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('orion', {
  tool: (runId, name, args) => ipcRenderer.invoke('orion:tool', { runId, name, args }),
  abort: (runId) => ipcRenderer.invoke('orion:abort', { runId }),
  info: () => ipcRenderer.invoke('orion:info'),
  openExt: (url) => ipcRenderer.invoke('orion:openExt', url),
  pickWork: () => ipcRenderer.invoke('orion:pickWork'),
  setWork: (dir) => ipcRenderer.invoke('orion:setWork', { dir }),
  win: (act) => ipcRenderer.send('orion:win', act),
  saveZip: (name, b64) => ipcRenderer.invoke('orion:savezip', { name, b64 }),
  diffApply: (runId, act) => ipcRenderer.invoke('orion:diffApply', { runId, act }),
  undo: (seq) => ipcRenderer.invoke('orion:undo', { seq }),
  ttsCache: (key, data) => ipcRenderer.invoke('orion:ttsCache', { key, data }),
  onDiff: (cb) => ipcRenderer.on('orion:diff', (e, d) => cb(d)),
  localStatus: () => ipcRenderer.invoke('orion:local:status'),
  localSrv: () => ipcRenderer.invoke('orion:local:srv'),
  localModel: (file) => ipcRenderer.invoke('orion:local:model', { file }),
  localDel: (file) => ipcRenderer.invoke('orion:local:del', { file }),
  localStart: (file) => ipcRenderer.invoke('orion:local:start', { file }),
  localStop: () => ipcRenderer.invoke('orion:local:stop'),
  onLocal: (cb) => ipcRenderer.on('orion:local:progress', (e, d) => cb(d)),
});
