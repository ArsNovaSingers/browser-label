// Shared helpers for the popup and the background worker.
// Settings live in chrome.storage.local ON PURPOSE: storage.sync would copy
// one machine's label to every computer signed in to the same Google account.
const BL_DEFAULT_COLOR = '#4f46e5';

// Badge text: what the user typed, else initials of the part after the last
// comma ("Work laptop, Choir Board" -> "CB"), max 4 characters.
function blBadgeFor(settings) {
  const s = settings || {};
  if (s.badge && s.badge.trim()) return s.badge.trim().slice(0, 4);
  const label = (s.label || '').trim();
  if (!label) return '?';
  const part = label.split(',').map(p => p.trim()).filter(Boolean).pop() || label;
  const words = part.split(/\s+/).filter(Boolean);
  const initials = words.length > 1 ? words.map(w => w[0]).join('') : part.slice(0, 4);
  return initials.toUpperCase().slice(0, 4);
}

// ---- Site picker helpers (v1.1.0) -------------------------------------
// The extension has no site access when installed. The sites the user picks
// are held as Chrome optional host permissions; chrome.permissions.getAll()
// is the single source of truth, so nothing about them is stored separately.
const BL_ALL_SITES = ['http://*/*', 'https://*/*'];
const BL_SCRIPT_ID = 'browser-label';

// "https://www.example.com/some/page?x=1" -> "https://www.example.com/*".
// Exact host only (no subdomains); Chrome ignores the port in a host
// permission, so every port of that host is covered. Null for anything that
// is not an http(s) page (chrome://, file://, the Web Store, a new tab).
function blOriginFor(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u.protocol + '//' + u.hostname + '/*';
  } catch (e) { return null; }
}

// True when the granted origins cover every http(s) site.
function blIsAllSites(origins) {
  const o = origins || [];
  if (o.includes('<all_urls>') || o.includes('*://*/*')) return true;
  return BL_ALL_SITES.every(p => o.includes(p));
}

// The http(s) origins the content script should run on. Empty means the
// label is shown nowhere.
function blMatchesFor(origins) {
  const o = origins || [];
  if (blIsAllSites(o)) return BL_ALL_SITES.slice();
  return o.filter(x => /^https?:\/\//.test(x)).sort();
}

// The per-site rows shown in the popup (empty while "All sites" is on).
function blSiteList(origins) {
  return blIsAllSites(origins) ? [] : blMatchesFor(origins);
}

// "https://example.com/*" -> "example.com" (plain host for display).
function blHostOf(origin) {
  return String(origin).replace(/^https?:\/\//, '').replace(/\/\*$/, '');
}
