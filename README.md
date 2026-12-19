<div align="center">
  <h1>爱聊 (WeChat.ai)</h1>
  <p><b>基于 Electron 的桌面端双 AI 协同助手，将豆包与 DeepSeek 网页版接入同一对话流，实现全自动串行群聊。</b></p>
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

**爱聊 (WeChat.ai)** 是一个完全运行在本地桌面端的双 AI 协同应用（基于 Electron）。

它不调用底层 API、不依赖官方 SDK、无需配置 API Key 或服务器。其核心机制是通过后台静默加载豆包与 DeepSeek 网页版，利用自动化脚本模拟输入、触发发送、监听 DOM 流式回复，并将结果转发至另一端，实现“豆包 → DeepSeek”的自动接力群聊。

从早期的浏览器油猴脚本（UserScript）演进至桌面端后，彻底摆脱了浏览器标签页限制与扩展安装依赖，实现了**独立窗口、后台静默运行、登录态持久化以及更流畅的现代 UI 交互**。

---

## 核心特性

| 模块 | 功能描述 |
| :--- | :--- |
| **双 AI 串行接力** | 用户发送一条消息后，先由豆包回复；豆包输出完毕后自动触发 DeepSeek 思考并回复，形成逻辑严密的串行群聊。 |
| **后台隐藏引擎** | 主进程创建不可见的 `BrowserWindow` 静默加载豆包与 DeepSeek，关闭 `backgroundThrottling` 防止后台节流，不干扰桌面操作。 |
| **健壮的 DOM 挂载等待** | 引入 `MutationObserver` 机制（`waitForElement`），自动等待网页 React 节点渲染完成后再注入文本，彻底解决初始化过快导致的“未找到输入框”问题。 |
| **无边框现代 UI** | 自定义标题栏（最小化 / 最大化 / 关闭），支持窗口拖拽与状态切换；脱离传统网页束缚。 |
| **悬浮圆角输入框** | 胶囊悬浮式输入面板，默认大高度文本域，集成文件快传入口与发送按钮，支持 `Enter` 快捷发送、`Shift + Enter` 换行。 |
| **差异化思考动画** | 豆包采用黑灰色三点波浪点阵；DeepSeek 采用灰色渐变扫光文字（正在深度思考），回答后展示“已思考 (用时 XX 秒)”。 |
| **头像与视觉体系** | 接入豆包、DeepSeek 官方头像 URL 与灰色调默认用户头像，采用清晰的气泡对比色区分角色。 |
| **免重复登录** | 隐藏窗口自动持久化浏览器 Session/Cookie，首次登录后后续启动自动保持登录态。 |

---

## 架构与原理

```text
+-------------------------------------------------------+
|                 Electron Main Process                 |
|                      (main.js)                        |
|  - 管理主窗口 (UI) 与 2 个隐藏网页窗口                  |
|  - 负责 IPC 消息路由与窗口状态控制                       |
+---------------------------+---------------------------+
                            |
        +-------------------+-------------------+
        |                                       |
        v                                       v
+---------------+                       +---------------+
|  Doubao 隐藏窗 |                       | DeepSeek 隐藏窗|
|(preload_doubao)|                      |(preload_deepseek)
| - 等待输入框   |                       | - 等待输入框   |
| - 注入并发送   |                       | - 注入并发送   |
| - 轮询抓取回复 |                       | - 轮询抓取回复 |
+-------+-------+                       +-------+-------+
        |                                       |
        +-------------------+-------------------+
                            | IPC (chat-reply)
                            v
+-------------------------------------------------------+
|                 Renderer Process (UI)                 |
|                     (index.html)                      |
|  - 渲染用户消息、思考动画、思考耗时与最终气泡            |
|  - 豆包完成后自动调用 window.api.startDeepseek()       |
+-------------------------------------------------------+
```

### 自动化流程
1. **用户发送**：前端触发 `startDoubao(text)`，主进程转发指令至豆包隐藏窗口。
2. **豆包响应**：`preload_doubao.js` 等待输入框挂载，粘贴文本并点击发送；通过记录发送前节点数量 `initialCount`，仅轮询新增的 DOM 节点，连续 3 次文本无变化判定生成完毕。
3. **接力 DeepSeek**：主窗口收到豆包 `done: true` 后，渲染豆包气泡，启动 DeepSeek 思考动画并调用 `startDeepseek(currentText)`。
4. **DeepSeek 响应**：`preload_deepseek.js` 兼容 React 受控组件值写入（调用原型链 `value` setter），触发发送并等待流式文本稳定，最终回传给主窗口渲染。

---

## 快速开始

### 前置条件

- 安装 [Node.js](https://nodejs.org/)（推荐 LTS 20.x 或 18.x，自带 `npm`）。
- 推荐使用 VS Code 进行开发与终端命令执行。
- 无需 C/C++/Rust 编译环境，无需 Visual Studio 组件。

### 1. 安装依赖（配置国内镜像加速）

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

### 2. 首次运行与登录授权

由于隐藏窗口需要登录豆包与 DeepSeek 账号，首次启动需短暂显示窗口：

1. 打开 `main.js`，将 `doubaoWindow` 与 `deepseekWindow` 的 `show: false` 临时改为 `show: true`。
2. 启动程序：

```bash
npm start
```

3. 在弹出的豆包与 DeepSeek 窗口中完成扫码或手机号登录。
4. 登录成功后关闭程序，将两处改回 `show: false`，再次执行 `npm start`。Electron 会自动持久化 Cookie，后续无需再次登录。

---

## 项目结构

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

## 配置与扩展

### 1. 轮次与追问扩展
当前默认采用单轮串行接力（用户 → 豆包 → DeepSeek）。若需多轮自动互聊，可在 `index.html` 的 `onMessage` 回调中，当 `platform === 'deepseek'` 且 `done` 时，再次把上下文或指令发送回豆包。

### 2. DOM 选择器适配
若官方网页更新导致抓取失效，可调整以下选择器：
- 豆包回复节点：`preload_doubao.js` 中的 `[data-testid="message_text_content"]`
- DeepSeek 回复节点：`preload_deepseek.js` 中的 `div[class*="ds-markdown"]`

### 3. 打包为桌面快捷方式（后续规划）
在 `package.json` 中配置 `electron-builder` 后，执行：

```bash
npm run build
```

即可生成 Windows `.exe` 安装包或便携版，在桌面创建独立快捷方式。

---

## 常见问题

**Q1：首次 `npm start` 下载 Electron 极慢或卡在 1%？**  
A：Electron 默认从 GitHub 拉取二进制包。请确保项目根目录已配置上述 `.npmrc` 镜像文件，并清理残留缓存后重试：
```powershell
Remove-Item -Recurse -Force "$env:LOCALAPPDATA\electron\Cache" -ErrorAction SilentlyContinue
npm start
```

**Q2：发送消息后提示“未找到输入框”或回复异常？**  
A：请确认：
1. 隐藏窗口是否已完成登录（首次需 `show: true` 登录）。
2. 目标网页是否出现验证码/人机校验。
3. 可在 `main.js` 中临时加入 `doubaoWindow.webContents.openDevTools({ mode: 'detach' })` 检查控制台报错。

**Q3：为什么豆包先回答，DeepSeek 后回答？**  
A：这是为了保证双 AI 对话的逻辑连贯性。豆包输出稳定后，其内容才会作为上下文传递给 DeepSeek，避免并发输出导致上下文缺失或页面卡顿。

**Q4：关闭窗口后程序还在后台吗？**  
A：当前版本点击关闭即退出应用。后续版本可接入系统托盘（`Tray`）与全局快捷键（`globalShortcut`）实现最小化后台驻留与 `Alt + W` 随时唤出。

---

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源。
| **后台隐藏引擎** | 主进程创建不可见的 `BrowserWindow` 静默加载豆包与 DeepSeek，关闭 `backgroundThrottling` 防止后台节流，不干扰桌面操作。 |
| **健壮的 DOM 挂载等待** | 引入 `MutationObserver` 机制（`waitForElement`），自动等待网页 React 节点渲染完成后再注入文本，彻底解决初始化过快导致的“未找到输入框”问题。 |
| **无边框现代 UI** | 自定义标题栏（最小化 / 最大化 / 关闭），支持窗口拖拽与状态切换；脱离传统网页束缚。 |
| **悬浮圆角输入框** | 胶囊悬浮式输入面板，默认大高度文本域，集成文件快传入口与发送按钮，支持 `Enter` 快捷发送、`Shift + Enter` 换行。 |
| **差异化思考动画** | 豆包采用黑灰色三点波浪点阵；DeepSeek 采用灰色渐变扫光文字（正在深度思考），回答后展示“已思考 (用时 XX 秒)”。 |
| **头像与视觉体系** | 接入豆包、DeepSeek 官方头像 URL 与灰色调默认用户头像，采用清晰的气泡对比色区分角色。 |
| **免重复登录** | 隐藏窗口自动持久化浏览器 Session/Cookie，首次登录后后续启动自动保持登录态。 |

---

## 架构与原理

```text
+-------------------------------------------------------+
|                 Electron Main Process                 |
|                      (main.js)                        |
|  - 管理主窗口 (UI) 与 2 个隐藏网页窗口                  |
|  - 负责 IPC 消息路由与窗口状态控制                       |
+---------------------------+---------------------------+
                            |
        +-------------------+-------------------+
        |                                       |
        v                                       v
+---------------+                       +---------------+
|  Doubao 隐藏窗 |                       | DeepSeek 隐藏窗|
|(preload_doubao)|                      |(preload_deepseek)
| - 等待输入框   |                       | - 等待输入框   |
| - 注入并发送   |                       | - 注入并发送   |
| - 轮询抓取回复 |                       | - 轮询抓取回复 |
+-------+-------+                       +-------+-------+
        |                                       |
        +-------------------+-------------------+
                            | IPC (chat-reply)
                            v
+-------------------------------------------------------+
|                 Renderer Process (UI)                 |
|                     (index.html)                      |
|  - 渲染用户消息、思考动画、思考耗时与最终气泡            |
|  - 豆包完成后自动调用 window.api.startDeepseek()       |
+-------------------------------------------------------+
```

### 自动化流程
1. **用户发送**：前端触发 `startDoubao(text)`，主进程转发指令至豆包隐藏窗口。
2. **豆包响应**：`preload_doubao.js` 等待输入框挂载，粘贴文本并点击发送；通过记录发送前节点数量 `initialCount`，仅轮询新增的 DOM 节点，连续 3 次文本无变化判定生成完毕。
3. **接力 DeepSeek**：主窗口收到豆包 `done: true` 后，渲染豆包气泡，启动 DeepSeek 思考动画并调用 `startDeepseek(currentText)`。
4. **DeepSeek 响应**：`preload_deepseek.js` 兼容 React 受控组件值写入（调用原型链 `value` setter），触发发送并等待流式文本稳定，最终回传给主窗口渲染。

---

## 快速开始

### 前置条件

- 安装 [Node.js](https://nodejs.org/)（推荐 LTS 20.x 或 18.x，自带 `npm`）。
- 推荐使用 VS Code 进行开发与终端命令执行。
- 无需 C/C++/Rust 编译环境，无需 Visual Studio 组件。

### 1. 安装依赖（配置国内镜像加速）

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

### 2. 首次运行与登录授权

由于隐藏窗口需要登录豆包与 DeepSeek 账号，首次启动需短暂显示窗口：

1. 打开 `main.js`，将 `doubaoWindow` 与 `deepseekWindow` 的 `show: false` 临时改为 `show: true`。
2. 启动程序：

```bash
npm start
```

3. 在弹出的豆包与 DeepSeek 窗口中完成扫码或手机号登录。
4. 登录成功后关闭程序，将两处改回 `show: false`，再次执行 `npm start`。Electron 会自动持久化 Cookie，后续无需再次登录。

---

## 项目结构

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

## 配置与扩展

### 1. 轮次与追问扩展
当前默认采用单轮串行接力（用户 → 豆包 → DeepSeek）。若需多轮自动互聊，可在 `index.html` 的 `onMessage` 回调中，当 `platform === 'deepseek'` 且 `done` 时，再次把上下文或指令发送回豆包。

### 2. DOM 选择器适配
若官方网页更新导致抓取失效，可调整以下选择器：
- 豆包回复节点：`preload_doubao.js` 中的 `[data-testid="message_text_content"]`
- DeepSeek 回复节点：`preload_deepseek.js` 中的 `div[class*="ds-markdown"]`

### 3. 打包为桌面快捷方式（后续规划）
在 `package.json` 中配置 `electron-builder` 后，执行：

```bash
npm run build
```

即可生成 Windows `.exe` 安装包或便携版，在桌面创建独立快捷方式。

---

## 常见问题

**Q1：首次 `npm start` 下载 Electron 极慢或卡在 1%？**  
A：Electron 默认从 GitHub 拉取二进制包。请确保项目根目录已配置上述 `.npmrc` 镜像文件，并清理残留缓存后重试：
```powershell
Remove-Item -Recurse -Force "$env:LOCALAPPDATA\electron\Cache" -ErrorAction SilentlyContinue
npm start
```

**Q2：发送消息后提示“未找到输入框”或回复异常？**  
A：请确认：
1. 隐藏窗口是否已完成登录（首次需 `show: true` 登录）。
2. 目标网页是否出现验证码/人机校验。
3. 可在 `main.js` 中临时加入 `doubaoWindow.webContents.openDevTools({ mode: 'detach' })` 检查控制台报错。

**Q3：为什么豆包先回答，DeepSeek 后回答？**  
A：这是为了保证双 AI 对话的逻辑连贯性。豆包输出稳定后，其内容才会作为上下文传递给 DeepSeek，避免并发输出导致上下文缺失或页面卡顿。

**Q4：关闭窗口后程序还在后台吗？**  
A：当前版本点击关闭即退出应用。后续版本可接入系统托盘（`Tray`）与全局快捷键（`globalShortcut`）实现最小化后台驻留与 `Alt + W` 随时唤出。

---

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源。
