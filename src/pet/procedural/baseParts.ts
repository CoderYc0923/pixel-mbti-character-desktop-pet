import type { PetGender } from "../../app/types";
import type { BasePartSet, PixelPart } from "./partTypes";
import { metricsForGender, type YyhBodyMetrics } from "./yyhMetrics";

function eyeColumns(m: YyhBodyMetrics): { left: number; right: number } {
  const span = m.eye.w + m.eye.gap + m.eye.w;
  const pad = Math.floor((m.head.w - span) / 2);
  return { left: pad, right: pad + m.eye.w + m.eye.gap };
}

function buildHead(m: YyhBodyMetrics, gender: PetGender): PixelPart {
  const { left, right } = eyeColumns(m);
  const rows: string[] = [];

  for (let r = 0; r < m.head.h; r++) {
    let row = "";
    for (let c = 0; c < m.head.w; c++) {
      const inEyeBand = r >= m.eye.fromTop && r < m.eye.fromTop + m.eye.h;
      const isEye = inEyeBand && (c === left || c === right);
      row += isEye ? "8" : "1";
    }
    rows.push(row);
  }

  if (gender === "female") {
    const last = rows[rows.length - 1]!;
    rows[rows.length - 1] =
      "0" + last.slice(1, last.length - 1) + "0";
  }

  return { w: m.head.w, rows };
}

function buildTorso(m: YyhBodyMetrics): PixelPart {
  const row = "1".repeat(m.body.w);
  return { w: m.body.w, rows: Array.from({ length: m.body.h }, () => row) };
}

function buildArm(m: YyhBodyMetrics): PixelPart {
  const rows = Array.from({ length: m.arm.h + m.hand.h }, () => "1");
  return { w: m.arm.w, rows };
}

function buildLeg(m: YyhBodyMetrics): PixelPart {
  const shaft = "1".repeat(m.leg.w);
  const rows = [
    ...Array.from({ length: m.leg.h }, () => shaft),
    "1".repeat(m.leg.w),
  ];
  return { w: m.leg.w, rows };
}

export function getBaseParts(gender: PetGender): BasePartSet {
  const m = metricsForGender(gender);
  return {
    head: buildHead(m, gender),
    torso: buildTorso(m),
    arm: buildArm(m),
    leg: buildLeg(m),
  };
}
