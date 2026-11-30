import { contextBridge, ipcRenderer } from 'electron';

/** The only surface the renderer gets: a narrow, typed save API. No Node or IPC primitives leak. */
const api = {
  saves: {
    list: () => ipcRenderer.invoke('saves:list'),
    read: (slot: string) => ipcRenderer.invoke('saves:read', slot),
    write: (slot: string, data: string, meta: Record<string, unknown>) =>
      ipcRenderer.invoke('saves:write', slot, data, meta),
    remove: (slot: string) => ipcRenderer.invoke('saves:delete', slot),
  },
  version: () => ipcRenderer.invoke('app:version'),
};

contextBridge.exposeInMainWorld('pcet', api);
