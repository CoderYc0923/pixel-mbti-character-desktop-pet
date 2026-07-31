# Pixel MBTI Desktop Pet

A lightweight, offline desktop companion for **Windows** and **macOS**. Switch between INTJ and ESFP personalities, roam the screen, react to grab/release, and speak from day-type/time pools and active-window title scenes — all with a single non-overlapping speech bubble.

## Tech stack

| Layer | Stack | Role |
|-------|-------|------|
| Shell | [Tauri 2](https://v2.tauri.app/) (Rust) | Transparent always-on-top window, tray, drag, active-window title, local config |
| App logic | TypeScript | Personality, behavior FSM, speech queue, holidays/time slots, title rules |
| Rendering | [PixiJS 8](https://pixijs.com/) | Pixel sprite animation, speech bubble |

## Prerequisites

- **Node.js** 18+ and npm
- **Rust toolchain** ([rustup](https://rustup.rs/)) — required for `npm run tauri dev` and desktop builds (`cargo`, `rustc` on PATH)
- Platform deps per [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/)

## Development

```bash
npm install
npm test          # Vitest — unit/integration tests
npm run build     # tsc + Vite production bundle
npm run tauri dev # Launch desktop app (requires Rust)
```

Browser-only Vite dev (`npm run dev`) does not include Tauri IPC; use `npm run tauri dev` for full MVP behavior.

## Character assets

Runtime sprites are served from **`public/characters/{intj,esfp}/`** (e.g. `idle_00.png`, `portrait.png`). Source/reference art lives under **`assets/characters/`**. See [character UI asset spec](docs/character-ui-asset-spec.md) (baseline **v6**).

## macOS: window title / scene speech

Reading the foreground window title on macOS may require **Accessibility** (and in some setups, Screen Recording) permission. If permission is denied or the title cannot be read, **window scene speech is disabled for the session**; roam, grab/release, and time-based chatter continue to work.

## Documentation

- [Design spec](docs/superpowers/specs/2026-07-31-pixel-mbti-desktop-pet-design.md) — goals, behavior, acceptance criteria
- [Implementation plan](docs/superpowers/plans/2026-07-31-pixel-mbti-desktop-pet.md) — task breakdown
- [Character UI asset spec](docs/character-ui-asset-spec.md) — frames, canvas, actions

## Known gaps (MVP)

- **Animation frames**: Only `idle_00` and `portrait` exist per personality; `walk`, `grab`, `release`, and `talk` fall back via `resolveFrameUrl` until full frame sets are added.
- **Rust / CI**: The Tauri crate is not compile-verified in environments without `cargo`/`rustc` on PATH (automated TS tests and Vite build still pass).

## License

See [LICENSE](LICENSE).
