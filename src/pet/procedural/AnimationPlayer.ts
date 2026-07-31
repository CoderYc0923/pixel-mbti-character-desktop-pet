import type { PetState } from "../../app/types";
import {
  CLIP_BY_STATE,
  type Clip,
  type JointPoseDelta,
} from "./clips";
import {
  DEFAULT_LOCAL_POSES,
  JOINT_IDS,
  type JointId,
  type JointPose,
} from "./skeleton";

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function mergeDelta(
  base: JointPose,
  delta: JointPoseDelta | undefined,
): JointPose {
  if (!delta) return { ...base };
  return {
    x: delta.x !== undefined ? base.x + delta.x : base.x,
    y: delta.y !== undefined ? base.y + delta.y : base.y,
    rot: delta.rot !== undefined ? delta.rot : base.rot,
  };
}

/**
 * Sample absolute local poses at normalized progress.
 * For looping clips, `progress` wraps via frac; for one-shot, clamps to [0,1].
 */
export function sampleClip(
  clip: Clip,
  progress: number,
): Partial<Record<JointId, JointPoseDelta>> {
  let t = progress;
  if (clip.loop) {
    t = ((t % 1) + 1) % 1;
  } else {
    t = Math.min(1, Math.max(0, t));
  }

  const keys = clip.keys;
  if (keys.length === 0) return {};
  if (keys.length === 1) return { ...keys[0]!.joints };

  let i = 0;
  while (i < keys.length - 1 && keys[i + 1]!.t < t) i++;
  const a = keys[i]!;
  const b = keys[Math.min(i + 1, keys.length - 1)]!;
  const span = b.t - a.t;
  const u = span <= 1e-6 ? 0 : (t - a.t) / span;

  const out: Partial<Record<JointId, JointPoseDelta>> = {};
  const jointSet = new Set<JointId>([
    ...(Object.keys(a.joints) as JointId[]),
    ...(Object.keys(b.joints) as JointId[]),
  ]);

  for (const id of jointSet) {
    const da = a.joints[id];
    const db = b.joints[id];
    const delta: JointPoseDelta = {};
    if (da?.rot !== undefined || db?.rot !== undefined) {
      delta.rot = lerp(da?.rot ?? db?.rot ?? 0, db?.rot ?? da?.rot ?? 0, u);
    }
    if (da?.x !== undefined || db?.x !== undefined) {
      delta.x = lerp(da?.x ?? 0, db?.x ?? 0, u);
    }
    if (da?.y !== undefined || db?.y !== undefined) {
      delta.y = lerp(da?.y ?? 0, db?.y ?? 0, u);
    }
    out[id] = delta;
  }
  return out;
}

/** Resolve deltas against default local poses → absolute local poses. */
export function resolvePoses(
  deltas: Partial<Record<JointId, JointPoseDelta>>,
): Record<JointId, JointPose> {
  const out = {} as Record<JointId, JointPose>;
  for (const id of JOINT_IDS) {
    out[id] = mergeDelta(DEFAULT_LOCAL_POSES[id], deltas[id]);
  }
  return out;
}

/**
 * Plays state clips; call `sample(nowMs)` each frame for joint deltas
 * (relative overrides; use `resolvePoses` for absolute locals).
 */
export class AnimationPlayer {
  private state: PetState = "idle";
  private startedAt = 0;

  setState(state: PetState, nowMs: number): void {
    if (state === this.state) return;
    this.state = state;
    this.startedAt = nowMs;
  }

  getState(): PetState {
    return this.state;
  }

  sample(nowMs: number): Partial<Record<JointId, JointPoseDelta>> {
    const clip = CLIP_BY_STATE[this.state];
    const elapsed = Math.max(0, nowMs - this.startedAt);
    const progress = clip.durationMs > 0 ? elapsed / clip.durationMs : 0;
    return sampleClip(clip, progress);
  }

  sampleResolved(nowMs: number): Record<JointId, JointPose> {
    return resolvePoses(this.sample(nowMs));
  }
}
