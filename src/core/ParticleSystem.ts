import * as THREE from 'three';

interface Particle {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
  size: number;
  color: THREE.Color;
}

/**
 * Particle system for block breaking effects
 */
export class ParticleSystem {
  private particles: Particle[] = [];
  private geometry: THREE.BufferGeometry;
  private material: THREE.PointsMaterial;
  private points: THREE.Points;
  private scene: THREE.Scene;

  private maxParticles = 1000;
  private poolIndex = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    // Create particle geometry
    this.geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(this.maxParticles * 3);
    const colors = new Float32Array(this.maxParticles * 3);
    const sizes = new Float32Array(this.maxParticles);

    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    // Create material
    this.material = new THREE.PointsMaterial({
      size: 0.1,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      sizeAttenuation: true
    });

    // Create points
    this.points = new THREE.Points(this.geometry, this.material);
    this.scene.add(this.points);
  }

  /**
   * Spawn particles at a position
   */
  spawn(position: THREE.Vector3, color: THREE.Color, count: number = 10): void {
    for (let i = 0; i < count; i++) {
      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 3,
        Math.random() * 3,
        (Math.random() - 0.5) * 3
      );

      const particle: Particle = {
        position: position.clone().add(new THREE.Vector3(
          (Math.random() - 0.5) * 0.5,
          (Math.random() - 0.5) * 0.5,
          (Math.random() - 0.5) * 0.5
        )),
        velocity,
        life: 1,
        maxLife: 1,
        size: 0.1 + Math.random() * 0.1,
        color: color.clone()
      };

      if (this.particles.length < this.maxParticles) {
        this.particles.push(particle);
      } else {
        // Reuse old particles
        this.particles[this.poolIndex] = particle;
        this.poolIndex = (this.poolIndex + 1) % this.maxParticles;
      }
    }
  }

  /**
   * Update particles
   */
  update(deltaTime: number): void {
    const positions = this.geometry.attributes.position.array as Float32Array;
    const colors = this.geometry.attributes.color.array as Float32Array;
    const sizes = this.geometry.attributes.size.array as Float32Array;

    let activeCount = 0;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const particle = this.particles[i];

      // Update particle
      particle.velocity.y -= 9.8 * deltaTime;
      particle.position.addScaledVector(particle.velocity, deltaTime);
      particle.life -= deltaTime;

      // Remove dead particles
      if (particle.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      // Update buffers
      const index = activeCount * 3;
      positions[index] = particle.position.x;
      positions[index + 1] = particle.position.y;
      positions[index + 2] = particle.position.z;

      const alpha = particle.life / particle.maxLife;
      colors[index] = particle.color.r * alpha;
      colors[index + 1] = particle.color.g * alpha;
      colors[index + 2] = particle.color.b * alpha;

      sizes[activeCount] = particle.size * alpha;

      activeCount++;
    }

    // Update geometry
    this.geometry.setDrawRange(0, activeCount);
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.color.needsUpdate = true;
    this.geometry.attributes.size.needsUpdate = true;
  }

  /**
   * Clear all particles
   */
  clear(): void {
    this.particles = [];
  }
}
