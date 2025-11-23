import * as THREE from 'three';
import { BlockType, BlockRegistry } from './BlockType';
import { TerrainGenerator } from './TerrainGenerator';

export const CHUNK_SIZE = 16;
export const CHUNK_HEIGHT = 256;

/**
 * Represents a 16x256x16 chunk of blocks
 */
export class Chunk {
  public blocks: Uint8Array;
  public mesh: THREE.Mesh | null = null;
  public isDirty: boolean = true;
  public isGenerated: boolean = false;
  public position: THREE.Vector2;

  constructor(public chunkX: number, public chunkZ: number) {
    this.blocks = new Uint8Array(CHUNK_SIZE * CHUNK_HEIGHT * CHUNK_SIZE);
    this.position = new THREE.Vector2(chunkX, chunkZ);
  }

  /**
   * Get block at local chunk coordinates
   */
  getBlock(x: number, y: number, z: number): BlockType {
    if (x < 0 || x >= CHUNK_SIZE || y < 0 || y >= CHUNK_HEIGHT || z < 0 || z >= CHUNK_SIZE) {
      return BlockType.AIR;
    }
    const index = x + z * CHUNK_SIZE + y * CHUNK_SIZE * CHUNK_SIZE;
    return this.blocks[index];
  }

  /**
   * Set block at local chunk coordinates
   */
  setBlock(x: number, y: number, z: number, type: BlockType): void {
    if (x < 0 || x >= CHUNK_SIZE || y < 0 || y >= CHUNK_HEIGHT || z < 0 || z >= CHUNK_SIZE) {
      return;
    }
    const index = x + z * CHUNK_SIZE + y * CHUNK_SIZE * CHUNK_SIZE;
    if (this.blocks[index] !== type) {
      this.blocks[index] = type;
      this.isDirty = true;
    }
  }

  /**
   * Generate terrain for this chunk
   */
  generate(generator: TerrainGenerator): void {
    const worldX = this.chunkX * CHUNK_SIZE;
    const worldZ = this.chunkZ * CHUNK_SIZE;

    // Generate blocks
    for (let x = 0; x < CHUNK_SIZE; x++) {
      for (let z = 0; z < CHUNK_SIZE; z++) {
        const wx = worldX + x;
        const wz = worldZ + z;

        for (let y = 0; y < CHUNK_HEIGHT; y++) {
          const blockType = generator.getBlock(wx, y, wz);
          this.setBlock(x, y, z, blockType);
        }
      }
    }

    this.isGenerated = true;
    this.isDirty = true;
  }

  /**
   * Generate trees and vegetation (post-generation pass)
   */
  generateVegetation(
    generator: TerrainGenerator,
    getBlockWorld: (x: number, y: number, z: number) => BlockType,
    setBlockWorld: (x: number, y: number, z: number, type: BlockType) => void
  ): void {
    const worldX = this.chunkX * CHUNK_SIZE;
    const worldZ = this.chunkZ * CHUNK_SIZE;

    for (let x = 0; x < CHUNK_SIZE; x++) {
      for (let z = 0; z < CHUNK_SIZE; z++) {
        const wx = worldX + x;
        const wz = worldZ + z;

        if (generator.shouldGenerateTree(wx, wz)) {
          const height = generator.getHeight(wx, wz);
          const surfaceBlock = getBlockWorld(wx, height, wz);

          if (surfaceBlock === BlockType.GRASS && height > 62) {
            generator.generateTree(getBlockWorld, setBlockWorld, wx, height + 1, wz);
          }
        }
      }
    }

    this.isDirty = true;
  }

  /**
   * Serialize chunk data for saving
   */
  serialize(): ArrayBuffer {
    return this.blocks.buffer.slice(0);
  }

  /**
   * Deserialize chunk data from saved data
   */
  deserialize(data: ArrayBuffer): void {
    this.blocks = new Uint8Array(data);
    this.isGenerated = true;
    this.isDirty = true;
  }

  /**
   * Dispose of chunk resources
   */
  dispose(): void {
    if (this.mesh) {
      this.mesh.geometry.dispose();
      if (Array.isArray(this.mesh.material)) {
        this.mesh.material.forEach(m => m.dispose());
      } else {
        this.mesh.material.dispose();
      }
      this.mesh = null;
    }
  }
}
