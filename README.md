# BDO Crafting Table

**Live site:** https://bdocraft.com/ (old address: https://bdo-crafting-table.8rc845p6gg.workers.dev/)

A Black Desert Online crafting reference in the style of the in-game Crafting Notes — with search that actually works.

- 12 tabs: Nodes, Fishing, Alchemy, Cooking, Processing, Craft House, Gathering, Vendors, Barter, Grind, Boss Timer, My Recipes
- Click any ingredient to open its recipe or how to obtain it, all the way down to base materials
- Fuzzy search (typos, old item names), search by ingredient, favourites, recently viewed
- Calculator: total base materials, cost, net sale (Value Pack) and profit
- Central Market EU prices, buy-or-craft decided automatically by the cheapest path
- Worker nodes and fishing spots on the world map, with a "how to find" ranking
- Accounts (username, password, optional 2FA, e-mail codes), nickname, main class, life-skill levels
- Gear profile with the full AP/DP calculation, life gear boards per life skill, mastery and EXP projection in the calculator
- World map (nodes, fishing zones, grind spots, barter, world bosses) and a boss timer
- Donations through Stripe (Donator tag, no ads)
- Suggestions (also as a guest)

## Project layout

| Path | What it is |
| --- | --- |
| `public/index.html` | The built site (served by the Worker) |
| `public/icons/` | Optional item icons named `<itemId>.webp` or `<itemId>.png` |
| `src/template.html` | Page layout, styles and app code |
| `src/alchemy-data.js` | Alchemy + Simple Alchemy recipes and item info |
| `src/cooking.txt` | Cooking recipes |
| `worker/index.js` | Cloudflare Worker: static files, accounts, suggestions, market prices, donations |
| `worker/news.js` | `/api/news` for the Coupons and Patch & Events tabs: garmoth.com coupons and patch notes, Steam event posts (cached 1 h) |
| `public/game.json` | Game data read from the client (`tools/prep_game.py`) |
| `build.py` | Builds `public/index.html` from `src/` |

## Edit and deploy

```bash
python3 build.py          # rebuild public/index.html after editing src/
npx wrangler deploy       # deploy to Cloudflare Workers (static assets)
```

Recipe data: BDOCodex (via GrumpyG's tables), official patch notes, Garmoth and BDO Foundry. Base quantities before mastery.

## Game data (icons, grades, nodes, map)

`tools/bdoct-pack` runs [bdo-data-extractor](https://github.com/idevelopthings/bdo-data-extractor) on your own game install and packs only what the site needs (recipes, crafting items, node products, item icons, low zoom levels of the world map) into zip files of at most 24 MB.

```bash
cd tools/bdoct-pack && GOOS=windows GOARCH=amd64 go build -o bdoct-pack.exe .
```

Put `bdoct-pack.exe` next to `bdo-data-extractor.exe` and run it.

## Updating the game data

1. Run `bdoct-pack.exe` (from the BDO-Extrator kit) on a PC with the game installed.
2. Unzip every `bdoct-pack-N.zip` into one folder.
3. `python3 tools/prep_game.py <that folder>` — writes `public/game.json`, `public/icons/` and `public/map/`. Then `python3 tools/dedupe_map.py`, which keeps one of each repeated map square.
4. `python3 build.py`, commit and push (Cloudflare deploys automatically).

## Desktop app (Windows and Linux)

`desktop/` is an Electron app with the whole site packed inside (served through `app://`),
a custom title bar, tray, global shortcuts and an in-game overlay. It updates itself from
GitHub releases, and pulls site-only updates (Ctrl+R) from the live site.
Release: write the "what's new" lines in `desktop/RELEASE.md`, bump `version` in `desktop/package.json`
and push to main — the "Desktop app" workflow builds the Windows installer (NSIS, with pages) and the
Linux AppImage into one release. The app shows RELEASE.md in its update card and installs silently.
Pictures behind the tab titles and the Grind regions: `tools/make_heroes.py` (`public/hero/`) and `tools/make_region_covers.py` (`public/regions/city/`), from official pictures.
Installer pictures: `python3 tools/make_installer_art.py` (writes the BMPs in `desktop/build/`).
`desktop/splash.html` is the loading window shown while the app starts.

## Data pipeline

`tools/prep_game.py <pack dir>` writes `public/game.json` from the extractor pack. Then
`python3 tools/build_data.py` runs every other step in order (grind, zones, barter, vendors, outputs,
sources, quests, gear, life, descriptions) and checks the result; `--check` only checks.
Finally `python3 build.py` builds the site. Tests: see `tests/README.md`.

## Source layout

- `src/template.html` — page markup; `src/app.css` — styles; `src/js/NN-*.js` — the app, split by area
- Treasure Codex (`#codex`): `shared/treasures.json` (treasures, pieces, pouch layout), `src/js/13g-codex.js` (the screen), `src/js/13h-tcalc.js` (drop calculator), `tools/treasure_guides.py` (the guides), `tools/make_codex.py` (pictures)
  (data, search, sidebar, life gear, calculator, item page, grind, boss timer, donations, gear, map, accounts, events).
  `build.py` joins them in file-name order into one script (they share one scope) and writes `public/index.html`.
- `shared/schema.json` — classes, life skills and gear slots used by both the site and the worker
  (`build.py` writes `worker/schema.js` from it).

## Connector for Claude
`worker/mcp.js` is a read-only MCP server at `/mcp`; it answers from `public/mcp-data`, made by `node tools/dump_mcp.mjs` (with `tests/server.mjs` running). Run it again after new game data, new grind rates or a change in the boss schedule. Test: `node tests/mcp.mjs [https://bdocraft.com/mcp]`. The page that explains it is `/claude`.

## Free AI (Ancient Adventurer)
Questions the rules in `src/js/20-ai.js` can't answer go to `/api/ai-chat`: `worker/chat.js` runs an open model on Cloudflare Workers AI with the connector's tools. Free quota: 10,000 neurons a day for the whole Cloudflare account (about 30 per answer); the `Brain` object stops at 8,500, and at 40 questions a day per address.
- Journals tab: `tools/make_journals.py` + `tools/journal_guides.py` (game files -> `public/journal/<version>/`), `src/js/12d-journals.js`
- Journal import (app 1.16+, Windows): `src/scan/reader.js` (reads the screen; built to `public/scan-<hash>.js`, so fixes ship with the site), `desktop/scan*.{js,html,ps1}` (capture, game window, checks over the game), `src/js/12e-journal-import.js` (the page)
- Lightstones and Class Skills tabs: `tools/make_library.py` (game files -> `public/lib/<version>/`), `src/js/12b-lightstones.js`, `src/js/12c-library.js`, AI answers in `src/js/20b4-ai-light.js`
- Market items without a recipe: `tools/make_market.py` (after a new extraction) -> `tools/market-items.json`, merged by `tools/prep_market.py`
- The tab row: `TABS` and `TGROUP` (tabs that share the Life Skills menu) in `src/js/06-state.js`
