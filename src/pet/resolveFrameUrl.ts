import type { MbtiId } from "../app/types";

function frameFilename(action: string, index: number): string {
  return `${action}_${String(index).padStart(2, "0")}.png`;
}

/** Ordered candidates: requested frame → idle_00 → portrait.
 * @deprecated Runtime pet uses procedural skeleton skins; kept for legacy tests / tooling.
 */
export function getFrameFallbackUrls(
  personality: MbtiId,
  action: string,
  index: number,
): readonly string[] {
  const base = `/characters/${personality}`;
  const primary = `${base}/${frameFilename(action, index)}`;
  const idle = `${base}/idle_00.png`;
  const portrait = `${base}/portrait.png`;

  const urls: string[] = [primary];
  if (primary !== idle) urls.push(idle);
  if (idle !== portrait) urls.push(portrait);
  return urls;
}

/** Primary frame URL for personality/action/index (first fallback candidate). */
export function resolveFrameUrl(
  personality: MbtiId,
  action: string,
  index: number,
): string {
  return getFrameFallbackUrls(personality, action, index)[0]!;
}
