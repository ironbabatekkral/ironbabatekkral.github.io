import { Matrix4, Vector3 } from 'three';

const PERSPECTIVE = 900;
const STIFFNESS = 95;
const DAMPING = 5.5;
const TURN_LIMIT = 0.5;
const KNOCKDOWN_RADIUS = 60;
const DOWN_SECONDS = 1.5;

interface Spring {
  value: number;
  velocity: number;
  target: number;
}

function step(spring: Spring, dt: number): void {
  spring.velocity += ((spring.target - spring.value) * STIFFNESS - spring.velocity * DAMPING) * dt;
  spring.value += spring.velocity * dt;
}

/**
 * Knocks a card around on springs. The motion uses the CSS `translate` and `rotate` properties, so it
 * adds to the hover tilt that the page itself writes to `transform`.
 */
export class CardMotion {
  /** The card's current transform in world space: document pixels with y up. */
  readonly pose = new Matrix4();

  private readonly x: Spring = { value: 0, velocity: 0, target: 0 };
  private readonly y: Spring = { value: 0, velocity: 0, target: 0 };
  private readonly turnX: Spring = { value: 0, velocity: 0, target: 0 };
  private readonly turnY: Spring = { value: 0, velocity: 0, target: 0 };
  private readonly turnZ: Spring = { value: 0, velocity: 0, target: 0 };
  private readonly springs = [this.x, this.y, this.turnX, this.turnY, this.turnZ];
  private moving = false;
  private downFor = 0;
  private hover = 'none';
  private centerX = 0;
  private centerY = 0;
  private originX = 0;
  private originY = 0;
  private w = 1;
  private h = 1;

  constructor(private readonly card: HTMLElement) {
    // Depth for the turns; the vanishing point is the middle of the row or grid.
    card.parentElement!.style.perspective = `${PERSPECTIVE}px`;
  }

  /** Records the card's resting place in document pixels. */
  place(left: number, top: number): void {
    const { card } = this;
    const parent = card.parentElement!;
    const sameOrigin = card.offsetParent === parent;
    this.w = card.offsetWidth;
    this.h = card.offsetHeight;
    this.centerX = left + this.w / 2;
    this.centerY = top + this.h / 2;
    this.originX = left - card.offsetLeft + (sameOrigin ? 0 : parent.offsetLeft) + parent.offsetWidth / 2;
    this.originY = top - card.offsetTop + (sameOrigin ? 0 : parent.offsetTop) + parent.offsetHeight / 2;
  }

  contains(x: number, y: number, margin: number): boolean {
    return Math.abs(x - this.centerX) < this.w / 2 + margin
      && Math.abs(y - this.centerY) < this.h / 2 + margin;
  }

  /** A ball of radius r hits at (x, y) in document pixels. */
  hit(x: number, y: number, r: number, vx: number, vy: number): void {
    const nx = Math.max(-1, Math.min(1, (x - this.centerX) / (this.w / 2)));
    const ny = Math.max(-1, Math.min(1, (y - this.centerY) / (this.h / 2)));
    // Heavier balls push harder, and smaller cards give way more.
    const force = Math.min(2.2, (r / 45) ** 1.3 * Math.sqrt(100000 / (this.w * this.h)));
    this.turnX.velocity -= ny * force * 3.4;
    this.turnY.velocity += nx * force * 3.4;
    this.turnZ.velocity += force * (nx * (0.9 + vy / 1500) - ny * (vx / 1500));
    this.x.velocity += force * vx * 0.12;
    this.y.velocity += force * (150 + vy * 0.15);
    if (r >= KNOCKDOWN_RADIUS) {
      this.downFor = DOWN_SECONDS;
      this.y.target = Math.min(120, 30 + r * 0.7);
      this.turnZ.target = (nx < 0 ? -1 : 1) * (0.06 + Math.min(0.14, r / 900));
    }
    this.moving = true;
  }

  /** A falling chunk lands on the top edge at document x. */
  nudge(x: number, r: number): void {
    const force = Math.min(1, r / 30);
    this.y.velocity += force * 90;
    this.turnZ.velocity += force * 0.5 * Math.max(-1, Math.min(1, (x - this.centerX) / (this.w / 2)));
    this.moving = true;
  }

  /** Advances the springs; returns whether the pose changed. */
  update(dt: number): boolean {
    const hover = getComputedStyle(this.card).transform;
    if (!this.moving && hover === this.hover) return false;
    this.hover = hover;
    if (this.moving) {
      if (this.downFor > 0) {
        this.downFor -= dt;
        if (this.downFor <= 0) {
          this.y.target = 0;
          this.turnZ.target = 0;
        }
      }
      // Two half steps keep the springs stable on slow frames.
      for (const spring of this.springs) {
        step(spring, dt / 2);
        step(spring, dt / 2);
      }
      for (const turn of [this.turnX, this.turnY, this.turnZ]) {
        turn.value = Math.max(-TURN_LIMIT, Math.min(TURN_LIMIT, turn.value));
      }
      if (this.downFor <= 0 && this.springs.every((s) =>
        Math.abs(s.value) < 0.002 && Math.abs(s.velocity) < 0.02)) this.rest();
    }
    this.apply();
    return true;
  }

  rest(): void {
    this.moving = false;
    this.downFor = 0;
    for (const spring of this.springs) {
      spring.value = 0;
      spring.velocity = 0;
      spring.target = 0;
    }
    this.apply();
  }

  private apply(): void {
    const { style } = this.card;
    axis.set(this.turnX.value, this.turnY.value, this.turnZ.value);
    const angle = axis.length();
    if (angle > 0) axis.divideScalar(angle);
    if (this.moving) {
      style.translate = `${this.x.value}px ${this.y.value}px`;
      style.rotate = `${axis.x} ${axis.y} ${axis.z} ${angle}rad`;
    } else {
      style.translate = '';
      style.rotate = '';
    }

    // The same chain the browser applies, built with y down and then mirrored to y up.
    const { pose } = this;
    pose.copy(FLIP);
    pose.multiply(part.makeTranslation(this.originX, this.originY, 0));
    part.identity().elements[11] = -1 / PERSPECTIVE;
    pose.multiply(part);
    pose.multiply(part.makeTranslation(
      this.centerX - this.originX + this.x.value,
      this.centerY - this.originY + this.y.value,
      0,
    ));
    if (angle > 0) pose.multiply(part.makeRotationAxis(axis, angle));
    if (this.hover !== 'none') pose.multiply(part.fromArray(new DOMMatrix(this.hover).toFloat32Array()));
    pose.multiply(part.makeTranslation(-this.centerX, -this.centerY, 0));
    pose.multiply(FLIP);
  }
}

const FLIP = new Matrix4().makeScale(1, -1, 1);
const part = new Matrix4();
const axis = new Vector3();
