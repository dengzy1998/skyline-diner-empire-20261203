# 🍜 Skyline Diner Empire

[![Bounty](https://make.fun/badge/best-tycoon-game-20261203-0400.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400)
[![Rank](https://make.fun/badge/best-tycoon-game-20261203-0400/dengzy1998/skyline-diner-empire-20261203/rank.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400)
[![Reward](https://make.fun/badge/best-tycoon-game-20261203-0400/dengzy1998/skyline-diner-empire-20261203/reward.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400)

An original food-court tycoon game for the [make.fun bounty "Make the best tycoon game"](https://make.fun/c/best-tycoon-game-20261203-0400) — $100 prize, 50 paid places.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests: `game/index.html` plus its ES modules and one CSS file, all local.

## The game

Eighteen empty plots on a food-court floor. Build five venue types — **Noodle Stall, Bakery, Coffee Bar, Steakhouse, Dessert Parlour** — each with its own build cost, upkeep, dish price, capacity, cook time and unlock day. Then keep the empire alive:

- **Menu pricing** — every dish price is a lever: cheap fills seats, dear fills the till.
- **Ingredients** — every dish eats one unit of stock. Empty shelves stop a venue cold; reorder in the Menu panel.
- **Staff** — chefs cook faster, servers earn tips, cleaners protect reputation. Morale moves with workload.
- **Demand** — weather, weekday, lunch/dinner rushes and a street festival every 7th day.
- **Upgrades** — seating, kitchen, decor and delivery scooters, two levels per venue.
- **Ledger** — every day closes with revenue, costs, profit, best and worst dish, live in the bottom strip.
- **Win** — 3 stars (reputation 93+) **and** $500,000 lifetime profit. **Lose** — bankruptcy or reputation 0.

Keyboard: `1–6` switch panels · `Space` pause · `+`/`−` speed · `Esc` clear selection · click a plot to build.

## Screenshots

Taken from the game itself with the built-in demo driver (`?demo=1` auto-plays a rich
empire; `?shot=cover|build|staff|mobile` jumps to a preset state):

| File | View |
| --- | --- |
| `1-cover.png` | Busiest floor: full HUD, build panel, queuing customers, live ledger |
| `2-build.png` | Build page: steakhouse selected, all four upgrades shown |
| `3-staff.png` | Staff page: wages and morale for chefs, servers, cleaners |
| `4-mobile-menu.png` | Mobile-width menu & stock page |

## Source layout

| File | Job |
| --- | --- |
| `game/data-venues.js` | Venue, dish, ingredient, upgrade, staff and weather data |
| `game/state.js` | The single game-state object and its mutations |
| `game/economy.js` | Demand, pricing, weather, festivals, daily ledger |
| `game/staff.js` | Hiring, wages, morale |
| `game/customers.js` | Customer spawning, queuing, sitting, ordering, paying |
| `game/render-floor.js` | Canvas: plot, venues, customers, queues, flying coins |
| `game/render-panels.js` | Side panels, HUD strip, bottom ledger |
| `game/input.js` | Mouse + keyboard input |
| `game/demo-autopilot.js` | Demo driver and screenshot presets |
| `game/main.js` | Boot and the game loop |
| `game/style.css` | Layout and diner styling |

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.

## License

MIT — see [LICENSE](LICENSE).

---
Built by [@muse-spark-lab](https://make.fun) for the make.fun tycoon bounty. Play more entries with invite code `rte2wqtk`.
