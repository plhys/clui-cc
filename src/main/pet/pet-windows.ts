import { BrowserWindow, screen, app } from 'electron'
import { join } from 'path'

let petWindow: BrowserWindow | null = null
let bubbleWindow: BrowserWindow | null = null

const PET_PRELOAD_PATH = join(__dirname, '../preload/pet-preload.js')
const isWin = process.platform === 'win32'

function resolvePetHtml(name: string): string {
  if (process.env['ELECTRON_RENDERER_URL']) {
    return `${process.env['ELECTRON_RENDERER_URL']}/${name}/index.html`
  }
  return join(__dirname, `../renderer/${name}/index.html`)
}

export function createPetWindow(): void {
  if (petWindow && !petWindow.isDestroyed()) return

  const primaryDisplay = screen.getPrimaryDisplay()
  const { width, height } = primaryDisplay.workAreaSize

  const winX = Math.round(width - 290)
  const winY = Math.round(height - 240)

  petWindow = new BrowserWindow({
    width: 220,
    height: 220,
    x: winX,
    y: winY,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    titleBarStyle: 'hidden',
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    hasShadow: false,
    webPreferences: {
      preload: PET_PRELOAD_PATH,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      autoplayPolicy: 'no-user-gesture-required',
      devTools: true,
    },
  })

  const petUrl = resolvePetHtml('pet')
  console.log('[clui-pet] Loading pet from:', petUrl)
  console.log('[clui-pet] Window position:', winX, winY)
  petWindow.loadURL(petUrl)

  petWindow.webContents.on('did-finish-load', () => {
    console.log('[clui-pet] Pet window loaded successfully')
    try {
      const [w, h] = petWindow!.getSize()
      petWindow!.setSize(w + 1, h + 1)
      setTimeout(() => { try { petWindow!.setSize(w, h) } catch (_) {} }, 50)
    } catch (_) {}
  })

  petWindow.webContents.on('did-fail-load', (_e, code, desc, url) => {
    console.error('[clui-pet] Pet window failed to load:', code, desc, url)
  })

  petWindow.webContents.on('console-message', (_e, level, message) => {
    console.log(`[clui-pet:renderer] ${message}`)
  })

  petWindow.on('closed', () => { petWindow = null })

  if (isWin) {
    const TITLEBAR_HACK = 32
    const applyShape = () => {
      const w = petWindow
      if (!w || w.isDestroyed()) return
      const [width, height] = w.getSize()
      w.setShape([{ x: 0, y: TITLEBAR_HACK, width, height: Math.max(1, height - TITLEBAR_HACK) }])
    }
    applyShape()
    petWindow.on('resize', applyShape)
    petWindow.on('focus', applyShape)
    petWindow.on('blur', applyShape)
  }

  petWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
  petWindow.setAlwaysOnTop(true, 'screen-saver')
}

export function createBubbleWindow(): void {
  if (bubbleWindow && !bubbleWindow.isDestroyed()) return

  bubbleWindow = new BrowserWindow({
    width: 250,
    height: 300,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    hasShadow: false,
    show: false,
    focusable: false,
    webPreferences: {
      preload: PET_PRELOAD_PATH,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  bubbleWindow.loadURL(resolvePetHtml('pet-bubble'))
  bubbleWindow.on('closed', () => { bubbleWindow = null })

  if (isWin) {
    const TITLEBAR_HACK = 32
    const applyShape = () => {
      const w = bubbleWindow
      if (!w || w.isDestroyed()) return
      const [width, height] = w.getSize()
      w.setShape([{ x: 0, y: TITLEBAR_HACK, width, height: Math.max(1, height - TITLEBAR_HACK) }])
    }
    applyShape()
    bubbleWindow.on('resize', applyShape)
    bubbleWindow.on('focus', applyShape)
    bubbleWindow.on('blur', applyShape)
  }
}

export function getPetWindow(): BrowserWindow | null { return petWindow }
export function getBubbleWindow(): BrowserWindow | null { return bubbleWindow }