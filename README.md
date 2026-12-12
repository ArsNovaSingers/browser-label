# Browser Label

**AI agents that drive Chrome can't tell which profile they're in. Browser Label fixes that.**

When you run several Chrome profiles on one computer (work, personal, a client, a nonprofit), or connect more than one computer to an agent, every browser looks the same to the agent: "Browser 1", "Browser 2", "Browser 3". It has to guess which account it's signed in to, and a wrong guess means an email sent from the wrong address or a change made in the wrong account.

Browser Label is a tiny Chrome extension that gives each profile a name, like **"Work laptop, Choir Board"**. Every web page that profile opens carries the name in a place any agent or script can read before it does anything. You see it too, as a badge on the toolbar icon.

**It's just the label.** Some all-in-one agent browser tools, such as Browser Hands and AgentsRoom, already let you name profiles, but only inside their own tool. Browser Label doesn't control the browser at all. It works alongside Claude in Chrome or whatever browser tool you already use, on as many computers as you like.

What people use it for:

- **Keeping accounts apart.** Work, personal, a client and a nonprofit each in their own profile, and the agent knows which is which.
- **Several computers at once.** A desktop and a laptop both connected to one agent, each labelled with the machine name.
- **A check before acting.** The agent confirms it's in the right account before it sends an email, posts or changes a setting.

What you get:

- **One field to fill in.** Type a label in the popup. Optionally add a short badge (up to 4 characters) and a badge colour.
- **Readable by agents.** Every `http` and `https` page carries the label on its root element (`data-browser-label`) and as `<meta name="browser-label">`.
- **Readable by you.** The toolbar icon shows a badge (for example `CB`) and its tooltip shows the full label.
- **No network use.** No network calls, no analytics. The label lives in `chrome.storage.local`, which Chrome does not sync, so a second computer signed in to the same Google account does not inherit the label.
- **Small enough to read in five minutes.** About 120 lines of plain JavaScript. It writes the label into pages and reads nothing from them. See `SECURITY.md`.

## Why

I run my own business, do marketing for a nonprofit, and keep each one in its own Chrome profile so their accounts stay apart. Once I started letting AI agents work in those browsers, the first question every agent had was "which one is this?", and the only honest answer was to guess or ask me. Now each profile simply says who it is.

## Install (once per Chrome profile)

Browser Label is not in the Chrome Web Store. You load it straight from this repository.

1. Download this repository (green **Code** button, then **Download ZIP**, and unzip it) or clone it. Put the folder somewhere permanent. Chrome loads the extension from that folder, so do not move or delete it afterwards. If you downloaded the ZIP, the folder may be called `browser-label-main`; that's fine.
2. In the Chrome profile you want to name, open `chrome://extensions`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the folder that contains `manifest.json`.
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

Tip: put one line in your agent's instructions, such as "Before acting in a browser, read its Browser Label and confirm it is the profile you meant."

## Privacy

Because the label is written into every `http(s)` page you open in that profile, **any website you visit can read it**, and so can any script running on that page, including third-party scripts such as ads or analytics. The extension itself never sends the label anywhere, but a page could read it and send it on. Use a plain nickname (computer plus profile name) and do not put an email address, real name or anything sensitive in the label.

**Yes, it runs on every site.** Chrome's install screen says the extension can "Read and change all your data on all websites". That is because the label has to be on every page an agent might open, so the script runs on every `http(s)` page. What it actually does there is small: it writes two attributes and one meta tag, and reads nothing else from the page. It makes no network requests, loads no remote code and its only Chrome permission is `storage`, which holds the label itself. `content.js` is about 50 lines if you want to check.

A page can also fake a label, for example on a computer where the extension isn't installed. Treat the label as a helpful hint for your own agents, not as proof of identity or a security check.

The full details, and how to report a problem, are in `SECURITY.md`.

## Fork it, star it, send a pull request

This is meant to be copied. If it saves you a guess, please **star** the repo so others can find it.

- **Fork it** and make it yours: rename it, change the badge, add a profile colour to the page border, port it to Firefox or Edge.
- **Pull requests are welcome.** Keep them small and focused. See `CONTRIBUTING.md` for how to test a change.
- **Found a bug or have an idea?** Open an issue.

Ideas I'd love help with: a Firefox build, an optional coloured page border so humans can tell profiles apart at a glance, and a Chrome Web Store listing.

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

## License

MIT, so you can use, change and share it freely. See `LICENSE`. Version 1.0.0.
