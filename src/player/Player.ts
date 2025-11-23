import * as THREE from 'three';
import { AABB } from '../utils/math';
import { World } from '../world/World';
import { BlockType, BlockRegistry } from '../world/BlockType';

export enum MovementMode {
  WALK = 0,
  SPRINT = 1,
  SNEAK = 2,
  FLY = 3
}

/**
 * Player controller with physics and collision
 */
export class Player {
  public position: THREE.Vector3;
  public velocity: THREE.Vector3;
  public rotation: THREE.Euler;
  public camera: THREE.PerspectiveCamera;

  public movementMode: MovementMode = MovementMode.WALK;
  public isOnGround: boolean = false;
  public isInWater: boolean = false;
  public health: number = 20;
  public maxHealth: number = 20;
  public hunger: number = 20;
  public maxHunger: number = 20;

  private readonly gravity: number = -32;
  private readonly jumpVelocity: number = 12;
  private readonly walkSpeed: number = 4.317;
  private readonly sprintSpeed: number = 5.612;
  private readonly sneakSpeed: number = 1.295;
  private readonly flySpeed: number = 10.89;

  private readonly playerWidth: number = 0.6;
  private readonly playerHeight: number = 1.8;
  private readonly playerDepth: number = 0.6;

  private world: World;

  constructor(world: World, startPosition: THREE.Vector3) {
    this.world = world;
    this.position = startPosition.clone();
    this.velocity = new THREE.Vector3();
    this.rotation = new THREE.Euler(0, 0, 0, 'YXZ');

    this.camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );

    this.updateCamera();
  }

  /**
   * Get player's bounding box
   */
  getBoundingBox(): AABB {
    const halfWidth = this.playerWidth / 2;
    const halfDepth = this.playerDepth / 2;

    return new AABB(
      new THREE.Vector3(
        this.position.x - halfWidth,
        this.position.y,
        this.position.z - halfDepth
      ),
      new THREE.Vector3(
        this.position.x + halfWidth,
        this.position.y + this.playerHeight,
        this.position.z + halfDepth
      )
    );
  }

  /**
   * Update player physics and movement
   */
  update(deltaTime: number, moveInput: THREE.Vector3, jump: boolean): void {
    // Calculate movement speed based on mode
    let speed = this.walkSpeed;
    if (this.movementMode === MovementMode.SPRINT) speed = this.sprintSpeed;
    else if (this.movementMode === MovementMode.SNEAK) speed = this.sneakSpeed;
    else if (this.movementMode === MovementMode.FLY) speed = this.flySpeed;

    // Apply movement input
    const forward = new THREE.Vector3(0, 0, -1).applyEuler(this.rotation);
    const right = new THREE.Vector3(1, 0, 0).applyEuler(this.rotation);

    forward.y = 0;
    right.y = 0;
    forward.normalize();
    right.normalize();

    const moveDirection = new THREE.Vector3();
    moveDirection.addScaledVector(forward, moveInput.z);
    moveDirection.addScaledVector(right, moveInput.x);

    if (moveDirection.lengthSq() > 0) {
      moveDirection.normalize();
    }

    // Flying mode
    if (this.movementMode === MovementMode.FLY) {
      this.velocity.x = moveDirection.x * speed;
      this.velocity.z = moveDirection.z * speed;
      this.velocity.y = moveInput.y * speed;
    } else {
      // Walking/running mode
      this.velocity.x = moveDirection.x * speed;
      this.velocity.z = moveDirection.z * speed;

      // Apply gravity
      this.velocity.y += this.gravity * deltaTime;

      // Jump
      if (jump && this.isOnGround) {
        this.velocity.y = this.jumpVelocity;
      }

      // Water physics
      if (this.isInWater) {
        this.velocity.y *= 0.8;
        if (jump) {
          this.velocity.y = Math.max(this.velocity.y, 2);
        }
      }

      // Terminal velocity
      this.velocity.y = Math.max(this.velocity.y, -78.4);
    }

    // Apply velocity with collision
    this.moveWithCollision(deltaTime);

    // Update camera
    this.updateCamera();

    // Check if in water
    this.checkWater();
  }

  /**
   * Move player with collision detection
   */
  private moveWithCollision(deltaTime: number): void {
    const movement = this.velocity.clone().multiplyScalar(deltaTime);

    // Move and check collision for each axis separately
    this.moveAxis('x', movement.x);
    this.moveAxis('y', movement.y);
    this.moveAxis('z', movement.z);
  }

  /**
   * Move along a single axis with collision detection
   */
  private moveAxis(axis: 'x' | 'y' | 'z', amount: number): void {
    const oldPosition = this.position[axis];
    this.position[axis] += amount;

    const bb = this.getBoundingBox();
    const collisions = this.getCollidingBlocks(bb);

    if (collisions.length > 0) {
      // Collision detected - revert and slide
      this.position[axis] = oldPosition;

      if (axis === 'y') {
        if (amount < 0) {
          this.isOnGround = true;
        }
        this.velocity.y = 0;
      } else {
        this.velocity[axis] = 0;
      }
    } else {
      if (axis === 'y' && amount < 0) {
        this.isOnGround = false;
      }
    }
  }

  /**
   * Get all blocks that collide with the bounding box
   */
  private getCollidingBlocks(bb: AABB): THREE.Vector3[] {
    const collisions: THREE.Vector3[] = [];

    const minX = Math.floor(bb.min.x);
    const minY = Math.floor(bb.min.y);
    const minZ = Math.floor(bb.min.z);
    const maxX = Math.floor(bb.max.x);
    const maxY = Math.floor(bb.max.y);
    const maxZ = Math.floor(bb.max.z);

    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          const block = this.world.getBlock(x, y, z);

          if (BlockRegistry.isSolid(block) && block !== BlockType.AIR) {
            const blockBB = new AABB(
              new THREE.Vector3(x, y, z),
              new THREE.Vector3(x + 1, y + 1, z + 1)
            );

            if (bb.intersects(blockBB)) {
              collisions.push(new THREE.Vector3(x, y, z));
            }
          }
        }
      }
    }

    return collisions;
  }

  /**
   * Check if player is in water
   */
  private checkWater(): void {
    const headBlock = this.world.getBlock(
      Math.floor(this.position.x),
      Math.floor(this.position.y + this.playerHeight - 0.4),
      Math.floor(this.position.z)
    );

    this.isInWater = headBlock === BlockType.WATER;
  }

  /**
   * Update camera position and rotation
   */
  private updateCamera(): void {
    const eyeHeight = this.movementMode === MovementMode.SNEAK ? 1.5 : 1.62;

    this.camera.position.copy(this.position);
    this.camera.position.y += eyeHeight;
    this.camera.rotation.copy(this.rotation);
  }

  /**
   * Rotate camera
   */
  rotate(deltaX: number, deltaY: number, sensitivity: number = 0.002): void {
    this.rotation.y -= deltaX * sensitivity;
    this.rotation.x -= deltaY * sensitivity;

    // Clamp pitch
    this.rotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.rotation.x));
  }

  /**
   * Get camera look direction
   */
  getLookDirection(): THREE.Vector3 {
    return new THREE.Vector3(0, 0, -1).applyEuler(this.rotation).normalize();
  }

  /**
   * Damage player
   */
  damage(amount: number): void {
    this.health = Math.max(0, this.health - amount);
  }

  /**
   * Heal player
   */
  heal(amount: number): void {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  /**
   * Check if player is alive
   */
  isAlive(): boolean {
    return this.health > 0;
  }
}
