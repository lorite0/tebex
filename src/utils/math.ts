import { Vector3 } from 'three';

/**
 * Axis-Aligned Bounding Box for collision detection
 */
export class AABB {
  constructor(
    public min: Vector3,
    public max: Vector3
  ) {}

  intersects(other: AABB): boolean {
    return (
      this.min.x <= other.max.x &&
      this.max.x >= other.min.x &&
      this.min.y <= other.max.y &&
      this.max.y >= other.min.y &&
      this.min.z <= other.max.z &&
      this.max.z >= other.min.z
    );
  }

  containsPoint(point: Vector3): boolean {
    return (
      point.x >= this.min.x &&
      point.x <= this.max.x &&
      point.y >= this.min.y &&
      point.y <= this.max.y &&
      point.z >= this.min.z &&
      point.z <= this.max.z
    );
  }

  expand(amount: number): AABB {
    return new AABB(
      new Vector3(this.min.x - amount, this.min.y - amount, this.min.z - amount),
      new Vector3(this.max.x + amount, this.max.y + amount, this.max.z + amount)
    );
  }

  clone(): AABB {
    return new AABB(this.min.clone(), this.max.clone());
  }
}

/**
 * Mathematical utility functions
 */
export class MathUtils {
  static clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }

  static lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
  }

  static smoothstep(edge0: number, edge1: number, x: number): number {
    const t = this.clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
  }

  static mod(n: number, m: number): number {
    return ((n % m) + m) % m;
  }

  static hashCode(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash;
  }

  static chunkCoordToKey(x: number, z: number): string {
    return `${x},${z}`;
  }

  static worldToChunkCoord(worldCoord: number, chunkSize: number): number {
    return Math.floor(worldCoord / chunkSize);
  }

  static worldToLocalCoord(worldCoord: number, chunkSize: number): number {
    return this.mod(Math.floor(worldCoord), chunkSize);
  }
}

/**
 * Random number generator with seed support
 */
export class SeededRandom {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed;
  }

  next(): number {
    this.seed = (1664525 * this.seed + 1013904223) % 4294967296;
    return this.seed / 4294967296;
  }

  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  nextFloat(min: number, max: number): number {
    return this.next() * (max - min) + min;
  }
}
