import * as THREE from 'three';

/**
 * Input manager for keyboard and mouse
 */
export class InputManager {
  private keys: Set<string> = new Set();
  private mouseButtons: Set<number> = new Set();
  private mouseDelta: THREE.Vector2 = new THREE.Vector2();
  private mouseMovement: THREE.Vector2 = new THREE.Vector2();
  private isPointerLocked: boolean = false;
  private scrollDelta: number = 0;

  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    // Keyboard events
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);

      // Prevent default for game controls
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ControlLeft'].includes(e.code)) {
        e.preventDefault();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    // Mouse events
    this.canvas.addEventListener('mousedown', (e) => {
      this.mouseButtons.add(e.button);

      // Request pointer lock on click
      if (!this.isPointerLocked) {
        this.canvas.requestPointerLock();
      }
    });

    window.addEventListener('mouseup', (e) => {
      this.mouseButtons.delete(e.button);
    });

    window.addEventListener('mousemove', (e) => {
      if (this.isPointerLocked) {
        this.mouseMovement.set(e.movementX, e.movementY);
        this.mouseDelta.add(this.mouseMovement);
      }
    });

    // Pointer lock
    document.addEventListener('pointerlockchange', () => {
      this.isPointerLocked = document.pointerLockElement === this.canvas;
    });

    // Mouse wheel
    window.addEventListener('wheel', (e) => {
      this.scrollDelta += Math.sign(e.deltaY);
      e.preventDefault();
    }, { passive: false });

    // Prevent context menu
    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });
  }

  /**
   * Check if a key is pressed
   */
  isKeyPressed(code: string): boolean {
    return this.keys.has(code);
  }

  /**
   * Check if mouse button is pressed
   */
  isMouseButtonPressed(button: number): boolean {
    return this.mouseButtons.has(button);
  }

  /**
   * Get mouse delta and reset
   */
  getMouseDelta(): THREE.Vector2 {
    const delta = this.mouseDelta.clone();
    this.mouseDelta.set(0, 0);
    return delta;
  }

  /**
   * Get scroll delta and reset
   */
  getScrollDelta(): number {
    const delta = this.scrollDelta;
    this.scrollDelta = 0;
    return delta;
  }

  /**
   * Check if pointer is locked
   */
  isLocked(): boolean {
    return this.isPointerLocked;
  }

  /**
   * Exit pointer lock
   */
  unlock(): void {
    if (this.isPointerLocked) {
      document.exitPointerLock();
    }
  }

  /**
   * Get movement input
   */
  getMovementInput(): THREE.Vector3 {
    const input = new THREE.Vector3();

    if (this.isKeyPressed('KeyW')) input.z -= 1;
    if (this.isKeyPressed('KeyS')) input.z += 1;
    if (this.isKeyPressed('KeyA')) input.x -= 1;
    if (this.isKeyPressed('KeyD')) input.x += 1;
    if (this.isKeyPressed('Space')) input.y += 1;
    if (this.isKeyPressed('ShiftLeft')) input.y -= 1;

    return input;
  }

  /**
   * Check if jump is pressed
   */
  isJumping(): boolean {
    return this.isKeyPressed('Space');
  }

  /**
   * Check if sprinting
   */
  isSprinting(): boolean {
    return this.isKeyPressed('ControlLeft');
  }

  /**
   * Check if sneaking
   */
  isSneaking(): boolean {
    return this.isKeyPressed('ShiftLeft');
  }
}
