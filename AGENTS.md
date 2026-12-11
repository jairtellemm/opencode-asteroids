# AGENTS.md

## Project snapshot
- Small static Asteroids clone (no bundler, no package manager, no dependencies).
- Runtime files: `index.html` (canvas shell, 800x600, loads script) and `game.js` (all game logic).
- `README.md` describes the game; when it conflicts with code, trust `game.js`.

## Run / verify
- Run locally by opening `index.html` in a browser, or serve the folder (README example: `npx serve .` then `http://localhost:3000`).
- No build, lint, test, or typecheck commands are configured in this repo.
- Manual smoke check after changes: load game, rotate/thrust (`Arrow` keys), shoot (`Space`), asteroid split/score updates, player death/respawn, game over + restart with `Space`.

## Code structure (`game.js`)
- Single-file, top-to-bottom organization: input/utils -> entities (`Bullet`, `Asteroid`, `Ship`, `Particle`) -> game state/functions (`initGame`, `nextLevel`, `update`, `draw`, `loop`).
- Game loop: `requestAnimationFrame` drives `loop(ts)`; `dt` is seconds and clamped to `0.05`.
- State machine is string-based: `state` is `'playing' | 'dead' | 'gameover'`; update/draw behavior branches on it.

## Conventions / gotchas (repo-specific)
- World is toroidal: moving objects use `wrap(value, max)` against canvas size (`W`/`H`). Preserve wrap behavior for new moving entities.
- Input is split into held state (`keys`) and one-shot consumption (`justPressed` via `pressed(code)`). Use `pressed()` for discrete actions (shoot/restart), not `keys`.
- Entity lifecycle uses `dead` flags plus filter passes; when adding collisions/spawns, follow existing pattern (mark dead, collect spawns, then filter/concat).
- Asteroid sizing/scoring/speed are coupled via `RADII`, `SPEEDS`, `POINTS` indexed by `size` (1=small, 2=medium, 3=large).
- Ship respawn grants temporary invincibility (`invincible` timer) and blink rendering; collisions are skipped while invincible.
- UI text is Spanish (HUD/overlay/README). Keep new user-facing text consistent unless asked to change language.
- `README.md` y `game.js` incluyen los power-ups (velocidad, triple disparo y escudo), las skins de nave (`SHIP_SKINS`) y el asteroide especial "estrella fugaz" (`ShootingStar`): rápido, temporal y con power-up garantizado al destruirlo. Mantén README y código sincronizados.
