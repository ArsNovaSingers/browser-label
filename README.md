# Browser Label

**AI agents that drive Chrome can't tell which profile they're in. Browser Label fixes that.**

![Typing a label, the badge appearing, and an agent reading it](docs/demo.gif)

When you run several Chrome profiles on one computer (work, personal, a client, a nonprofit), or connect more than one computer to an agent, every browser looks the same to the agent: "Browser 1", "Browser 2", "Browser 3". It has to guess which account it's signed in to, and a wrong guess means an email sent from the wrong address or a change made in the wrong account.

Browser Label is a tiny Chrome extension that gives each profile a name, like **"Work laptop, Choir Board"**. Every page that profile opens on a site you have chosen carries the name in a place any agent or script can read before it does anything. You see it too, as a badge on the toolbar icon.

**No site access until you pick sites.** Browser Label installs with no access to any website, so Chrome shows no "all websites" warning at install. You choose the sites in the popup, and Chrome asks you to allow each one. If you want it everywhere, there is an **All sites** switch; Chrome shows its warning only when you turn that on.

**It's just the label.** Some all-in-one agent browser tools, such as Browser Hands and AgentsRoom, already let you name profiles, but only inside their own tool. Browser Label doesn't control the browser at all. It works alongside Claude in Chrome or whatever browser tool you already use, on as many computers as you like.

What people use it for:

- **Keeping accounts apart.** Work, personal, a client and a nonprofit each in their own profile, and the agent knows which is which.
- **Several computers at once.** A desktop and a laptop both connected to one agent, each labelled with the machine name.
- **A check before acting.** The agent confirms it's in the right account before it sends an email, posts or changes a setting.

What you get:

- **One field to fill in.** Type a label in the popup. Optionally add a short badge (up to 4 characters) and a badge colour.
- **You pick the sites.** Open a site, click the icon, and press **Show the label on this site**. Chrome asks you to allow it. The popup lists your sites with a **Remove** button for each, and an **All sites** switch for everywhere.
- **Readable by agents.** On the sites you picked, every `http` and `https` page carries the label on its root element (`data-browser-label`) and as `<meta name="browser-label">`.
- **Readable by you.** The toolbar icon shows a badge (for example `CB`) and its tooltip shows the full label.
- **No network use.** No network calls, no analytics. The label lives in `chrome.storage.local`, which Chrome does not sync, so a second computer signed in to the same Google account does not inherit the label.
- **Small enough to read in a few minutes.** A few hundred lines of plain JavaScript. It writes the label into pages and reads nothing from them. See `SECURITY.md`.

## Why

I run my own business, do marketing for a nonprofit, and keep each one in its own Chrome profile so their accounts stay apart. Once I started letting AI agents work in those browsers, the first question every agent had was "which one is this?", and the only honest answer was to guess or ask me. Now each profile simply says who it is.

## Install (once per Chrome profile)

Browser Label is not in the Chrome Web Store. You load it straight from this repository.

1. Download this repository (green **Code** button, then **Download ZIP**, and unzip it) or clone it. Put the folder somewhere permanent. Chrome loads the extension from that folder, so do not move or delete it afterwards. If you downloaded the ZIP, the folder may be called `browser-label-main`; that's fine.
2. In the Chrome profile you want to name, open `chrome://extensions`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the folder that contains `manifest.json`.
5. Click the puzzle-piece icon in the toolbar, pin **Browser Label**, click it, type a label such as `Work laptop, Choir Board`, and press **Save**.
6. Choose where the label shows. Open a site you use, click the Browser Label icon, and press **Show the label on this site**. Chrome asks whether to allow it; choose **Allow**. Repeat for each site. Or turn on **All sites** (see below).
7. Repeat in each profile, with its own label and its own sites.

A tab that was already open shows the label after a reload. Changing the label later updates open pages immediately.

Until you add a site, the label is not shown on any page. That is deliberate, so the extension has no access to your websites until you say so.

### Picking sites

- **Show the label on this site** asks Chrome for access to the host of the tab you are on (for example `www.example.com`). It covers that exact host, with the same scheme as the tab (`https` or `http`), on every port. It does not cover other subdomains or the other scheme (add `example.com` and `www.example.com` separately if you use both). It does not cover other sites.
- **Remove** next to a site takes that access away again. The label stops showing there.
- **All sites** asks Chrome for access to every `http` and `https` site. This is the one step where Chrome shows its "Read and change all your data on all websites" warning. Turning the switch off removes that access, and it also clears the individual sites you had added, so add them again if you still want them.
- You can also review or change the extension's access in `chrome://extensions` under **Details**, **Site access**.
- Your choices are kept by Chrome, so they survive restarting the browser.

### Upgrading from 1.0.0

**Upgrade note:** version 1.1.0 no longer runs on every site by default. After you update from 1.0.0, **the label stops showing on pages until you add sites or turn on All sites.** Your label text, badge and colour are kept; open the popup and pick the sites. Until you do, the toolbar badge still shows but pages carry no label, and an agent will see the extension as not installed (`data-browser-label-ext` is absent).

Suggested label format: `<computer>, <profile>`. If you leave the badge blank, it defaults to the initials of the part after the last comma (`Work laptop, Choir Board` becomes `CB`; a single word such as `Choir` becomes `CHOI`).

## How an agent reads the label

On the sites you have added (or every site, if All sites is on), the extension adds these to each top-level `http(s)` page (not to frames inside the page):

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
   - `installed` is `false`: the extension is not in this profile, the page's site has not been added, or the page loaded before the site was added (reload once). Ask the user rather than guessing.

The label is not visible page text, so tools that only read visible text will not see it. Use a tool that can run JavaScript or read the DOM attributes.

Tip: put one line in your agent's instructions, such as "Before acting in a browser, read its Browser Label and confirm it is the profile you meant."

## Privacy

Because the label is written into every `http(s)` page you open on the sites you picked (every site, if All sites is on), **those websites can read it**, and so can any script running on those pages, including third-party scripts such as ads or analytics. The extension itself never sends the label anywhere, but a page could read it and send it on. Use a plain nickname (computer plus profile name) and do not put an email address, real name or anything sensitive in the label.

**What access it has.** The extension declares no host permissions, so at install Chrome lists no site access. It declares the `storage`, `scripting` and `activeTab` permissions, none of which comes with a warning, and it lists `http://*/*` and `https://*/*` as optional host permissions, which it asks for only when you press **Show the label on this site** (that one site) or turn on **All sites** (every site). On the sites you picked, the content script `content.js` runs and does something small: it writes two attributes and one meta tag, and reads nothing else from the page. It makes no network requests and loads no remote code. `content.js` is about 50 lines if you want to check.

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
| `manifest.json` | Manifest V3. Permissions: `storage`, `scripting`, `activeTab`. No `host_permissions`; optional host permissions `http://*/*` and `https://*/*`. No static content script. |
| `content.js` | Stamps the label on each page; restores it if a page removes it; updates live. Registered by `background.js` only for the sites you picked. |
| `background.js` | Sets the toolbar badge, colour and tooltip. Keeps the content script registered for exactly the sites you have allowed, on install, update, browser start and whenever access is added or removed. |
| `popup.html`, `popup.js` | The label, badge and colour form, and the site picker (add this site, remove a site, All sites). |
| `shared.js` | Badge-initials and site-matching helpers used by the popup and background. |
| `icons/` | Toolbar and store icons. |
| `test/test.js` | Logic tests against a simulated page, the site registration and the popup (needs Node and `npm install jsdom`). Not loaded by Chrome. |

## License

MIT, so you can use, change and share it freely. See `LICENSE`. Version 1.1.0.
