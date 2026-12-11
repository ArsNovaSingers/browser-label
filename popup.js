const $ = id => document.getElementById(id);

async function load() {
  const s = await chrome.storage.local.get(['label', 'badge', 'color']);
  $('label').value = s.label || '';
  $('badge').value = s.badge || '';
  $('color').value = s.color || BL_DEFAULT_COLOR;
  showStatus(s);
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

$('save').addEventListener('click', save);
['label', 'badge'].forEach(id => $(id).addEventListener('keydown', e => { if (e.key === 'Enter') save(); }));
load();
