import { load, save, saveToInbox, saveable } from './store.js';

const saveTabs = async (tabs, badgeTab) => {
  await save({ ...saveToInbox(await load(), tabs), by: 'bg' });
  // Visible confirmation on the toolbar icon; browser pages like brave:// can't be saved.
  const ok = tabs.some(saveable);
  chrome.action.setBadgeBackgroundColor({ color: ok ? '#6c5ce7' : '#e5484d' });
  chrome.action.setBadgeText({ text: ok ? '✓' : '✕', tabId: badgeTab.id });
  setTimeout(() => chrome.action.setBadgeText({ text: '', tabId: badgeTab.id }), 1500);
};

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: 'tab', title: 'Save this tab to TabShelf', contexts: ['page'] });
    chrome.contextMenus.create({ id: 'all', title: 'Save all tabs in window to TabShelf', contexts: ['page'] });
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  saveTabs(info.menuItemId === 'all' ? await chrome.tabs.query({ windowId: tab.windowId }) : [tab], tab);
});

chrome.action.onClicked.addListener((tab) => saveTabs([tab], tab));
