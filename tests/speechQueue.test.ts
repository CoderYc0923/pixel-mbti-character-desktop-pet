import { describe, it, expect } from "vitest";
import { SpeechQueue } from "../src/speech/SpeechQueue";
import type { SpeechRequest } from "../src/app/types";

function req(partial: Partial<SpeechRequest> & Pick<SpeechRequest, "id" | "priority" | "text">): SpeechRequest {
  return {
    personality: "intj",
    source: "chatter",
    durationMs: 1000,
    ...partial,
  } as SpeechRequest;
}

describe("SpeechQueue", () => {
  it("plays one line at a time", () => {
    const q = new SpeechQueue();
    q.enqueue(req({ id: "a", priority: 4, text: "hi", durationMs: 1000 }), 0);
    expect(q.tick(0)?.id).toBe("a");
    expect(q.tick(500)?.id).toBe("a");
    expect(q.tick(1000)).toBeNull();
  });

  it("preempts chatter with grab", () => {
    const q = new SpeechQueue();
    q.enqueue(req({ id: "c", priority: 4, text: "chatter", durationMs: 5000, source: "chatter" }), 0);
    q.tick(0);
    q.enqueue(req({ id: "g", priority: 2, text: "grab", durationMs: 1000, source: "grab" }), 10);
    expect(q.tick(10)?.id).toBe("g");
  });

  it("defers chatter enqueued during cooldown until cooldown ends", () => {
    const q = new SpeechQueue();
    q.enqueue(req({ id: "c", priority: 4, text: "chatter", durationMs: 5000, source: "chatter" }), 0);
    q.tick(0);
    q.enqueue(req({ id: "g", priority: 2, text: "grab", durationMs: 1000, source: "grab" }), 10);
    expect(q.tick(10)?.id).toBe("g");

    q.enqueue(req({ id: "c2", priority: 4, text: "later chatter", durationMs: 1000, source: "chatter" }), 500);
    expect(q.tick(500)?.id).toBe("g");
    expect(q.tick(1010)).toBeNull();
    expect(q.tick(1500)).toBeNull();
    expect(q.tick(2509)).toBeNull();
    expect(q.tick(2510)?.id).toBe("c2");
  });
});
