const $ = id => document.getElementById(id);

async function load() {
  const s = await chrome.storage.local.get(['label', 'badge', 'color']);
  $('label').value = s.label || '';
  $('badge').value = s.badge || '';
  $('color').value = s.color || BL_DEFAULT_COLOR;
  showStatus(s);
  await renderSites();
}

function showStatus(s) {
  $('status').textContent = (s.label || '').trim()
    ? `Badge shows "${blBadgeFor(s)}".`
    : 'No label yet.';
}

async function save() {
  const s = {
    label: $('label').value.trim(),
    badge: $('badge').value.trim().slice(0, 4),
    color: $('color').value || BL_DEFAULT_COLOR
  };
  await chrome.storage.local.set(s);
  $('status').textContent = s.label ? `Saved. Badge shows "${blBadgeFor(s)}". Open pages update right away.` : 'Label cleared.';
}

// ---- Site picker ------------------------------------------------------
// Each button below calls chrome.permissions.request/remove directly from its
// click handler (Chrome requires a user gesture). background.js hears the
// permission change and re-registers the content script.

async function currentTabOrigin() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0] ? blOriginFor(tabs[0].url) : null;
}

async function renderSites() {
  const granted = await chrome.permissions.getAll();
  const origins = granted.origins || [];
  const all = blIsAllSites(origins);
  const sites = blSiteList(origins);
  const here = await currentTabOrigin();

  $('allSites').checked = all;

  const add = $('addSite');
  if (all) {
    add.disabled = true;
    add.textContent = 'All sites is on';
  } else if (!here) {
    add.disabled = true;
    add.textContent = 'Open a web page to add its site';
  } else if (origins.includes(here)) {
    add.disabled = true;
    add.textContent = `${blHostOf(here)} is already added`;
  } else {
    add.disabled = false;
    add.textContent = `Show the label on ${blHostOf(here)}`;
  }

  const list = $('siteList');
  list.textContent = '';
  if (all) {
    $('siteNote').textContent = 'The label shows on every http and https site.';
  } else if (!sites.length) {
    $('siteNote').textContent = 'No sites yet, so the label is not shown on any page.';
  } else {
    $('siteNote').textContent = 'The label shows on these sites. Reload a tab after adding its site.';
  }
  sites.forEach(origin => {
    const li = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = blHostOf(origin) + (origin.startsWith('http://') ? ' (http)' : '');
    const rm = document.createElement('button');
    rm.className = 'link';
    rm.textContent = 'Remove';
    rm.addEventListener('click', async () => {
      await chrome.permissions.remove({ origins: [origin] });
      await renderSites();
    });
    li.append(name, rm);
    list.appendChild(li);
  });
}

async function addSite() {
  const here = await currentTabOrigin();
  if (!here) return;
  const granted = await chrome.permissions.request({ origins: [here] });
  $('siteNote').textContent = granted ? 'Added. Reload the tab to show the label.' : 'Not added (Chrome did not grant it).';
  await renderSites();
  if (granted) $('siteNote').textContent = 'Added. Reload the tab to show the label.';
}

async function toggleAllSites() {
  if ($('allSites').checked) {
    const granted = await chrome.permissions.request({ origins: BL_ALL_SITES });
    await renderSites();
    $('siteNote').textContent = granted ? 'All sites is on. Reload open tabs to show the label.' : 'Not turned on (Chrome did not grant it).';
  } else {
    await chrome.permissions.remove({ origins: BL_ALL_SITES });
    await renderSites();
  }
}

$('save').addEventListener('click', save);
['label', 'badge'].forEach(id => $(id).addEventListener('keydown', e => { if (e.key === 'Enter') save(); }));
$('addSite').addEventListener('click', addSite);
$('allSites').addEventListener('change', toggleAllSites);
load();
