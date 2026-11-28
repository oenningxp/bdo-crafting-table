# BDO Crafting Table

**Live site:** https://bdo-crafting-table.8rc845p6gg.workers.dev/

A Black Desert Online crafting reference in the style of the in-game Crafting Notes — with search that actually works.

- 7 tabs: Nodes, Fishing, Alchemy, Cooking, Processing, Craft House, Gathering
- Click any ingredient to open its recipe or how to obtain it, all the way down to base materials
- Fuzzy search (typos, old item names), search by ingredient, favourites, recently viewed
- Calculator: total base materials, cost, net sale (Value Pack) and profit
- Add or edit recipes in the app; export/import your data as JSON
- Import `items.json` from [bdo-data-extractor](https://github.com/idevelopthings/bdo-data-extractor) to get game IDs, real grades and icons

## Project layout

| Path | What it is |
| --- | --- |
| `public/index.html` | The built site (served by the Worker) |
| `public/icons/` | Optional item icons named `<itemId>.webp` or `<itemId>.png` |
| `src/template.html` | Page layout, styles and app code |
| `src/alchemy-data.js` | Alchemy + Simple Alchemy recipes and item info |
| `src/cooking.txt` | Cooking recipes |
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
3. `python3 tools/prep_game.py <that folder>` — writes `public/game.json`, `public/icons/` and `public/map/`.
4. `python3 build.py`, commit and push (Cloudflare deploys automatically).

## Desktop app (Windows)

`desktop/` is a small Go program that opens the site in a native WebView2 window
(icon embedded via `rsrc_windows_amd64.syso`). Build:
`cd desktop && GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -ldflags="-s -w -H windowsgui" -o "BDO Crafting Table.exe" .`
