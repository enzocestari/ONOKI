// js/vfx.js — Efectos visuales, partículas, rayos Tesla, explosiones y textos flotantes

class VFXManager {
  constructor() {
    this.particles = [];
    this.explosions = [];
    this.lightningArcs = [];
    this.levelUpEffects = [];
    this.floatingTexts = [];
    this.shakeTimer = 0;
  }

  clear() {
    this.particles.length = 0;
    this.explosions.length = 0;
    this.lightningArcs.length = 0;
    this.levelUpEffects.length = 0;
    this.floatingTexts.length = 0;
    this.shakeTimer = 0;
  }

  triggerShake(frames = 8) {
    this.shakeTimer = Math.max(this.shakeTimer, frames);
  }

  addFloatingText(x, y, text, color = "#ffffff") {
    this.floatingTexts.push({ x, y, text, color, life: 45 });
  }

  spawnExplosion(x, y, color = "#fb923c", count = 12) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 1.5 + Math.random() * 4.2;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 2.5 + Math.random() * 3,
        color,
        life: 24 + Math.random() * 12
      });
    }
  }

  addShockwaveRing(x, y, maxRadius, isPower = false) {
    this.explosions.push({
      x,
      y,
      radius: 14,
      maxRadius,
      isPower: Boolean(isPower),
      life: 20,
      maxLife: 20
    });
  }

  addLightningArc(x1, y1, x2, y2, thickness = 3) {
    this.lightningArcs.push({ x1, y1, x2, y2, thickness, life: 9 });
  }

  triggerNeonLevelUp(cx, cy) {
    const starColors = ["#22d3ee", "#facc15", "#ffffff", "#38bdf8", "#a855f7"];
    const stars = [];
    for (let i = 0; i < 20; i++) {
      const ang = (Math.PI * 2 * i) / 20 + (Math.random() - 0.5) * 0.25;
      const spd = 2.0 + Math.random() * 4.4;
      stars.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.8,
        size: 5 + Math.random() * 6,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.22,
        color: starColors[i % starColors.length]
      });
    }
    this.levelUpEffects.push({
      x: cx,
      y: cy,
      life: 48,
      maxLife: 48,
      stars
    });
  }

  update(isPlaying) {
    if (isPlaying && this.shakeTimer > 0) {
      this.shakeTimer--;
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 0.8;
      ft.life--;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    if (!isPlaying) return;

    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.radius += (ex.maxRadius - ex.radius) * 0.35;
      ex.life--;
      if (ex.life <= 0) this.explosions.splice(i, 1);
    }

    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      this.lightningArcs[i].life--;
      if (this.lightningArcs[i].life <= 0) this.lightningArcs.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.life--;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
  }

  drawFourPointStar(ctx, x, y, outerR, innerR, rotation, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (Math.PI * i) / 4;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.restore();
  }

  drawLevelUpEffects(ctx) {
    for (let i = this.levelUpEffects.length - 1; i >= 0; i--) {
      const fx = this.levelUpEffects[i];
      const progress = 1 - fx.life / fx.maxLife;
      const alpha = Math.max(0, fx.life / fx.maxLife);

      ctx.save();
      const pillarW = 46 * (1 - progress * 0.35);
      const grad = ctx.createLinearGradient(fx.x, fx.y - 140, fx.x, fx.y + 30);
      grad.addColorStop(0, "rgba(34, 211, 238, 0)");
      grad.addColorStop(0.5, `rgba(34, 211, 238, ${alpha * 0.38})`);
      grad.addColorStop(1, `rgba(250, 204, 21, ${alpha * 0.55})`);
      ctx.fillStyle = grad;
      ctx.fillRect(fx.x - pillarW / 2, fx.y - 140, pillarW, 170);

      ctx.shadowBlur = 16;
      ctx.shadowColor = "#22d3ee";
      ctx.strokeStyle = `rgba(34, 211, 238, ${alpha})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, 14 + progress * 68, 0, Math.PI * 2);
      ctx.stroke();

      ctx.shadowColor = "#facc15";
      ctx.strokeStyle = `rgba(250, 204, 21, ${alpha * 0.9})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, 8 + progress * 46, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = alpha;
      for (const st of fx.stars) {
        st.x += st.vx;
        st.y += st.vy;
        st.vx *= 0.95;
        st.vy *= 0.95;
        st.rot += st.vRot;
        this.drawFourPointStar(ctx, st.x, st.y, st.size, st.size * 0.36, st.rot, st.color);
      }
      ctx.restore();

      fx.life--;
      if (fx.life <= 0) this.levelUpEffects.splice(i, 1);
    }
  }

  drawCombatVFX(ctx) {
    for (const arc of this.lightningArcs) {
      ctx.save();
      ctx.strokeStyle = "#f0abfc";
      ctx.lineWidth = arc.thickness || 3;
      ctx.globalAlpha = arc.life / 9;
      ctx.beginPath();
      ctx.moveTo(arc.x1, arc.y1);
      ctx.lineTo(
        (arc.x1 + arc.x2) * 0.5 + (Math.random() - 0.5) * 18,
        (arc.y1 + arc.y2) * 0.5 + (Math.random() - 0.5) * 18
      );
      ctx.lineTo(arc.x2, arc.y2);
      ctx.stroke();
      ctx.restore();
    }

    for (const ex of this.explosions) {
      ctx.save();
      const alpha = ex.life / ex.maxLife;
      if (alpha > 0.55) {
        ctx.fillStyle = "rgba(254, 249, 195, 0.65)";
        ctx.beginPath();
        ctx.arc(ex.x, ex.y, ex.radius * (ex.isPower ? 1.35 : 1.1), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = ex.isPower ? "#fef08a" : "#fb923c";
      ctx.fillStyle = "rgba(251, 146, 60, 0.32)";
      ctx.globalAlpha = alpha;
      ctx.lineWidth = ex.isPower ? 4.5 : 3;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, ex.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    for (const pt of this.particles) {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0, pt.life / 30);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFloatingTexts(ctx) {
    ctx.font = "900 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    for (const ft of this.floatingTexts) {
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
  }
}

if (typeof window !== "undefined") {
  window.VFXManager = VFXManager;
}
