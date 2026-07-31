import { describe, it, expect, vi } from "vitest";
import { BehaviorFsm } from "../src/pet/BehaviorFsm";
import { Roamer, type WindowBridge } from "../src/pet/Roamer";
import type { PetRenderer } from "../src/pet/PetRenderer";
import type { PetState } from "../src/app/types";

function mockPet() {
  let state: PetState = "idle";
  let facing: 1 | -1 = 1;
  return {
    setState: (s: PetState) => {
      state = s;
    },
    setFacing: (d: 1 | -1) => {
      facing = d;
    },
    getState: () => state,
    getFacing: () => facing,
  } as unknown as PetRenderer & { getFacing: () => 1 | -1 };
}

function mockBridge(overrides?: Partial<WindowBridge>): WindowBridge {
  let x = 100;
  let y = 200;
  return {
    getLogicalPos: async () => ({ x, y }),
    setLogicalPos: async (nx, ny) => {
      x = nx;
      y = ny;
    },
    getWorkAreaLogical: async () => ({
      x: 0,
      y: 0,
      width: 1000,
      height: 800,
    }),
    ...overrides,
  };
}

describe("Roamer", () => {
  it("does not walk when roamEnabled is false", async () => {
    const fsm = new BehaviorFsm();
    const pet = mockPet();
    const setPos = vi.fn();
    const roamer = new Roamer({
      fsm,
      pet,
      getRoamEnabled: () => false,
      bridge: mockBridge({
        setLogicalPos: async (x, y) => setPos(x, y),
      }),
      now: () => 10_000,
      random: () => 0.5,
    });

    roamer.tick(10_000);
    await Promise.resolve();
    expect(fsm.state).toBe("idle");
    expect(setPos).not.toHaveBeenCalled();
  });

  it("starts walk toward a work-area target when enabled", async () => {
    const fsm = new BehaviorFsm();
    const pet = mockPet();
    const roamer = new Roamer({
      fsm,
      pet,
      getRoamEnabled: () => true,
      bridge: mockBridge(),
      now: () => 0,
      random: () => 0.9, // target near right side
    });

    // Force decision time
    roamer.tick(10_000);
    await vi.waitFor(() => expect(fsm.state).toBe("walk"));
    expect(pet.getState()).toBe("walk");
    expect(pet.getFacing()).toBe(1);
  });

  it("no-ops without a window bridge", async () => {
    const fsm = new BehaviorFsm();
    const pet = mockPet();
    const roamer = new Roamer({
      fsm,
      pet,
      getRoamEnabled: () => true,
      bridge: null,
      now: () => 0,
      random: () => 0.5,
    });
    roamer.tick(10_000);
    await Promise.resolve();
    expect(fsm.state).toBe("idle");
  });
});
