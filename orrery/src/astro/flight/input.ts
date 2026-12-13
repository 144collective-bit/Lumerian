// Flight controls: keyboard, mouse and touch, read into one steering state. Drag on the sky steers (a click still picks
// a body); the on-screen stick and throttle on a phone feed the same state. A gamepad would be one more source here.
export interface Steer { pitch: number; yaw: number; roll: number }
export interface InputActions {
  gear: (dir: 1 | -1) => void;          // W / S, wheel
  throttle: (u: number) => void;        // phone slider: 0 (stop) to 1 (1000c)
  brake: () => void;                    // Space
  autopilot: () => void;                // F
  view: () => void;                     // C
  target: (dir: 1 | -1) => void;        // Tab / Shift+Tab
  leave: () => void;                    // Esc
  relativity: () => void;               // R
  warp: () => void;                     // V
  steered: () => void;                  // any manual steering, which hands control back from the autopilot
}

export class Input {
  steer: Steer = { pitch: 0, yaw: 0, roll: 0 };
  private keys = new Set<string>();
  private drag?: { id: number; x: number; y: number; dx: number; dy: number };
  private stick: Steer = { pitch: 0, yaw: 0, roll: 0 };
  private off: (() => void)[] = [];

  constructor(private canvas: HTMLElement, private act: InputActions) {
    const on = <K extends keyof WindowEventMap>(t: EventTarget, k: K, f: (e: WindowEventMap[K]) => void, o?: AddEventListenerOptions) => {
      t.addEventListener(k, f as EventListener, o); this.off.push(() => t.removeEventListener(k, f as EventListener, o));
    };
    on(window, 'keydown', (e) => this.key(e, true));
    on(window, 'keyup', (e) => this.key(e, false));
    on(window, 'blur', () => { this.keys.clear(); this.drag = undefined; });
    on(canvas, 'pointerdown', (e) => {
      if (e.button !== 0 || e.pointerType === 'touch') return;
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
    });
    on(window, 'pointermove', (e) => { if (this.drag && e.pointerId === this.drag.id) { this.drag.dx = e.clientX - this.drag.x; this.drag.dy = e.clientY - this.drag.y; } });
    on(window, 'pointerup', (e) => { if (this.drag && e.pointerId === this.drag.id) this.drag = undefined; });
    on(canvas, 'wheel', (e) => { e.preventDefault(); this.act.gear(e.deltaY < 0 ? 1 : -1); }, { passive: false });
  }

  private key(e: KeyboardEvent, down: boolean) {
    if ((e.target as HTMLElement)?.closest?.('input, select, textarea')) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const held = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'q', 'e', 'i', 'j', 'k', 'l'];
    if (held.includes(k.toLowerCase())) { e.preventDefault(); down ? this.keys.add(k.toLowerCase()) : this.keys.delete(k.toLowerCase()); return; }
    if (!down || e.repeat && !['w', 's'].includes(k)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    switch (k) {
      case 'w': this.act.gear(1); break;
      case 's': this.act.gear(-1); break;
      case ' ': e.preventDefault(); this.act.brake(); break;
      case 'f': this.act.autopilot(); break;
      case 'c': this.act.view(); break;
      case 'r': this.act.relativity(); break;
      case 'v': this.act.warp(); break;
      case 'Tab': e.preventDefault(); this.act.target(e.shiftKey ? -1 : 1); break;
      case 'Escape': this.act.leave(); break;
      default: return;
    }
  }

  /** The phone's stick: x and y from -1 to 1. */
  setStick(x: number, y: number) { this.stick = { pitch: -y, yaw: -x, roll: 0 }; }

  /** Read the steering for this frame, each axis from -1 to 1. */
  read(): Steer {
    const k = this.keys, ax = (a: string, b: string) => (k.has(a) ? 1 : 0) - (k.has(b) ? 1 : 0);
    let pitch = ax('arrowup', 'arrowdown') + ax('i', 'k'), yaw = ax('arrowleft', 'arrowright') + ax('j', 'l');
    const roll = ax('q', 'e');
    if (this.drag) { pitch += -this.drag.dy / 140; yaw += -this.drag.dx / 140; }
    pitch += this.stick.pitch; yaw += this.stick.yaw;
    const c = (v: number) => Math.max(-1, Math.min(1, v));
    this.steer = { pitch: c(pitch), yaw: c(yaw), roll: c(roll) };
    if (Math.abs(this.steer.pitch) + Math.abs(this.steer.yaw) + Math.abs(this.steer.roll) > 0.05) this.act.steered();
    return this.steer;
  }

  dispose() { for (const f of this.off) f(); this.off = []; }
}
