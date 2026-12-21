import { contextBridge, ipcRenderer } from 'electron'

// The only bridge between the UI and the machine. Keep it small.
contextBridge.exposeInMainWorld('kiosk', {
  startSession: (language) => ipcRenderer.invoke('session:start', language),
  logEvent: (payload) => ipcRenderer.invoke('session:event', payload),
  endSession: (payload) => ipcRenderer.invoke('session:end', payload),
  getStats: () => ipcRenderer.invoke('stats:get'),
  getContent: () => ipcRenderer.invoke('content:get'),
  contentVersion: () => ipcRenderer.invoke('content:version'),
  syncStatus: () => ipcRenderer.invoke('sync:status'),
  syncNow: () => ipcRenderer.invoke('sync:now'),
  onContentUpdated: (cb) => {
    const listener = (_e, version) => cb(version)
    ipcRenderer.on('content:updated', listener)
    return () => ipcRenderer.removeListener('content:updated', listener)
  }
})
