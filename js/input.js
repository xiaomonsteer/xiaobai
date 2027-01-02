// Input abstraction: keyboard + on-screen buttons -> {left, right, jump, crouch}.
// Hold-to-run is the core mechanic; jump is a tap (ArrowUp/W/Space or the
// Jump button), buffered in logic.js. Space used to mean run; it is jump
// now that Level 2 needs it (hold ▶ / ArrowRight still runs).
export class Input {
  constructor({ leftBtn, rightBtn, jumpBtn, crouchBtn, onFirstTouch } = {}) {
    this.keys = { left: false, right: false, jump: false, crouch: false };
    this.touch = { left: false, right: false, jump: false, crouch: false };
    this.onFirstTouch = onFirstTouch;
    const keyMap = {
      ArrowLeft: "left", KeyA: "left",
      ArrowRight: "right", KeyD: "right",
      ArrowUp: "jump", KeyW: "jump", Space: "jump",
      ArrowDown: "crouch", KeyS: "crouch",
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
      this.keys.left = this.keys.right = this.keys.jump = this.keys.crouch = false;
      this.touch.left = this.touch.right = this.touch.jump = this.touch.crouch = false;
      this.syncButtons();
    });
    this.buttons = { left: leftBtn, right: rightBtn, jump: jumpBtn, crouch: crouchBtn };
    for (const side of ["left", "right", "jump", "crouch"]) {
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
    for (const side of ["left", "right", "jump", "crouch"])
      this.buttons[side]?.classList.toggle("held", this.touch[side]);
  }
  read() {
    return {
      left: this.keys.left || this.touch.left,
      right: this.keys.right || this.touch.right,
      jump: this.keys.jump || this.touch.jump,
      crouch: this.keys.crouch || this.touch.crouch,
    };
  }
}
