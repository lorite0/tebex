import { World } from '../world/World';
import { Player } from '../player/Player';
import { Inventory } from '../player/Inventory';

interface WorldSave {
  seed: number;
  chunks: { [key: string]: ArrayBuffer };
  timestamp: number;
}

interface PlayerSave {
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  health: number;
  hunger: number;
  inventory: string;
  selectedSlot: number;
}

/**
 * Save/Load system using IndexedDB
 */
export class SaveSystem {
  private dbName = 'MinecraftWebGL';
  private dbVersion = 1;
  private db: IDBDatabase | null = null;

  async initialize(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        if (!db.objectStoreNames.contains('worlds')) {
          db.createObjectStore('worlds', { keyPath: 'id' });
        }

        if (!db.objectStoreNames.contains('players')) {
          db.createObjectStore('players', { keyPath: 'id' });
        }
      };
    });
  }

  /**
   * Save world to IndexedDB
   */
  async saveWorld(worldId: string, world: World): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const chunks: { [key: string]: ArrayBuffer } = {};

    world.getAllChunks().forEach(chunk => {
      const key = `${chunk.chunkX},${chunk.chunkZ}`;
      chunks[key] = chunk.serialize();
    });

    const worldSave: WorldSave = {
      seed: world.generator['seed'],
      chunks,
      timestamp: Date.now()
    };

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['worlds'], 'readwrite');
      const store = transaction.objectStore('worlds');
      const request = store.put({ id: worldId, ...worldSave });

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  /**
   * Load world from IndexedDB
   */
  async loadWorld(worldId: string): Promise<WorldSave | null> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['worlds'], 'readonly');
      const store = transaction.objectStore('worlds');
      const request = store.get(worldId);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        if (request.result) {
          resolve(request.result as WorldSave);
        } else {
          resolve(null);
        }
      };
    });
  }

  /**
   * Save player data
   */
  async savePlayer(playerId: string, player: Player, inventory: Inventory): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const playerSave: PlayerSave = {
      position: {
        x: player.position.x,
        y: player.position.y,
        z: player.position.z
      },
      rotation: {
        x: player.rotation.x,
        y: player.rotation.y,
        z: player.rotation.z
      },
      health: player.health,
      hunger: player.hunger,
      inventory: inventory.serialize(),
      selectedSlot: inventory.selectedSlot
    };

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['players'], 'readwrite');
      const store = transaction.objectStore('players');
      const request = store.put({ id: playerId, ...playerSave });

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  /**
   * Load player data
   */
  async loadPlayer(playerId: string): Promise<PlayerSave | null> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['players'], 'readonly');
      const store = transaction.objectStore('players');
      const request = store.get(playerId);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        if (request.result) {
          resolve(request.result as PlayerSave);
        } else {
          resolve(null);
        }
      };
    });
  }

  /**
   * Delete world
   */
  async deleteWorld(worldId: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['worlds'], 'readwrite');
      const store = transaction.objectStore('worlds');
      const request = store.delete(worldId);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  /**
   * List all saved worlds
   */
  async listWorlds(): Promise<string[]> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['worlds'], 'readonly');
      const store = transaction.objectStore('worlds');
      const request = store.getAllKeys();

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        resolve(request.result as string[]);
      };
    });
  }
}
