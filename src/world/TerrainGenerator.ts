import { PerlinNoise, SimplexNoise } from '../utils/noise';
import { SeededRandom } from '../utils/math';
import { BlockType } from './BlockType';
import { BiomeType, BiomeRegistry } from './Biome';

/**
 * Procedural terrain generation using noise functions
 */
export class TerrainGenerator {
  private heightNoise: SimplexNoise;
  private caveNoise: PerlinNoise;
  private biomeTemperatureNoise: SimplexNoise;
  private biomeHumidityNoise: SimplexNoise;
  private detailNoise: SimplexNoise;
  private seed: number;

  constructor(seed: number) {
    this.seed = seed;
    this.heightNoise = new SimplexNoise(seed);
    this.caveNoise = new PerlinNoise(seed + 1);
    this.biomeTemperatureNoise = new SimplexNoise(seed + 2);
    this.biomeHumidityNoise = new SimplexNoise(seed + 3);
    this.detailNoise = new SimplexNoise(seed + 4);
  }

  /**
   * Get biome at world coordinates
   */
  getBiome(x: number, z: number): BiomeType {
    const scale = 0.003;
    const temperature = (this.biomeTemperatureNoise.noise(x * scale, 0, z * scale) + 1) / 2;
    const humidity = (this.biomeHumidityNoise.noise(x * scale, 100, z * scale) + 1) / 2;
    return BiomeRegistry.selectBiome(temperature, humidity);
  }

  /**
   * Get terrain height at world coordinates
   */
  getHeight(x: number, z: number): number {
    const biome = BiomeRegistry.get(this.getBiome(x, z))!;

    // Base terrain height using multiple octaves
    const baseScale = 0.005;
    const baseHeight = this.heightNoise.octaveNoise(x, 0, z, 4, 0.5, baseScale);

    // Detail noise for variation
    const detailScale = 0.02;
    const detail = this.detailNoise.octaveNoise(x, 0, z, 2, 0.3, detailScale);

    // Combine with biome data
    const height = biome.baseHeight + (baseHeight * biome.heightVariation) + (detail * 3);

    return Math.floor(height);
  }

  /**
   * Check if there should be a cave at this position
   */
  isCave(x: number, y: number, z: number): boolean {
    if (y < 10 || y > 80) return false;

    const caveScale = 0.05;
    const caveValue = this.caveNoise.octaveNoise(x, y, z, 3, 0.5, caveScale);

    // Cave threshold - higher values = more caves
    const threshold = 0.6;
    return caveValue > threshold;
  }

  /**
   * Get block type at world coordinates
   */
  getBlock(x: number, y: number, z: number): BlockType {
    // Bedrock layer
    if (y === 0) return BlockType.BEDROCK;
    if (y < 3 && Math.random() > 0.3) return BlockType.BEDROCK;

    const height = this.getHeight(x, z);
    const biome = BiomeRegistry.get(this.getBiome(x, z))!;

    // Above terrain
    if (y > height) {
      // Water level
      if (y <= 62) {
        return BlockType.WATER;
      }
      return BlockType.AIR;
    }

    // Check for caves
    if (this.isCave(x, y, z)) {
      return y <= 62 ? BlockType.WATER : BlockType.AIR;
    }

    // Surface block
    if (y === height) {
      // Snow on high mountains
      if (biome.id === BiomeType.MOUNTAINS && y > 100) {
        return BlockType.SNOW;
      }
      return biome.surfaceBlock;
    }

    // Subsurface layers
    if (y > height - 4) {
      return biome.subsurfaceBlock;
    }

    // Deep underground - stone with ores
    const stoneDepth = height - 4;
    if (y <= stoneDepth) {
      // Ore generation based on depth
      const oreRandom = this.detailNoise.noise(x * 0.1, y * 0.1, z * 0.1);

      if (y < 16 && oreRandom > 0.95) {
        return BlockType.DIAMOND_ORE;
      } else if (y < 32 && oreRandom > 0.92) {
        return BlockType.GOLD_ORE;
      } else if (y < 64 && oreRandom > 0.88) {
        return BlockType.IRON_ORE;
      } else if (oreRandom > 0.85) {
        return BlockType.COAL_ORE;
      }

      return BlockType.STONE;
    }

    return BlockType.DIRT;
  }

  /**
   * Generate a tree at the given position
   */
  generateTree(
    getBlock: (x: number, y: number, z: number) => BlockType,
    setBlock: (x: number, y: number, z: number, type: BlockType) => void,
    x: number, y: number, z: number
  ): void {
    const random = new SeededRandom(x * 374761393 + z * 668265263 + this.seed);
    const height = random.nextInt(4, 7);

    // Trunk
    for (let i = 0; i < height; i++) {
      setBlock(x, y + i, z, BlockType.WOOD);
    }

    // Leaves
    const leafStart = y + height - 3;
    const leafHeight = 4;

    for (let ly = 0; ly < leafHeight; ly++) {
      const radius = ly === leafHeight - 1 ? 1 : 2;
      const currentY = leafStart + ly;

      for (let lx = -radius; lx <= radius; lx++) {
        for (let lz = -radius; lz <= radius; lz++) {
          if (lx === 0 && lz === 0 && ly < leafHeight - 1) continue;

          const dist = Math.abs(lx) + Math.abs(lz);
          if (dist <= radius + (ly === 0 ? 0 : -1)) {
            const bx = x + lx;
            const bz = z + lz;
            const existing = getBlock(bx, currentY, bz);
            if (existing === BlockType.AIR) {
              setBlock(bx, currentY, bz, BlockType.LEAVES);
            }
          }
        }
      }
    }
  }

  /**
   * Check if a tree should generate at this position
   */
  shouldGenerateTree(x: number, z: number): boolean {
    const biome = BiomeRegistry.get(this.getBiome(x, z))!;
    if (biome.treeChance === 0) return false;

    const random = new SeededRandom(x * 374761393 + z * 668265263 + this.seed);
    return random.next() < biome.treeChance;
  }
}
