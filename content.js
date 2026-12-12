// Stamps this profile's label onto the pages of the sites the user has chosen
// (registered by background.js; there is no static content script) so an agent can read it:
//   document.documentElement.dataset.browserLabel   -> "Work laptop, Choir Board"
//   <meta name="browser-label" content="Work laptop, Choir Board">
//   data-browser-label-ext="<extension version>" is always present, so "installed but no
//   label set" can be told apart from "extension not installed".
// No network calls; nothing leaves the browser.
(() => {
  const VERSION = chrome.runtime.getManifest().version;
  let current = '';

  function putMeta() {
    const head = document.head;
    if (!head) return false;
    let m = head.querySelector('meta[name="browser-label"]');
    if (!current) { if (m) m.remove(); return true; }
    if (!m) { m = document.createElement('meta'); m.name = 'browser-label'; head.appendChild(m); }
    if (m.content !== current) m.content = current;
    return true;
  }

  function apply() {
    const root = document.documentElement;
    if (!root) return;
    if (root.getAttribute('data-browser-label-ext') !== VERSION) root.setAttribute('data-browser-label-ext', VERSION);
    if (current) {
      if (root.getAttribute('data-browser-label') !== current) root.setAttribute('data-browser-label', current);
    } else if (root.hasAttribute('data-browser-label')) {
      root.removeAttribute('data-browser-label');
    }
    if (!putMeta()) document.addEventListener('DOMContentLoaded', putMeta, { once: true });
  }

  // Put the attributes back if a page framework rewrites the <html> element's attributes.
  function watch() {
    const root = document.documentElement;
    if (!root) return;
    new MutationObserver(() => apply()).observe(root, {
      attributes: true, attributeFilter: ['data-browser-label', 'data-browser-label-ext']
    });
  }

  chrome.storage.local.get('label').then(r => {
    current = (r.label || '').trim();
    apply();
    watch();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.label) {
      current = (changes.label.newValue || '').trim();
      apply();
    }
  });
})();
