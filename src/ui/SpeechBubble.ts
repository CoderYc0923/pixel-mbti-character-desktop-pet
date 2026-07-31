/** Crisp DOM speech bubble positioned above the pet sprite. */
export class SpeechBubble {
  private readonly el: HTMLDivElement;
  private muted = false;
  private bubblesEnabled = true;

  constructor(parent: HTMLElement) {
    this.el = document.createElement("div");
    this.el.className = "speech-bubble";
    this.el.setAttribute("role", "status");
    this.el.hidden = true;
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
