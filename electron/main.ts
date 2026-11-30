import { app, BrowserWindow, ipcMain, shell } from 'electron';
import path from 'node:path';
import { SaveStore } from './saves';

const DEV_URL = process.env.VITE_DEV_SERVER_URL;
let saves: SaveStore;

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1600,
    height: 900,
    minWidth: 1280,
    minHeight: 720,
    backgroundColor: '#0D1117',
    title: 'PC Empire Tycoon',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: false,
    },
  });

  // The game never opens other windows or navigates away; external links go to the OS browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!DEV_URL || !url.startsWith(DEV_URL)) e.preventDefault();
  });

  if (DEV_URL) void win.loadURL(DEV_URL);
  else void win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

function registerIpc(): void {
  ipcMain.handle('saves:list', () => saves.list());
  ipcMain.handle('saves:read', (_e, slot: unknown) => saves.read(slot));
  ipcMain.handle('saves:write', (_e, slot: unknown, data: unknown, meta: unknown) => saves.write(slot, data, meta));
  ipcMain.handle('saves:delete', (_e, slot: unknown) => saves.remove(slot));
  ipcMain.handle('app:version', () => app.getVersion());
}

app.whenReady().then(() => {
  saves = new SaveStore(path.join(app.getPath('userData'), 'saves'));
  registerIpc();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
