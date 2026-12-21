import { app, BrowserWindow, ipcMain, session } from 'electron'
import { join } from 'node:path'
import { closeDb, endSession, getStats, logEvent, openDb, startSession } from './db'
import { currentContentVersion, loadContent } from './content'
import { startSync, syncOnce, syncStatus } from './sync'

// Kiosk mode: always when packaged, or with --kiosk during development.
const KIOSK = app.isPackaged || process.argv.includes('--kiosk')

let win = null

if (!app.requestSingleInstanceLock()) {
  app.quit()
}

function createWindow() {
  win = new BrowserWindow({
    width: 1920,
    height: 1080,
    show: false,
    kiosk: KIOSK,
    fullscreen: KIOSK,
    autoHideMenuBar: true,
    backgroundColor: '#FFF7E8',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  })

  win.once('ready-to-show', () => win.show())

  // Children must not be able to leave the app: no new windows, no navigation away.
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (event, url) => {
    if (url !== win.webContents.getURL()) event.preventDefault()
  })
  win.webContents.on('did-finish-load', () => {
    win.webContents.setVisualZoomLevelLimits(1, 1)
  })

  // If the page crashes or hangs, reload it rather than leave a dead screen.
  win.webContents.on('render-process-gone', () => win && win.reload())
  win.on('unresponsive', () => win && win.reload())

  if (!app.isPackaged && process.env.ELECTRON_RENDERER_URL) {
    win.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function registerIpc() {
  ipcMain.handle('session:start', (_e, language) => startSession(language))
  ipcMain.handle('session:event', (_e, payload) => logEvent(payload || {}))
  ipcMain.handle('session:end', (_e, payload) => endSession(payload || {}))
  ipcMain.handle('stats:get', () => getStats())
  ipcMain.handle('content:get', () => loadContent())
  ipcMain.handle('content:version', () => currentContentVersion())
  ipcMain.handle('sync:status', () => syncStatus())
  ipcMain.handle('sync:now', () => syncOnce())
}

app.on('second-instance', () => {
  if (win) {
    if (win.isMinimized()) win.restore()
    win.focus()
  }
})

app.whenReady().then(async () => {
  // The app is fully offline: refuse any permission prompt (camera, mic, location...).
  session.defaultSession.setPermissionRequestHandler((_wc, _perm, cb) => cb(false))
  await openDb()
  registerIpc()
  createWindow()
  // New content is applied by the UI itself, between children (see App.jsx).
  startSync({ onContent: (version) => win?.webContents.send('content:updated', version) })
})

app.on('window-all-closed', () => {
  closeDb()
  app.quit()
})

app.on('before-quit', () => closeDb())
