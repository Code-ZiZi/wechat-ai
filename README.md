<div align="center">
  <h1>爱聊 (WeChat-ai)</h1>
  <p>基于 Electron 的双 AI 串行对话桌面端</p>
</div>

<br>

<div align="center">
  <img src="https://img.shields.io/badge/Electron-Desktop-47848F?style=flat-square&logo=electron&logoColor=white" alt="Electron">
  <img src="https://img.shields.io/badge/DeepSeek-Web-4D6BFE?style=flat-square&logo=deepseek&logoColor=white" alt="DeepSeek">
  <img src="https://img.shields.io/badge/Doubao-Web-F5A623?style=flat-square&logo=https%3A%2F%2Flf-flow-web-cdn.doubao.com%2Fobj%2Fflow-doubao%2Fdoubao%2Fweb%2Flogo-icon.png&logoColor=white" alt="Doubao">
  <img src="https://img.shields.io/badge/JavaScript-ES6+-F1E05A?style=flat-square&logo=javascript&logoColor=black" alt="JavaScript">
  <img src="https://img.shields.io/badge/API%20Key-Not%20Required-6E7781?style=flat-square" alt="No API Key">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-0969DA?style=flat-square" alt="License"></a>
</div>

<br>

<div align="center">
  <b>简体中文</b> &nbsp;|&nbsp; <a href="./README_EN.md">English</a>
</div>

<br>

<div align="center">
  <a href="#概述">概述</a> &nbsp;•&nbsp;
  <a href="#核心特性">核心特性</a> &nbsp;•&nbsp;
  <a href="#架构与原理">架构与原理</a> &nbsp;•&nbsp;
  <a href="#快速开始">快速开始</a> &nbsp;•&nbsp;
  <a href="#项目结构">项目结构</a> &nbsp;•&nbsp;
  <a href="#配置与扩展">配置与扩展</a> &nbsp;•&nbsp;
  <a href="#常见问题">常见问题</a> &nbsp;•&nbsp;
  <a href="#开源协议">开源协议</a>
</div>

<br>

---

## 概述

**爱聊 (WeChat-ai)** 是基于 Electron 的双 AI 串行对话桌面应用，无需 API Key、SDK 或服务端。

应用通过后台隐藏 `BrowserWindow` 加载豆包与 DeepSeek 网页端，使用预加载脚本执行 DOM 注入、事件触发与流式文本监听，经主进程 IPC 转发，实现 `用户 → 豆包 → DeepSeek` 的串行接力。

---

## 核心特性

| 模块 | 说明 |
| :--- | :--- |
| **串行接力** | 接收用户输入后先请求豆包，输出结束后自动将内容转发至 DeepSeek。 |
| **隐藏窗口** | 主进程创建不可见 `BrowserWindow`，禁用 `backgroundThrottling`，避免后台定时器节流。 |
| **DOM 挂载监听** | 基于 `MutationObserver` 等待 React 节点渲染，防止初始化阶段注入失败。 |
| **无边框窗口** | 自定义标题栏，支持窗口拖拽、最小化、最大化与关闭。 |
| **输入面板** | 悬浮圆角输入区，支持文件上传、`Enter` 发送、`Shift + Enter` 换行。 |
| **状态反馈** | 豆包使用三点波浪动画；DeepSeek 使用渐变扫光文本并记录思考耗时。 |
| **会话持久化** | 持久化浏览器 Session 与 Cookie，首次登录后免重复认证。 |

---

## 架构与原理

```text
+-------------------------------------------------+
|              Electron Main Process              |
|                    (main.js)                    |
|  - Manage main UI window & 2 hidden web windows |
|  - Handle IPC message routing & window state    |
+------------------------+------------------------+
                         |
          +--------------+--------------+
          |                             |
          v                             v
+---------------------+     +---------------------+
|  Doubao Hidden Win  |     | DeepSeek Hidden Win |
| (preload_doubao.js) |     |(preload_deepseek.js)|
| - Wait input box    |     | - Wait input box    |
| - Inject & send     |     | - Set React value   |
| - Poll stream reply |     | - Poll stream reply |
+----------+----------+     +----------+----------+
           |                           |
           +-------------+-------------+
                         | IPC (chat-reply)
                         v
+-------------------------------------------------+
|             Renderer Process (UI)               |
|                  (index.html)                   |
|  - Render bubbles, thinking & duration          |
|  - Trigger DeepSeek after Doubao finishes       |
+-------------------------------------------------+
```

### 执行流程

1. 渲染进程调用 `startDoubao(text)`，主进程将指令转发至豆包隐藏窗口。
2. `preload_doubao.js` 等待输入框挂载并提交文本；记录发送前节点数 `initialCount`，仅监听新增节点，连续 3 次文本无变化判定输出完成。
3. 主进程接收 `done: true`，渲染气泡并调用 `startDeepseek(currentText)`。
4. `preload_deepseek.js` 通过原型链 `value` setter 写入受控组件，触发发送；流式文本稳定后回传主窗口。

---

## 快速开始

### 前置条件

- [Node.js](https://nodejs.org/) LTS 18.x / 20.x
- 无需 C/C++/Rust 编译环境

### 1. 安装依赖

在项目根目录创建 `.npmrc`：

```ini
registry=https://registry.npmmirror.com
electron_mirror=https://npmmirror.com/mirrors/electron/
electron_builder_binaries_mirror=https://npmmirror.com/mirrors/electron-builder-binaries/
```

安装依赖：

```bash
npm install
npm install electron --save-dev
```

### 2. 首次登录

1. 在 `main.js` 中将 `doubaoWindow` 与 `deepseekWindow` 的 `show: false` 改为 `show: true`。
2. 启动应用并完成扫码或手机号登录：

```bash
npm start
```

3. 关闭应用，将 `show` 改回 `false` 后重新启动；Cookie 将自动持久化。

---

## 项目结构

```text
AIChatDesktop/
├── package.json           # 依赖与脚本
├── .npmrc                 # Electron 镜像配置
├── main.js                # 主进程：窗口管理、IPC 路由
├── preload.js             # UI 预加载桥接
├── preload_doubao.js      # 豆包 DOM 自动化
├── preload_deepseek.js    # DeepSeek DOM 自动化
└── index.html             # 渲染进程 UI
```

---

## 配置与扩展

- **多轮对话**：在 `index.html` 的 `onMessage` 回调中，当 `platform === 'deepseek'` 且 `done === true` 时再次调用 `startDoubao()`。
- **选择器适配**：
  - 豆包：`[data-testid="message_text_content"]`（`preload_doubao.js`）
  - DeepSeek：`div[class*="ds-markdown"]`（`preload_deepseek.js`）
- **打包**：配置 `electron-builder` 后执行 `npm run build`。

---

## 常见问题

**Electron 下载缓慢或卡住**  
确认 `.npmrc` 已生效并清理缓存：

```powershell
Remove-Item -Recurse -Force "$env:LOCALAPPDATA\electron\Cache" -ErrorAction SilentlyContinue
npm start
```

**提示“未找到输入框”**  
检查隐藏窗口是否已完成登录、页面是否存在人机校验，必要时开启 DevTools：

```js
doubaoWindow.webContents.openDevTools({ mode: 'detach' });
```

**后台驻留**  
当前版本关闭窗口即退出；后续可通过 `Tray` 与 `globalShortcut` 实现后台常驻及快捷键唤出。

---

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源。
