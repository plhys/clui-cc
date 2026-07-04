import { ipcMain, app, Menu, BrowserWindow, screen } from 'electron'
import { getPetWindow, getBubbleWindow, createBubbleWindow } from './pet-windows'
import type { NormalizedEvent } from '../../shared/types'

let _sleepTimer: ReturnType<typeof setTimeout> | null = null
let _isSleeping = false
let _bubbleAcc = ''

function resetSleepTimer() {
  const pw = getPetWindow()
  clearTimeout(_sleepTimer!)
  _sleepTimer = null
  if (_isSleeping && pw && !pw.isDestroyed()) {
    _isSleeping = false
    pw.webContents.send('clui-pet:anim-state', 'sleep-leave')
  }
}

function startSleepTimer() {
  const pw = getPetWindow()
  clearTimeout(_sleepTimer!)
  _sleepTimer = setTimeout(() => {
    if (pw && !pw.isDestroyed()) {
      _isSleeping = true
      pw.webContents.send('clui-pet:anim-state', 'sleep-start')
    }
  }, 5 * 60 * 1000)
}

function pickEmoji(text: string): string {
  const t = (text || '').toLowerCase()
  if (/你好|嗨|hello|hi|hey/.test(t)) return '👋'
  if (/谢谢|感谢|thank|thanks/.test(t)) return '🙏'
  if (/代码|code|编程|function|class/.test(t)) return '💻'
  if (/文件|file|目录|folder|path/.test(t)) return '📁'
  if (/搜索|search|查找|find/.test(t)) return '🔍'
  if (/错误|error|bug|修复|fix/.test(t)) return '🔧'
  if (/安装|install|部署|deploy/.test(t)) return '🚀'
  if (/配置|config|设置|setting/.test(t)) return '⚙️'
  if (/图片|image|照片|photo|图/.test(t)) return '🖼'
  if (/完成|done|成功|success|ok/.test(t)) return '✅'
  if (/介绍|我是|我是谁|who am i/.test(t)) return '🤖'
  return '💬'
}

const CARD_TEMPLATES = [
  { type: 'weather', re: /天气|气温|温度|weather|forecast|℃|🌡/, emoji: '☁', title: '天气' },
  { type: 'stock', re: /股票|股价|K线|大盘|涨跌|行情|stock|ticker/, emoji: '📈', title: '行情' },
  { type: 'code', re: /代码|编程|function|class|def |import /, emoji: '💻', title: '代码' },
  { type: 'search', re: /搜索|查找|找到|search|found/, emoji: '🔍', title: '搜索' },
  { type: 'profile', re: /介绍|我是|我是谁|关于我|who am i/, emoji: '🤖', title: '简介' },
  { type: 'error', re: /错误|error|失败|fail|报错|异常/, emoji: '⚠', title: '错误' },
  { type: 'file', re: /文件|目录|创建|删除|file|folder/, emoji: '📁', title: '文件' },
  { type: 'chart', re: /图表|数据|统计|chart|data/, emoji: '📊', title: '数据' },
]

function detectCardType(text: string) {
  for (let i = 0; i < CARD_TEMPLATES.length; i++) {
    if (CARD_TEMPLATES[i].re.test(text)) return CARD_TEMPLATES[i]
  }
  return null
}

function extractFirstLine(text: string) {
  const m = (text.match(/^(.+?)[。！？\.!\?\n]/) || [])[1]
  return m || text.slice(0, 30)
}

function buildWeatherCard(text: string): string {
  /* eslint-disable no-useless-escape */
  const temp = text.match(/(-?\d+)\s*[°℃度]/) || text.match(/[°℃度]\s*(-?\d+)/) || text.match(/(-?\d+)/)
  const tempVal = temp ? parseInt(temp[1]) : 0
  const cond = text.match(/晴转多云|多云转晴|多云转阴|阴转雨|雷阵雨|暴风雨|小雨|中雨|大雨|暴雨|小雪|中雪|大雪|暴雪|多云|晴天|阴天|雨天|雪天|大风|微风|雾霾|沙尘暴|冰雹/)
            || text.match(/[晴阴雨雪雾霾风暴]{1,2}/)
            || ['']
  const loc = text.match(/(北京|上海|广州|深圳|杭州|成都|武汉|南京|天津|重庆|西安|苏州|长沙|郑州|青岛|大连|厦门|福州|合肥|济南|沈阳|昆明|贵阳|南宁|长春|哈尔滨|石家庄|太原|兰州|乌鲁木齐|拉萨|银川|西宁|海口|香港|澳门|台北)/)
  const humidity = text.match(/湿度[：:]\s*(\d+%?)/) || text.match(/(\d+%)\s*[湿]/)
  const humVal = humidity ? parseInt(humidity[1]) : 0
  const windKmh = text.match(/(\d+)\s*km\/h/i) || text.match(/[风速]+\s*[:：]?\s*(\d+)/)
  let windVal = windKmh ? parseInt(windKmh[1]) : 0
  if (!windVal) {
    const windGrade = text.match(/(\d+)\s*级/)
    if (windGrade) {
      const g = parseInt(windGrade[1])
      const beaufortKmh = [0,5,12,20,29,39,50,62,75,89,103,118,134]
      windVal = beaufortKmh[Math.min(g, 12)] || g * 10
    }
  }
  const feelsLike = text.match(/体感[：:]\s*(-?\d+)/) || [null, tempVal + 3]
  const feelsVal = feelsLike ? parseInt(feelsLike[1]) : tempVal + 3

  let type = 'cloudy'
  if (/晴/.test(text)) type = 'sunny'
  else if (/雷/.test(text)) type = 'stormy'
  else if (/暴雨|大雨/.test(text)) type = 'heavyRain'
  else if (/雨|阵雨/.test(text)) type = 'lightRain'
  else if (/暴雪|大雪/.test(text)) type = 'blizzard'
  else if (/雪/.test(text)) type = 'snowy'
  else if (/雾|霾/.test(text)) type = 'foggy'
  else if (/台风|飓风/.test(text)) type = 'typhoon'
  else if (/风/.test(text)) type = 'windy'

  return JSON.stringify({
    type: 'weather',
    data: {
      city: loc ? loc[1] : '',
      temperature: tempVal,
      condition: cond[0] || '',
      weatherType: type,
      humidity: humVal,
      windSpeed: windVal || 0,
      feelsLike: feelsVal
    }
  })
}

function formatBubbleHTML(text: string): string {
  if (!text) return ''
  const emoji = pickEmoji(text)
  if (text.length <= 30) {
    return `<div class="pet-short"><span class="pet-short-emoji">${emoji}</span><span class="pet-short-text">${text}</span></div>`
  }
  const tmpl = detectCardType(text)
  if (tmpl) {
    if (tmpl.type === 'weather') return buildWeatherCard(text)
    return `<div class="pet-card pet-card--${tmpl.type}" data-type="card"><div class="pet-card-label">${tmpl.title}</div><div class="pet-title">${extractFirstLine(text)}</div></div>`
  }
  let first = extractFirstLine(text)
  if (first.length > 30) first = first.slice(0, 30) + '…'
  const rest = text.slice(first.length).replace(/^[。！？\.!\?\n\s]+/, '')
  return `<div class="pet-card" data-type="card"><div class="pet-emoji">${emoji}</div><div class="pet-title">${first}</div>${rest ? '<div class="pet-summary">' + (rest.length > 60 ? rest.slice(0, 60) + '…' : rest) + '</div>' : ''}</div>`
}

function updateBubblePosition() {
  const pw = getPetWindow()
  const bw = getBubbleWindow()
  if (pw && bw && !bw.isDestroyed()) {
    const pos = pw.getPosition()
    const size = bw.getSize()
    const pwSize = pw.getSize()
    const workArea = screen.getPrimaryDisplay().workAreaSize

    let bubbleX = pos[0] + Math.round((pwSize[0] - size[0]) / 2) + 50
    let bubbleY = pos[1] - size[1] + 82

    const margin = 8
    bubbleX = Math.max(margin, Math.min(bubbleX, workArea.width - size[0] - margin))
    bubbleY = Math.max(margin, Math.min(bubbleY, workArea.height - size[1] - margin))

    bw.setPosition(bubbleX, bubbleY)
  }
}

function ensureBubbleWindow() {
  let bw = getBubbleWindow()
  if (!bw || bw.isDestroyed()) {
    createBubbleWindow()
    bw = getBubbleWindow()
  }
  return bw
}

export function setupPetIPC(mainWindow: BrowserWindow | null): void {
  ipcMain.on('clui-pet:toggle-chat', () => {
    resetSleepTimer()
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isVisible()) mainWindow.focus()
      else { mainWindow.show(); mainWindow.focus() }
    }
  })

  ipcMain.on('clui-pet:toggle-window', () => {
    resetSleepTimer()
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isVisible()) mainWindow.hide()
      else { mainWindow.show(); mainWindow.focus() }
    }
  })

  ipcMain.on('clui-pet:show-context-menu', () => {
    const pw = getPetWindow()
    if (pw) {
      Menu.buildFromTemplate([
        { label: '隐藏宠物', click: () => { if (pw && !pw.isDestroyed()) pw.hide() } },
        { type: 'separator' },
        { label: '退出 CLUI', click: () => { app.quit() } },
      ]).popup({ window: pw })
    }
  })

  ipcMain.on('clui-pet:hide-pet', () => {
    const pw = getPetWindow()
    if (pw && !pw.isDestroyed()) pw.hide()
  })

  let dragOffset: { x: number; y: number } | null = null
  ipcMain.on('clui-pet:start-drag', (_e, sx: number, sy: number) => {
    const pw = getPetWindow()
    if (pw) { const pos = pw.getPosition(); dragOffset = { x: pos[0] - sx, y: pos[1] - sy } }
  })
  ipcMain.on('clui-pet:drag-move', (_e, sx: number, sy: number) => {
    const pw = getPetWindow()
    if (pw && dragOffset) { pw.setPosition(dragOffset.x + sx, dragOffset.y + sy); updateBubblePosition() }
  })
  ipcMain.on('clui-pet:stop-drag', () => { dragOffset = null })

  ipcMain.on('clui-pet:set-bubble-visible', (_e, visible: boolean) => {
    const bw = getBubbleWindow()
    if (bw && !bw.isDestroyed()) { if (visible) bw.show(); else bw.hide() }
  })

  ipcMain.on('clui-pet:set-bubble-height', (_e, h: number) => {
    const bw = getBubbleWindow()
    if (bw && !bw.isDestroyed() && typeof h === 'number' && h > 0) {
      let newH = Math.ceil(h + 32)
      if (newH < 40) newH = 40
      const pw = getPetWindow()
      let maxH = 600
      if (pw && !pw.isDestroyed()) {
        const petY = pw.getPosition()[1]
        if (petY > 20) maxH = Math.min(600, petY - 20)
      }
      if (newH > maxH) newH = maxH
      const size = bw.getSize()
      if (Math.abs(size[1] - newH) > 2) {
        const delta = newH - size[1]
        const pos = bw.getPosition()
        bw.setBounds({ x: pos[0], y: pos[1] - delta, width: size[0], height: newH })
      }
    }
  })

  ipcMain.on('clui-pet:anim-state-changed', () => {
    updateBubblePosition()
  })
}

// ─── AI event forwarding ───
// Called from sessionStore or control-plane when AI events happen

export function notifyPetEvent(event: NormalizedEvent): void {
  const pw = getPetWindow()
  const bw = ensureBubbleWindow()

  if (pw && bw && !bw.isDestroyed()) {
    updateBubblePosition()
  }

  const eventType = event.type

  if (eventType === 'session_init') {
    if (event.isWarmup) return
    _bubbleAcc = ''
    resetSleepTimer()
    if (pw && !pw.isDestroyed()) {
      pw.webContents.send('clui-pet:anim-state', 'task-start')
      setTimeout(() => {
        try { if (pw && !pw.isDestroyed()) pw.webContents.send('clui-pet:anim-state', 'task-loop') } catch (_) {}
      }, 800)
    }
    if (bw && !bw.isDestroyed()) {
      bw.webContents.send('clui-pet:ai-run-start', { message: '...' })
      bw.show()
    }
  } else if (eventType === 'text_chunk') {
    const chunk = event.text
    _bubbleAcc += chunk
    if (bw && !bw.isDestroyed()) {
      bw.webContents.send('clui-pet:ai-chunk', chunk)
      bw.show()
    }
  } else if (eventType === 'tool_call') {
    if (bw && !bw.isDestroyed()) {
      bw.webContents.send('clui-pet:ai-tool', {
        name: event.toolName,
        toolCallId: event.toolId,
        phase: 'running',
        actionText: event.toolName,
      })
      bw.show()
    }
  } else if (eventType === 'tool_call_complete') {
    if (bw && !bw.isDestroyed()) {
      bw.webContents.send('clui-pet:ai-tool', {
        name: 'tool',
        toolCallId: `t-${event.index}`,
        phase: 'done',
        actionText: 'Tool',
      })
    }
  } else if (eventType === 'task_complete') {
    if (pw && !pw.isDestroyed()) {
      pw.webContents.send('clui-pet:anim-state', 'task-leave')
    }
    if (bw && !bw.isDestroyed()) {
      bw.webContents.send('clui-pet:ai-done', {
        content: formatBubbleHTML(_bubbleAcc || event.result || ''),
        aborted: false
      })
    }
    startSleepTimer()
  }
}

export { startSleepTimer, resetSleepTimer }