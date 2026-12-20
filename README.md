<div align="center">
  <h1>爱聊 (WeChat-ai)</h1>
  <p><b>洽谈即爱聊。</b></p>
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
  <a href="#简体中文">简体中文</a> &nbsp;|&nbsp; <a href="#english">English</a>
</div>

<br>

---

<a id="简体中文"></a>

## 简体中文

<div align="center">
  <a href="#概述">概述</a> &nbsp;•&nbsp;
  <a href="#核心特性">核心特性</a> &nbsp;•&nbsp;
  <a href="#架构与原理">架构与原理</a> &nbsp;•&nbsp;
  <a href="#快速开始">快速开始</a> &nbsp;•&nbsp;
  <a href="#项目结构">项目结构</a> &nbsp;•&nbsp;
  <a href="#配置与扩展">配置与扩展</a> &nbsp;•&nbsp;
  <a href="#常见问题">常见问题</a> &nbsp;•&nbsp;
  <a href="#license--开源协议">开源协议</a>
</div>

<br>

### 概述

**爱聊 (WeChat-ai)** 是一个基于 Electron 框架搭建的双 AI 串行接力对话桌面应用。

它不调用底层 API、不依赖官方 SDK、无需配置 API Key 或服务器。其核心机制是通过后台静默加载豆包与 DeepSeek 网页版，利用自动化脚本模拟输入、触发发送、监听 DOM 流式回复，并将结果转发至另一端，实现“豆包 → DeepSeek”的自动接力群聊。

从早期的浏览器油猴脚本（UserScript）演进至桌面端后，彻底摆脱了浏览器标签页限制与扩展安装依赖，实现了**独立窗口、后台静默运行、登录态持久化以及更流畅的现代 UI 交互**。

---

### 核心特性

| 模块 | 功能描述 |
| :--- | :--- |
| **双 AI 串行接力** | 用户发送一条消息后，先由豆包回复；豆包输出完毕后自动触发 DeepSeek 思考并回复，形成逻辑严密的串行群聊。 |
| **后台隐藏引擎** | 主进程创建不可见的 `BrowserWindow` 静默加载豆包与 DeepSeek，关闭 `backgroundThrottling` 防止后台节流，不干扰桌面操作。 |
| **健壮的 DOM 挂载等待** | 引入 `MutationObserver` 机制（`waitForElement`），自动等待网页 React 节点渲染完成后再注入文本，彻底解决初始化过快导致的“未找到输入框”问题。 |
| **无边框现代 UI** | 自定义标题栏（最小化 / 最大化 / 关闭），支持窗口拖拽与状态切换；脱离传统网页束缚。 |
| **悬浮圆角输入框** | 胶囊悬浮式输入面板，默认大高度文本域，集成文件快传入口与发送按钮，支持 `Enter` 快捷发送、`Shift + Enter` 换行。 |
| **差异化思考动画** | 豆包采用黑灰色三点波浪点阵；DeepSeek 采用灰色渐变扫光文字（正在深度思考），回答后展示“已思考 (用时 XX 秒)”。 |
| **头像与视觉体系** | 接入豆包、DeepSeek 官方头像 URL 与灰色调默认用户头像，采用清晰的气泡对比色区分角色。 |
| **免重复登录** | 隐藏窗口自动持久化浏览器 Session / Cookie，首次登录后后续启动自动保持登录态。 |

---

### 架构与原理

#### 流程图（Mermaid）

```mermaid
flowchart TD
    UI["Renderer Process (index.html)<br/>消息气泡 / 思考动画 / 悬浮输入框"]
    Main["Electron Main Process (main.js)<br/>窗口管理 / IPC 路由 / 状态控制"]
    DB["Doubao Hidden Window (preload_doubao.js)<br/>DOM 等待 → 注入发送 → 轮询回复"]
    DS["DeepSeek Hidden Window (preload_deepseek.js)<br/>React 赋值 → 注入发送 → 轮询回复"]

    UI -->|1. startDoubao| Main
    Main -->|IPC 转发| DB
    DB -->|chat-reply done| UI
    UI -->|2. startDeepseek| Main
    Main -->|IPC 转发| DS
    DS -->|chat-reply done| UI
```

#### 结构图（ASCII）

```text
        +-------------------------------------------------------+
        |              Renderer Process (index.html)            |
        |      Chat Bubbles  |  Thinking  |  Floating Input     |
        +---------------------------+---------------------------+
                                    |
                    IPC: startDoubao / startDeepseek
                                    v
        +-------------------------------------------------------+
        |                Main Process (main.js)                 |
        |    Window Manager  |  IPC Router  |  State Control    |
        +---------------------------+---------------------------+
                                    |
              +---------------------+---------------------+
              |                                           |
    IPC: doubao                                     IPC: deepseek
              v                                           v
+-------------------------+                 +-------------------------+
|   Doubao Hidden Window  |                 |  DeepSeek Hidden Window |
|     preload_doubao.js   |                 |   preload_deepseek.js   |
|  - waitForElement()     |                 |  - waitForElement()     |
|  - inject & send        |                 |  - React value setter   |
|  - poll streaming DOM   |                 |  - poll streaming DOM   |
+------------+------------+                 +------------+------------+
             |                                           |
             +---------------------+---------------------+
                                   | IPC: chat-reply (done)
                                   v
                     Render Bubble & Trigger Next Turn
```

#### 自动化流程

1. **用户发送**：前端触发 `startDoubao(text)`，主进程转发指令至豆包隐藏窗口。
2. **豆包响应**：`preload_doubao.js` 等待输入框挂载，粘贴文本并点击发送；通过记录发送前节点数量 `initialCount`，仅轮询新增的 DOM 节点，连续 3 次文本无变化判定生成完毕。
3. **接力 DeepSeek**：主窗口收到豆包 `done: true` 后，渲染豆包气泡，启动 DeepSeek 思考动画并调用 `startDeepseek(currentText)`。
4. **DeepSeek 响应**：`preload_deepseek.js` 兼容 React 受控组件值写入（调用原型链 `value` setter），触发发送并等待流式文本稳定，最终回传给主窗口渲染。

---

### 快速开始

#### 前置条件

- 安装 [Node.js](https://nodejs.org/)（推荐 LTS 20.x 或 18.x，自带 `npm`）。
- 推荐使用 VS Code 进行开发与终端命令执行。
- 无需 C/C++/Rust 编译环境，无需 Visual Studio 组件。

#### 1. 安装依赖（配置国内镜像加速）

在项目根目录创建 `.npmrc` 文件以加速 Electron 二进制下载：

```ini
registry=https://registry.npmmirror.com
electron_mirror=https://npmmirror.com/mirrors/electron/
electron_builder_binaries_mirror=https://npmmirror.com/mirrors/electron-builder-binaries/
```

在终端执行：

```bash
npm install
npm install electron --save-dev
```

#### 2. 首次运行与登录授权

由于隐藏窗口需要登录豆包与 DeepSeek 账号，首次启动需短暂显示窗口：

1. 打开 `main.js`，将 `doubaoWindow` 与 `deepseekWindow` 的 `show: false` 临时改为 `show: true`。
2. 启动程序：

```bash
npm start
```

3. 在弹出的豆包与 DeepSeek 窗口中完成扫码或手机号登录。
4. 登录成功后关闭程序，将两处改回 `show: false`，再次执行 `npm start`。Electron 会自动持久化 Cookie，后续无需再次登录。

---

### 项目结构

```text
AIChatDesktop/
├── package.json           # 项目依赖与脚本配置
├── .npmrc                 # Electron 国内镜像源配置
├── main.js                # 主进程：窗口管理、隐藏页加载、IPC 路由
├── preload.js             # 主 UI 预加载桥接：暴露安全 API 给前端
├── preload_doubao.js      # 豆包自动化脚本：等待 DOM、注入、轮询回复
├── preload_deepseek.js    # DeepSeek 自动化脚本：受控组件赋值、轮询回复
└── index.html             # 桌面端 UI：标题栏、消息流、思考动画、悬浮输入框
```

---

### 配置与扩展

#### 1. 轮次与追问扩展

当前默认采用单轮串行接力（用户 → 豆包 → DeepSeek）。若需多轮自动互聊，可在 `index.html` 的 `onMessage` 回调中，当 `platform === 'deepseek'` 且 `done` 时，再次把上下文或指令发送回豆包。

#### 2. DOM 选择器适配

若官方网页更新导致抓取失效，可调整以下选择器：

- 豆包回复节点：`preload_doubao.js` 中的 `[data-testid="message_text_content"]`
- DeepSeek 回复节点：`preload_deepseek.js` 中的 `div[class*="ds-markdown"]`

#### 3. 打包为桌面快捷方式（后续规划）

在 `package.json` 中配置 `electron-builder` 后，执行：

```bash
npm run build
```

即可生成 Windows `.exe` 安装包或便携版，在桌面创建独立快捷方式。

---

### 常见问题

**Q1：首次 `npm start` 下载 Electron 极慢或卡在 1%？**  
A：Electron 默认从 GitHub 拉取二进制包。请确保项目根目录已配置上述 `.npmrc` 镜像文件，并清理残留缓存后重试：

```powershell
Remove-Item -Recurse -Force "$env:LOCALAPPDATA\electron\Cache" -ErrorAction SilentlyContinue
npm start
```

**Q2：发送消息后提示“未找到输入框”或回复异常？**  
A：请确认：

1. 隐藏窗口是否已完成登录（首次需 `show: true` 登录）。
2. 目标网页是否出现验证码 / 人机校验。
3. 可在 `main.js` 中临时加入 `doubaoWindow.webContents.openDevTools({ mode: 'detach' })` 检查控制台报错。

**Q3：为什么豆包先回答，DeepSeek 后回答？**  
A：这是为了保证双 AI 对话的逻辑连贯性。豆包输出稳定后，其内容才会作为上下文传递给 DeepSeek，避免并发输出导致上下文缺失或页面卡顿。

**Q4：关闭窗口后程序还在后台吗？**  
A：当前版本点击关闭即退出应用。后续版本可接入系统托盘（`Tray`）与全局快捷键（`globalShortcut`）实现最小化后台驻留与 `Alt + W` 随时唤出。

---

<a id="english"></a>

## English

<div align="center">
  <a href="#overview">Overview</a> &nbsp;•&nbsp;
  <a href="#key-features">Key Features</a> &nbsp;•&nbsp;
  <a href="#architecture--principles">Architecture & Principles</a> &nbsp;•&nbsp;
  <a href="#getting-started">Getting Started</a> &nbsp;•&nbsp;
  <a href="#project-structure">Project Structure</a> &nbsp;•&nbsp;
  <a href="#configuration--extensions">Configuration & Extensions</a> &nbsp;•&nbsp;
  <a href="#faq">FAQ</a> &nbsp;•&nbsp;
  <a href="#license--开源协议">License</a>
</div>

<br>

### Overview

**WeChat-ai** is a desktop application built with Electron that enables sequential relay conversations between two AI assistants.

It does not call low-level APIs, rely on official SDKs, or require API keys or a self-hosted server. Its core mechanism silently loads the Doubao and DeepSeek web versions in the background, uses automation scripts to simulate input, trigger sending, listen to streaming DOM responses, and forward the result to the other side—enabling an automated “Doubao → DeepSeek” relay group chat.

Evolved from an earlier browser UserScript into a desktop app, it eliminates browser tab constraints and extension dependencies, delivering an **independent window, silent background execution, persistent login sessions, and a smoother modern UI experience**.

---

### Key Features

| Module | Description |
| :--- | :--- |
| **Sequential Dual-AI Relay** | When the user sends a message, Doubao replies first. Once Doubao finishes, DeepSeek is automatically triggered to think and reply, forming a logically coherent sequential group chat. |
| **Hidden Background Engine** | The main process creates invisible `BrowserWindow` instances to load Doubao and DeepSeek silently and disables `backgroundThrottling` to prevent background throttling without interrupting desktop usage. |
| **Robust DOM Mounting Wait** | Uses `MutationObserver` (`waitForElement`) to wait until React nodes finish rendering before injecting text, eliminating the “input box not found” error caused by premature initialization. |
| **Frameless Modern UI** | Custom title bar (Minimize / Maximize / Close) with window dragging and state toggling; free from traditional browser constraints. |
| **Floating Rounded Input Bar** | Capsule-style floating input panel with a large default textarea, quick file upload entry, and send button; supports `Enter` to send and `Shift + Enter` for a new line. |
| **Distinct Thinking Animations** | Doubao uses a dark-gray three-dot wave animation; DeepSeek uses a gray gradient shimmer text (“Thinking deeply”), followed by “Thought for XXs” after completion. |
| **Avatars & Visual System** | Integrates official Doubao and DeepSeek avatar URLs plus a gray default user avatar, with clear contrasting bubble colors to distinguish roles. |
| **Persistent Login** | Hidden windows automatically persist browser Session / Cookies, maintaining login status across launches after the first sign-in. |

---

### Architecture & Principles

#### Flowchart (Mermaid)

```mermaid
flowchart TD
    UI["Renderer Process (index.html)<br/>Chat Bubbles / Thinking Animation / Input Bar"]
    Main["Electron Main Process (main.js)<br/>Window Manager / IPC Router / State Control"]
    DB["Doubao Hidden Window (preload_doubao.js)<br/>waitForElement → Inject & Send → Poll DOM"]
    DS["DeepSeek Hidden Window (preload_deepseek.js)<br/>React Value Setter → Inject & Send → Poll DOM"]

    UI -->|1. startDoubao| Main
    Main -->|IPC Forward| DB
    DB -->|chat-reply done| UI
    UI -->|2. startDeepseek| Main
    Main -->|IPC Forward| DS
    DS -->|chat-reply done| UI
```

#### Diagram (ASCII)

```text
        +-------------------------------------------------------+
        |              Renderer Process (index.html)            |
        |      Chat Bubbles  |  Thinking  |  Floating Input     |
        +---------------------------+---------------------------+
                                    |
                    IPC: startDoubao / startDeepseek
                                    v
        +-------------------------------------------------------+
        |                Main Process (main.js)                 |
        |    Window Manager  |  IPC Router  |  State Control    |
        +---------------------------+---------------------------+
                                    |
              +---------------------+---------------------+
              |                                           |
    IPC: doubao                                     IPC: deepseek
              v                                           v
+-------------------------+                 +-------------------------+
|   Doubao Hidden Window  |                 |  DeepSeek Hidden Window |
|     preload_doubao.js   |                 |   preload_deepseek.js   |
|  - waitForElement()     |                 |  - waitForElement()     |
|  - inject & send        |                 |  - React value setter   |
|  - poll streaming DOM   |                 |  - poll streaming DOM   |
+------------+------------+                 +------------+------------+
             |                                           |
             +---------------------+---------------------+
                                   | IPC: chat-reply (done)
                                   v
                     Render Bubble & Trigger Next Turn
```

#### Automation Flow

1. **User Send**: The frontend triggers `startDoubao(text)`, and the main process forwards the command to the hidden Doubao window.
2. **Doubao Responds**: `preload_doubao.js` waits for the input box to mount, pastes the text, and clicks send; it records the node count before sending (`initialCount`) and polls only newly added DOM nodes, marking generation complete when the text remains unchanged for 3 consecutive checks.
3. **Relay to DeepSeek**: After the main window receives `done: true` from Doubao, it renders the Doubao bubble, starts the DeepSeek thinking animation, and calls `startDeepseek(currentText)`.
4. **DeepSeek Responds**: `preload_deepseek.js` handles React controlled component value writing (calling the prototype chain `value` setter), triggers send, waits for streaming text to stabilize, and returns the final text to the main window for rendering.

---

### Getting Started

#### Prerequisites

- Install [Node.js](https://nodejs.org/) (LTS 20.x or 18.x recommended, with `npm` included).
- VS Code is recommended for development and terminal operations.
- No C/C++/Rust compilation environment or Visual Studio components required.

#### 1. Install Dependencies (with Mirror Acceleration)

Create a `.npmrc` file in the project root to speed up Electron binary downloads:

```ini
registry=https://registry.npmmirror.com
electron_mirror=https://npmmirror.com/mirrors/electron/
electron_builder_binaries_mirror=https://npmmirror.com/mirrors/electron-builder-binaries/
```

Run in the terminal:

```bash
npm install
npm install electron --save-dev
```

#### 2. First Run & Login Authorization

Because the hidden windows need to sign in to Doubao and DeepSeek, temporarily show the windows on first launch:

1. Open `main.js` and temporarily change `show: false` to `show: true` for both `doubaoWindow` and `deepseekWindow`.
2. Start the app:

```bash
npm start
```

3. Complete QR code or phone number login in the Doubao and DeepSeek windows.
4. After successful login, close the app, change both back to `show: false`, and run `npm start` again. Electron automatically persists Cookies, so no re-login is needed afterward.

---

### Project Structure

```text
AIChatDesktop/
├── package.json           # Project dependencies and scripts
├── .npmrc                 # Electron China mirror configuration
├── main.js                # Main process: window management, hidden pages, IPC routing
├── preload.js             # Main UI preload bridge: exposes safe API to frontend
├── preload_doubao.js      # Doubao automation: wait DOM, inject, poll reply
├── preload_deepseek.js    # DeepSeek automation: controlled component value, poll reply
└── index.html             # Desktop UI: title bar, message stream, thinking animation, input bar
```

---

### Configuration & Extensions

#### 1. Multi-round & Follow-up Extension

Currently, a single-round sequential relay (User → Doubao → DeepSeek) is used by default. For multi-round auto-chat, modify the `onMessage` callback in `index.html` so that when `platform === 'deepseek'` and `done` is true, the context or instruction is sent back to Doubao.

#### 2. DOM Selector Adaptation

If official web updates break scraping, adjust the following selectors:

- Doubao reply node: `[data-testid="message_text_content"]` in `preload_doubao.js`
- DeepSeek reply node: `div[class*="ds-markdown"]` in `preload_deepseek.js`

#### 3. Packaging as Desktop Shortcut (Planned)

After configuring `electron-builder` in `package.json`, run:

```bash
npm run build
```

This generates a Windows `.exe` installer or portable build and creates an independent desktop shortcut.

---

### FAQ

**Q1: First `npm start` downloads Electron very slowly or gets stuck at 1%?**  
A: Electron fetches binaries from GitHub by default. Ensure the `.npmrc` mirror file above is configured in the project root, clear residual cache, and retry:

```powershell
Remove-Item -Recurse -Force "$env:LOCALAPPDATA\electron\Cache" -ErrorAction SilentlyContinue
npm start
```

**Q2: “Input box not found” or abnormal replies after sending a message?**  
A: Please check:

1. Whether the hidden window has completed login (use `show: true` for first login).
2. Whether the target webpage shows a CAPTCHA / human verification.
3. Temporarily add `doubaoWindow.webContents.openDevTools({ mode: 'detach' })` in `main.js` to inspect console errors.

**Q3: Why does Doubao reply first and DeepSeek second?**  
A: This ensures logical continuity in the dual-AI conversation. Only after Doubao's output stabilizes is its content passed as context to DeepSeek, avoiding missing context or page lag caused by concurrent output.

**Q4: Does the app stay in the background after closing the window?**  
A: The current version exits the app on close. Future versions can integrate `Tray` and `globalShortcut` to minimize to the background and summon the window with `Alt + W`.

---

<a id="license--开源协议"></a>

## License / 开源协议

This project is licensed under the [MIT License](./LICENSE).  
本项目基于 [MIT License](./LICENSE) 开源。
