import { describe, it, expect } from "vitest";
import { BehaviorFsm, GRAB_MS } from "../src/pet/BehaviorFsm";

describe("BehaviorFsm", () => {
  it("stays idle if pointer up before grab threshold", () => {
    const fsm = new BehaviorFsm();
    fsm.onPointerDown(0);
    fsm.pollPointer(GRAB_MS - 1);
    const result = fsm.onPointerUp(GRAB_MS - 1);
    expect(result.engagedGrab).toBe(false);
    expect(fsm.state).toBe("idle");
  });

  it("enters grabbed after threshold then release on up", () => {
    const fsm = new BehaviorFsm();
    fsm.onPointerDown(0);
    fsm.pollPointer(GRAB_MS);
    expect(fsm.state).toBe("grabbed");
    const result = fsm.onPointerUp(GRAB_MS + 10);
    expect(result.engagedGrab).toBe(true);
    expect(fsm.state).toBe("release");
    fsm.onReleaseAnimDone();
    expect(fsm.state).toBe("idle");
  });

  it("can enter walk from idle and return to idle", () => {
    const fsm = new BehaviorFsm();
    fsm.startWalk();
    expect(fsm.state).toBe("walk");
    fsm.stopWalk();
    expect(fsm.state).toBe("idle");
  });

  it("does not start walk from non-idle states", () => {
    const fsm = new BehaviorFsm();
    fsm.onPointerDown(0);
    fsm.pollPointer(GRAB_MS);
    fsm.startWalk();
    expect(fsm.state).toBe("grabbed");
  });

  it("ignores pointer down while grabbed so grab stays engaged on up", () => {
    const fsm = new BehaviorFsm();
    fsm.onPointerDown(0);
    fsm.pollPointer(GRAB_MS);
    expect(fsm.state).toBe("grabbed");
    fsm.onPointerDown(GRAB_MS + 100);
    const result = fsm.onPointerUp(GRAB_MS + 200);
    expect(result.engagedGrab).toBe(true);
    expect(fsm.state).toBe("release");
  });

  it("ignores pointer down while in release", () => {
    const fsm = new BehaviorFsm();
    fsm.onPointerDown(0);
    fsm.pollPointer(GRAB_MS);
    fsm.onPointerUp(GRAB_MS);
    expect(fsm.state).toBe("release");
    fsm.onPointerDown(GRAB_MS + 100);
    expect(fsm.state).toBe("release");
  });
});
