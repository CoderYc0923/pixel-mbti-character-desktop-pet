import type { SpeechRequest } from "../app/types";

/** priority: smaller number wins (1=release … 4=chatter) */
export class SpeechQueue {
  private _current: SpeechRequest | null = null;
  private endsAt = 0;
  private cooldownUntil = 0;
  private pending: SpeechRequest[] = [];

  get current(): SpeechRequest | null {
    return this._current;
  }

  enqueue(req: SpeechRequest, now: number): void {
    if (this._current && req.priority < this._current.priority) {
      this._current = req;
      this.endsAt = now + req.durationMs;
      this.cooldownUntil = this.endsAt + 1500;
      this.pending = this.pending.filter((p) => p.priority < req.priority);
      return;
    }
    this.pending.push(req);
    this.pending.sort((a, b) => a.priority - b.priority);
  }

  tick(now: number): SpeechRequest | null {
    if (this._current && now >= this.endsAt) this._current = null;

    if (!this._current && this.pending.length) {
      const next = this.pending[0];
      if (next.source === "chatter" && now < this.cooldownUntil) {
        return null;
      }
      this.pending.shift();
      this._current = next;
      this.endsAt = now + next.durationMs;
    }
    return this._current;
  }
}
