import type { Container } from "pixi.js";
import type { MbtiId } from "../app/types";
import type { SpeechQueue } from "../speech/SpeechQueue";
import { pickGrab, pickRelease } from "../speech/lines";
import type { BehaviorFsm } from "./BehaviorFsm";
import type { PetRenderer } from "./PetRenderer";
import type { Roamer, WindowBridge } from "./Roamer";

const SPEECH_MS = 2800;
const RELEASE_ANIM_MS = 480;

export type DragWindowBridge = WindowBridge & {
  getCursorLogical: () => Promise<{ x: number; y: number } | null>;
};

export type DragGrabOptions = {
  fsm: BehaviorFsm;
  pet: PetRenderer;
  queue: SpeechQueue;
  getPersonality: () => MbtiId;
  roamer?: Roamer;
  /** Injected for tests; defaults to Tauri bridge (or null). */
  bridge?: DragWindowBridge | null;
  now?: () => number;
};

async function createTauriDragBridge(): Promise<DragWindowBridge | null> {
  try {
    const { getCurrentWindow, LogicalPosition, currentMonitor, cursorPosition } =
      await import("@tauri-apps/api/window");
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
          console.warn("drag.getLogicalPos failed", err);
          return null;
        }
      },
      async setLogicalPos(x: number, y: number) {
        try {
          await win.setPosition(new LogicalPosition(x, y));
        } catch (err) {
          console.warn("drag.setLogicalPos failed", err);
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
          console.warn("drag.getWorkAreaLogical failed", err);
          return null;
        }
      },
      async getCursorLogical() {
        try {
          const [cur, sf] = await Promise.all([
            cursorPosition(),
            win.scaleFactor(),
          ]);
          const logical = cur.toLogical(sf);
          return { x: logical.x, y: logical.y };
        } catch (err) {
          console.warn("drag.getCursorLogical failed", err);
          return null;
        }
      },
    };
  } catch {
    return null;
  }
}

/**
 * Sprite pointer → BehaviorFsm grab timing + speech enqueue + window drag.
 */
export class DragGrabController {
  private readonly fsm: BehaviorFsm;
  private readonly pet: PetRenderer;
  private readonly queue: SpeechQueue;
  private readonly getPersonality: () => MbtiId;
  private readonly roamer: Roamer | undefined;
  private readonly now: () => number;

  private bridge: DragWindowBridge | null = null;
  private bridgeReady: Promise<void>;
  private held = false;
  private grabSpeechSent = false;
  private releaseEndsAt: number | null = null;
  private dragOffsetX = 0;
  private dragOffsetY = 0;
  private applying = false;
  private attached = false;

  private readonly onPointerUpBound = (ev: PointerEvent) =>
    this.pointerUp(ev.timeStamp || this.now());
  private readonly onPointerCancelBound = (ev: PointerEvent) =>
    this.pointerUp(ev.timeStamp || this.now());

  constructor(opts: DragGrabOptions) {
    this.fsm = opts.fsm;
    this.pet = opts.pet;
    this.queue = opts.queue;
    this.getPersonality = opts.getPersonality;
    this.roamer = opts.roamer;
    this.now = opts.now ?? (() => performance.now());

    if (opts.bridge !== undefined) {
      this.bridge = opts.bridge;
      this.bridgeReady = Promise.resolve();
    } else {
      this.bridgeReady = createTauriDragBridge().then((b) => {
        this.bridge = b;
      });
    }
  }

  attach(target: Container): void {
    if (this.attached) return;
    this.attached = true;
    target.eventMode = "static";
    target.cursor = "grab";
    target.on("pointerdown", (e) => {
      // Left button only.
      if ("button" in e && e.button !== 0) return;
      this.pointerDown(e.timeStamp || this.now());
    });
    if (typeof window !== "undefined") {
      window.addEventListener("pointerup", this.onPointerUpBound);
      window.addEventListener("pointercancel", this.onPointerCancelBound);
    }
  }

  detach(target: Container): void {
    if (!this.attached) return;
    this.attached = false;
    target.off("pointerdown");
    if (typeof window !== "undefined") {
      window.removeEventListener("pointerup", this.onPointerUpBound);
      window.removeEventListener("pointercancel", this.onPointerCancelBound);
    }
  }

  /** Begin hold; stops walk if roaming. */
  pointerDown(now: number = this.now()): void {
    if (this.fsm.state === "grabbed" || this.fsm.state === "release") return;
    if (this.fsm.state === "walk") {
      this.fsm.stopWalk();
      this.pet.setState("idle");
    }
    this.held = true;
    this.grabSpeechSent = false;
    this.fsm.onPointerDown(now);
    void this.captureDragOffset();
  }

  /** End hold; engaged grab → release speech + anim. */
  pointerUp(now: number = this.now()): void {
    if (!this.held) return;
    this.held = false;
    const { engagedGrab } = this.fsm.onPointerUp(now);
    if (engagedGrab) {
      this.enqueueRelease(now);
      this.pet.setState("release");
      this.releaseEndsAt = now + RELEASE_ANIM_MS;
      this.pet.getInteractive().cursor = "grab";
      return;
    }
    this.pet.setState(this.fsm.state);
    this.pet.getInteractive().cursor = "grab";
  }

  /** Poll grab threshold while held; finish release anim; drag window. */
  tick(now: number = this.now()): void {
    if (this.held) {
      const prev = this.fsm.state;
      this.fsm.pollPointer(now);
      if (
        this.fsm.state === "grabbed" &&
        prev !== "grabbed" &&
        !this.grabSpeechSent
      ) {
        this.enqueueGrab(now);
        this.grabSpeechSent = true;
        this.pet.setState("grabbed");
        this.pet.getInteractive().cursor = "grabbing";
      }
      void this.dragToCursor();
    }

    if (this.releaseEndsAt != null && now >= this.releaseEndsAt) {
      this.releaseEndsAt = null;
      this.fsm.onReleaseAnimDone();
      this.pet.setState(this.fsm.state);
      this.pet.getInteractive().cursor = "grab";
    }
  }

  private enqueueGrab(now: number): void {
    const personality = this.getPersonality();
    const text = pickGrab(personality);
    if (!text) return;
    this.queue.enqueue(
      {
        id: `grab-${now}`,
        priority: 2,
        text,
        personality,
        source: "grab",
        durationMs: SPEECH_MS,
      },
      now,
    );
  }

  private enqueueRelease(now: number): void {
    const personality = this.getPersonality();
    const text = pickRelease(personality);
    if (!text) return;
    this.queue.enqueue(
      {
        id: `release-${now}`,
        priority: 1,
        text,
        personality,
        source: "release",
        durationMs: SPEECH_MS,
      },
      now,
    );
  }

  private async captureDragOffset(): Promise<void> {
    await this.bridgeReady;
    const bridge = this.bridge;
    if (!bridge) return;
    const [pos, cur] = await Promise.all([
      bridge.getLogicalPos(),
      bridge.getCursorLogical(),
    ]);
    if (!pos || !cur) return;
    this.dragOffsetX = cur.x - pos.x;
    this.dragOffsetY = cur.y - pos.y;
    this.roamer?.syncPosition(pos.x, pos.y);
  }

  private async dragToCursor(): Promise<void> {
    await this.bridgeReady;
    const bridge = this.bridge;
    if (!bridge || this.applying) return;
    this.applying = true;
    try {
      const cur = await bridge.getCursorLogical();
      if (!cur || !this.held) return;
      const x = cur.x - this.dragOffsetX;
      const y = cur.y - this.dragOffsetY;
      await bridge.setLogicalPos(x, y);
      this.roamer?.syncPosition(x, y);
    } finally {
      this.applying = false;
    }
  }
}
