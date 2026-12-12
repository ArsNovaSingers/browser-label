# Security

Browser Label is small on purpose, so you can check everything it does yourself. This page explains what it can access, what it actually does, and its limits.

## What it can access

- **Every `http` and `https` page.** The extension has one content script, `content.js`, that runs on every web page in the top frame (not inside embedded frames), starting as the page loads. That is why Chrome warns that it can "Read and change all your data on all websites". It needs to run everywhere because the label has to be on whatever page an agent opens.
- **The `storage` API.** Used only to keep your label, badge text and badge colour in `chrome.storage.local` on this computer. It is not synced to your Google account.
- **Nothing else.** No `tabs`, `cookies`, `history`, `webRequest`, `scripting`, `downloads` or other permissions, and no host permissions beyond the content script.

## What the code does on a page

- Writes the label to `data-browser-label` on the page's root element and to `<meta name="browser-label">`, and writes the extension version to `data-browser-label-ext`.
- Watches only those attributes and puts them back if the page changes them.
- Writes the label as plain text with `setAttribute` and the meta tag's `content` property. It never builds HTML, so a label cannot inject markup or script into a page.
- Reads nothing else from the page: no text, forms, cookies or URLs.
- Runs in Chrome's isolated world for extensions, so the page's own scripts cannot reach the extension's code or storage.

## What it never does

- No network requests, analytics or tracking.
- No remote code. Every line that runs is in this repository. The popup uses Chrome's default Manifest V3 content security policy, which blocks remote and inline scripts.
- No access to other extensions, your passwords or your browsing history.

## Limits to know about

- **Websites can read the label.** That is how agents read it, so any site you visit (and any third-party script on it) can read it too. Use a plain nickname such as "Work laptop, Choir Board", never an email address or anything sensitive.
- **Websites can tell the extension is installed.** The version marker shows that you run Browser Label, which adds a small detail a site could use to recognise your browser.
- **A label is a hint, not proof.** A page can write its own fake `data-browser-label`, for example in a browser that doesn't have the extension. Don't use the label as a security check or as permission to do something. It helps an honest agent avoid mistakes; it does not stop a dishonest page.
- **Stored in plain text.** The label sits in Chrome's local extension storage on your computer, like any other extension setting.

## Reporting a security problem

For anything sensitive, open the **Security** tab of this repository and use **Report a vulnerability** if it is there. If it isn't, open an issue that asks for a private way to get in touch, without the details. For anything else, an ordinary issue is fine. Please don't include real labels, email addresses or other personal data in a report.
