import { Player } from '../player/Player';
import { Inventory, ItemRegistry } from '../player/Inventory';

/**
 * HUD rendering and UI management
 */
export class HUD {
  private container: HTMLElement;
  private crosshair: HTMLElement;
  private healthBar: HTMLElement;
  private hungerBar: HTMLElement;
  private hotbar: HTMLElement;
  private debugOverlay: HTMLElement;
  private showDebug: boolean = false;

  constructor() {
    this.container = document.getElementById('hud')!;

    // Create crosshair
    this.crosshair = this.createElement('crosshair');
    this.crosshair.innerHTML = '+';

    // Create health bar
    this.healthBar = this.createElement('health-bar');
    for (let i = 0; i < 10; i++) {
      const heart = document.createElement('span');
      heart.className = 'heart';
      heart.innerHTML = '♥';
      this.healthBar.appendChild(heart);
    }

    // Create hunger bar
    this.hungerBar = this.createElement('hunger-bar');
    for (let i = 0; i < 10; i++) {
      const food = document.createElement('span');
      food.className = 'food';
      food.innerHTML = '🍖';
      this.hungerBar.appendChild(food);
    }

    // Create hotbar
    this.hotbar = this.createElement('hotbar');

    // Create debug overlay
    this.debugOverlay = this.createElement('debug-overlay');
    this.debugOverlay.style.display = 'none';

    // Setup F3 key for debug
    window.addEventListener('keydown', (e) => {
      if (e.code === 'F3') {
        e.preventDefault();
        this.showDebug = !this.showDebug;
        this.debugOverlay.style.display = this.showDebug ? 'block' : 'none';
      }
    });
  }

  private createElement(className: string): HTMLElement {
    const element = document.createElement('div');
    element.className = className;
    this.container.appendChild(element);
    return element;
  }

  /**
   * Update HUD display
   */
  update(player: Player, inventory: Inventory, fps: number): void {
    this.updateHealth(player);
    this.updateHunger(player);
    this.updateHotbar(inventory);

    if (this.showDebug) {
      this.updateDebug(player, fps);
    }
  }

  private updateHealth(player: Player): void {
    const hearts = this.healthBar.querySelectorAll('.heart');
    const healthRatio = player.health / player.maxHealth;
    const fullHearts = Math.floor(healthRatio * 10);

    hearts.forEach((heart, i) => {
      if (i < fullHearts) {
        (heart as HTMLElement).style.opacity = '1';
      } else if (i === fullHearts && healthRatio * 10 % 1 >= 0.5) {
        (heart as HTMLElement).style.opacity = '0.5';
      } else {
        (heart as HTMLElement).style.opacity = '0.2';
      }
    });
  }

  private updateHunger(player: Player): void {
    const foods = this.hungerBar.querySelectorAll('.food');
    const hungerRatio = player.hunger / player.maxHunger;
    const fullFoods = Math.floor(hungerRatio * 10);

    foods.forEach((food, i) => {
      if (i < fullFoods) {
        (food as HTMLElement).style.opacity = '1';
      } else if (i === fullFoods && hungerRatio * 10 % 1 >= 0.5) {
        (food as HTMLElement).style.opacity = '0.5';
      } else {
        (food as HTMLElement).style.opacity = '0.2';
      }
    });
  }

  private updateHotbar(inventory: Inventory): void {
    const hotbarItems = inventory.getHotbar();

    // Clear hotbar
    this.hotbar.innerHTML = '';

    // Render slots
    for (let i = 0; i < 9; i++) {
      const slot = document.createElement('div');
      slot.className = 'hotbar-slot';

      if (i === inventory.selectedSlot) {
        slot.classList.add('selected');
      }

      const item = hotbarItems[i];
      if (item) {
        const itemData = ItemRegistry.get(item.type);
        if (itemData) {
          const itemName = document.createElement('div');
          itemName.className = 'item-name';
          itemName.textContent = itemData.name.substring(0, 3);
          slot.appendChild(itemName);

          if (item.count > 1) {
            const count = document.createElement('div');
            count.className = 'item-count';
            count.textContent = item.count.toString();
            slot.appendChild(count);
          }

          if (item.durability !== undefined && item.maxDurability) {
            const durability = document.createElement('div');
            durability.className = 'item-durability';
            const durabilityPercent = (item.durability / item.maxDurability) * 100;
            durability.style.width = `${durabilityPercent}%`;
            slot.appendChild(durability);
          }
        }
      }

      // Slot number
      const slotNumber = document.createElement('div');
      slotNumber.className = 'slot-number';
      slotNumber.textContent = ((i + 1) % 10).toString();
      slot.appendChild(slotNumber);

      this.hotbar.appendChild(slot);
    }
  }

  private updateDebug(player: Player, fps: number): void {
    const pos = player.position;
    const rot = player.rotation;

    const debugText = `
      FPS: ${fps.toFixed(0)}
      Position: ${pos.x.toFixed(2)}, ${pos.y.toFixed(2)}, ${pos.z.toFixed(2)}
      Rotation: ${(rot.x * 180 / Math.PI).toFixed(1)}°, ${(rot.y * 180 / Math.PI).toFixed(1)}°
      Chunk: ${Math.floor(pos.x / 16)}, ${Math.floor(pos.z / 16)}
      On Ground: ${player.isOnGround}
      In Water: ${player.isInWater}
      Health: ${player.health}/${player.maxHealth}
      Hunger: ${player.hunger}/${player.maxHunger}
    `;

    this.debugOverlay.textContent = debugText.trim();
  }

  /**
   * Show message to player
   */
  showMessage(message: string, duration: number = 3000): void {
    const messageEl = document.createElement('div');
    messageEl.className = 'game-message';
    messageEl.textContent = message;
    this.container.appendChild(messageEl);

    setTimeout(() => {
      messageEl.remove();
    }, duration);
  }
}
