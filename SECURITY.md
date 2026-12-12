# Security

Browser Label is small on purpose, so you can check everything it does yourself. This page explains what it can access, what it actually does, and its limits.

## What it can access

- **Nothing at install.** The manifest has no `host_permissions` and no static content script, so Chrome shows no site-access warning when you install it and the extension cannot read or change any page.
- **Only the sites you pick, when you pick them.** The manifest lists `http://*/*` and `https://*/*` as `optional_host_permissions`. The extension asks Chrome for access only when you press **Show the label on this site** in the popup (that one site, for example `https://www.example.com/*`) or turn on the **All sites** switch (both wildcards, which is when Chrome shows its "Read and change all your data on all websites" warning). Chrome controls the permission prompt, and you can refuse it. You can remove a site in the popup, switch All sites off, or change access in `chrome://extensions`. Chrome keeps these choices across restarts and the extension re-registers the content script from them on install, update and startup.
- **The content script, on those sites only.** `content.js` runs in the top frame (not inside embedded frames), starting as the page loads, and only on the sites you allowed. The extension registers it with `chrome.scripting.registerContentScripts`.
- **The `scripting` permission.** Used only to register and update that one content script. The extension never calls `executeScript` and does not inject anything else.
- **The `activeTab` permission.** Lets the popup read the address of the tab you are looking at, so it can offer to add that tab's site. It shows no install warning.
- **The `storage` API.** Used only to keep your label, badge text and badge colour in `chrome.storage.local` on this computer. It is not synced to your Google account. The list of sites is not stored by the extension; it is the access Chrome itself holds.
- **Nothing else.** No `tabs`, `cookies`, `history`, `webRequest`, `downloads` or other permissions.

## What the code does on a page

- Writes the label to `data-browser-label` on the page's root element and to `<meta name="browser-label">`, and writes the extension version to `data-browser-label-ext`.
- Watches only those attributes and puts them back if the page changes them.
- Writes the label as plain text with `setAttribute` and the meta tag's `content` property. It never builds HTML, so a label cannot inject markup or script into a page.
- Reads nothing else from the page: no text, forms, cookies or URLs. The popup reads only the address of the active tab, to name the site it offers to add; the address is not stored or sent anywhere.
- Runs in Chrome's isolated world for extensions, so the page's own scripts cannot reach the extension's code or storage.

## What it never does

- No network requests, analytics or tracking.
- No remote code. Every line that runs is in this repository. The popup uses Chrome's default Manifest V3 content security policy, which blocks remote and inline scripts.
- No access to other extensions, your passwords or your browsing history.

## Limits to know about

- **Websites you added can read the label.** That is how agents read it, so any site you add (or every site, if All sites is on), and any third-party script on it, can read it too. Sites you have not added get nothing. Use a plain nickname such as "Work laptop, Choir Board", never an email address or anything sensitive.
- **Websites you added can tell the extension is installed.** The version marker shows that you run Browser Label, which adds a small detail a site could use to recognise your browser.
- **A label is a hint, not proof.** A page can write its own fake `data-browser-label`, for example in a browser that doesn't have the extension. Don't use the label as a security check or as permission to do something. It helps an honest agent avoid mistakes; it does not stop a dishonest page.
- **Stored in plain text.** The label sits in Chrome's local extension storage on your computer, like any other extension setting.

## Upgrading from 1.0.0

Version 1.0.0 ran on every `http` and `https` page and Chrome warned about it at install. Version 1.1.0 removes that. After updating, the label is not shown on any page until you add sites or turn on All sites, and the old all-sites access is gone. Your label, badge and colour are kept.

## Reporting a security problem

For anything sensitive, open the **Security** tab of this repository and use **Report a vulnerability** if it is there. If it isn't, open an issue that asks for a private way to get in touch, without the details. For anything else, an ordinary issue is fine. Please don't include real labels, email addresses or other personal data in a report.
