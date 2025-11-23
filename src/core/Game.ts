import * as THREE from 'three';
import { World } from '../world/World';
import { Player, MovementMode } from '../player/Player';
import { Inventory, ItemRegistry, ItemType } from '../player/Inventory';
import { CraftingSystem } from '../player/Crafting';
import { BlockRegistry, BlockType } from '../world/BlockType';
import { BiomeRegistry } from '../world/Biome';
import { InputManager } from './InputManager';
import { HUD } from '../ui/HUD';
import { SaveSystem } from './SaveSystem';
import { ParticleSystem } from './ParticleSystem';

/**
 * Main game engine
 */
export class Game {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private world: World;
  private player: Player;
  private inventory: Inventory;
  private inputManager: InputManager;
  private hud: HUD;
  private saveSystem: SaveSystem;
  private particleSystem: ParticleSystem;

  private clock: THREE.Clock;
  private lastTime: number = 0;
  private frameCount: number = 0;
  private fps: number = 60;
  private fpsUpdateTime: number = 0;

  private isPaused: boolean = false;
  private isInitialized: boolean = false;

  // Day/night cycle
  private timeOfDay: number = 6000; // 0-24000, 6000 = noon
  private sunLight: THREE.DirectionalLight;
  private ambientLight: THREE.AmbientLight;
  private skyColor: THREE.Color = new THREE.Color();

  // Block interaction
  private breakProgress: number = 0;
  private breakingBlock: THREE.Vector3 | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    // Initialize renderer
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Initialize scene
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x80c0ff, 50, 200);

    // Initialize registries
    BlockRegistry.initialize();
    BiomeRegistry.initialize();
    ItemRegistry.initialize();
    CraftingSystem.initialize();

    // Initialize world
    const seed = Math.floor(Math.random() * 1000000);
    this.world = new World(this.scene, seed);
    this.world.renderDistance = 8;

    // Initialize player
    const spawnHeight = this.world.generator.getHeight(0, 0) + 3;
    this.player = new Player(this.world, new THREE.Vector3(0, spawnHeight, 0));

    // Initialize inventory with starting items
    this.inventory = new Inventory();
    this.inventory.addItem(ItemType.BLOCK_DIRT, 64);
    this.inventory.addItem(ItemType.BLOCK_PLANKS, 64);
    this.inventory.addItem(ItemType.BLOCK_STONE, 64);
    this.inventory.addItem(ItemType.BLOCK_GLASS, 64);
    this.inventory.addItem(ItemType.WOODEN_PICKAXE, 1);

    // Initialize systems
    this.inputManager = new InputManager(canvas);
    this.hud = new HUD();
    this.saveSystem = new SaveSystem();
    this.particleSystem = new ParticleSystem(this.scene);

    // Initialize lighting
    this.setupLighting();

    // Setup skybox
    this.setupSkybox();

    // Clock for delta time
    this.clock = new THREE.Clock();

    // Window resize handler
    window.addEventListener('resize', () => this.onResize());

    // Pause on ESC
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        this.togglePause();
      }

      // Hotbar selection (1-9 keys)
      if (e.code >= 'Digit1' && e.code <= 'Digit9') {
        const slot = parseInt(e.code.substring(5)) - 1;
        this.inventory.selectedSlot = slot;
      }

      // Auto-save (F5)
      if (e.code === 'F5') {
        e.preventDefault();
        this.save();
        this.hud.showMessage('Game saved!');
      }
    });

    // Hotbar scrolling
    setInterval(() => {
      const scroll = this.inputManager.getScrollDelta();
      if (scroll !== 0) {
        this.inventory.selectedSlot = (this.inventory.selectedSlot - scroll + 9) % 9;
        if (this.inventory.selectedSlot < 0) this.inventory.selectedSlot += 9;
      }
    }, 16);
  }

  /**
   * Setup lighting
   */
  private setupLighting(): void {
    // Sunlight
    this.sunLight = new THREE.DirectionalLight(0xffffff, 1);
    this.sunLight.position.set(50, 100, 50);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.camera.left = -100;
    this.sunLight.shadow.camera.right = 100;
    this.sunLight.shadow.camera.top = 100;
    this.sunLight.shadow.camera.bottom = -100;
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 500;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.scene.add(this.sunLight);

    // Ambient light
    this.ambientLight = new THREE.AmbientLight(0x404040, 0.5);
    this.scene.add(this.ambientLight);
  }

  /**
   * Setup skybox
   */
  private setupSkybox(): void {
    const skyGeo = new THREE.SphereGeometry(500, 32, 15);
    const skyMat = new THREE.MeshBasicMaterial({
      color: 0x80c0ff,
      side: THREE.BackSide,
      fog: false
    });
    const sky = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(sky);
  }

  /**
   * Initialize async resources
   */
  async initialize(): Promise<void> {
    await this.saveSystem.initialize();
    this.isInitialized = true;
  }

  /**
   * Main game loop
   */
  start(): void {
    if (!this.isInitialized) {
      throw new Error('Game not initialized. Call initialize() first.');
    }

    this.animate();
  }

  /**
   * Animation loop
   */
  private animate = (): void => {
    requestAnimationFrame(this.animate);

    const deltaTime = this.clock.getDelta();
    const currentTime = performance.now();

    // Calculate FPS
    this.frameCount++;
    if (currentTime - this.fpsUpdateTime > 1000) {
      this.fps = Math.round((this.frameCount * 1000) / (currentTime - this.fpsUpdateTime));
      this.frameCount = 0;
      this.fpsUpdateTime = currentTime;
    }

    if (!this.isPaused) {
      this.update(deltaTime);
    }

    this.render();
  };

  /**
   * Update game state
   */
  private update(deltaTime: number): void {
    // Clamp delta time to prevent huge jumps
    deltaTime = Math.min(deltaTime, 0.1);

    // Update player
    const moveInput = this.inputManager.getMovementInput();
    const jump = this.inputManager.isJumping();

    // Update movement mode
    if (this.inputManager.isSprinting() && moveInput.length() > 0) {
      this.player.movementMode = MovementMode.SPRINT;
    } else if (this.inputManager.isSneaking()) {
      this.player.movementMode = MovementMode.SNEAK;
    } else {
      this.player.movementMode = MovementMode.WALK;
    }

    this.player.update(deltaTime, moveInput, jump);

    // Update camera rotation
    if (this.inputManager.isLocked()) {
      const mouseDelta = this.inputManager.getMouseDelta();
      this.player.rotate(mouseDelta.x, mouseDelta.y);
    }

    // Update world (chunk loading)
    this.world.update(this.player.position);

    // Handle block interactions
    this.handleBlockInteraction(deltaTime);

    // Update particles
    this.particleSystem.update(deltaTime);

    // Update day/night cycle
    this.updateDayNightCycle(deltaTime);

    // Update HUD
    this.hud.update(this.player, this.inventory, this.fps);

    // Update sun/fog position to follow player
    this.sunLight.position.set(
      this.player.position.x + 50,
      100,
      this.player.position.z + 50
    );

    this.sunLight.target.position.copy(this.player.position);
    this.sunLight.target.updateMatrixWorld();
  }

  /**
   * Handle block breaking and placing
   */
  private handleBlockInteraction(deltaTime: number): void {
    const lookDir = this.player.getLookDirection();
    const raycast = this.world.raycast(this.player.camera.position, lookDir, 10);

    // Block breaking (left click)
    if (this.inputManager.isMouseButtonPressed(0) && raycast) {
      if (!this.breakingBlock || !this.breakingBlock.equals(raycast.position)) {
        this.breakingBlock = raycast.position.clone();
        this.breakProgress = 0;
      }

      const block = raycast.block;
      const blockProps = BlockRegistry.get(block);
      const breakTime = blockProps?.hardness || 1;

      this.breakProgress += deltaTime / breakTime;

      if (this.breakProgress >= 1) {
        // Break block
        this.world.setBlock(raycast.position.x, raycast.position.y, raycast.position.z, BlockType.AIR);

        // Spawn particles
        const color = new THREE.Color(0.6, 0.4, 0.2);
        this.particleSystem.spawn(
          raycast.position.clone().add(new THREE.Vector3(0.5, 0.5, 0.5)),
          color,
          15
        );

        // Add block to inventory (if it drops an item)
        if (block === BlockType.STONE) {
          this.inventory.addItem(ItemType.BLOCK_COBBLESTONE, 1);
        } else if (block !== BlockType.BEDROCK) {
          this.inventory.addItem(block as unknown as ItemType, 1);
        }

        // Damage tool
        this.inventory.damageTool(1);

        this.breakingBlock = null;
        this.breakProgress = 0;
      }
    } else {
      this.breakingBlock = null;
      this.breakProgress = 0;
    }

    // Block placing (right click)
    if (this.inputManager.isMouseButtonPressed(2) && raycast) {
      const selectedItem = this.inventory.getSelectedItem();

      if (selectedItem && selectedItem.type < 100) {
        // It's a block
        const placePos = raycast.position.clone().add(raycast.normal);

        // Check if player is not in the way
        const playerBox = this.player.getBoundingBox();
        const blockBox = {
          min: placePos.clone(),
          max: placePos.clone().add(new THREE.Vector3(1, 1, 1))
        };

        const intersects = playerBox.intersects(blockBox as any);

        if (!intersects) {
          this.world.setBlock(placePos.x, placePos.y, placePos.z, selectedItem.type as BlockType);
          this.inventory.removeItem(selectedItem.type, 1);

          // Debounce to prevent rapid placing
          this.inputManager['mouseButtons'].delete(2);
        }
      }
    }
  }

  /**
   * Update day/night cycle
   */
  private updateDayNightCycle(deltaTime: number): void {
    // 24000 ticks per day, ~20 minutes per full cycle
    this.timeOfDay += deltaTime * 20;
    if (this.timeOfDay >= 24000) this.timeOfDay -= 24000;

    // Calculate sun position
    const sunAngle = (this.timeOfDay / 24000) * Math.PI * 2 - Math.PI / 2;
    const sunX = Math.cos(sunAngle) * 100;
    const sunY = Math.sin(sunAngle) * 100;

    // Update sun light
    const brightness = Math.max(0.2, Math.sin(sunAngle));
    this.sunLight.intensity = brightness;

    // Update sky color
    if (sunY > 0) {
      // Day
      this.skyColor.setHex(0x80c0ff);
    } else {
      // Night
      this.skyColor.setHex(0x000020);
    }

    this.scene.background = this.skyColor;
    if (this.scene.fog) {
      (this.scene.fog as THREE.Fog).color = this.skyColor;
    }
  }

  /**
   * Render scene
   */
  private render(): void {
    this.renderer.render(this.scene, this.player.camera);
  }

  /**
   * Handle window resize
   */
  private onResize(): void {
    this.player.camera.aspect = window.innerWidth / window.innerHeight;
    this.player.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  /**
   * Toggle pause
   */
  private togglePause(): void {
    this.isPaused = !this.isPaused;

    if (this.isPaused) {
      this.inputManager.unlock();
      this.hud.showMessage('Paused (ESC to resume)');
    } else {
      this.hud.showMessage('Resumed');
    }
  }

  /**
   * Save game
   */
  async save(): Promise<void> {
    try {
      await this.saveSystem.saveWorld('default', this.world);
      await this.saveSystem.savePlayer('default', this.player, this.inventory);
      console.log('Game saved successfully');
    } catch (error) {
      console.error('Failed to save game:', error);
    }
  }

  /**
   * Load game
   */
  async load(): Promise<boolean> {
    try {
      const worldData = await this.saveSystem.loadWorld('default');
      const playerData = await this.saveSystem.loadPlayer('default');

      if (worldData && playerData) {
        // Restore player
        this.player.position.set(
          playerData.position.x,
          playerData.position.y,
          playerData.position.z
        );
        this.player.rotation.set(
          playerData.rotation.x,
          playerData.rotation.y,
          playerData.rotation.z
        );
        this.player.health = playerData.health;
        this.player.hunger = playerData.hunger;

        this.inventory.deserialize(playerData.inventory);
        this.inventory.selectedSlot = playerData.selectedSlot;

        console.log('Game loaded successfully');
        return true;
      }

      return false;
    } catch (error) {
      console.error('Failed to load game:', error);
      return false;
    }
  }
}
