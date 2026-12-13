// js/controls.js — Joystick flotante táctil, teclado, orientación horizontal y pantalla completa

class InputController {
  constructor(options = {}) {
    this.appStage = options.appStage;
    this.canvas = options.canvas;
    this.joyBase = options.joyBase;
    this.joyKnob = options.joyKnob;
    this.getGameState = options.getGameState || (() => "hub");
    this.onResize = options.onResize || (() => {});

    this.isPortraitRotated = false;
    this.mouseJoyDown = false;

    this.keyInput = { left: false, right: false, up: false, down: false, jump: false, shoot: false, swap: false };
    this.touchInput = { jump: false, shoot: false, swap: false };
    this.joyState = {
      active: false,
      touchId: null,
      originX: 0,
      originY: 0,
      moveX: 0,
      turnDir: 0,
      aimAngle: 0,
      hasAim: false,
      down: false
    };

    this._bindEvents();
  }

  getStageSize() {
    const vw = Math.max(200, window.innerWidth || 800);
    const vh = Math.max(200, window.innerHeight || 450);
    if (vh > vw) {
      return { width: vh, height: vw, rotated: true };
    }
    return { width: vw, height: vh, rotated: false };
  }

  applyForcedLandscapeLayout() {
    const stage = this.getStageSize();
    this.isPortraitRotated = stage.rotated;
    if (this.appStage) {
      this.appStage.classList.toggle("forced-landscape", this.isPortraitRotated);
    }
    return stage;
  }

  toStageCoords(clientX, clientY) {
    if (!this.isPortraitRotated) {
      return { x: clientX, y: clientY };
    }
    const vw = window.innerWidth || 360;
    return {
      x: clientY,
      y: vw - clientX
    };
  }

  lockLandscapeOrientation() {
    try {
      if (screen.orientation && typeof screen.orientation.lock === "function") {
        screen.orientation.lock("landscape").catch(() => {});
      } else if (typeof screen.lockOrientation === "function") {
        screen.lockOrientation("landscape");
      } else if (typeof screen.mozLockOrientation === "function") {
        screen.mozLockOrientation("landscape");
      } else if (typeof screen.msLockOrientation === "function") {
        screen.msLockOrientation("landscape");
      }
    } catch (_) {}
  }

  isFullscreenActive() {
    return Boolean(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement
    );
  }

  enterFullScreen() {
    this.lockLandscapeOrientation();
    if (this.isFullscreenActive()) return;
    const el = document.documentElement;
    try {
      const req =
        el.requestFullscreen ||
        el.webkitRequestFullscreen ||
        el.mozRequestFullScreen ||
        el.msRequestFullscreen;
      if (typeof req === "function") {
        const p = req.call(el);
        if (p && typeof p.then === "function") {
          p.then(() => {
            this.lockLandscapeOrientation();
            setTimeout(() => this.onResize(), 60);
          }).catch(() => {});
        } else {
          this.lockLandscapeOrientation();
          setTimeout(() => this.onResize(), 60);
        }
      }
    } catch (_) {}
  }

  toggleFullScreen() {
    if (this.isFullscreenActive()) {
      const exit =
        document.exitFullscreen ||
        document.webkitExitFullscreen ||
        document.mozCancelFullScreen ||
        document.msExitFullscreen;
      if (typeof exit === "function") {
        try {
          const p = exit.call(document);
          if (p && typeof p.catch === "function") p.catch(() => {});
        } catch (_) {}
      }
    } else {
      this.enterFullScreen();
    }
  }

  updateJoystickVisual(stageX, stageY) {
    const maxR = 36;
    const rawDx = stageX - this.joyState.originX;
    const rawDy = stageY - this.joyState.originY;
    const dist = Math.hypot(rawDx, rawDy);
    const clamped = Math.min(maxR, dist || 1);
    const knobX = dist > 0 ? (rawDx / dist) * clamped : 0;
    const knobY = dist > 0 ? (rawDy / dist) * clamped : 0;

    if (this.joyKnob) {
      this.joyKnob.style.transform = `translate(${knobX}px, ${knobY}px)`;
    }

    if (Math.abs(rawDx) > 5) {
      this.joyState.turnDir = rawDx > 0 ? 1 : -1;
    }
    this.joyState.moveX = Math.abs(rawDx) > 8 ? Math.max(-1, Math.min(1, rawDx / maxR)) : 0;
    this.joyState.down = rawDy > 26;

    if (dist > 8) {
      this.joyState.hasAim = true;
      const rawAngle = Math.atan2(rawDy, Math.abs(rawDx));
      const step = Math.PI / 4;
      this.joyState.aimAngle = Math.round(rawAngle / step) * step;
    } else {
      this.joyState.hasAim = false;
      this.joyState.aimAngle = 0;
    }
  }

  resetJoystick() {
    this.joyState.active = false;
    this.joyState.touchId = null;
    this.joyState.moveX = 0;
    this.joyState.turnDir = 0;
    this.joyState.aimAngle = 0;
    this.joyState.hasAim = false;
    this.joyState.down = false;
    if (this.joyBase) this.joyBase.style.display = "none";
    if (this.joyKnob) this.joyKnob.style.transform = "translate(0px, 0px)";
  }

  getInput() {
    const keyAxis = (this.keyInput.right ? 1 : 0) - (this.keyInput.left ? 1 : 0);
    const keyVert = (this.keyInput.down ? 1 : 0) - (this.keyInput.up ? 1 : 0);
    const moveX = this.joyState.active ? this.joyState.moveX : keyAxis;
    const turnDir = this.joyState.active && this.joyState.turnDir !== 0 ? this.joyState.turnDir : keyAxis;

    let hasAim = this.joyState.hasAim;
    let aimAngle = this.joyState.aimAngle;

    if (!this.joyState.active && (keyVert !== 0 || keyAxis !== 0)) {
      hasAim = true;
      if (keyVert < 0 && keyAxis === 0) aimAngle = -Math.PI / 2;
      else if (keyVert > 0 && keyAxis === 0) aimAngle = Math.PI / 2;
      else if (keyVert < 0 && keyAxis !== 0) aimAngle = -Math.PI / 4;
      else if (keyVert > 0 && keyAxis !== 0) aimAngle = Math.PI / 4;
      else aimAngle = 0;
    }

    return {
      moveX,
      turnDir,
      hasAim,
      aimAngle,
      left: moveX < -0.15,
      right: moveX > 0.15,
      down: this.keyInput.down || this.joyState.down,
      jump: this.keyInput.jump || this.touchInput.jump,
      shoot: this.keyInput.shoot || this.touchInput.shoot,
      swap: this.keyInput.swap || this.touchInput.swap
    };
  }

  _bindEvents() {
    const autoFs = () => {
      if (!this.isFullscreenActive()) this.enterFullScreen();
      else this.lockLandscapeOrientation();
    };

    window.addEventListener("load", () => this.enterFullScreen());
    window.addEventListener("touchend", autoFs, { capture: true, passive: true });
    window.addEventListener("click", autoFs, { capture: true, passive: true });
    window.addEventListener("keydown", autoFs, { capture: true, passive: true });

    document.addEventListener("fullscreenchange", () => {
      this.lockLandscapeOrientation();
      this.onResize();
    });
    document.addEventListener("webkitfullscreenchange", () => {
      this.lockLandscapeOrientation();
      this.onResize();
    });

    window.addEventListener("resize", () => this.onResize());
    window.addEventListener("orientationchange", () => {
      this.resetJoystick();
      this.lockLandscapeOrientation();
      setTimeout(() => {
        this.onResize();
        this.enterFullScreen();
      }, 80);
    });

    const handleGlobalTouch = (e) => {
      if (this.getGameState() !== "playing") return;
      const targetEl = e.target;
      if (targetEl && (targetEl.closest(".hud-right") || targetEl.closest(".rpg-modal"))) {
        return;
      }

      e.preventDefault();

      const stage = this.getStageSize();
      const nextActions = { jump: false, shoot: false, swap: false };
      let joyStillPressed = false;

      for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i];
        const el = document.elementFromPoint(t.clientX, t.clientY);
        const btn = el ? el.closest("[data-action]") : null;

        if (btn) {
          nextActions[btn.dataset.action] = true;
          continue;
        }

        const pt = this.toStageCoords(t.clientX, t.clientY);

        if (this.joyState.active && t.identifier === this.joyState.touchId) {
          joyStillPressed = true;
          this.updateJoystickVisual(pt.x, pt.y);
        } else if (!this.joyState.active && pt.x < stage.width * 0.58) {
          this.joyState.active = true;
          this.joyState.touchId = t.identifier;
          this.joyState.originX = pt.x;
          this.joyState.originY = pt.y;
          if (this.joyBase) {
            this.joyBase.style.left = `${pt.x}px`;
            this.joyBase.style.top = `${pt.y}px`;
            this.joyBase.style.display = "block";
          }
          joyStillPressed = true;
          this.updateJoystickVisual(pt.x, pt.y);
        }
      }

      if (this.joyState.active && !joyStillPressed) {
        this.resetJoystick();
      }

      Object.assign(this.touchInput, nextActions);
      document.querySelectorAll("[data-action]").forEach((btn) => {
        btn.classList.toggle("active", Boolean(this.touchInput[btn.dataset.action]));
      });
    };

    window.addEventListener("touchstart", handleGlobalTouch, { passive: false });
    window.addEventListener("touchmove", handleGlobalTouch, { passive: false });
    window.addEventListener("touchend", handleGlobalTouch, { passive: false });
    window.addEventListener("touchcancel", handleGlobalTouch, { passive: false });

    if (this.canvas) {
      this.canvas.addEventListener("mousedown", (e) => {
        if (this.getGameState() !== "playing") return;
        const stage = this.getStageSize();
        const pt = this.toStageCoords(e.clientX, e.clientY);
        if (pt.x < stage.width * 0.58) {
          this.mouseJoyDown = true;
          this.joyState.active = true;
          this.joyState.originX = pt.x;
          this.joyState.originY = pt.y;
          if (this.joyBase) {
            this.joyBase.style.left = `${pt.x}px`;
            this.joyBase.style.top = `${pt.y}px`;
            this.joyBase.style.display = "block";
          }
          this.updateJoystickVisual(pt.x, pt.y);
        }
      });
    }

    window.addEventListener("mousemove", (e) => {
      if (this.mouseJoyDown && this.joyState.active) {
        const pt = this.toStageCoords(e.clientX, e.clientY);
        this.updateJoystickVisual(pt.x, pt.y);
      }
    });

    window.addEventListener("mouseup", () => {
      if (this.mouseJoyDown) {
        this.mouseJoyDown = false;
        this.resetJoystick();
      }
    });

    document.querySelectorAll("[data-action]").forEach((btn) => {
      const act = btn.dataset.action;
      btn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        this.touchInput[act] = true;
        btn.classList.add("active");
      });
      const release = () => {
        this.touchInput[act] = false;
        btn.classList.remove("active");
      };
      btn.addEventListener("mouseup", release);
      btn.addEventListener("mouseleave", release);
    });

    window.addEventListener("keydown", (e) => {
      if (document.activeElement && document.activeElement.tagName === "INPUT") return;
      if (e.code === "ArrowLeft" || e.code === "KeyA") this.keyInput.left = true;
      if (e.code === "ArrowRight" || e.code === "KeyD") this.keyInput.right = true;
      if (e.code === "ArrowUp" || e.code === "KeyW") this.keyInput.up = true;
      if (e.code === "ArrowDown" || e.code === "KeyS") this.keyInput.down = true;
      if (e.code === "Space") this.keyInput.jump = true;
      if (e.code === "KeyJ" || e.code === "KeyZ" || e.code === "Enter") this.keyInput.shoot = true;
      if (e.code === "KeyQ" || e.code === "Tab") this.keyInput.swap = true;
    });

    window.addEventListener("keyup", (e) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") this.keyInput.left = false;
      if (e.code === "ArrowRight" || e.code === "KeyD") this.keyInput.right = false;
      if (e.code === "ArrowUp" || e.code === "KeyW") this.keyInput.up = false;
      if (e.code === "ArrowDown" || e.code === "KeyS") this.keyInput.down = false;
      if (e.code === "Space") this.keyInput.jump = false;
      if (e.code === "KeyJ" || e.code === "KeyZ" || e.code === "Enter") this.keyInput.shoot = false;
      if (e.code === "KeyQ" || e.code === "Tab") this.keyInput.swap = false;
    });
  }
}

if (typeof window !== "undefined") {
  window.InputController = InputController;
}
