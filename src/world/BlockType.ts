/**
 * Block types and their properties
 */
export enum BlockType {
  AIR = 0,
  GRASS = 1,
  DIRT = 2,
  STONE = 3,
  COBBLESTONE = 4,
  WOOD = 5,
  PLANKS = 6,
  LEAVES = 7,
  WATER = 8,
  SAND = 9,
  GRAVEL = 10,
  COAL_ORE = 11,
  IRON_ORE = 12,
  GOLD_ORE = 13,
  DIAMOND_ORE = 14,
  BEDROCK = 15,
  GLASS = 16,
  BRICK = 17,
  SNOW = 18,
  ICE = 19,
  CACTUS = 20,
  CLAY = 21
}

export interface BlockFaceTexture {
  top: number;
  bottom: number;
  side: number;
}

export interface BlockProperties {
  id: number;
  name: string;
  transparent: boolean;
  solid: boolean;
  liquid: boolean;
  hardness: number;
  textures: BlockFaceTexture | number;
  lightLevel: number;
}

/**
 * Block data registry
 */
export class BlockRegistry {
  private static blocks: Map<BlockType, BlockProperties> = new Map();

  static initialize() {
    // Texture atlas indices (16x16 atlas)
    const ATLAS_SIZE = 16;

    const tex = (x: number, y: number) => y * ATLAS_SIZE + x;

    this.register(BlockType.AIR, {
      id: BlockType.AIR,
      name: 'Air',
      transparent: true,
      solid: false,
      liquid: false,
      hardness: 0,
      textures: 0,
      lightLevel: 0
    });

    this.register(BlockType.GRASS, {
      id: BlockType.GRASS,
      name: 'Grass Block',
      transparent: false,
      solid: true,
      liquid: false,
      hardness: 0.6,
      textures: { top: tex(0, 0), bottom: tex(2, 0), side: tex(1, 0) },
      lightLevel: 0
    });

    this.register(BlockType.DIRT, {
      id: BlockType.DIRT,
      name: 'Dirt',
      transparent: false,
      solid: true,
      liquid: false,
      hardness: 0.5,
      textures: tex(2, 0),
      lightLevel: 0
    });

    this.register(BlockType.STONE, {
      id: BlockType.STONE,
      name: 'Stone',
      transparent: false,
      solid: true,
      liquid: false,
      hardness: 1.5,
      textures: tex(3, 0),
      lightLevel: 0
    });

    this.register(BlockType.COBBLESTONE, {
      id: BlockType.COBBLESTONE,
      name: 'Cobblestone',
      transparent: false,
      solid: true,
      liquid: false,
      hardness: 2.0,
      textures: tex(4, 0),
      lightLevel: 0
    });

    this.register(BlockType.WOOD, {
      id: BlockType.WOOD,
      name: 'Wood Log',
      transparent: false,
      solid: true,
      liquid: false,
      hardness: 2.0,
      textures: { top: tex(5, 0), bottom: tex(5, 0), side: tex(6, 0) },
      lightLevel: 0
    });

    this.register(BlockType.PLANKS, {
      id: BlockType.PLANKS,
      name: 'Wooden Planks',
      transparent: false,
      solid: true,
      liquid: false,
      hardness: 2.0,
      textures: tex(7, 0),
      lightLevel: 0
    });

    this.register(BlockType.LEAVES, {
      id: BlockType.LEAVES,
      name: 'Leaves',
      transparent: true,
      solid: true,
      liquid: false,
      hardness: 0.2,
      textures: tex(8, 0),
      lightLevel: 0
    });

    this.register(BlockType.WATER, {
      id: BlockType.WATER,
      name: 'Water',
      transparent: true,
      solid: false,
      liquid: true,
      hardness: 100,
      textures: tex(9, 0),
      lightLevel: 0
    });

    this.register(BlockType.SAND, {
      id: BlockType.SAND,
      name: 'Sand',
      transparent: false,
      solid: true,
      liquid: false,
      hardness: 0.5,
      textures: tex(10, 0),
      lightLevel: 0
    });

    this.register(BlockType.GRAVEL, {
      id: BlockType.GRAVEL,
      name: 'Gravel',
      transparent: false,
      solid: true,
      liquid: false,
      hardness: 0.6,
      textures: tex(11, 0),
      lightLevel: 0
    });

    this.register(BlockType.COAL_ORE, {
      id: BlockType.COAL_ORE,
      name: 'Coal Ore',
      transparent: false,
      solid: true,
      liquid: false,
      hardness: 3.0,
      textures: tex(12, 0),
      lightLevel: 0
    });

    this.register(BlockType.IRON_ORE, {
      id: BlockType.IRON_ORE,
      name: 'Iron Ore',
      transparent: false,
      solid: true,
      liquid: false,
      hardness: 3.0,
      textures: tex(13, 0),
      lightLevel: 0
    });

    this.register(BlockType.GOLD_ORE, {
      id: BlockType.GOLD_ORE,
      name: 'Gold Ore',
      transparent: false,
      solid: true,
      liquid: false,
      hardness: 3.0,
      textures: tex(14, 0),
      lightLevel: 0
    });

    this.register(BlockType.DIAMOND_ORE, {
      id: BlockType.DIAMOND_ORE,
      name: 'Diamond Ore',
      transparent: false,
      solid: true,
      liquid: false,
      hardness: 3.0,
      textures: tex(15, 0),
      lightLevel: 0
    });

    this.register(BlockType.BEDROCK, {
      id: BlockType.BEDROCK,
      name: 'Bedrock',
      transparent: false,
      solid: true,
      liquid: false,
      hardness: -1,
      textures: tex(0, 1),
      lightLevel: 0
    });

    this.register(BlockType.GLASS, {
      id: BlockType.GLASS,
      name: 'Glass',
      transparent: true,
      solid: true,
      liquid: false,
      hardness: 0.3,
      textures: tex(1, 1),
      lightLevel: 0
    });

    this.register(BlockType.BRICK, {
      id: BlockType.BRICK,
      name: 'Bricks',
      transparent: false,
      solid: true,
      liquid: false,
      hardness: 2.0,
      textures: tex(2, 1),
      lightLevel: 0
    });

    this.register(BlockType.SNOW, {
      id: BlockType.SNOW,
      name: 'Snow',
      transparent: false,
      solid: true,
      liquid: false,
      hardness: 0.1,
      textures: tex(3, 1),
      lightLevel: 0
    });

    this.register(BlockType.ICE, {
      id: BlockType.ICE,
      name: 'Ice',
      transparent: true,
      solid: true,
      liquid: false,
      hardness: 0.5,
      textures: tex(4, 1),
      lightLevel: 0
    });

    this.register(BlockType.CACTUS, {
      id: BlockType.CACTUS,
      name: 'Cactus',
      transparent: true,
      solid: true,
      liquid: false,
      hardness: 0.4,
      textures: { top: tex(5, 1), bottom: tex(6, 1), side: tex(7, 1) },
      lightLevel: 0
    });

    this.register(BlockType.CLAY, {
      id: BlockType.CLAY,
      name: 'Clay',
      transparent: false,
      solid: true,
      liquid: false,
      hardness: 0.6,
      textures: tex(8, 1),
      lightLevel: 0
    });
  }

  static register(type: BlockType, properties: BlockProperties) {
    this.blocks.set(type, properties);
  }

  static get(type: BlockType): BlockProperties | undefined {
    return this.blocks.get(type);
  }

  static isTransparent(type: BlockType): boolean {
    return this.blocks.get(type)?.transparent ?? true;
  }

  static isSolid(type: BlockType): boolean {
    return this.blocks.get(type)?.solid ?? false;
  }

  static isLiquid(type: BlockType): boolean {
    return this.blocks.get(type)?.liquid ?? false;
  }
}
