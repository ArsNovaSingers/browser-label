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
