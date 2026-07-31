import { Application, Container, Rectangle } from "pixi.js";
import type { MbtiId, PetGender, PetState, SampleOutfitId } from "../app/types";
import { ProceduralPet } from "./procedural/ProceduralPet";
import { PET_ROOT_OFFSET_Y, VIEW_H, VIEW_W } from "./viewport";

/**
 * Pet display facade: procedural skeleton pet (no runtime action PNGs).
 * Keep setState / setFacing / setPersonality / setGender for FSM, roam, and drag.
 */
export class PetRenderer {
  private readonly procedural: ProceduralPet;
  private personality: MbtiId = "intj";
  private gender: PetGender = "male";
  private outfitId: SampleOutfitId = "yusuke";
  private state: PetState = "idle";

  private constructor(private readonly app: Application) {
    this.procedural = new ProceduralPet();
    this.procedural.root.x = VIEW_W / 2;
    this.procedural.root.y = VIEW_H - PET_ROOT_OFFSET_Y;
    // hitArea stays in model pixels (set inside ProceduralPet); scaled with root
    this.app.stage.eventMode = "static";
    this.app.stage.hitArea = new Rectangle(0, 0, VIEW_W, VIEW_H);
    this.app.stage.addChild(this.procedural.root);
  }

  /** Interactive target for drag/grab (Container, not PNG Sprite). */
  getInteractive(): Container {
    return this.procedural.getInteractive();
  }

  /** @deprecated Use getInteractive(); kept for call-site compatibility. */
  getSprite(): Container {
    return this.getInteractive();
  }

  static async create(app: Application): Promise<PetRenderer> {
    return new PetRenderer(app);
  }

  async setPersonality(id: MbtiId): Promise<void> {
    this.personality = id;
    this.procedural.setPersonality(id);
  }

  setGender(gender: PetGender): void {
    this.gender = gender;
    this.procedural.setGender(gender);
  }

  setOutfit(id: SampleOutfitId): void {
    this.outfitId = id;
    this.procedural.setOutfit(id);
    this.gender = this.procedural.getGender();
  }

  setState(state: PetState): void {
    this.state = state;
    this.procedural.setState(state, performance.now());
  }

  setFacing(dir: 1 | -1): void {
    this.procedural.setFacing(dir);
  }

  getPersonality(): MbtiId {
    return this.personality;
  }

  getGender(): PetGender {
    return this.gender;
  }

  getOutfit(): SampleOutfitId {
    return this.outfitId;
  }

  getState(): PetState {
    return this.state;
  }

  /** Advance skeleton animation; call from the app ticker. */
  tick(nowMs: number = performance.now()): void {
    this.procedural.tick(nowMs);
  }
}
