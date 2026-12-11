# Browser Label

A tiny Chrome extension that gives each Chrome profile a name, like **"Work laptop, Choir Board"**, that an AI agent (or any script) can read before it does anything in that browser. It solves the "Browser 1 / Browser 2 / Browser 3" guessing game when one computer runs several Chrome profiles, or several computers are connected at once.

- **One field:** type a label in the popup. Optionally add a short badge (up to 4 characters) and a badge colour.
- **Readable by agents:** every web page (`http` and `https`) the profile opens carries the label on its root element (`data-browser-label`) and as `<meta name="browser-label">`.
- **Readable by you:** the toolbar icon shows a badge (for example `CB`) and its tooltip shows the full label.
- **No network use:** the extension makes no network calls and has no analytics. The label is kept in `chrome.storage.local`, which Chrome does not sync, so a second computer signed in to the same Google account does not inherit the label.

## Install (once per Chrome profile)

1. Download or clone this repository and put the `browser-label` folder somewhere permanent on your computer. Chrome loads the extension from that folder, so do not move or delete it afterwards.
2. In the Chrome profile you want to name, open `chrome://extensions`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the `browser-label` folder (the one that contains `manifest.json`).
5. Click the puzzle-piece icon in the toolbar, pin **Browser Label**, click it, type a label such as `Work laptop, Choir Board`, and press **Save**.
6. Repeat in each profile, with its own label.

Tabs that were already open pick up the label after a reload. Changing the label later updates open pages immediately.

Suggested label format: `<computer>, <profile>`. If you leave the badge blank, it defaults to the initials of the part after the last comma (`Work laptop, Choir Board` becomes `CB`; a single word such as `Choir` becomes `CHOI`).

## How an agent reads the label

The extension adds these to every top-level `http(s)` page (not to frames inside the page):

- `document.documentElement.getAttribute('data-browser-label')` holds the label text. It is absent when no label has been set.
- `<meta name="browser-label" content="...">` in the page head holds the same text.
- `document.documentElement.getAttribute('data-browser-label-ext')` holds the extension version whenever the extension is running on the page, even if no label is set. This tells "installed but no label" apart from "not installed".

If a page script removes or changes these attributes, the extension puts them back.

Recipe for an agent that can run JavaScript in a page (for example Claude in Chrome's JavaScript tool), for each connected browser:

1. Select the browser.
2. Use a tab showing an ordinary `http(s)` page. Chrome does not run extensions on `chrome://` pages, the New Tab page or the Chrome Web Store, so open any normal site first if needed.
3. Run:

   ```js
   ({ label: document.documentElement.getAttribute('data-browser-label'),
      installed: document.documentElement.hasAttribute('data-browser-label-ext') })
   ```

4. Read the result:
   - `label` has a value: that is the name of this browser.
   - `label` is `null` and `installed` is `true`: the extension is running but no label was typed. Ask the user to set one.
   - `installed` is `false`: the extension is not in this profile, or the page loaded before it was installed (reload once). Ask the user rather than guessing.

The label is not visible page text, so tools that only read visible text will not see it. Use a tool that can run JavaScript or read the DOM attributes.

## Privacy

Because the label is written into every `http(s)` page you open in that profile, **any website you visit can read it**, and so can any script running on that page, including third-party scripts such as ads or analytics. The extension itself never sends the label anywhere, but a page could read it and send it on. Use a plain nickname (computer plus profile name) and do not put an email address, real name or anything sensitive in the label.

Chrome's install screen will say the extension can "read and change your data on all websites". That is because it runs on every `http(s)` page to add the label. The code only adds the attributes and meta tag described above; read `content.js` to check. The only API permission requested is `storage`.

## Files

| File | What it does |
| --- | --- |
| `manifest.json` | Manifest V3. Permission: `storage`. Content script on `http(s)` pages. |
| `content.js` | Stamps the label on each page; restores it if a page removes it; updates live. |
| `background.js` | Sets the toolbar badge, colour and tooltip. |
| `popup.html`, `popup.js` | The label, badge and colour form. |
| `shared.js` | Badge-initials helper used by the popup and background. |
| `icons/` | Toolbar and store icons. |
| `test/test.js` | Logic tests against a simulated page (needs Node and `npm install jsdom`). Not loaded by Chrome. |

## Contributing

Issues and pull requests are welcome. See `CONTRIBUTING.md`.

## License

MIT. See `LICENSE`. Version 1.0.0.
