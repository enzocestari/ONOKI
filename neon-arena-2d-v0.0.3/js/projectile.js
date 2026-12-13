import { CONFIG } from "./config.js";

export class Projectile {
  constructor(x, y, vx, vy = 0, damage = 18, isEnemy = false, color = CONFIG.PROJECTILE.COLOR) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.damage = damage;
    this.isEnemy = isEnemy;
    this.radius = isEnemy ? 7 : CONFIG.PROJECTILE.RADIUS;
    this.color = isEnemy ? "#f43f5e" : color;
    this.active = true;
  }

  update(dt, width, height) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (this.x < -30 || this.x > width + 30 || this.y < -30 || this.y > height + 30) {
      this.active = false;
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 10;
    ctx.fill();

    // Núcleo blanco brillante
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.restore();
  }
}
