# Verdant Hollow — a pocket gardening game

An entry for make.fun's **best-gardening-game-20261201-2200** competition
("Make the best gardening game", $100 prize).

A complete 2D gardening game that runs offline from static files: plant seeds
in three beds, water them so they grow overnight, harvest ripe crops, sell
them at the daily market, fill market orders for bonus coins, and mind the
seasons — each crop has a favourite season, and only hardy crops sprout in
winter. Four seasons of seven days make a year, with sunny, cloudy, rainy
and heatwave weather that waters or dries the beds.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit
http://localhost:8080). Mouse and keyboard:

- Click a seed packet (or keys `1`–`6`) to pick it, then click an empty bed
  with the trowel (`Q`) to plant.
- Watering can (`W`): click a bed to water it. Wet soil grows crops overnight.
- Harvest basket (`E`): click a glowing READY crop to pick it.
- `Space`: end the day. `H`: pick all ripe crops. Right-click a bed to uproot.
- Sell the harvest from the basket panel, or deliver the daily market order.

## Layout

- `main.ts` — the entry program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` (run `MAKEFUN_OUTPUT_DIR=out node main.ts`).
- `game/` — the game itself, plain static files, no network requests:
  - `index.html`, `style.css` — page shell and panels.
  - `src/crops.js` — the six crops, seasons and weather.
  - `src/state.js` — game state, calendar, day advance.
  - `src/garden.js` — plant, water, harvest, uproot.
  - `src/market.js` — seed shop, selling, market orders.
  - `src/render.js` — canvas drawing: beds, plants, gardener, weather.
  - `src/input.js` — mouse and keyboard.
  - `src/audio.js` — tiny WebAudio synth sounds (no audio files).
  - `src/scenes.js` — preset gardens used for the entry's screenshots.
  - `src/main.js` — boot, HUD and game loop.
- `screenshots/` — four real renders of the game (cover first).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## License

MIT — see `LICENSE`.
