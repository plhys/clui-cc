# 桌面宠物集成交付报告

## 当前状态：宠物窗口不显示

### 已完成的工作

| 组件 | 文件 | 状态 |
|---|---|---|
| WebM 动画资源 | `src/renderer/pet-assets/*.webm`（8个文件） | ✅ 已复制 |
| 多页面配置 | `electron.vite.config.ts`（pet + pet-bubble） | ✅ 已配置 |
| 宠物 React 组件 | `src/renderer/pet/App.tsx`（动画状态机） | ✅ 已创建 |
| 气泡 React 组件 | `src/renderer/pet-bubble/App.tsx`（AI 回复卡片） | ✅ 已创建 |
| 天气卡片 | `src/renderer/pet-bubble/WeatherCard.tsx` | ✅ 已创建 |
| 宠物窗口工厂 | `src/main/pet/pet-windows.ts` | ✅ 已创建 |
| 宠物 preload | `src/main/pet/pet-preload.ts` | ✅ 已创建 |
| 宠物 IPC 处理器 | `src/main/pet/pet-ipc.ts`（拖拽、动画、AI 事件） | ✅ 已创建 |
| 主进程集成 | `src/main/index.ts`（初始化 + 事件映射） | ✅ 已集成 |
| 构建 | `npm run dev` 三次编译全部通过 | ✅ 构建成功 |

### 构建日志确认

```
✓ 16 modules → dist/main/index.js (152 KB)
✓ 3 modules → dist/preload/pet-preload.js + index.js
✓ dev server → http://localhost:5173/
[clui-pet] Loading pet from: http://localhost:5173/pet.html
[clui-pet] Window position: 1630 792
[clui-pet] Pet window loaded successfully
```

---

## 问题分析：为什么看不到宠物？

### 观察到的现象

1. 用户看到**两条"CLUI CC"标题栏**——这说明宠物窗口和气泡窗口在 Windows 上**以有标题栏的普通窗口形式出现**，而不是透明无框窗口
2. 宠物本体（WebM 视频动画）完全不显示
3. 控制台日志显示 `Pet window loaded successfully`，说明 HTML/JS 加载正常

### 根因分析（按可能性排序）

#### 根因 1：Windows 上 `frame: false` + `transparent: true` 不生效

**问题：** 在 Windows 上，`frame: false` 的无框窗口默认会显示系统标题栏（"CLUI CC"）。需要额外配置才能做到真正的无框透明窗口。

**证据：** 用户明确说看到了"两条写着 CLUI CC 的标题栏"。

**解决方案：** 在 Windows 上创建无框透明窗口需要：
```typescript
// 宠物窗口
petWindow = new BrowserWindow({
  frame: false,
  transparent: true,
  titleBarStyle: 'hidden',     // ← 关键：隐藏标题栏
  // 或者在 Windows 上使用：
  // titleBarOverlay: false,
})
```

**更可靠的方案：** Windows 上透明窗口可能需要 `type: 'toolbar'` 或完全不同的配置方式。参考 CLUI-CC 主窗口的做法（它在 Windows 上能正常显示为无框透明窗口）。

#### 根因 2：WebM 视频文件未被 Vite 正确 serve

**问题：** 视频路径在 `App.tsx` 中以字符串形式赋值给 `video.src = '../pet-assets/begin.webm'`。Vite 不会处理字符串路径——它只处理 `import` 语句。在开发模式下，这些文件需要位于 Vite 的 public 目录下才能被直接访问。

**当前情况：**
- `pet-assets/` 位于 `src/renderer/pet-assets/`
- Vite root 是 `src/renderer`
- 没有 `src/renderer/public/` 目录（Vite 默认 publicDir）
- 视频文件不在 public 目录中，`http://localhost:5173/pet-assets/begin.webm` 会返回 404

**解决方案 A：** 将 `pet-assets/` 移到 `src/renderer/public/pet-assets/`
**解决方案 B：** 在 `electron.vite.config.ts` 中设置 `publicDir` 指向 `src/renderer/pet-assets` 的父目录
**解决方案 C：** 用 `import` 方式导入视频文件（推荐，构建时会被 Vite 处理）

#### 根因 3：CSP 策略阻止了视频加载

**问题：** 宠物窗口可能继承了主窗口的 CSP 策略，其中可能限制了 `media-src` 或没有允许 `blob:` 等来源。

**当前主窗口 CSP：**
```
default-src 'none';
script-src 'self';
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:;
font-src 'self';
connect-src ...
```

注意：主窗口 CSP 中**没有 `media-src`** 指令，这意味着会 fallback 到 `default-src 'none'`，**视频被完全禁止**。

**解决方案：** 在宠物窗口加载时设置独立的 CSP，允许 `media-src 'self' blob:`。

#### 根因 4：Windows 透明窗口 + WebM 视频的 GPU 合成问题

**问题：** 在 Windows 上，透明窗口中的 GPU 合成视频内容（WebM）可能不可见。这是 Electron 的已知问题，PetAgent 原项目通过 `setSize(w+1, h+1)` 然后恢复来强制重绘（代码中已包含此 workaround），但可能不总是有效。

---

## 推荐的修复方案

### 第一步：修复 Windows 无框窗口（根因 1）

```typescript
// pet-windows.ts
petWindow = new BrowserWindow({
  width: 220,
  height: 220,
  frame: false,
  transparent: true,
  titleBarStyle: 'hidden',    // 隐藏标题栏
  backgroundColor: '#00000000',
  ...
})
```

### 第二步：修复视频路径（根因 2）

**方案 C（推荐）：使用 import 方式加载视频**

```typescript
// pet/App.tsx
import beginWebm from '../pet-assets/begin.webm'
import staticWebm from '../pet-assets/static.webm'
// ... 其他视频

const ANIM_MAP = {
  begin: { src: beginWebm, ... },
  static: { src: staticWebm, ... },
  // ...
}
```

这样 Vite 会处理这些文件（复制到 dist 并返回正确的 URL）。

### 第三步：修复 CSP（根因 3）

在 `pet-windows.ts` 中，宠物窗口加载前设置 CSP：

```typescript
petWindow.webContents.session.webRequest.onHeadersReceived((details, callback) => {
  callback({
    responseHeaders: {
      ...details.responseHeaders,
      'Content-Security-Policy': [
        "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self' ws://localhost:* http://localhost:*;"
      ]
    }
  })
})
```

### 第四步：调试验证

在宠物组件中临时添加一个可见的调试元素：

```tsx
// 临时调试：显示一个红色方块
<div style={{ position: 'fixed', width: 50, height: 50, background: 'red', zIndex: 9999 }} />
```

如果红色方块可见，说明窗口是正常显示的，问题在视频；如果不可见，问题在窗口本身。