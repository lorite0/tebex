import { BlockType } from '../world/BlockType';

export enum ItemType {
  // Blocks
  BLOCK_GRASS = BlockType.GRASS,
  BLOCK_DIRT = BlockType.DIRT,
  BLOCK_STONE = BlockType.STONE,
  BLOCK_WOOD = BlockType.WOOD,
  BLOCK_PLANKS = BlockType.PLANKS,
  BLOCK_COBBLESTONE = BlockType.COBBLESTONE,
  BLOCK_SAND = BlockType.SAND,
  BLOCK_GLASS = BlockType.GLASS,
  BLOCK_BRICK = BlockType.BRICK,

  // Tools
  WOODEN_PICKAXE = 100,
  STONE_PICKAXE = 101,
  IRON_PICKAXE = 102,
  DIAMOND_PICKAXE = 103,

  WOODEN_AXE = 110,
  STONE_AXE = 111,
  IRON_AXE = 112,
  DIAMOND_AXE = 113,

  WOODEN_SHOVEL = 120,
  STONE_SHOVEL = 121,
  IRON_SHOVEL = 122,
  DIAMOND_SHOVEL = 123,

  // Resources
  COAL = 200,
  IRON_INGOT = 201,
  GOLD_INGOT = 202,
  DIAMOND = 203,
  STICK = 204
}

export interface Item {
  type: ItemType;
  count: number;
  durability?: number;
  maxDurability?: number;
}

export interface ItemData {
  id: ItemType;
  name: string;
  maxStack: number;
  isTool: boolean;
  toolPower?: number;
  durability?: number;
}

/**
 * Item registry and data
 */
export class ItemRegistry {
  private static items: Map<ItemType, ItemData> = new Map();

  static initialize() {
    // Blocks
    this.register(ItemType.BLOCK_GRASS, {
      id: ItemType.BLOCK_GRASS,
      name: 'Grass Block',
      maxStack: 64,
      isTool: false
    });

    this.register(ItemType.BLOCK_DIRT, {
      id: ItemType.BLOCK_DIRT,
      name: 'Dirt',
      maxStack: 64,
      isTool: false
    });

    this.register(ItemType.BLOCK_STONE, {
      id: ItemType.BLOCK_STONE,
      name: 'Stone',
      maxStack: 64,
      isTool: false
    });

    this.register(ItemType.BLOCK_COBBLESTONE, {
      id: ItemType.BLOCK_COBBLESTONE,
      name: 'Cobblestone',
      maxStack: 64,
      isTool: false
    });

    this.register(ItemType.BLOCK_WOOD, {
      id: ItemType.BLOCK_WOOD,
      name: 'Oak Log',
      maxStack: 64,
      isTool: false
    });

    this.register(ItemType.BLOCK_PLANKS, {
      id: ItemType.BLOCK_PLANKS,
      name: 'Oak Planks',
      maxStack: 64,
      isTool: false
    });

    this.register(ItemType.BLOCK_SAND, {
      id: ItemType.BLOCK_SAND,
      name: 'Sand',
      maxStack: 64,
      isTool: false
    });

    this.register(ItemType.BLOCK_GLASS, {
      id: ItemType.BLOCK_GLASS,
      name: 'Glass',
      maxStack: 64,
      isTool: false
    });

    this.register(ItemType.BLOCK_BRICK, {
      id: ItemType.BLOCK_BRICK,
      name: 'Bricks',
      maxStack: 64,
      isTool: false
    });

    // Tools - Pickaxes
    this.register(ItemType.WOODEN_PICKAXE, {
      id: ItemType.WOODEN_PICKAXE,
      name: 'Wooden Pickaxe',
      maxStack: 1,
      isTool: true,
      toolPower: 1,
      durability: 59
    });

    this.register(ItemType.STONE_PICKAXE, {
      id: ItemType.STONE_PICKAXE,
      name: 'Stone Pickaxe',
      maxStack: 1,
      isTool: true,
      toolPower: 2,
      durability: 131
    });

    this.register(ItemType.IRON_PICKAXE, {
      id: ItemType.IRON_PICKAXE,
      name: 'Iron Pickaxe',
      maxStack: 1,
      isTool: true,
      toolPower: 3,
      durability: 250
    });

    this.register(ItemType.DIAMOND_PICKAXE, {
      id: ItemType.DIAMOND_PICKAXE,
      name: 'Diamond Pickaxe',
      maxStack: 1,
      isTool: true,
      toolPower: 4,
      durability: 1561
    });

    // Resources
    this.register(ItemType.COAL, {
      id: ItemType.COAL,
      name: 'Coal',
      maxStack: 64,
      isTool: false
    });

    this.register(ItemType.IRON_INGOT, {
      id: ItemType.IRON_INGOT,
      name: 'Iron Ingot',
      maxStack: 64,
      isTool: false
    });

    this.register(ItemType.GOLD_INGOT, {
      id: ItemType.GOLD_INGOT,
      name: 'Gold Ingot',
      maxStack: 64,
      isTool: false
    });

    this.register(ItemType.DIAMOND, {
      id: ItemType.DIAMOND,
      name: 'Diamond',
      maxStack: 64,
      isTool: false
    });

    this.register(ItemType.STICK, {
      id: ItemType.STICK,
      name: 'Stick',
      maxStack: 64,
      isTool: false
    });
  }

  static register(type: ItemType, data: ItemData) {
    this.items.set(type, data);
  }

  static get(type: ItemType): ItemData | undefined {
    return this.items.get(type);
  }
}

/**
 * Inventory system
 */
export class Inventory {
  private readonly HOTBAR_SIZE = 9;
  private readonly INVENTORY_SIZE = 36;

  public slots: (Item | null)[];
  public selectedSlot: number = 0;

  constructor() {
    this.slots = new Array(this.INVENTORY_SIZE).fill(null);
  }

  /**
   * Add item to inventory
   */
  addItem(type: ItemType, count: number = 1): boolean {
    const itemData = ItemRegistry.get(type);
    if (!itemData) return false;

    let remaining = count;

    // Try to stack with existing items
    for (let i = 0; i < this.slots.length && remaining > 0; i++) {
      const slot = this.slots[i];

      if (slot && slot.type === type && slot.count < itemData.maxStack) {
        const addAmount = Math.min(remaining, itemData.maxStack - slot.count);
        slot.count += addAmount;
        remaining -= addAmount;
      }
    }

    // Add to empty slots
    for (let i = 0; i < this.slots.length && remaining > 0; i++) {
      if (!this.slots[i]) {
        const addAmount = Math.min(remaining, itemData.maxStack);

        this.slots[i] = {
          type,
          count: addAmount
        };

        if (itemData.isTool && itemData.durability) {
          this.slots[i]!.durability = itemData.durability;
          this.slots[i]!.maxDurability = itemData.durability;
        }

        remaining -= addAmount;
      }
    }

    return remaining === 0;
  }

  /**
   * Remove item from inventory
   */
  removeItem(type: ItemType, count: number = 1): boolean {
    let remaining = count;

    for (let i = this.slots.length - 1; i >= 0 && remaining > 0; i--) {
      const slot = this.slots[i];

      if (slot && slot.type === type) {
        const removeAmount = Math.min(remaining, slot.count);
        slot.count -= removeAmount;
        remaining -= removeAmount;

        if (slot.count <= 0) {
          this.slots[i] = null;
        }
      }
    }

    return remaining === 0;
  }

  /**
   * Get item in selected hotbar slot
   */
  getSelectedItem(): Item | null {
    return this.slots[this.selectedSlot];
  }

  /**
   * Get hotbar items
   */
  getHotbar(): (Item | null)[] {
    return this.slots.slice(0, this.HOTBAR_SIZE);
  }

  /**
   * Swap two slots
   */
  swapSlots(slot1: number, slot2: number): void {
    if (slot1 < 0 || slot1 >= this.INVENTORY_SIZE || slot2 < 0 || slot2 >= this.INVENTORY_SIZE) {
      return;
    }

    const temp = this.slots[slot1];
    this.slots[slot1] = this.slots[slot2];
    this.slots[slot2] = temp;
  }

  /**
   * Damage tool in selected slot
   */
  damageTool(amount: number = 1): void {
    const item = this.getSelectedItem();
    if (!item || item.durability === undefined) return;

    item.durability -= amount;

    if (item.durability <= 0) {
      this.slots[this.selectedSlot] = null;
    }
  }

  /**
   * Check if inventory has item
   */
  hasItem(type: ItemType, count: number = 1): boolean {
    let found = 0;

    for (const slot of this.slots) {
      if (slot && slot.type === type) {
        found += slot.count;
        if (found >= count) return true;
      }
    }

    return false;
  }

  /**
   * Get total count of item type
   */
  getItemCount(type: ItemType): number {
    let count = 0;

    for (const slot of this.slots) {
      if (slot && slot.type === type) {
        count += slot.count;
      }
    }

    return count;
  }

  /**
   * Serialize inventory for saving
   */
  serialize(): string {
    return JSON.stringify(this.slots);
  }

  /**
   * Deserialize inventory from save data
   */
  deserialize(data: string): void {
    try {
      this.slots = JSON.parse(data);
    } catch (e) {
      console.error('Failed to deserialize inventory:', e);
    }
  }
}
