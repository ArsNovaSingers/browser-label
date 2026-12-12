importScripts('shared.js');

async function refreshBadge() {
  const s = await chrome.storage.local.get(['label', 'badge', 'color']);
  const label = (s.label || '').trim();
  await chrome.action.setBadgeText({ text: blBadgeFor(s) });
  await chrome.action.setBadgeBackgroundColor({ color: label ? (s.color || BL_DEFAULT_COLOR) : '#9ca3af' });
  if (chrome.action.setBadgeTextColor) await chrome.action.setBadgeTextColor({ color: '#ffffff' });
  await chrome.action.setTitle({ title: label ? `Browser Label: ${label}` : 'Browser Label: not set (click to name this browser)' });
}

// Make the registered content script match exactly the sites the user has
// granted. Chrome keeps dynamically registered scripts across restarts, but
// this also runs on install, update and startup so the two can never drift.
// Calls are queued so two permission changes in a row cannot interleave.
let syncQueue = Promise.resolve();
function syncContentScript() {
  syncQueue = syncQueue.then(doSync).catch(e => console.warn('Browser Label sync failed', e));
  return syncQueue;
}

async function doSync() {
  const granted = await chrome.permissions.getAll();
  const matches = blMatchesFor(granted.origins);
  const existing = await chrome.scripting.getRegisteredContentScripts({ ids: [BL_SCRIPT_ID] });
  if (!matches.length) {
    if (existing.length) await chrome.scripting.unregisterContentScripts({ ids: [BL_SCRIPT_ID] });
    return;
  }
  const script = {
    id: BL_SCRIPT_ID,
    matches,
    js: ['content.js'],
    runAt: 'document_start',
    allFrames: false,
    persistAcrossSessions: true
  };
  if (existing.length) await chrome.scripting.updateContentScripts([script]);
  else await chrome.scripting.registerContentScripts([script]);
}

async function onStartOrInstall() {
  await refreshBadge();
  await syncContentScript();
}

chrome.runtime.onInstalled.addListener(onStartOrInstall);
chrome.runtime.onStartup.addListener(onStartOrInstall);
chrome.permissions.onAdded.addListener(syncContentScript);
chrome.permissions.onRemoved.addListener(syncContentScript);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && (changes.label || changes.badge || changes.color)) refreshBadge();
});
