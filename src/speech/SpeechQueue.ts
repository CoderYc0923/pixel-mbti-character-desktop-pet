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
