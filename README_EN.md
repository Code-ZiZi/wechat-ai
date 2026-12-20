<div align="center">
  <h1>WeChat-ai</h1>
  <p>Electron-based desktop app for sequential dual-AI chat</p>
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
  <a href="./README.md">简体中文</a> &nbsp;|&nbsp; <b>English</b>
</div>

<br>

<div align="center">
  <a href="#overview">Overview</a> &nbsp;•&nbsp;
  <a href="#key-features">Key Features</a> &nbsp;•&nbsp;
  <a href="#architecture--principles">Architecture & Principles</a> &nbsp;•&nbsp;
  <a href="#getting-started">Getting Started</a> &nbsp;•&nbsp;
  <a href="#project-structure">Project Structure</a> &nbsp;•&nbsp;
  <a href="#configuration--extensions">Configuration & Extensions</a> &nbsp;•&nbsp;
  <a href="#faq">FAQ</a> &nbsp;•&nbsp;
  <a href="#license">License</a>
</div>

<br>

---

## Overview

**WeChat-ai** is an Electron desktop application for sequential dual-AI conversations. It requires no API keys, SDKs, or backend servers.

The app loads the Doubao and DeepSeek web clients in hidden `BrowserWindow` instances, automates DOM injection and streaming response detection via preload scripts, and routes messages over IPC to execute a `User → Doubao → DeepSeek` relay.

---

## Key Features

| Module | Description |
| :--- | :--- |
| **Sequential Relay** | Sends user input to Doubao first, then forwards the completed output to DeepSeek automatically. |
| **Hidden Windows** | Creates invisible `BrowserWindow` instances with `backgroundThrottling` disabled to prevent timer throttling. |
| **DOM Mount Detection** | Uses `MutationObserver` to wait for React node rendering before injecting text. |
| **Frameless UI** | Custom title bar supporting drag, minimize, maximize, and close operations. |
| **Input Panel** | Floating rounded input area with file upload, `Enter` to send, and `Shift + Enter` for newline. |
| **Status Indicators** | Three-dot wave animation for Doubao; gradient shimmer text and elapsed thinking time for DeepSeek. |
| **Session Persistence** | Persists browser Session and Cookies to avoid repeated authentication. |

---

## Architecture & Principles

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

### Execution Flow

1. The renderer calls `startDoubao(text)`; the main process forwards the command to the hidden Doubao window.
2. `preload_doubao.js` waits for the input element, submits the text, records `initialCount`, and polls only newly added nodes; generation completes after 3 consecutive unchanged checks.
3. On receiving `done: true`, the main process renders the Doubao bubble and invokes `startDeepseek(currentText)`.
4. `preload_deepseek.js` writes to the controlled component via the prototype `value` setter, submits the form, and returns the stabilized streaming text to the main window.

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) LTS 18.x / 20.x
- No C/C++/Rust toolchain required

### 1. Install Dependencies

Create `.npmrc` in the project root:

```ini
registry=https://registry.npmmirror.com
electron_mirror=https://npmmirror.com/mirrors/electron/
electron_builder_binaries_mirror=https://npmmirror.com/mirrors/electron-builder-binaries/
```

Install packages:

```bash
npm install
npm install electron --save-dev
```

### 2. Initial Login

1. In `main.js`, temporarily change `show: false` to `show: true` for `doubaoWindow` and `deepseekWindow`.
2. Start the app and complete QR code or phone login:

```bash
npm start
```

3. Close the app, revert `show` to `false`, and restart. Cookies persist automatically.

---

## Project Structure

```text
AIChatDesktop/
├── package.json           # Dependencies and scripts
├── .npmrc                 # Electron mirror config
├── main.js                # Main process: window management, IPC routing
├── preload.js             # UI preload bridge
├── preload_doubao.js      # Doubao DOM automation
├── preload_deepseek.js    # DeepSeek DOM automation
└── index.html             # Renderer UI
```

---

## Configuration & Extensions

- **Multi-round Chat**: In `index.html` (`onMessage`), call `startDoubao()` again when `platform === 'deepseek'` and `done === true`.
- **Selector Adaptation**:
  - Doubao: `[data-testid="message_text_content"]` in `preload_doubao.js`
  - DeepSeek: `div[class*="ds-markdown"]` in `preload_deepseek.js`
- **Packaging**: Configure `electron-builder` and run `npm run build`.

---

## FAQ

**Slow Electron download or stalled installation**  
Verify `.npmrc` and clear cache:

```powershell
Remove-Item -Recurse -Force "$env:LOCALAPPDATA\electron\Cache" -ErrorAction SilentlyContinue
npm start
```

**"Input box not found" error**  
Verify hidden windows are logged in, check for CAPTCHA, or open DevTools:

```js
doubaoWindow.webContents.openDevTools({ mode: 'detach' });
```

**Background persistence**  
Closing the window exits the app. Use Electron `Tray` and `globalShortcut` for background residency and hotkey activation.

---

## License

Licensed under the [MIT License](./LICENSE).
