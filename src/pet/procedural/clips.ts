import type { PetState } from "../../app/types";
import type { JointId } from "./skeleton";

export type JointPoseDelta = {
  rot?: number;
  x?: number;
  y?: number;
};

export type Keyframe = {
  /** Normalized time in [0, 1]. */
  t: number;
  joints: Partial<Record<JointId, JointPoseDelta>>;
};

export type Clip = {
  loop: boolean;
  durationMs: number;
  keys: Keyframe[];
};

export type ClipName = "idle" | "walk" | "grab" | "release";

export function clipNameForState(state: PetState): ClipName {
  switch (state) {
    case "idle":
      return "idle";
    case "walk":
      return "walk";
    case "grabbed":
      return "grab";
    case "release":
      return "release";
  }
}

const IDLE: Clip = {
  loop: true,
  durationMs: 1800,
  keys: [
    {
      t: 0,
      joints: {
        torso: { y: 0, rot: 0 },
        head: { rot: 0.02 },
        // asymmetry — weight on R; arm values overridden per personality while idle
        armL: { rot: 0.1 },
        armR: { rot: -0.14 },
        legL: { rot: 0.08 },
        legR: { rot: -0.02 },
      },
    },
    {
      t: 0.5,
      joints: {
        torso: { y: -1, rot: 0.02 },
        head: { rot: -0.03 },
        armL: { rot: 0.14 },
        armR: { rot: -0.18 },
        legL: { rot: 0.08 },
        legR: { rot: -0.02 },
      },
    },
    {
      t: 1,
      joints: {
        torso: { y: 0, rot: 0 },
        head: { rot: 0.02 },
        armL: { rot: 0.1 },
        armR: { rot: -0.14 },
        legL: { rot: 0.08 },
        legR: { rot: -0.02 },
      },
    },
  ],
};

const WALK: Clip = {
  loop: true,
  durationMs: 520,
  keys: [
    {
      t: 0,
      joints: {
        legL: { rot: 0.4 },
        legR: { rot: -0.3 },
        armL: { rot: -0.28 },
        armR: { rot: 0.32 },
        torso: { rot: 0.03 },
        head: { rot: -0.02 },
      },
    },
    {
      t: 0.5,
      joints: {
        legL: { rot: -0.3 },
        legR: { rot: 0.4 },
        armL: { rot: 0.32 },
        armR: { rot: -0.28 },
        torso: { rot: -0.03 },
        head: { rot: 0.02 },
      },
    },
    {
      t: 1,
      joints: {
        legL: { rot: 0.4 },
        legR: { rot: -0.3 },
        armL: { rot: -0.28 },
        armR: { rot: 0.32 },
        torso: { rot: 0.03 },
        head: { rot: -0.02 },
      },
    },
  ],
};

const GRAB: Clip = {
  loop: true,
  durationMs: 700,
  keys: [
    {
      t: 0,
      joints: {
        legL: { rot: 0.35 },
        legR: { rot: -0.25 },
        armL: { rot: 0.9 },
        armR: { rot: -0.9 },
        head: { rot: 0.15 },
        torso: { rot: -0.1 },
      },
    },
    {
      t: 0.5,
      joints: {
        legL: { rot: -0.25 },
        legR: { rot: 0.35 },
        armL: { rot: 1.1 },
        armR: { rot: -1.1 },
        head: { rot: -0.15 },
        torso: { rot: 0.1 },
      },
    },
    {
      t: 1,
      joints: {
        legL: { rot: 0.35 },
        legR: { rot: -0.25 },
        armL: { rot: 0.9 },
        armR: { rot: -0.9 },
        head: { rot: 0.15 },
        torso: { rot: -0.1 },
      },
    },
  ],
};

const RELEASE: Clip = {
  loop: false,
  durationMs: 480,
  keys: [
    {
      t: 0,
      joints: {
        armL: { rot: 1.0 },
        armR: { rot: -1.0 },
        head: { rot: 0.2 },
        torso: { rot: -0.12 },
        legL: { rot: 0.2 },
        legR: { rot: -0.2 },
      },
    },
    {
      t: 0.45,
      joints: {
        armL: { rot: -0.3 },
        armR: { rot: 0.3 },
        head: { rot: -0.1 },
        torso: { rot: 0.08 },
        legL: { rot: -0.1 },
        legR: { rot: 0.1 },
      },
    },
    {
      t: 1,
      joints: {
        armL: { rot: 0.12 },
        armR: { rot: -0.12 },
        head: { rot: 0 },
        torso: { rot: 0 },
        legL: { rot: 0.08 },
        legR: { rot: -0.08 },
      },
    },
  ],
};

export const CLIPS: Record<ClipName, Clip> = {
  idle: IDLE,
  walk: WALK,
  grab: GRAB,
  release: RELEASE,
};

export const CLIP_BY_STATE: Record<PetState, Clip> = {
  idle: IDLE,
  walk: WALK,
  grabbed: GRAB,
  release: RELEASE,
};
