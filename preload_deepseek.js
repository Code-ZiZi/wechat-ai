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
    const ta = await waitForElement('textarea#chat-input') || await waitForElement('textarea');
    if (!ta) return ipcRenderer.send('chat-reply', { platform: 'deepseek', text: '等待DeepSeek输入框超时，请检查网络或登录状态', done: true });

    const sel = 'div[class*="ds-markdown"]';
    const initialCount = document.querySelectorAll(sel).length;

    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    setter.call(ta, text);
    ta.dispatchEvent(new Event('input', { bubbles: true }));

    setTimeout(async () => {
        const btn = await waitForElement('[aria-label="发送"]', 3000) || document.querySelector('div[class*="send"]');
        if (btn) btn.click();
        else ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true, cancelable: true }));
        
        pollResult(initialCount, sel, text);
    }, 600);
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
                    ipcRenderer.send('chat-reply', { platform: 'deepseek', text: currentText, done: true });
                    clearInterval(timer);
                }
            }
        }
    }, 500);
    setTimeout(() => clearInterval(timer), 120000);
}
