export class InputHandler {
  constructor() {
    this.keys = {
      left: false,
      right: false,
      down: false,
      jump: false,
      shoot: false,
      dash: false
    };

    this.justPressed = {
      jump: false,
      dash: false,
      down: false
    };

    this.initTouchControls();
    this.initKeyboardControls();
  }

  pressAction(action, btnEl = null) {
    if (!this.keys[action] && action in this.justPressed) {
      this.justPressed[action] = true;
    }
    this.keys[action] = true;
    if (btnEl) btnEl.classList.add("active");
  }

  releaseAction(action, btnEl = null) {
    this.keys[action] = false;
    if (btnEl) btnEl.classList.remove("active");
  }

  endFrame() {
    this.justPressed.jump = false;
    this.justPressed.dash = false;
    this.justPressed.down = false;
  }

  initTouchControls() {
    const buttons = document.querySelectorAll(".ctrl-btn");

    buttons.forEach((btn) => {
      const action = btn.dataset.action;

      const onDown = (e) => {
        e.preventDefault();
        this.pressAction(action, btn);
      };

      const onUp = (e) => {
        e.preventDefault();
        this.releaseAction(action, btn);
      };

      btn.addEventListener("touchstart", onDown, { passive: false });
      btn.addEventListener("touchend", onUp, { passive: false });
      btn.addEventListener("touchcancel", onUp, { passive: false });

      btn.addEventListener("mousedown", onDown);
      btn.addEventListener("mouseup", onUp);
      btn.addEventListener("mouseleave", onUp);
    });
  }

  initKeyboardControls() {
    window.addEventListener("keydown", (e) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") this.pressAction("left");
      if (e.code === "ArrowRight" || e.code === "KeyD") this.pressAction("right");
      if (e.code === "ArrowDown" || e.code === "KeyS") this.pressAction("down");
      if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") this.pressAction("jump");
      if (e.code === "KeyZ" || e.code === "KeyJ") this.pressAction("shoot");
      if (e.code === "ShiftLeft" || e.code === "KeyX" || e.code === "KeyK") this.pressAction("dash");
    });

    window.addEventListener("keyup", (e) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") this.releaseAction("left");
      if (e.code === "ArrowRight" || e.code === "KeyD") this.releaseAction("right");
      if (e.code === "ArrowDown" || e.code === "KeyS") this.releaseAction("down");
      if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") this.releaseAction("jump");
      if (e.code === "KeyZ" || e.code === "KeyJ") this.releaseAction("shoot");
      if (e.code === "ShiftLeft" || e.code === "KeyX" || e.code === "KeyK") this.releaseAction("dash");
    });
  }
}
