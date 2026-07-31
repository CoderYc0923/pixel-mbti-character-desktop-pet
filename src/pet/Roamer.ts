import type { BehaviorFsm } from "./BehaviorFsm";
import type { PetRenderer } from "./PetRenderer";
import { VIEW_W } from "./viewport";
const IDLE_MIN_MS = 3000;
const IDLE_MAX_MS = 8000;
const WALK_SPEED_PX_S = 48;
const ARRIVE_EPS = 1.5;

export type WindowBridge = {
  getLogicalPos: () => Promise<{ x: number; y: number } | null>;
  setLogicalPos: (x: number, y: number) => Promise<void>;
  getWorkAreaLogical: () => Promise<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>;
};

async function createTauriBridge(): Promise<WindowBridge | null> {
  try {
    const { getCurrentWindow, LogicalPosition, currentMonitor } = await import(
      "@tauri-apps/api/window"
    );
    const win = getCurrentWindow();
    return {
      async getLogicalPos() {
        try {
          const [pos, sf] = await Promise.all([
            win.outerPosition(),
            win.scaleFactor(),
          ]);
          const logical = pos.toLogical(sf);
          return { x: logical.x, y: logical.y };
        } catch (err) {
          console.warn("roamer.getLogicalPos failed", err);
          return null;
        }
      },
      async setLogicalPos(x: number, y: number) {
        try {
          await win.setPosition(new LogicalPosition(x, y));
        } catch (err) {
          console.warn("roamer.setLogicalPos failed", err);
        }
      },
      async getWorkAreaLogical() {
        try {
          const monitor = await currentMonitor();
          if (!monitor) return null;
          const sf = monitor.scaleFactor;
          const pos = monitor.workArea.position.toLogical(sf);
          const size = monitor.workArea.size.toLogical(sf);
          return { x: pos.x, y: pos.y, width: size.width, height: size.height };
        } catch (err) {
          console.warn("roamer.getWorkAreaLogical failed", err);
          return null;
        }
      },
    };
  } catch {
    return null;
  }
}

export type RoamerOptions = {
  fsm: BehaviorFsm;
  pet: PetRenderer;
  getRoamEnabled: () => boolean;
  /** Injected for tests; defaults to Tauri bridge (or null). */
  bridge?: WindowBridge | null;
  random?: () => number;
  now?: () => number;
};

/**
 * Periodic idle→walk roaming. Moves the pet window horizontally inside the
 * monitor work area when a Tauri window bridge is available.
 */
export class Roamer {
  private readonly fsm: BehaviorFsm;
  private readonly pet: PetRenderer;
  private readonly getRoamEnabled: () => boolean;
  private readonly random: () => number;
  private readonly now: () => number;

  private bridge: WindowBridge | null = null;
  private bridgeReady: Promise<void>;
  private nextDecisionAt = 0;
  private targetX: number | null = null;
  private posX = 0;
  private posY = 0;
  private hasPos = false;
  private applying = false;
  private planning = false;
  private lastTickAt: number | null = null;

  constructor(opts: RoamerOptions) {
    this.fsm = opts.fsm;
    this.pet = opts.pet;
    this.getRoamEnabled = opts.getRoamEnabled;
    this.random = opts.random ?? Math.random;
    this.now = opts.now ?? (() => performance.now());

    if (opts.bridge !== undefined) {
      this.bridge = opts.bridge;
      this.bridgeReady = Promise.resolve();
    } else {
      this.bridgeReady = createTauriBridge().then((b) => {
        this.bridge = b;
      });
    }

    this.nextDecisionAt = this.now() + this.idleDelay();
  }

  /** Advance roam schedule / walk motion. Safe to call every frame. */
  tick(now: number = this.now()): void {
    const dt =
      this.lastTickAt == null
        ? 0
        : Math.min(0.05, Math.max(0, (now - this.lastTickAt) / 1000));
    this.lastTickAt = now;

    if (!this.getRoamEnabled()) {
      this.cancelWalk();
      return;
    }

    const state = this.fsm.state;
    if (state === "grabbed" || state === "release") {
      this.cancelWalk();
      return;
    }

    if (state === "walk" && this.targetX != null) {
      this.stepWalk(dt, now);
      return;
    }

    if (state === "idle" && now >= this.nextDecisionAt && !this.planning) {
      void this.beginWalk(now);
    }
  }

  private idleDelay(): number {
    return IDLE_MIN_MS + this.random() * (IDLE_MAX_MS - IDLE_MIN_MS);
  }

  private cancelWalk(): void {
    if (this.fsm.state === "walk") this.fsm.stopWalk();
    this.targetX = null;
    if (this.fsm.state === "idle" || this.fsm.state === "walk") {
      this.pet.setState(this.fsm.state);
    }
  }

  private async ensurePos(): Promise<boolean> {
    await this.bridgeReady;
    if (!this.bridge) return false;
    if (this.hasPos) return true;
    const pos = await this.bridge.getLogicalPos();
    if (!pos) return false;
    this.posX = pos.x;
    this.posY = pos.y;
    this.hasPos = true;
    return true;
  }

  private async beginWalk(now: number): Promise<void> {
    if (this.fsm.state !== "idle" || !this.getRoamEnabled() || this.planning) {
      return;
    }
    this.planning = true;
    try {
      await this.bridgeReady;
      const bridge = this.bridge;

      // No Tauri window API: skip motion; retry later.
      if (!bridge) {
        this.nextDecisionAt = now + this.idleDelay();
        return;
      }

      const ok = await this.ensurePos();
      if (!ok || this.fsm.state !== "idle" || !this.getRoamEnabled()) {
        this.nextDecisionAt = this.now() + this.idleDelay();
        return;
      }

      const area = await bridge.getWorkAreaLogical();
      if (!area) {
        this.nextDecisionAt = this.now() + this.idleDelay();
        return;
      }

      const minX = area.x;
      const maxX = Math.max(minX, area.x + area.width - VIEW_W);
      const target = minX + this.random() * (maxX - minX);
      if (Math.abs(target - this.posX) < 8) {
        this.nextDecisionAt = this.now() + this.idleDelay();
        return;
      }

      this.targetX = target;
      const facing: 1 | -1 = target >= this.posX ? 1 : -1;
      this.pet.setFacing(facing);
      this.fsm.startWalk();
      this.pet.setState("walk");
    } finally {
      this.planning = false;
    }
  }

  private stepWalk(dt: number, now: number): void {
    if (this.targetX == null) {
      this.cancelWalk();
      this.nextDecisionAt = now + this.idleDelay();
      return;
    }

    const dir = Math.sign(this.targetX - this.posX) || 1;
    this.pet.setFacing(dir < 0 ? -1 : 1);

    if (!this.bridge || !this.hasPos) {
      this.cancelWalk();
      this.nextDecisionAt = now + this.idleDelay();
      return;
    }

    const step = WALK_SPEED_PX_S * dt;
    const remaining = this.targetX - this.posX;
    if (Math.abs(remaining) <= Math.max(ARRIVE_EPS, step)) {
      this.posX = this.targetX;
      this.flushPosition();
      this.cancelWalk();
      this.nextDecisionAt = now + this.idleDelay();
      return;
    }

    this.posX += dir * step;
    this.flushPosition();
  }

  private flushPosition(): void {
    if (!this.bridge || this.applying) return;
    this.applying = true;
    const x = this.posX;
    const y = this.posY;
    void this.bridge.setLogicalPos(x, y).finally(() => {
      this.applying = false;
    });
  }

  /** Allow drag controller to seed / sync cached window position. */
  syncPosition(x: number, y: number): void {
    this.posX = x;
    this.posY = y;
    this.hasPos = true;
  }
}
