import { Application, Assets, Sprite, Texture } from "pixi.js";
import type { MbtiId, PetState } from "../app/types";
import { getFrameFallbackUrls } from "./resolveFrameUrl";

const VIEW_W = 160;
const VIEW_H = 200;
const DISPLAY_HEIGHT = 120;

const STATE_ACTION: Record<PetState, string> = {
  idle: "idle",
  walk: "walk",
  grabbed: "grab",
  release: "release",
};

async function tryLoad(url: string): Promise<Texture | null> {
  try {
    const texture = await Assets.load<Texture>(url);
    if (texture?.source) {
      texture.source.scaleMode = "nearest";
    }
    return texture;
  } catch {
    return null;
  }
}

async function loadFirstAvailable(
  urls: readonly string[],
): Promise<Texture | null> {
  for (const url of urls) {
    const texture = await tryLoad(url);
    if (texture) return texture;
  }
  return null;
}

/** Pixi sprite shell for the pet: personality textures, state swap, facing. */
export class PetRenderer {
  private readonly sprite: Sprite;
  private personality: MbtiId = "intj";
  private state: PetState = "idle";
  private facing: 1 | -1 = 1;
  private portrait: Texture = Texture.EMPTY;
  private idle: Texture = Texture.EMPTY;
  private stateTextures = new Map<PetState, Texture>();

  private constructor(private readonly app: Application) {
    this.sprite = new Sprite(Texture.EMPTY);
    this.sprite.anchor.set(0.5, 1);
    this.sprite.x = VIEW_W / 2;
    this.sprite.y = VIEW_H;
    this.sprite.eventMode = "static";
    this.sprite.cursor = "grab";
    this.app.stage.eventMode = "static";
    this.app.stage.addChild(this.sprite);
  }

  /** Hit target for drag/grab pointer wiring. */
  getSprite(): Sprite {
    return this.sprite;
  }

  static async create(app: Application): Promise<PetRenderer> {
    return new PetRenderer(app);
  }

  async setPersonality(id: MbtiId): Promise<void> {
    // Feet stay at bottom-center: anchor (0.5, 1) and sprite x/y are unchanged.
    this.personality = id;
    this.stateTextures.clear();

    const portrait =
      (await tryLoad(`/characters/${id}/portrait.png`)) ?? Texture.EMPTY;

    const idle = (await loadFirstAvailable(getFrameFallbackUrls(id, "idle", 0))) ?? portrait;

    this.portrait = portrait;
    this.idle = idle;
    this.stateTextures.set("idle", idle);

    for (const state of Object.keys(STATE_ACTION) as PetState[]) {
      if (state === "idle") continue;
      const tex = await loadFirstAvailable(
        getFrameFallbackUrls(id, STATE_ACTION[state], 0),
      );
      if (tex) this.stateTextures.set(state, tex);
    }

    this.applyTexture();
  }

  setState(state: PetState): void {
    this.state = state;
    this.applyTexture();
  }

  setFacing(dir: 1 | -1): void {
    this.facing = dir;
    this.applyScale();
  }

  getPersonality(): MbtiId {
    return this.personality;
  }

  getState(): PetState {
    return this.state;
  }

  private applyTexture(): void {
    const tex =
      this.stateTextures.get(this.state) ??
      this.idle ??
      this.portrait ??
      Texture.EMPTY;
    this.sprite.texture = tex;
    this.applyScale();
  }

  private applyScale(): void {
    const h = this.sprite.texture.height;
    if (!h) {
      this.sprite.scale.set(this.facing, 1);
      return;
    }
    const s = DISPLAY_HEIGHT / h;
    this.sprite.scale.set(this.facing * s, s);
  }
}
