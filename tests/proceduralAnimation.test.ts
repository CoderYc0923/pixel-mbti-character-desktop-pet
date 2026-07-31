import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOCAL_POSES,
  JOINT_IDS,
  JOINT_PARENT,
  type JointId,
} from "../src/pet/procedural/skeleton";
import {
  CLIP_BY_STATE,
  clipNameForState,
  type Clip,
} from "../src/pet/procedural/clips";
import { AnimationPlayer, sampleClip } from "../src/pet/procedural/AnimationPlayer";
import type { PetState } from "../src/app/types";

describe("skeleton", () => {
  it("defines the required joint set with parents", () => {
    const required: JointId[] = [
      "hip",
      "torso",
      "head",
      "armL",
      "armR",
      "legL",
      "legR",
    ];
    expect([...JOINT_IDS].sort()).toEqual([...required].sort());
    expect(JOINT_PARENT.hip).toBeNull();
    expect(JOINT_PARENT.torso).toBe("hip");
    expect(JOINT_PARENT.head).toBe("torso");
    expect(JOINT_PARENT.armL).toBe("torso");
    expect(JOINT_PARENT.armR).toBe("torso");
    expect(JOINT_PARENT.legL).toBe("hip");
    expect(JOINT_PARENT.legR).toBe("hip");
  });

  it("provides a default local pose for every joint", () => {
    for (const id of JOINT_IDS) {
      const pose = DEFAULT_LOCAL_POSES[id];
      expect(pose).toBeDefined();
      expect(typeof pose.x).toBe("number");
      expect(typeof pose.y).toBe("number");
      expect(typeof pose.rot).toBe("number");
    }
  });
});

describe("clips", () => {
  const states: PetState[] = ["idle", "walk", "grabbed", "release"];

  it("maps each pet state to a named clip", () => {
    expect(clipNameForState("idle")).toBe("idle");
    expect(clipNameForState("walk")).toBe("walk");
    expect(clipNameForState("grabbed")).toBe("grab");
    expect(clipNameForState("release")).toBe("release");
  });

  it("provides a clip for every behavioral state", () => {
    for (const state of states) {
      const name = clipNameForState(state);
      const clip = CLIP_BY_STATE[state];
      expect(clip).toBeDefined();
      expect(clip.durationMs).toBeGreaterThan(0);
      expect(clip.keys.length).toBeGreaterThanOrEqual(2);
      expect(clip.keys[0]!.t).toBe(0);
      expect(clip.keys.at(-1)!.t).toBe(1);
      expect(name).toBeTruthy();
    }
    expect(CLIP_BY_STATE.idle.loop).toBe(true);
    expect(CLIP_BY_STATE.walk.loop).toBe(true);
    expect(CLIP_BY_STATE.release.loop).toBe(false);
  });
});

describe("sampleClip", () => {
  const clip: Clip = {
    loop: true,
    durationMs: 1000,
    keys: [
      { t: 0, joints: { armL: { rot: 0 }, armR: { rot: 0 } } },
      { t: 1, joints: { armL: { rot: Math.PI / 2 }, armR: { rot: -Math.PI / 2 } } },
    ],
  };

  it("interpolates joint rotations between keyframes", () => {
    const mid = sampleClip(clip, 0.5);
    expect(mid.armL?.rot).toBeCloseTo(Math.PI / 4, 5);
    expect(mid.armR?.rot).toBeCloseTo(-Math.PI / 4, 5);
  });

  it("clamps one-shot progress at the end", () => {
    const oneShot: Clip = { ...clip, loop: false };
    const end = sampleClip(oneShot, 1.5);
    expect(end.armL?.rot).toBeCloseTo(Math.PI / 2, 5);
  });
});

describe("AnimationPlayer", () => {
  it("plays the clip for the active state over time", () => {
    const player = new AnimationPlayer();
    player.setState("walk", 0);
    const a = player.sample(0);
    const b = player.sample(200);
    expect(a.legL?.rot ?? 0).not.toEqual(b.legL?.rot ?? 0);
  });

  it("loops idle and does not wrap one-shot release past the end", () => {
    const player = new AnimationPlayer();
    player.setState("idle", 0);
    const idleA = player.sample(0);
    const idleB = player.sample(CLIP_BY_STATE.idle.durationMs + 10);
    // both valid samples; looping keeps animating
    expect(idleA).toBeDefined();
    expect(idleB).toBeDefined();

    player.setState("release", 1000);
    const mid = player.sample(1000 + CLIP_BY_STATE.release.durationMs * 0.5);
    const past = player.sample(1000 + CLIP_BY_STATE.release.durationMs * 2);
    expect(mid.head?.rot ?? 0).not.toEqual(0);
    // past end stays at final keyframe
    const end = sampleClip(CLIP_BY_STATE.release, 1);
    expect(past.head?.rot).toBeCloseTo(end.head?.rot ?? 0, 5);
  });
});
