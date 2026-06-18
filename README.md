# Incremental Game Editor

A fully client-side, retro-styled visual editor for building idle/incremental games, inspired by Orteil's **Idle Game Maker** (IGM) language. Design your game in a spreadsheet-style interface, draw your own pixel-art icons, and export a single self-contained HTML file that anyone can play in a browser.

Everything runs in the browser. There is no server, no build step required to use the exported games, and no external runtime dependencies for the games themselves.

---

## Features

- **Spreadsheet editor** — Five sections (Resources, Clickables, Buildings, Upgrades, Achievements). Each row is one game element; each column maps directly to an IGM command. Rows can be reordered by drag-and-drop and duplicated.
- **Visual "chip" editors** — Cost / gives / takes / requirements fields use a tappable chip UI with `[amount] [resource]` pairs and dropdowns of the resources you've defined, instead of error-prone free text. Multiplier fields (efficiency / income) and identifier references get their own structured editors too.
- **16×16 pixel icon editor** — Draw, erase, flood-fill, and eyedropper tools; a 30-color palette plus custom hex picker; undo/redo (Ctrl+Z / Ctrl+Y); adjustable zoom; live preview at multiple game sizes; clone and clear. Icons are reusable across any element.
- **Built-in demo project** — "Cookie Kingdom," a complete sample game with hand-drawn icons (cookie, milk, grandma, farm, factory, ovens, milk carton, cookie monster) that demonstrates buildings, upgrades, unlock conditions, multipliers, and achievements.
- **Multiple projects** — Switch between projects via tabs; each is auto-saved to `localStorage`.
- **Background support** — Upload images (stored as base64 in the project) or set a solid color / URL.
- **Import / Export**
  - JSON (full project, for backup or sharing)
  - `.txt` IGM source (the original Orteil-style text format)
  - Self-contained playable **HTML** (the whole game in one file)
- **Play in-app** — A "Play" button opens the game live in a sandboxed iframe so you can test instantly without leaving the editor.
- **IGM source view** — Syntax-highlighted preview of the generated IGM text, with copy-to-clipboard.

---

## Files

| File | Description |
|------|-------------|
| `igm-editor.jsx` | The complete editor — a single React component (default export). This is the whole application. |
| `index.html` | A standalone harness that loads React + Babel from a CDN and mounts the editor, so you can run it locally by opening the file (see below). |
| `package.json` | Metadata and optional dev dependencies if you want to integrate it into a bundler-based project. |
| `README.md` | This file. |

---

## Running it

### Option A — Drop into an existing React app
Copy `igm-editor.jsx` into your project and render the default export:

```jsx
import IGMEditor from "./igm-editor.jsx";

export default function App() {
  return <IGMEditor />;
}
```

It uses only React (hooks) and inline styles — no UI library, no CSS file, no other runtime dependencies.

### Option B — Open locally with no build step
The included `index.html` pulls React and Babel from a CDN and transpiles the component in the browser. Because it uses `fetch` to load the `.jsx`, serve the folder over a local web server rather than opening the file directly:

```bash
# from inside this folder
python3 -m http.server 8000
# then visit http://localhost:8000/
```

(Opening `index.html` via `file://` will usually fail because browsers block `fetch` of local files.)

---

## How the export works

When you click **Export HTML** (or **Play**), the editor:

1. Serializes your project to IGM text via `exportToIGM(project)`.
2. Embeds that text, plus your icon pixel data (as JSON), into an HTML template via `buildGameHTML(project)`.
3. The template contains a small, self-contained game engine (`GAME_ENGINE_JS`) that:
   - Parses the IGM source at runtime.
   - Renders five columns (Resources, Actions, Buildings, Upgrades, Achievements).
   - Runs a 50 ms tick loop for production, applies upgrade multipliers, handles purchases/sells, checks unlock conditions and achievements.
   - Renders each icon as an inline **SVG** image (one `<rect>` per pixel) — chosen over `<canvas>` because `canvas.toDataURL()` is unreliable inside sandboxed iframes.
   - Saves progress through a storage shim that falls back to in-memory storage when `localStorage` is unavailable (e.g. a sandboxed iframe).

The exported file is completely standalone: no network calls, no dependencies. Host it anywhere or send it to anyone.

---

## IGM language coverage

The editor reads and writes a practical subset of the IGM handbook syntax, including:

- Metadata: name, author, version, created date
- Settings: price increase %, selling refund %, background, text color
- Resources: `named`, description, `starts at`, `show N digits`, `displayed as`, visibility, icon
- Clickables: `gives` / `takes` on click, `says`, `unlocks`, `requires`, icon
- Buildings: `costs`, `gives` / `takes` per second, `unlocks at`, `unlocks`, `price increases by %`, icon
- Upgrades: `costs`, `multiplies efficiency of X by N%`, `multiplies income of X by N%`, `unlocks at`, `unlocks`, icon
- Achievements: `unlocks at`, `unlocks with`, icon

Icons are carried in the IGM text as structured comments (`// [icon:name]`) so the text export stays compatible with the original format while still round-tripping your custom art.

---

## Notes & limitations

- The runtime engine implements the core idle-game loop. More advanced IGM "power" commands (complex conditional logic, custom functions, themes/layout boxes) are not yet interpreted — the layout uses a sensible default five-column arrangement.
- Several demo elements start hidden and unlock through play (Cookie Farm at 10 cookies, Factory at 50, Better Ovens after 10 Grandmas, Milk Delivery via the Factory). Toggle "Visible" in the spreadsheet to preview them immediately.
- Project data lives in your browser's `localStorage` under the key `igm_v4`. Use JSON export for real backups.

---

## Easiest way to run (no server, no setup)

Open **`incremental-game-editor.html`** directly in your browser (double-click it, or drag it into a browser tab). This is a single self-contained file with the entire editor inlined — it pulls React and Babel from a CDN and needs no local server and no other files. Requires an internet connection for the CDN libraries.

The other files (`index.html` + `igm-editor.jsx`) are the split version, useful if you want to edit the source directly; that one must be served over http (`python3 -m http.server`).


---

## A note on saving

Exported and previewed **games do not save progress** — each session starts fresh, and a **Restart** button lets you reset within a session. This keeps the games working reliably everywhere, including sandboxed previews and pages opened directly from disk (`file://`), where browser storage is often blocked.

The **editor itself still autosaves your projects** to the browser's localStorage (and you can export a project to JSON for a permanent backup) — that is unaffected.


---

## If the editor shows "Could not load React/Babel from CDN"

The single-file `incremental-game-editor.html` downloads React and Babel from a public CDN the first time it runs, so it needs an internet connection. It tries three CDNs (unpkg, jsdelivr, cdnjs) before giving up.

If you see the CDN error, it almost always means you are viewing the file inside an **app preview that blocks external scripts** (for example, a chat app's built-in file viewer). The fix is simple: **download the file and open it in a normal browser tab** (Chrome, Firefox, Safari, Edge) while online. It will work there.

If you need a version that runs with no internet at all, use the split package (`index.html` + `igm-editor.jsx`) served locally, and swap the CDN URLs in `index.html` for local copies of React and Babel.
