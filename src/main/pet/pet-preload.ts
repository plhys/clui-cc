import { contextBridge, ipcRenderer } from 'electron'

const _listeners = new Map<string, (...args: any[]) => void>()

function onChannel(channel: string, callback: (...args: any[]) => void) {
  if (_listeners.has(channel)) {
    ipcRenderer.removeListener(channel, _listeners.get(channel)!)
  }
  const wrapped = (_event: any, ...args: any[]) => callback(...args)
  _listeners.set(channel, wrapped)
  ipcRenderer.on(channel, wrapped)
}

contextBridge.exposeInMainWorld('cluiPet', {
  toggleChat: () => ipcRenderer.send('clui-pet:toggle-chat'),
  toggleWindow: () => ipcRenderer.send('clui-pet:toggle-window'),
  showContextMenu: () => ipcRenderer.send('clui-pet:show-context-menu'),
  hidePet: () => ipcRenderer.send('clui-pet:hide-pet'),

  onAnimState: (callback: (state: string) => void) => {
    onChannel('clui-pet:anim-state', (state) => callback(state as string))
  },
  animStateChanged: (state: string) => ipcRenderer.send('clui-pet:anim-state-changed', state),

  onDirectionChange: (callback: (direction: string) => void) => {
    onChannel('clui-pet:direction-change', (direction) => callback(direction as string))
  },
  onThinking: (callback: (active: boolean) => void) => {
    onChannel('clui-pet:thinking', (active) => callback(active as boolean))
  },

  startDrag: (screenX: number, screenY: number) => ipcRenderer.send('clui-pet:start-drag', Math.round(screenX), Math.round(screenY)),
  dragMove: (screenX: number, screenY: number) => ipcRenderer.send('clui-pet:drag-move', Math.round(screenX), Math.round(screenY)),
  stopDrag: () => ipcRenderer.send('clui-pet:stop-drag'),

  setBubbleVisible: (visible: boolean) => ipcRenderer.send('clui-pet:set-bubble-visible', !!visible),
  setBubbleHeight: (height: number) => ipcRenderer.send('clui-pet:set-bubble-height', height),

  onAIRunStart: (callback: (data: any) => void) => {
    onChannel('clui-pet:ai-run-start', (data) => callback(data))
  },
  onAIChunk: (callback: (chunk: string) => void) => {
    onChannel('clui-pet:ai-chunk', (chunk) => callback(chunk as string))
  },
  onAITool: (callback: (data: any) => void) => {
    onChannel('clui-pet:ai-tool', (data) => callback(data))
  },
  onAIDone: (callback: (data: any) => void) => {
    onChannel('clui-pet:ai-done', (data) => callback(data))
  },
  onAIFinal: (callback: (data: any) => void) => {
    onChannel('clui-pet:ai-final', (data) => callback(data))
  },
  onApiError: (callback: (data: any) => void) => {
    onChannel('clui-pet:api-error', (data) => callback(data))
  },
})