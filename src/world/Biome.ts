import { BlockType } from './BlockType';

/**
 * Biome types
 */
export enum BiomeType {
  PLAINS = 0,
  FOREST = 1,
  DESERT = 2,
  MOUNTAINS = 3,
  OCEAN = 4,
  TAIGA = 5,
  SAVANNA = 6
}

export interface BiomeData {
  id: BiomeType;
  name: string;
  temperature: number;
  humidity: number;
  baseHeight: number;
  heightVariation: number;
  surfaceBlock: BlockType;
  subsurfaceBlock: BlockType;
  treeChance: number;
  grassChance: number;
}

/**
 * Biome registry and selection
 */
export class BiomeRegistry {
  private static biomes: Map<BiomeType, BiomeData> = new Map();

  static initialize() {
    this.register(BiomeType.PLAINS, {
      id: BiomeType.PLAINS,
      name: 'Plains',
      temperature: 0.7,
      humidity: 0.5,
      baseHeight: 64,
      heightVariation: 4,
      surfaceBlock: BlockType.GRASS,
      subsurfaceBlock: BlockType.DIRT,
      treeChance: 0.01,
      grassChance: 0.3
    });

    this.register(BiomeType.FOREST, {
      id: BiomeType.FOREST,
      name: 'Forest',
      temperature: 0.6,
      humidity: 0.8,
      baseHeight: 66,
      heightVariation: 6,
      surfaceBlock: BlockType.GRASS,
      subsurfaceBlock: BlockType.DIRT,
      treeChance: 0.15,
      grassChance: 0.5
    });

    this.register(BiomeType.DESERT, {
      id: BiomeType.DESERT,
      name: 'Desert',
      temperature: 1.0,
      humidity: 0.1,
      baseHeight: 63,
      heightVariation: 8,
      surfaceBlock: BlockType.SAND,
      subsurfaceBlock: BlockType.SAND,
      treeChance: 0.0,
      grassChance: 0.0
    });

    this.register(BiomeType.MOUNTAINS, {
      id: BiomeType.MOUNTAINS,
      name: 'Mountains',
      temperature: 0.3,
      humidity: 0.4,
      baseHeight: 80,
      heightVariation: 32,
      surfaceBlock: BlockType.STONE,
      subsurfaceBlock: BlockType.STONE,
      treeChance: 0.02,
      grassChance: 0.1
    });

    this.register(BiomeType.OCEAN, {
      id: BiomeType.OCEAN,
      name: 'Ocean',
      temperature: 0.5,
      humidity: 1.0,
      baseHeight: 45,
      heightVariation: 8,
      surfaceBlock: BlockType.GRAVEL,
      subsurfaceBlock: BlockType.DIRT,
      treeChance: 0.0,
      grassChance: 0.0
    });

    this.register(BiomeType.TAIGA, {
      id: BiomeType.TAIGA,
      name: 'Taiga',
      temperature: 0.2,
      humidity: 0.6,
      baseHeight: 65,
      heightVariation: 8,
      surfaceBlock: BlockType.GRASS,
      subsurfaceBlock: BlockType.DIRT,
      treeChance: 0.12,
      grassChance: 0.2
    });

    this.register(BiomeType.SAVANNA, {
      id: BiomeType.SAVANNA,
      name: 'Savanna',
      temperature: 0.9,
      humidity: 0.3,
      baseHeight: 62,
      heightVariation: 5,
      surfaceBlock: BlockType.GRASS,
      subsurfaceBlock: BlockType.DIRT,
      treeChance: 0.03,
      grassChance: 0.4
    });
  }

  static register(type: BiomeType, data: BiomeData) {
    this.biomes.set(type, data);
  }

  static get(type: BiomeType): BiomeData | undefined {
    return this.biomes.get(type);
  }

  static selectBiome(temperature: number, humidity: number): BiomeType {
    // Simple biome selection based on temperature and humidity
    if (temperature < 0.2) {
      return BiomeType.TAIGA;
    } else if (temperature > 0.85 && humidity < 0.3) {
      return BiomeType.DESERT;
    } else if (temperature > 0.8 && humidity < 0.5) {
      return BiomeType.SAVANNA;
    } else if (humidity < 0.3) {
      return humidity < 0.15 ? BiomeType.DESERT : BiomeType.PLAINS;
    } else if (humidity > 0.7) {
      return BiomeType.FOREST;
    } else if (temperature > 0.6) {
      return BiomeType.PLAINS;
    } else {
      return BiomeType.MOUNTAINS;
    }
  }
}
