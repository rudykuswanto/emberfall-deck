# 🔥 Emberfall Deck

A complete, original **roguelike deckbuilder** that plays offline in a desktop
browser. Climb a burning tower room by room, draft your deck card by card, and
douse the Last Flame at the top.

## Play

Open `game/index.html` in desktop Chrome — no build step, no network, no
install. Or serve the folder with any static server:

```sh
python3 -m http.server --directory game 8080   # then open http://localhost:8080
```

**Controls:** mouse (click a card, then click a target) or keyboard
(`1`–`9` play a card, `E` end turn, `D` view deck, `Esc` cancel/close).

## The game

- **13 floors** of branching rooms on a tower map: battles, elites, rest
  sites, shops, mystery events, and a boss — *Ashkar, Keeper of the Last
  Flame* — at the very top.
- **Turn-based card combat**: a hand of cards, an Energy pool, draw / discard /
  exhaust piles, Block, and status effects (Burn, Weak, Vulnerable, Strength).
  Every enemy telegraphs its **Intent**, so each turn is a real decision.
- **Deckbuilding**: draft 1 of 3 cards after every victory (25 cards across
  attacks, skills and powers, each upgradeable), remove cards at shops,
  sharpen them at rest sites.
- **Relics & potions** that bend the rules, gold, gambles at strange shrines,
  and a run that ends in triumph or ashes — then shuffle up and climb again.
- Original art drawn as inline SVG, sound synthesized with WebAudio, zero
  external assets.

Deterministic screenshot scenes are built in, e.g.
`game/index.html?shot=play&seed=1` (also `start`, `map`, `reward`, `end`).

## Layout

- `game/` — the playable static game (`index.html` + `src/data.js`,
  `src/art.js`, `src/game.js`)
- `screenshots/` — real browser renders of the game (cover first)
- `main.ts` — make.fun hand-in: copies `game/` + screenshots to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`
  (locally: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`)
- `screenshots.b64.json` — the same screenshots as base64 text, because this
  repo was pushed through a UTF-8-only GitHub connector; `main.ts` decodes
  them byte-for-byte when `screenshots/` itself is empty

## License

MIT — see `LICENSE`.
