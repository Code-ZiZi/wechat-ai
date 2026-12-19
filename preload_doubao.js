const { ipcRenderer } = require('electron');

function waitForElement(selector, timeout = 15000) {
    return new Promise((resolve) => {
        let el = document.querySelector(selector);
        if (el) return resolve(el);
        const observer = new MutationObserver(() => {
            el = document.querySelector(selector);
            if (el) { observer.disconnect(); resolve(el); }
        });
        observer.observe(document.body, { childList: true, subtree: true });
        setTimeout(() => { observer.disconnect(); resolve(null); }, timeout);
    });
}

ipcRenderer.on('do-chat', async (event, text) => {
    const editor = await waitForElement('div[contenteditable="true"]');
    if (!editor) return ipcRenderer.send('chat-reply', { platform: 'doubao', text: '等待豆包输入框超时，请检查网络或登录状态', done: true });

    const sel = '[data-testid="message_text_content"]';
    const initialCount = document.querySelectorAll(sel).length;

    editor.focus();
    const dt = new DataTransfer(); dt.setData('text/plain', text);
    editor.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    
    const btn = await waitForElement('[aria-label="发送"]', 5000) || await waitForElement('button[class*="send"]', 2000);
    if (btn) {
        btn.click();
        pollResult(initialCount, sel, text);
    } else {
        ipcRenderer.send('chat-reply', { platform: 'doubao', text: '未找到发送按钮', done: true });
    }
});

function pollResult(initialCount, sel, sentText) {
    let lastText = "";
    let stableCount = 0;
    const timer = setInterval(() => {
        const els = document.querySelectorAll(sel);
        if (els.length > initialCount) {
            const latestEl = els[els.length - 1];
            let currentText = latestEl.innerText.trim();
            if (!currentText || currentText === sentText) return;

            if (currentText !== lastText) {
                lastText = currentText; stableCount = 0;
            } else {
                stableCount++;
                if (stableCount >= 3) {
                    ipcRenderer.send('chat-reply', { platform: 'doubao', text: currentText, done: true });
                    clearInterval(timer);
                }
            }
        }
    }, 500);
    setTimeout(() => clearInterval(timer), 120000);
}
