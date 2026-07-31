# Pixel MBTI Desktop Pet Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship an offline Win/macOS pixel MBTI desktop pet (Tauri 2 + TypeScript + PixiJS) with INTJ/ESFP switch, roam, grab/release, single-channel speech by day-type/time and window title.

**Architecture:** Transparent always-on-top Tauri window hosts PixiJS sprites; Rust provides tray, window-title polling, and local config; TypeScript owns personality state, behavior FSM, and a priority speech queue so bubbles never overlap.

**Tech Stack:** Tauri 2, Rust, TypeScript, Vite, PixiJS v8, Vitest (unit tests for pure TS logic)

## Global Constraints

- Platforms: Windows + macOS only for MVP
- Offline: no server, no weather, no telemetry
- Window awareness: active window **title string only**
- Priorities: light, fast, secure (prefer Tauri over Electron)
- Characters: locked **v6** baselines at `assets/characters/{intj,esfp}/portrait.png`; first ship INTJ + ESFP only
- Speech: single channel; priority `release` > `grab` > window-scene > chatter
- Grab: pointer down ≥ 1000ms before grab reaction; release reaction only if grab engaged
- UI chrome: system tray (full) + character right-click (shortcuts)
- Spec source: `docs/superpowers/specs/2026-07-31-pixel-mbti-desktop-pet-design.md`
- Art spec: `docs/character-ui-asset-spec.md`

## File Structure (target)

```text
package.json
vite.config.ts
tsconfig.json
vitest.config.ts
index.html
src/
  main.ts                         # boot Pixi + wire modules
  styles.css                      # transparent html/body
  app/
    types.ts                      # shared unions/types
    config.ts                     # load/save settings via Tauri
    ipc.ts                        # typed invoke/listen wrappers
  pet/
    PetRenderer.ts                # Pixi sprite + animations
    BehaviorFsm.ts                # Idle/Walk/Grabbed/Release
    Roamer.ts                     # random walk within work area
    DragGrabController.ts         # pointer timing + drag
  speech/
    SpeechQueue.ts                # priority single-channel queue
    SpeechScheduler.ts            # chatter + scene enqueue
    lines/
      intj.ts
      esfp.ts
      index.ts
  calendar/
    dayType.ts                    # workday vs holiday
    timeSlot.ts                   # dawn/morning/afternoon/evening/night
    cnHolidays2026.ts             # static table
  windowScene/
    titleRules.ts                 # keyword → sceneId
    matchTitle.ts
  ui/
    SpeechBubble.ts               # DOM or Pixi text bubble
    contextMenu.ts                # character context menu
src-tauri/
  tauri.conf.json
  Cargo.toml
  src/
    lib.rs
    main.rs
    commands/
      config.rs
      active_window.rs
    tray.rs
assets/characters/…               # existing v6 portraits
tests/
  behaviorFsm.test.ts
  speechQueue.test.ts
  dayType.test.ts
  timeSlot.test.ts
  matchTitle.test.ts
```

---

### Task 1: Scaffold Tauri 2 + Vite + TypeScript + Vitest

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `vitest.config.ts`, `index.html`, `src/main.ts`, `src/styles.css`, `src-tauri/**` (via `npm create tauri-app` or equivalent)
- Modify: copy/link `assets/characters` into Vite public path `public/characters/`

**Interfaces:**
- Produces: `npm run dev` / `npm run build` / `npm test` scripts; Tauri window loads Vite page

- [ ] **Step 1: Create project scaffold**

From repo root (PowerShell):

```powershell
npm create tauri-app@latest . -- --template vanilla-ts --manager npm --yes
```

If the directory is non-empty, scaffold into a temp folder and move `src`, `src-tauri`, configs into root, preserving existing `docs/`, `assets/`, `.gitignore`.

- [ ] **Step 2: Add PixiJS + Vitest**

```powershell
npm install pixi.js
npm install -D vitest jsdom @vitest/coverage-v8
```

Set `package.json` scripts:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "tauri": "tauri",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

`vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
```

- [ ] **Step 3: Transparent page shell**

`index.html`:

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>MBTI Pet</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

`src/styles.css`:

```css
html, body, #app {
  margin: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: transparent;
  user-select: none;
}
```

`src/main.ts` (temporary smoke):

```ts
import "./styles.css";
console.log("mbti-pet boot");
```

- [ ] **Step 4: Copy character assets into Vite public**

```powershell
New-Item -ItemType Directory -Force -Path public/characters | Out-Null
Copy-Item -Recurse -Force assets/characters/* public/characters/
```

- [ ] **Step 5: Configure Tauri window for pet chrome**

In `src-tauri/tauri.conf.json` set the main window roughly:

```json
{
  "productName": "pixel-mbti-pet",
  "windows": [
    {
      "label": "pet",
      "title": "MBTI Pet",
      "width": 160,
      "height": 200,
      "transparent": true,
      "decorations": false,
      "alwaysOnTop": true,
      "resizable": false,
      "skipTaskbar": true,
      "shadow": false
    }
  ]
}
```

Exact key names must match Tauri 2 schema in the generated file — merge into existing structure rather than replacing wholesale.

- [ ] **Step 6: Verify scaffold**

```powershell
npm test
npm run build
```

Expected: Vitest exits 0 (0 tests OK); `vite build` succeeds.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json vite.config.ts tsconfig.json vitest.config.ts index.html src src-tauri public/characters
git commit -m "chore: scaffold Tauri 2 + Vite + TypeScript + Vitest"
```

---

### Task 2: Shared types + config store

**Files:**
- Create: `src/app/types.ts`, `src/app/config.ts`, `src/app/ipc.ts`
- Create: `src-tauri/src/commands/config.rs`
- Modify: `src-tauri/src/lib.rs` (register commands)
- Test: `tests/configDefaults.test.ts`

**Interfaces:**
- Produces:
  - `export type MbtiId = "intj" | "esfp"`
  - `export type SpeechFrequency = "rare" | "normal" | "dense"`
  - `export interface AppConfig { personality: MbtiId; muted: boolean; bubblesEnabled: boolean; roamEnabled: boolean; frequency: SpeechFrequency; visible: boolean }`
  - `export const DEFAULT_CONFIG: AppConfig`
  - `loadConfig(): Promise<AppConfig>` / `saveConfig(cfg: AppConfig): Promise<void>`

- [ ] **Step 1: Write failing test for defaults**

`tests/configDefaults.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { DEFAULT_CONFIG } from "../src/app/config";

describe("DEFAULT_CONFIG", () => {
  it("starts as intj with roam and bubbles on", () => {
    expect(DEFAULT_CONFIG.personality).toBe("intj");
    expect(DEFAULT_CONFIG.roamEnabled).toBe(true);
    expect(DEFAULT_CONFIG.bubblesEnabled).toBe(true);
    expect(DEFAULT_CONFIG.muted).toBe(false);
    expect(DEFAULT_CONFIG.frequency).toBe("normal");
    expect(DEFAULT_CONFIG.visible).toBe(true);
  });
});
```

- [ ] **Step 2: Run test — expect FAIL**

```powershell
npm test -- tests/configDefaults.test.ts
```

Expected: FAIL cannot find module / exports.

- [ ] **Step 3: Implement types + defaults + IPC stubs**

`src/app/types.ts`:

```ts
export type MbtiId = "intj" | "esfp";
export type SpeechFrequency = "rare" | "normal" | "dense";
export type PetState = "idle" | "walk" | "grabbed" | "release";
export type SpeechPriority = 1 | 2 | 3 | 4; // release, grab, scene, chatter
export type DayType = "workday" | "holiday";
export type TimeSlot = "dawn" | "morning" | "afternoon" | "evening" | "night";
export type SceneId =
  | "coding"
  | "browser"
  | "docs"
  | "meeting"
  | "game"
  | "unknown";

export interface SpeechRequest {
  id: string;
  priority: SpeechPriority;
  text: string;
  personality: MbtiId;
  source: "release" | "grab" | "scene" | "chatter";
  durationMs: number;
}
```

`src/app/config.ts`:

```ts
import type { AppConfig } from "./configTypes";
// keep AppConfig in this file:

export interface AppConfig {
  personality: import("./types").MbtiId;
  muted: boolean;
  bubblesEnabled: boolean;
  roamEnabled: boolean;
  frequency: import("./types").SpeechFrequency;
  visible: boolean;
}

export const DEFAULT_CONFIG: AppConfig = {
  personality: "intj",
  muted: false,
  bubblesEnabled: true,
  roamEnabled: true,
  frequency: "normal",
  visible: true,
};

export async function loadConfig(): Promise<AppConfig> {
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    return await invoke<AppConfig>("load_config");
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export async function saveConfig(cfg: AppConfig): Promise<void> {
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    await invoke("save_config", { cfg });
  } catch {
    // browser/dev without tauri: no-op
  }
}
```

Prefer single `AppConfig` definition in `config.ts` and re-export; adjust test import accordingly. Do not split into unused `configTypes.ts`.

Rust `load_config` / `save_config`: persist JSON under app config dir via `tauri::path::BaseDirectory::AppConfig` + `app_config_dir/config.json`. On missing file return defaults matching TS.

- [ ] **Step 4: Run test — expect PASS**

```powershell
npm test -- tests/configDefaults.test.ts
```

- [ ] **Step 5: Commit**

```bash
git commit -am "feat: add app config types and local load/save"
```

---

### Task 3: Behavior FSM (pure logic)

**Files:**
- Create: `src/pet/BehaviorFsm.ts`
- Test: `tests/behaviorFsm.test.ts`

**Interfaces:**
- Produces:
  - `class BehaviorFsm { state: PetState; onPointerDown(t: number): void; onPointerUp(t: number): { engagedGrab: boolean }; tickRoam(enabled: boolean, now: number): void; beginRelease(): void; onReleaseAnimDone(): void }`
  - Grab threshold constant `GRAB_MS = 1000`

- [ ] **Step 1: Write failing tests**

```ts
import { describe, it, expect } from "vitest";
import { BehaviorFsm, GRAB_MS } from "../src/pet/BehaviorFsm";

describe("BehaviorFsm", () => {
  it("stays idle if pointer up before grab threshold", () => {
    const fsm = new BehaviorFsm();
    fsm.onPointerDown(0);
    const result = fsm.onPointerUp(GRAB_MS - 1);
    expect(result.engagedGrab).toBe(false);
    expect(fsm.state).toBe("idle");
  });

  it("enters grabbed after threshold then release on up", () => {
    const fsm = new BehaviorFsm();
    fsm.onPointerDown(0);
    fsm.onPointerHold(GRAB_MS); // or check inside onPointerUp with t>=threshold while held
    expect(fsm.state).toBe("grabbed");
    const result = fsm.onPointerUp(GRAB_MS + 10);
    expect(result.engagedGrab).toBe(true);
    expect(fsm.state).toBe("release");
    fsm.onReleaseAnimDone();
    expect(fsm.state).toBe("idle");
  });

  it("can enter walk when roam enabled", () => {
    const fsm = new BehaviorFsm();
    fsm.tickRoam(true, 0);
    // force transition helper for test:
    fsm.debugForceWalk();
    expect(fsm.state).toBe("walk");
  });
});
```

Implement the API cleanly — prefer:

```ts
onPointerDown(now: number): void
pollPointer(now: number): void  // while held, promote to grabbed at 1000ms
onPointerUp(now: number): { engagedGrab: boolean }
```

Adjust tests to match the chosen API; do not leave `debugForceWalk` if you expose `startWalk()` / roam scheduler instead.

- [ ] **Step 2: Run — FAIL**

```powershell
npm test -- tests/behaviorFsm.test.ts
```

- [ ] **Step 3: Implement `BehaviorFsm.ts`**

```ts
import type { PetState } from "../app/types";

export const GRAB_MS = 1000;

export class BehaviorFsm {
  state: PetState = "idle";
  private pointerDownAt: number | null = null;
  private grabEngaged = false;

  onPointerDown(now: number): void {
    if (this.state === "release") return;
    this.pointerDownAt = now;
    this.grabEngaged = false;
  }

  pollPointer(now: number): void {
    if (this.pointerDownAt == null) return;
    if (!this.grabEngaged && now - this.pointerDownAt >= GRAB_MS) {
      this.grabEngaged = true;
      this.state = "grabbed";
    }
  }

  onPointerUp(_now: number): { engagedGrab: boolean } {
    const engaged = this.grabEngaged;
    this.pointerDownAt = null;
    if (engaged) {
      this.state = "release";
      this.grabEngaged = false;
      return { engagedGrab: true };
    }
    if (this.state === "grabbed") this.state = "idle";
    return { engagedGrab: false };
  }

  onReleaseAnimDone(): void {
    if (this.state === "release") this.state = "idle";
  }

  startWalk(): void {
    if (this.state === "idle") this.state = "walk";
  }

  stopWalk(): void {
    if (this.state === "walk") this.state = "idle";
  }
}
```

- [ ] **Step 4: Run — PASS**

```powershell
npm test -- tests/behaviorFsm.test.ts
```

- [ ] **Step 5: Commit**

```bash
git commit -am "feat: add pet behavior FSM with grab threshold"
```

---

### Task 4: SpeechQueue (pure logic)

**Files:**
- Create: `src/speech/SpeechQueue.ts`
- Test: `tests/speechQueue.test.ts`

**Interfaces:**
- Produces:
  - `class SpeechQueue { enqueue(req: SpeechRequest): void; tick(now: number): SpeechRequest | null; get current(): SpeechRequest | null }`
  - Higher priority preempts lower; after preempt, `cooldownUntil` blocks new chatter briefly (e.g. 1500ms)
  - Never shows two currents at once

- [ ] **Step 1: Write failing tests**

```ts
import { describe, it, expect } from "vitest";
import { SpeechQueue } from "../src/speech/SpeechQueue";
import type { SpeechRequest } from "../src/app/types";

function req(partial: Partial<SpeechRequest> & Pick<SpeechRequest, "id" | "priority" | "text">): SpeechRequest {
  return {
    personality: "intj",
    source: "chatter",
    durationMs: 1000,
    ...partial,
  } as SpeechRequest;
}

describe("SpeechQueue", () => {
  it("plays one line at a time", () => {
    const q = new SpeechQueue();
    q.enqueue(req({ id: "a", priority: 4, text: "hi", durationMs: 1000 }));
    expect(q.tick(0)?.id).toBe("a");
    expect(q.tick(500)?.id).toBe("a");
    expect(q.tick(1000)).toBeNull();
  });

  it("preempts chatter with grab", () => {
    const q = new SpeechQueue();
    q.enqueue(req({ id: "c", priority: 4, text: "chatter", durationMs: 5000, source: "chatter" }));
    q.tick(0);
    q.enqueue(req({ id: "g", priority: 2, text: "grab", durationMs: 1000, source: "grab" }));
    expect(q.tick(10)?.id).toBe("g");
  });
});
```

- [ ] **Step 2: Run — FAIL**

- [ ] **Step 3: Implement queue**

```ts
import type { SpeechRequest } from "../app/types";

/** priority: smaller number wins (1=release … 4=chatter) */
export class SpeechQueue {
  current: SpeechRequest | null = null;
  private endsAt = 0;
  private cooldownUntil = 0;
  private pending: SpeechRequest[] = [];

  enqueue(req: SpeechRequest, now = 0): void {
    if (this.current && req.priority < this.current.priority) {
      this.current = req;
      this.endsAt = now + req.durationMs;
      this.cooldownUntil = this.endsAt + 1500;
      this.pending = this.pending.filter((p) => p.priority < req.priority);
      return;
    }
    this.pending.push(req);
    this.pending.sort((a, b) => a.priority - b.priority);
  }

  tick(now: number): SpeechRequest | null {
    if (this.current && now >= this.endsAt) this.current = null;

    while (!this.current && this.pending.length) {
      const next = this.pending.shift()!;
      if (next.source === "chatter" && now < this.cooldownUntil) continue;
      this.current = next;
      this.endsAt = now + next.durationMs;
    }
    return this.current;
  }
}
```

- [ ] **Step 4: Run — PASS**

- [ ] **Step 5: Commit**

```bash
git commit -am "feat: add single-channel priority speech queue"
```

---

### Task 5: Calendar day type + time slots

**Files:**
- Create: `src/calendar/cnHolidays2026.ts`, `src/calendar/dayType.ts`, `src/calendar/timeSlot.ts`
- Test: `tests/dayType.test.ts`, `tests/timeSlot.test.ts`

**Interfaces:**
- Produces:
  - `isCnHoliday(date: Date): boolean`
  - `getDayType(date: Date): DayType` — holiday if weekend OR CN holiday
  - `getTimeSlot(date: Date): TimeSlot`
    - dawn 5–7, morning 7–12, afternoon 12–18, evening 18–22, night otherwise

- [ ] **Step 1: Write tests** for a known 2026 holiday date (e.g. National Day `2026-10-01`) and a Saturday; and for `getTimeSlot` at fixed hours.

- [ ] **Step 2: Implement static holiday set** as `Set<string>` of `YYYY-MM-DD` strings for 2026 statutory holidays (+ weekends handled in `getDayType`).

- [ ] **Step 3: PASS + commit**

```bash
git commit -am "feat: add CN holiday table and time slots"
```

---

### Task 6: Window title rules

**Files:**
- Create: `src/windowScene/titleRules.ts`, `src/windowScene/matchTitle.ts`
- Test: `tests/matchTitle.test.ts`

**Interfaces:**
- Produces: `matchTitle(title: string): SceneId`
- Rules example: `/vs code|visual studio code|cursor/i → coding`, `/chrome|edge|firefox/i → browser`, `/zoom|teams|会议/i → meeting`, `/steam|game/i → game`, `/doc|notion|word|飞书文档/i → docs`, else `unknown`

- [ ] **Step 1–4:** TDD as above; commit `feat: match active window title to scene id`

---

### Task 7: Speech lines data (INTJ / ESFP)

**Files:**
- Create: `src/speech/lines/intj.ts`, `src/speech/lines/esfp.ts`, `src/speech/lines/index.ts`

**Interfaces:**
- Produces:
  - `pickChatter(personality, dayType, timeSlot): string`
  - `pickScene(personality, sceneId): string`
  - `pickGrab(personality): string`
  - `pickRelease(personality): string`
- Each picker returns one line from non-empty arrays; style must differ (INTJ terse/strategic; ESFP lively)

Minimum content per personality:
- chatter: ≥1 line per `(dayType × timeSlot)` = 10
- scene: ≥1 per SceneId except unknown may be empty/skip
- grab/release: ≥3 each

- [ ] **Step 1: Add `tests/linesCoverage.test.ts`** asserting every required bucket `length > 0`.

- [ ] **Step 2: Fill line tables** in Chinese.

- [ ] **Step 3: PASS + commit** `feat: add INTJ/ESFP speech line tables`

---

### Task 8: Pixi pet renderer + bubble

**Files:**
- Create: `src/pet/PetRenderer.ts`, `src/ui/SpeechBubble.ts`
- Modify: `src/main.ts`

**Interfaces:**
- Produces:
  - `PetRenderer.create(app: Application): Promise<PetRenderer>`
  - `setPersonality(id: MbtiId): Promise<void>`
  - `setState(state: PetState): void` — swaps texture set; MVP may reuse `portrait.png` / `idle_00.png` for all states until frames exist
  - `setFacing(dir: 1 | -1): void` — `scale.x`
  - `SpeechBubble.show(text: string)` / `hide()`

- [ ] **Step 1: Boot Pixi Application** with transparent background, size 160×200, `resolution: devicePixelRatio`, `autoDensity: true`.

- [ ] **Step 2: Load `/characters/{id}/portrait.png`**, anchor `(0.5, 1)`, position bottom center, display height ~120px.

- [ ] **Step 3: DOM bubble** above sprite (`position:absolute`) so text is crisp; hide when queue empty or muted/bubbles disabled.

- [ ] **Step 4: Manual check** `npm run tauri dev` — see INTJ portrait on transparent window.

- [ ] **Step 5: Commit** `feat: render pet sprite and speech bubble shell`

---

### Task 9: Roaming + drag/grab wiring

**Files:**
- Create: `src/pet/Roamer.ts`, `src/pet/DragGrabController.ts`
- Modify: `src/main.ts`, Rust window position commands if needed

**Interfaces:**
- `Roamer` periodically picks target X within `LogicalSize` work area; while `state===walk`, moves window via `window.setPosition` each tick; flips facing
- `DragGrabController` listens pointer events on canvas; calls FSM; when grabbed engages, enqueue grab line; on release with `engagedGrab`, enqueue release and play release then `onReleaseAnimDone`
- While not over opaque pixels, optional ignore cursor events — MVP: whole window accepts drag on sprite hit area only

- [ ] **Step 1: Implement Roamer** with `roamEnabled` gate from config.

- [ ] **Step 2: Implement DragGrabController** using `GRAB_MS` + FSM.

- [ ] **Step 3: Manual test** roam, short drag without grab speech, long drag ≥1s triggers grab then release speech.

- [ ] **Step 4: Commit** `feat: wire roaming and grab/release controls`

---

### Task 10: SpeechScheduler loop

**Files:**
- Create: `src/speech/SpeechScheduler.ts`
- Modify: `src/main.ts`

**Interfaces:**
- Produces: `startSpeechScheduler(deps)` where deps include `getConfig`, `queue`, `now`, `getDayType`, `getTimeSlot`, `pickChatter`
- Interval by frequency: rare 120s, normal 60s, dense 30s (±jitter)
- Skips if muted or `!bubblesEnabled` or FSM in grabbed/release

- [ ] **Step 1: Unit test** scheduler enqueue decision with fake timers (`vitest` fake timers).

- [ ] **Step 2: Implement + wire `queue.tick` each frame to bubble.**

- [ ] **Step 3: Commit** `feat: schedule chatter into speech queue`

---

### Task 11: Active window title bridge

**Files:**
- Create: `src-tauri/src/commands/active_window.rs`
- Modify: `src-tauri/Cargo.toml` (add `active-win-pos-rs` or platform-specific crate), `src/app/ipc.ts`, `src/speech/SpeechScheduler.ts`

**Interfaces:**
- Rust command `get_active_window_title() -> Result<String, String>`
- Frontend polls every 1500ms, debounces identical titles 2s, on change `matchTitle` → `pickScene` → enqueue priority 3
- On error/permission denial: set `sceneEnabled=false` once; no crash

- [ ] **Step 1: Implement Rust command** returning title only.

- [ ] **Step 2: Wire TS polling + degrade path.**

- [ ] **Step 3: Manual test** switch to VS Code / browser and observe scene line.

- [ ] **Step 4: Commit** `feat: react to active window title scenes`

---

### Task 12: Tray menu + character context menu

**Files:**
- Create: `src-tauri/src/tray.rs`, `src/ui/contextMenu.ts`
- Modify: `src-tauri/src/lib.rs`, `src/main.ts`

**Interfaces:**
- Tray items: personality INTJ/ESFP, mute, bubbles, roam, frequency submenu, show/hide, quit
- Context menu on right-click sprite: personality, mute, hide, quit
- All actions call `saveConfig` + apply runtime

- [ ] **Step 1: Implement tray in Rust** (Tauri 2 tray API).

- [ ] **Step 2: Implement lightweight HTML context menu** in TS.

- [ ] **Step 3: Manual test both menus.**

- [ ] **Step 4: Commit** `feat: add tray and character context menus`

---

### Task 13: Animation frame fallbacks + personality hot switch

**Files:**
- Modify: `src/pet/PetRenderer.ts`, `public/characters/**`

**Interfaces:**
- For missing `walk_00` etc., fall back to `idle_00` then `portrait.png`
- `setPersonality` must not change feet world position (anchor bottom-center)

- [ ] **Step 1: Write testable helper** `resolveFrameUrl(personality, action, index): string` with fallback list.

- [ ] **Step 2: Test fallback order in `tests/resolveFrameUrl.test.ts`.**

- [ ] **Step 3: Hot-switch personality from tray; confirm no jump.**

- [ ] **Step 4: Commit** `feat: frame resolution fallbacks and stable personality switch`

---

### Task 14: MVP acceptance pass + README

**Files:**
- Create: `README.md`
- Modify: none unless fixes found

- [ ] **Step 1: Run automated tests**

```powershell
npm test
npm run build
```

- [ ] **Step 2: Manual acceptance checklist** (from design §10):

1. Switch INTJ↔ESFP — instant, no foot jump  
2. Roam walk/stop; grab ≥1s + release reactions  
3. One bubble only; grab/release preempt chatter  
4. Workday vs weekend/holiday pools differ; time slot changes pool  
5. Title scene works or degrades cleanly  
6. Airplane mode / no network still works  

- [ ] **Step 3: Write README** with dev commands, macOS accessibility note, asset path.

- [ ] **Step 4: Commit** `docs: add README and confirm MVP acceptance`

---

## Self-Review (plan vs spec)

| Spec requirement | Task |
|------------------|------|
| Tauri 2 + TS + PixiJS | 1, 8 |
| Offline / no weather | Global + 5, 7, 11 |
| Title only | 11 |
| INTJ/ESFP + v6 assets | 1, 8, 13 |
| Roam | 9 |
| Grab ≥1s / release | 3, 9 |
| Day type × time chatter | 5, 7, 10 |
| Scene from title | 6, 11 |
| Non-overlapping speech | 4, 10 |
| Tray + context menu | 12 |
| Light/fast/secure | 1, 2, 11 degrade |
| Acceptance | 14 |

No intentional TBD placeholders remain. Priority numeric order (`1` highest) is defined in types and queue tests.

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-07-31-pixel-mbti-desktop-pet.md`.

**Two execution options:**

1. **Subagent-Driven (recommended)** — fresh subagent per task, review between tasks  
2. **Inline Execution** — run tasks in this session with executing-plans checkpoints  

Which approach?
