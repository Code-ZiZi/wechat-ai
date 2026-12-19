const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    startDoubao: (text) => ipcRenderer.send('start-doubao', text),
    startDeepseek: (text) => ipcRenderer.send('start-deepseek', text),
    onMessage: (callback) => ipcRenderer.on('new-message', (event, data) => callback(data)),
    onWinMaxState: (callback) => ipcRenderer.on('win-max-state', (event, isMax) => callback(isMax)),
    winMin: () => ipcRenderer.send('win-min'),
    winMax: () => ipcRenderer.send('win-max'),
    winClose: () => ipcRenderer.send('win-close')
});
