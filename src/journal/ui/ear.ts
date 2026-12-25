// The ear: a tap and the meadow is heard. Nothing of the sound is downloaded before that.
import type { Scene } from '../sound/hear.ts';

type Chorus = (typeof import('../sound/chorus.ts'))['chorus'];

export interface EarNeeds {
  /** what is to be heard now, or null outside a meadow */
  scene(): Scene | null;
  /** a line for the visitor when it cannot play */
  tell(text: string): void;
  /** for the test */
  load?(): Promise<Chorus>;
}

export class Ear {
  private readonly el: HTMLButtonElement;
  private readonly needs: EarNeeds;
  private chorus: Chorus | null = null;
  private loading: Promise<Chorus> | null = null;
  /** the visitor asked for it; it may still be on its way */
  private wanted = false;
  /** the browser has let it start */
  private started = false;

  constructor(el: HTMLButtonElement, needs: EarNeeds) {
    this.el = el;
    this.needs = needs;
    this.show();
    // A phone lets sound start only inside a tap. The finger landing gives the download a head start on that.
    el.addEventListener('pointerdown', () => this.load().catch(() => {}));
    el.addEventListener('click', () => {
      // asked for but never allowed to start: this tap is the permission, not a "stop"
      if (this.wanted && (this.started || !this.chorus)) this.quiet();
      else void this.listen();
    });
    addEventListener('pagehide', () => this.quiet()); // a page merely hidden is hushed, and brought back, by chorus.ts itself
  }

  /** After anything that changes the scene, as often as you like: also hides the button, and the sound, outside a meadow. */
  refresh(): void {
    const scene = this.needs.scene();
    this.el.hidden = scene === null;
    if (scene) this.chorus?.scene(scene);
    else this.quiet();
  }

  private load(): Promise<Chorus> {
    this.loading ??= (this.needs.load?.() ?? import('../sound/chorus.ts').then((m) => m.chorus)).then(
      (chorus) => (this.chorus = chorus),
      (e: unknown) => {
        this.loading = null; // the next tap really tries again
        throw e;
      },
    );
    return this.loading;
  }

  private async listen(): Promise<void> {
    this.wanted = true;
    this.show();
    let chorus = this.chorus;
    if (!chorus) {
      try {
        chorus = await this.load();
      } catch {
        if (!this.wanted) return;
        this.quiet();
        return this.needs.tell('The sound could not load. Check your connection and try again.');
      }
      if (!this.wanted) return; // left, or tapped again, while it was on its way
    }
    const scene = this.needs.scene();
    if (scene) chorus.scene(scene);
    // When the tap was too long ago this settles only once another touch has woken the sound.
    const started = await chorus.on();
    if (!this.wanted) return;
    this.started = started;
    if (chorus.playing) return;
    this.quiet();
    this.needs.tell('This browser cannot play the meadow.');
  }

  private quiet(): void {
    this.wanted = this.started = false;
    this.chorus?.off();
    this.show();
  }

  private show(): void {
    this.el.setAttribute('aria-pressed', String(this.wanted));
  }
}
