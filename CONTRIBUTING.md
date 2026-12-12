# Contributing to Browser Label

Thanks for helping. This is a small project, so the process is simple.

## Reporting a problem or suggesting a feature

Open an issue and pick the bug report or feature request template. For bugs, please include your Chrome version, your operating system, and the steps to reproduce.

## Making a change

1. Fork the repository and create a branch from `main`.
2. Make your change. Keep it focused; one idea per pull request.
3. Check it:
   - `node --check` on each `.js` file you touched.
   - Make sure `manifest.json` is still valid JSON.
   - Run the logic tests: `npm install jsdom` (in a scratch folder or with `--no-save`), then `node test/test.js`. All lines should say PASS.
   - Load the folder in Chrome with `chrome://extensions`, Developer mode, Load unpacked. Use a spare Chrome profile for this, not your everyday one. Check that the install shows no site access, that the label is absent on a normal web page until you add that site in the popup (then present after a reload), that **All sites** turns it on everywhere and off again, and that **Remove** takes a site away.
4. Open a pull request that says what changed and why.

## Ground rules

- Keep permissions minimal. New permissions need a clear reason in the pull request. The manifest must keep having no `host_permissions` and no static `content_scripts`: site access is optional and asked for only from the popup, on a click.
- Anything that registers or changes the content script goes through `syncContentScript` in `background.js`, so what is registered always matches what Chrome has granted. `chrome.permissions.request` must be called straight from a click in the popup, because Chrome requires a user gesture.
- No network calls, analytics or tracking.
- Version numbers: when you change the version, update `manifest.json` (the tests read it from there) and the `Version` line at the end of `README.md`.
- Do not put personal data (real labels, email addresses, local file paths) in code, tests, docs or examples. Use neutral examples such as "Work laptop, Choir Board".
- Plain, friendly wording in docs. No emojis.

By contributing you agree that your contribution is released under the MIT license in `LICENSE`.
