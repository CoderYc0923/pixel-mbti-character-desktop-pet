import { Application, Assets, Sprite, Texture } from "pixi.js";
import type { MbtiId, PetState } from "../app/types";

const VIEW_W = 160;
const VIEW_H = 200;
const DISPLAY_HEIGHT = 120;

const STATE_FRAME: Record<PetState, string> = {
  idle: "idle_00.png",
  walk: "walk_00.png",
  grabbed: "grab_00.png",
  release: "release_00.png",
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
    this.personality = id;
    this.stateTextures.clear();

    const base = `/characters/${id}`;
    const portrait = (await tryLoad(`${base}/portrait.png`)) ?? Texture.EMPTY;
    const idle = (await tryLoad(`${base}/idle_00.png`)) ?? portrait;

    this.portrait = portrait;
    this.idle = idle;
    this.stateTextures.set("idle", idle);

    // Prefetch known frames; missing ones fall back to idle/portrait in setState.
    for (const state of Object.keys(STATE_FRAME) as PetState[]) {
      if (state === "idle") continue;
      const tex = await tryLoad(`${base}/${STATE_FRAME[state]}`);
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
