# <img src="public/icons/logo.svg" width="32" alt=""> TabShelf

A tab manager for your new tab page in Brave, Chrome and other Chromium browsers. Everything is stored in your browser: there is no account, no server and no tracking.

![TabShelf with three columns of saved tabs, notes and to-dos](docs/screenshot.png)

## Features

- **Save tabs** into columns: drag them in, save the whole window, or save and close it
- **Reopen a whole column** with one click
- **Open tabs sidebar** that slides out when you hover over the left edge
- **Spaces** to keep boards such as Work and Personal apart
- **Notes and to-dos** next to your saved tabs
- **Search** within the current space
- **Quick save** from the toolbar icon or the right-click menu
- **Light and dark mode**
- **Export and import** your data as a JSON file

## Install

1. [Download the ZIP](https://github.com/shipwithankit/tabshelf/archive/refs/heads/main.zip) and unzip it somewhere you will keep it.
2. Open `brave://extensions` (or `chrome://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `dist` folder.
4. Open a new tab. If the browser asks about the changed new tab page, choose to keep it.

## Your data

Saved tabs, notes and to-dos stay in this browser on this computer. They do not sync between devices, and **removing the extension deletes them**, so use **⋮ → Export backup** from time to time.

| Permission | Why it is needed |
|---|---|
| `tabs` | List, open and close your tabs |
| `storage`, `unlimitedStorage` | Keep your boards in the browser |
| `contextMenus` | Add the right-click save options |
| `favicon` | Show site icons |

## Development

Built with React and Vite. Needs Node.js 20.19+ or 22.12+.

```bash
npm install
npm test
npm run build
```

The build goes to `dist`. Click reload on TabShelf in the extensions page to see your changes.
