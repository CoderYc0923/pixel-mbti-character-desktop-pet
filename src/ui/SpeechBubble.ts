import { speechBubbleBottomPx } from "../pet/procedural/ProceduralPet";
import { VIEW_H } from "../pet/viewport";

const HEAD_GAP_PX = 28;

/** Crisp DOM speech bubble positioned above the pet head. */
export class SpeechBubble {
  private readonly el: HTMLDivElement;
  private muted = false;
  private bubblesEnabled = true;

  constructor(parent: HTMLElement) {
    this.el = document.createElement("div");
    this.el.className = "speech-bubble";
    this.el.setAttribute("role", "status");
    this.el.hidden = true;
    this.el.style.bottom = `${speechBubbleBottomPx(VIEW_H, HEAD_GAP_PX)}px`;
    parent.appendChild(this.el);
  }

  /** Gate visibility from config (mute / bubbles toggle). */
  setFlags(opts: { muted?: boolean; bubblesEnabled?: boolean }): void {
    if (opts.muted !== undefined) this.muted = opts.muted;
    if (opts.bubblesEnabled !== undefined) this.bubblesEnabled = opts.bubblesEnabled;
    if (this.muted || !this.bubblesEnabled) this.hide();
  }

  show(text: string): void {
    if (this.muted || !this.bubblesEnabled || !text) {
      this.hide();
      return;
    }
    this.el.textContent = text;
    this.el.hidden = false;
  }

  hide(): void {
    this.el.hidden = true;
    this.el.textContent = "";
  }
}
