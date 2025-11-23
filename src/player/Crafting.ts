import { ItemType, Inventory } from './Inventory';

export interface Recipe {
  result: ItemType;
  resultCount: number;
  ingredients: { type: ItemType; count: number }[];
  pattern?: string[];
}

/**
 * Crafting system with recipes
 */
export class CraftingSystem {
  private static recipes: Recipe[] = [];

  static initialize() {
    // Wood to Planks
    this.addRecipe({
      result: ItemType.BLOCK_PLANKS,
      resultCount: 4,
      ingredients: [{ type: ItemType.BLOCK_WOOD, count: 1 }]
    });

    // Planks to Sticks
    this.addRecipe({
      result: ItemType.STICK,
      resultCount: 4,
      ingredients: [{ type: ItemType.BLOCK_PLANKS, count: 2 }]
    });

    // Wooden Pickaxe
    this.addRecipe({
      result: ItemType.WOODEN_PICKAXE,
      resultCount: 1,
      ingredients: [
        { type: ItemType.BLOCK_PLANKS, count: 3 },
        { type: ItemType.STICK, count: 2 }
      ],
      pattern: ['PPP', ' S ', ' S ']
    });

    // Stone Pickaxe
    this.addRecipe({
      result: ItemType.STONE_PICKAXE,
      resultCount: 1,
      ingredients: [
        { type: ItemType.BLOCK_COBBLESTONE, count: 3 },
        { type: ItemType.STICK, count: 2 }
      ],
      pattern: ['CCC', ' S ', ' S ']
    });

    // Iron Pickaxe
    this.addRecipe({
      result: ItemType.IRON_PICKAXE,
      resultCount: 1,
      ingredients: [
        { type: ItemType.IRON_INGOT, count: 3 },
        { type: ItemType.STICK, count: 2 }
      ],
      pattern: ['III', ' S ', ' S ']
    });

    // Diamond Pickaxe
    this.addRecipe({
      result: ItemType.DIAMOND_PICKAXE,
      resultCount: 1,
      ingredients: [
        { type: ItemType.DIAMOND, count: 3 },
        { type: ItemType.STICK, count: 2 }
      ],
      pattern: ['DDD', ' S ', ' S ']
    });

    // Wooden Axe
    this.addRecipe({
      result: ItemType.WOODEN_AXE,
      resultCount: 1,
      ingredients: [
        { type: ItemType.BLOCK_PLANKS, count: 3 },
        { type: ItemType.STICK, count: 2 }
      ],
      pattern: ['PP ', 'PS ', ' S ']
    });

    // Stone Axe
    this.addRecipe({
      result: ItemType.STONE_AXE,
      resultCount: 1,
      ingredients: [
        { type: ItemType.BLOCK_COBBLESTONE, count: 3 },
        { type: ItemType.STICK, count: 2 }
      ],
      pattern: ['CC ', 'CS ', ' S ']
    });

    // Wooden Shovel
    this.addRecipe({
      result: ItemType.WOODEN_SHOVEL,
      resultCount: 1,
      ingredients: [
        { type: ItemType.BLOCK_PLANKS, count: 1 },
        { type: ItemType.STICK, count: 2 }
      ],
      pattern: [' P ', ' S ', ' S ']
    });

    // Stone Shovel
    this.addRecipe({
      result: ItemType.STONE_SHOVEL,
      resultCount: 1,
      ingredients: [
        { type: ItemType.BLOCK_COBBLESTONE, count: 1 },
        { type: ItemType.STICK, count: 2 }
      ],
      pattern: [' C ', ' S ', ' S ']
    });
  }

  static addRecipe(recipe: Recipe) {
    this.recipes.push(recipe);
  }

  /**
   * Get all available recipes
   */
  static getRecipes(): Recipe[] {
    return this.recipes;
  }

  /**
   * Check if a recipe can be crafted with the given inventory
   */
  static canCraft(recipe: Recipe, inventory: Inventory): boolean {
    for (const ingredient of recipe.ingredients) {
      if (!inventory.hasItem(ingredient.type, ingredient.count)) {
        return false;
      }
    }
    return true;
  }

  /**
   * Craft a recipe
   */
  static craft(recipe: Recipe, inventory: Inventory): boolean {
    if (!this.canCraft(recipe, inventory)) {
      return false;
    }

    // Remove ingredients
    for (const ingredient of recipe.ingredients) {
      if (!inventory.removeItem(ingredient.type, ingredient.count)) {
        // This shouldn't happen if canCraft returned true, but just in case
        return false;
      }
    }

    // Add result
    if (!inventory.addItem(recipe.result, recipe.resultCount)) {
      // If can't add result, give back ingredients
      for (const ingredient of recipe.ingredients) {
        inventory.addItem(ingredient.type, ingredient.count);
      }
      return false;
    }

    return true;
  }

  /**
   * Get all craftable recipes with current inventory
   */
  static getCraftableRecipes(inventory: Inventory): Recipe[] {
    return this.recipes.filter(recipe => this.canCraft(recipe, inventory));
  }
}
