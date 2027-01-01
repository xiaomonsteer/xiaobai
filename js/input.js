// Input abstraction: keyboard + on-screen hold buttons -> {left, right}.
// Hold-to-run is the core mechanic; future actions (jump/duck) add fields here.
export class Input {
  constructor({ leftBtn, rightBtn, onFirstTouch } = {}) {
    this.keys = { left: false, right: false };
    this.touch = { left: false, right: false };
    this.onFirstTouch = onFirstTouch;
    const keyMap = {
      ArrowLeft: "left", KeyA: "left",
      ArrowRight: "right", KeyD: "right", Space: "right",
    };
    window.addEventListener("keydown", (e) => {
      const side = keyMap[e.code];
      if (side) { this.keys[side] = true; e.preventDefault(); this.onFirstTouch?.(); }
    });
    window.addEventListener("keyup", (e) => {
      const side = keyMap[e.code];
      if (side) { this.keys[side] = false; e.preventDefault(); }
    });
    window.addEventListener("blur", () => {
      this.keys.left = this.keys.right = false;
      this.touch.left = this.touch.right = false;
      this.syncButtons();
    });
    this.buttons = { left: leftBtn, right: rightBtn };
    for (const side of ["left", "right"]) {
      const btn = this.buttons[side];
      if (!btn) continue;
      const on = (e) => {
        e.preventDefault();
        this.touch[side] = true;
        try { btn.setPointerCapture?.(e.pointerId); } catch { /* synthetic */ }
        this.onFirstTouch?.();
        this.syncButtons();
      };
      const off = (e) => {
        e.preventDefault();
        this.touch[side] = false;
        this.syncButtons();
      };
      btn.addEventListener("pointerdown", on);
      btn.addEventListener("pointerup", off);
      btn.addEventListener("pointercancel", off);
      btn.addEventListener("contextmenu", (e) => e.preventDefault());
    }
  }
  syncButtons() {
    for (const side of ["left", "right"])
      this.buttons[side]?.classList.toggle("held", this.touch[side]);
  }
  read() {
    return {
      left: this.keys.left || this.touch.left,
      right: this.keys.right || this.touch.right,
    };
  }
}
