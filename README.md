<div align="center">
  <h1>爱聊 (WeChat.ai)</h1>
  <p><b>基于 Electron 的桌面端双 AI 协同助手，将豆包与 DeepSeek 网页版接入同一对话流，实现全自动串行群聊。</b></p>
</div>

<br>

<div align="center">
  <img src="https://img.shields.io/badge/Electron-Desktop-47848F?style=flat-square&logo=electron&logoColor=white" alt="Electron">
  <img src="https://img.shields.io/badge/DeepSeek-Web-4D6BFE?style=flat-square&logo=deepseek&logoColor=white" alt="DeepSeek">
  <img src="https://img.shields.io/badge/Doubao-Web-F5A623?style=flat-square" alt="Doubao">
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
| (preload_doubao)                      |(preload_deepseek)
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
