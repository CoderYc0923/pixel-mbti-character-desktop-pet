import type { PetState } from "../app/types";

export const GRAB_MS = 1000;

export class BehaviorFsm {
  state: PetState = "idle";
  private pointerDownAt: number | null = null;
  private grabEngaged = false;

  onPointerDown(now: number): void {
    if (this.state === "release" || this.state === "grabbed") return;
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
