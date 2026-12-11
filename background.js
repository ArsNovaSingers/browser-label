importScripts('shared.js');

async function refreshBadge() {
  const s = await chrome.storage.local.get(['label', 'badge', 'color']);
  const label = (s.label || '').trim();
  await chrome.action.setBadgeText({ text: blBadgeFor(s) });
  await chrome.action.setBadgeBackgroundColor({ color: label ? (s.color || BL_DEFAULT_COLOR) : '#9ca3af' });
  if (chrome.action.setBadgeTextColor) await chrome.action.setBadgeTextColor({ color: '#ffffff' });
  await chrome.action.setTitle({ title: label ? `Browser Label: ${label}` : 'Browser Label: not set (click to name this browser)' });
}

chrome.runtime.onInstalled.addListener(refreshBadge);
chrome.runtime.onStartup.addListener(refreshBadge);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && (changes.label || changes.badge || changes.color)) refreshBadge();
});
