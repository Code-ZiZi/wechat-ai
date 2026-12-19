const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

let mainWindow = null;
let doubaoWindow = null;
let deepseekWindow = null;

function createWindows() {
    mainWindow = new BrowserWindow({
        width: 800, height: 650, title: "爱聊 | WeChat.ai",
        frame: false,
        webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true }
    });
    mainWindow.loadFile('index.html');

    mainWindow.on('maximize', () => { if (mainWindow) mainWindow.webContents.send('win-max-state', true); });
    mainWindow.on('unmaximize', () => { if (mainWindow) mainWindow.webContents.send('win-max-state', false); });

    doubaoWindow = new BrowserWindow({
        show: false, width: 1024, height: 768,
        webPreferences: { preload: path.join(__dirname, 'preload_doubao.js'), contextIsolation: true, backgroundThrottling: false }
    });
    doubaoWindow.loadURL('https://www.doubao.com/chat/');

    deepseekWindow = new BrowserWindow({
        show: false, width: 1024, height: 768,
        webPreferences: { preload: path.join(__dirname, 'preload_deepseek.js'), contextIsolation: true, backgroundThrottling: false }
    });
    deepseekWindow.loadURL('https://chat.deepseek.com/');

    ipcMain.on('win-min', () => { if (mainWindow) mainWindow.minimize(); });
    ipcMain.on('win-max', () => { 
        if (!mainWindow) return;
        if (mainWindow.isMaximized()) mainWindow.unmaximize();
        else mainWindow.maximize();
    });
    ipcMain.on('win-close', () => { if (mainWindow) mainWindow.close(); });

    ipcMain.on('start-doubao', (event, text) => {
        if (doubaoWindow) doubaoWindow.webContents.send('do-chat', text);
    });

    ipcMain.on('start-deepseek', (event, text) => {
        if (deepseekWindow) deepseekWindow.webContents.send('do-chat', text);
    });

    ipcMain.on('chat-reply', (event, data) => {
        if (mainWindow) mainWindow.webContents.send('new-message', data);
    });
}

app.whenReady().then(createWindows);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
