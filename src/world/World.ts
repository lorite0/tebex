import * as THREE from 'three';
import { Chunk, CHUNK_SIZE } from './Chunk';
import { ChunkMesher } from './ChunkMesher';
import { TerrainGenerator } from './TerrainGenerator';
import { BlockType, BlockRegistry } from './BlockType';
import { MathUtils } from '../utils/math';

/**
 * World manager - handles chunk loading, unloading, and world state
 */
export class World {
  public chunks: Map<string, Chunk> = new Map();
  public generator: TerrainGenerator;
  public scene: THREE.Scene;
  public renderDistance: number = 8;
  private lastPlayerChunk: THREE.Vector2 = new THREE.Vector2(Infinity, Infinity);

  constructor(scene: THREE.Scene, seed: number) {
    this.scene = scene;
    this.generator = new TerrainGenerator(seed);
  }

  /**
   * Get or create chunk at chunk coordinates
   */
  getChunk(chunkX: number, chunkZ: number): Chunk | undefined {
    const key = MathUtils.chunkCoordToKey(chunkX, chunkZ);
    return this.chunks.get(key);
  }

  /**
   * Get block at world coordinates
   */
  getBlock(x: number, y: number, z: number): BlockType {
    if (y < 0 || y >= 256) return BlockType.AIR;

    const chunkX = MathUtils.worldToChunkCoord(x, CHUNK_SIZE);
    const chunkZ = MathUtils.worldToChunkCoord(z, CHUNK_SIZE);
    const chunk = this.getChunk(chunkX, chunkZ);

    if (!chunk) return BlockType.AIR;

    const localX = MathUtils.worldToLocalCoord(x, CHUNK_SIZE);
    const localZ = MathUtils.worldToLocalCoord(z, CHUNK_SIZE);

    return chunk.getBlock(localX, y, localZ);
  }

  /**
   * Set block at world coordinates
   */
  setBlock(x: number, y: number, z: number, type: BlockType): void {
    if (y < 0 || y >= 256) return;

    const chunkX = MathUtils.worldToChunkCoord(x, CHUNK_SIZE);
    const chunkZ = MathUtils.worldToChunkCoord(z, CHUNK_SIZE);
    const chunk = this.getChunk(chunkX, chunkZ);

    if (!chunk) return;

    const localX = MathUtils.worldToLocalCoord(x, CHUNK_SIZE);
    const localZ = MathUtils.worldToLocalCoord(z, CHUNK_SIZE);

    chunk.setBlock(localX, y, localZ, type);

    // Mark neighboring chunks as dirty if block is on edge
    if (localX === 0) this.markChunkDirty(chunkX - 1, chunkZ);
    if (localX === CHUNK_SIZE - 1) this.markChunkDirty(chunkX + 1, chunkZ);
    if (localZ === 0) this.markChunkDirty(chunkX, chunkZ - 1);
    if (localZ === CHUNK_SIZE - 1) this.markChunkDirty(chunkX, chunkZ + 1);
  }

  /**
   * Mark chunk as dirty (needs remeshing)
   */
  private markChunkDirty(chunkX: number, chunkZ: number): void {
    const chunk = this.getChunk(chunkX, chunkZ);
    if (chunk) {
      chunk.isDirty = true;
    }
  }

  /**
   * Update chunks based on player position
   */
  update(playerPosition: THREE.Vector3): void {
    const playerChunkX = MathUtils.worldToChunkCoord(playerPosition.x, CHUNK_SIZE);
    const playerChunkZ = MathUtils.worldToChunkCoord(playerPosition.z, CHUNK_SIZE);

    // Only update if player moved to a different chunk
    if (playerChunkX === this.lastPlayerChunk.x && playerChunkZ === this.lastPlayerChunk.y) {
      // Still rebuild dirty chunks
      this.rebuildDirtyChunks();
      return;
    }

    this.lastPlayerChunk.set(playerChunkX, playerChunkZ);

    // Load chunks in render distance
    this.loadChunks(playerChunkX, playerChunkZ);

    // Unload far chunks
    this.unloadDistantChunks(playerChunkX, playerChunkZ);

    // Rebuild dirty chunks
    this.rebuildDirtyChunks();
  }

  /**
   * Load chunks around player position
   */
  private loadChunks(centerX: number, centerZ: number): void {
    const chunksToLoad: { x: number; z: number; dist: number }[] = [];

    for (let x = -this.renderDistance; x <= this.renderDistance; x++) {
      for (let z = -this.renderDistance; z <= this.renderDistance; z++) {
        const chunkX = centerX + x;
        const chunkZ = centerZ + z;
        const dist = Math.sqrt(x * x + z * z);

        if (dist <= this.renderDistance) {
          const key = MathUtils.chunkCoordToKey(chunkX, chunkZ);
          if (!this.chunks.has(key)) {
            chunksToLoad.push({ x: chunkX, z: chunkZ, dist });
          }
        }
      }
    }

    // Sort by distance - load closest first
    chunksToLoad.sort((a, b) => a.dist - b.dist);

    // Load chunks (limit per frame to avoid lag)
    const maxChunksPerFrame = 4;
    for (let i = 0; i < Math.min(maxChunksPerFrame, chunksToLoad.length); i++) {
      const { x, z } = chunksToLoad[i];
      this.loadChunk(x, z);
    }
  }

  /**
   * Load a single chunk
   */
  private loadChunk(chunkX: number, chunkZ: number): void {
    const key = MathUtils.chunkCoordToKey(chunkX, chunkZ);

    if (this.chunks.has(key)) return;

    const chunk = new Chunk(chunkX, chunkZ);
    chunk.generate(this.generator);

    this.chunks.set(key, chunk);

    // Generate vegetation in a second pass (after neighboring chunks are loaded)
    setTimeout(() => {
      if (this.chunks.has(key)) {
        chunk.generateVegetation(
          this.generator,
          (x, y, z) => this.getBlock(x, y, z),
          (x, y, z, type) => this.setBlock(x, y, z, type)
        );
      }
    }, 100);
  }

  /**
   * Unload chunks far from player
   */
  private unloadDistantChunks(centerX: number, centerZ: number): void {
    const unloadDistance = this.renderDistance + 2;
    const chunksToRemove: string[] = [];

    this.chunks.forEach((chunk, key) => {
      const dx = chunk.chunkX - centerX;
      const dz = chunk.chunkZ - centerZ;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist > unloadDistance) {
        chunksToRemove.push(key);
      }
    });

    chunksToRemove.forEach(key => {
      const chunk = this.chunks.get(key);
      if (chunk) {
        if (chunk.mesh) {
          this.scene.remove(chunk.mesh);
          chunk.dispose();
        }
        this.chunks.delete(key);
      }
    });
  }

  /**
   * Rebuild meshes for dirty chunks
   */
  private rebuildDirtyChunks(): void {
    let rebuilt = 0;
    const maxRebuildsPerFrame = 2;

    this.chunks.forEach(chunk => {
      if (chunk.isDirty && rebuilt < maxRebuildsPerFrame) {
        this.rebuildChunkMesh(chunk);
        rebuilt++;
      }
    });
  }

  /**
   * Rebuild mesh for a single chunk
   */
  private rebuildChunkMesh(chunk: Chunk): void {
    // Remove old mesh
    if (chunk.mesh) {
      this.scene.remove(chunk.mesh);
      chunk.dispose();
    }

    // Build new mesh
    const mesh = ChunkMesher.buildMesh(
      chunk,
      (x, y, z) => this.getBlock(x, y, z)
    );

    chunk.mesh = mesh;
    chunk.isDirty = false;
    this.scene.add(mesh);
  }

  /**
   * Raycast to find block player is looking at
   */
  raycast(origin: THREE.Vector3, direction: THREE.Vector3, maxDistance: number = 10): {
    position: THREE.Vector3;
    normal: THREE.Vector3;
    block: BlockType;
  } | null {
    const step = 0.1;
    const current = origin.clone();
    const stepVec = direction.clone().multiplyScalar(step);

    for (let i = 0; i < maxDistance / step; i++) {
      current.add(stepVec);

      const x = Math.floor(current.x);
      const y = Math.floor(current.y);
      const z = Math.floor(current.z);

      const block = this.getBlock(x, y, z);

      if (block !== BlockType.AIR && BlockRegistry.isSolid(block)) {
        // Determine which face was hit
        const px = current.x - x;
        const py = current.y - y;
        const pz = current.z - z;

        let normal = new THREE.Vector3();

        if (px < 0.01) normal.set(-1, 0, 0);
        else if (px > 0.99) normal.set(1, 0, 0);
        else if (py < 0.01) normal.set(0, -1, 0);
        else if (py > 0.99) normal.set(0, 1, 0);
        else if (pz < 0.01) normal.set(0, 0, -1);
        else if (pz > 0.99) normal.set(0, 0, 1);

        return {
          position: new THREE.Vector3(x, y, z),
          normal,
          block
        };
      }
    }

    return null;
  }

  /**
   * Get all chunks (for saving)
   */
  getAllChunks(): Chunk[] {
    return Array.from(this.chunks.values());
  }
}
