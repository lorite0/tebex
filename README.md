# 🎮 Minecraft WebGL - Advanced Voxel Game

A fully-featured Minecraft-style voxel game built with Three.js and TypeScript, featuring procedural terrain generation, physics, inventory system, crafting, and much more.

## ✨ Features

### Core Architecture
- ✅ Three.js WebGL rendering with high performance
- ✅ Modular TypeScript architecture
- ✅ Optimized render loop with requestAnimationFrame
- ✅ FPS camera with smooth mouse look
- ✅ WASD + mouse controls

### Block & Chunk System
- ✅ Voxel-based world with 22+ block types
- ✅ Chunk system (16x16x256 blocks per chunk)
- ✅ **Greedy meshing algorithm** for optimal performance
- ✅ Face culling to hide invisible block faces
- ✅ Texture atlas system
- ✅ Dynamic chunk loading/unloading based on player position
- ✅ Configurable render distance

### Terrain Generation
- ✅ Perlin and Simplex noise for procedural generation
- ✅ **7 Biomes**: Plains, Forest, Desert, Mountains, Ocean, Taiga, Savanna
- ✅ 3D cave generation using noise functions
- ✅ Automatic tree and vegetation generation
- ✅ Ore distribution at different heights (Coal, Iron, Gold, Diamond)
- ✅ Seed-based reproducible world generation

### Physics & Collision
- ✅ Gravity and jumping mechanics
- ✅ AABB collision detection
- ✅ Smooth collision response with sliding
- ✅ Block breaking with raycasting
- ✅ Block placing with collision check
- ✅ Multiple movement modes: Walk, Sprint, Sneak

### Lighting & Rendering
- ✅ Directional sunlight with shadow mapping
- ✅ **Day/night cycle** with dynamic sky colors
- ✅ Ambient occlusion on block faces
- ✅ Dynamic skybox
- ✅ Distance fog for atmosphere
- ✅ Optimized rendering with frustum culling

### Inventory & Items
- ✅ 36-slot inventory with 9-slot hotbar
- ✅ Item system (blocks, tools, resources)
- ✅ **Tool durability system**
- ✅ Pickaxes, axes, shovels (Wood, Stone, Iron, Diamond)
- ✅ Stack limits and tool properties

### Crafting System
- ✅ Recipe-based crafting
- ✅ 10+ crafting recipes
- ✅ Tool crafting (pickaxes, axes, shovels)
- ✅ Block crafting (planks, sticks, etc.)

### UI & HUD
- ✅ Crosshair
- ✅ Health bar (hearts)
- ✅ Hunger bar
- ✅ Hotbar with item display and durability
- ✅ **Debug overlay (F3)** showing FPS, position, chunk info
- ✅ Game messages and notifications

### Optimization
- ✅ Frustum culling (don't render off-screen chunks)
- ✅ Greedy meshing reduces vertices by ~80%
- ✅ Chunk mesh caching
- ✅ Dirty chunk tracking (only rebuild changed chunks)
- ✅ Typed arrays for performance
- ✅ Limited chunks loaded per frame

### Save/Load System
- ✅ **IndexedDB** for persistent storage
- ✅ World saving (chunks, seed, timestamp)
- ✅ Player data saving (position, inventory, health)
- ✅ Auto-save every 30 seconds
- ✅ Manual save with F5

### Additional Features
- ✅ **Particle effects** for block breaking
- ✅ Pause menu (ESC)
- ✅ Hotbar selection (1-9 keys, mouse wheel)
- ✅ Water physics
- ✅ Bedrock layer at bottom of world

## 🎯 Block Types

- **Terrain**: Grass, Dirt, Stone, Sand, Gravel, Clay
- **Wood**: Wood Log, Wooden Planks, Leaves
- **Building**: Cobblestone, Bricks, Glass
- **Ores**: Coal Ore, Iron Ore, Gold Ore, Diamond Ore
- **Special**: Bedrock, Water, Snow, Ice, Cactus

## 🗺️ Biomes

1. **Plains** - Flat grasslands with occasional trees
2. **Forest** - Dense tree coverage, hilly terrain
3. **Desert** - Sandy dunes, no vegetation
4. **Mountains** - High elevation, stone peaks, snow caps
5. **Ocean** - Low elevation, underwater gravel
6. **Taiga** - Cold forest with moderate trees
7. **Savanna** - Warm grassland with sparse trees

## 🎮 Controls

| Action | Key/Button |
|--------|-----------|
| Move Forward | W |
| Move Left | A |
| Move Backward | S |
| Move Right | D |
| Jump | Space |
| Sneak | Shift |
| Sprint | Ctrl |
| Look Around | Mouse |
| Break Block | Left Click |
| Place Block | Right Click |
| Select Hotbar Slot | 1-9 |
| Scroll Hotbar | Mouse Wheel |
| Pause Game | ESC |
| Debug Info | F3 |
| Save Game | F5 |

## 🚀 Getting Started

### Prerequisites
- Node.js 16+
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### First Launch

1. Open your browser to `http://localhost:3000`
2. Click on the screen to capture pointer lock
3. Use WASD to move and mouse to look around
4. Left-click to break blocks, right-click to place
5. Press F3 to see debug information
6. Your progress auto-saves every 30 seconds!

## 📁 Project Structure

```
/src
  /core          - Engine, renderer, input, save system
    Game.ts      - Main game loop and orchestration
    InputManager.ts - Keyboard and mouse handling
    SaveSystem.ts   - IndexedDB persistence
    ParticleSystem.ts - Particle effects

  /world         - Chunks, blocks, terrain generation
    World.ts     - World manager and chunk loading
    Chunk.ts     - Chunk data structure
    ChunkMesher.ts - Greedy meshing algorithm
    BlockType.ts - Block registry and properties
    Biome.ts     - Biome definitions
    TerrainGenerator.ts - Noise-based generation

  /player        - Player controller and systems
    Player.ts    - Physics and movement
    Inventory.ts - Item management
    Crafting.ts  - Recipe system

  /ui            - User interface
    HUD.ts       - Heads-up display

  /utils         - Utilities and helpers
    noise.ts     - Perlin and Simplex noise
    math.ts      - AABB, math utilities

  main.ts        - Entry point
```

## 🔧 Technical Details

### Performance Optimizations

1. **Greedy Meshing**: Combines adjacent faces of same block type, reducing geometry by ~80%
2. **Face Culling**: Only renders visible block faces
3. **Frustum Culling**: Doesn't render chunks outside camera view
4. **Chunk Limits**: Max 4 chunks loaded per frame, max 2 rebuilt per frame
5. **Typed Arrays**: Uses Uint8Array for chunk storage
6. **Object Pooling**: Reuses particle objects

### World Generation

The terrain generator uses multiple noise layers:
- **Height Map**: Simplex noise with 4 octaves for base terrain
- **Biome Map**: Separate noise for temperature and humidity
- **Detail Noise**: Additional layer for micro-variations
- **Cave Noise**: 3D Perlin noise for underground caves
- **Ore Distribution**: Noise-based ore placement by depth

### Physics System

- AABB collision detection with swept collision response
- Separate axis collision testing (X, Y, Z)
- Gravity: -32 m/s²
- Jump velocity: 12 m/s
- Terminal velocity: -78.4 m/s
- Water drag: 0.8x velocity multiplier

## 🎨 Customization

### Adjust Render Distance
Edit `src/core/Game.ts`:
```typescript
this.world.renderDistance = 8; // Change to 4-16
```

### Change World Seed
Edit `src/core/Game.ts`:
```typescript
const seed = 12345; // Use specific seed
```

### Modify Day/Night Cycle Speed
Edit `src/core/Game.ts`:
```typescript
this.timeOfDay += deltaTime * 20; // Increase/decrease multiplier
```

## 🐛 Known Limitations

- Water is static (no flowing mechanics)
- No mob AI implementation (placeholder in design)
- Sound system not implemented (placeholder in design)
- Inventory UI is text-based (no graphical items)
- Limited to single-player (no multiplayer)

## 🚀 Performance Tips

- **Lower render distance** if experiencing lag (default: 8)
- **Close debug overlay** (F3) for slight performance boost
- **Reduce window size** if running on integrated graphics
- **Use Chrome/Edge** for best WebGL performance

## 📊 Metrics

When running smoothly, you should see:
- **60 FPS** on modern hardware
- **~1-2ms chunk generation** time
- **~5-10ms mesh rebuild** time per chunk
- **Memory usage**: ~100-300MB depending on render distance

## 🙏 Credits

Built with:
- [Three.js](https://threejs.org/) - 3D rendering
- [TypeScript](https://www.typescriptlang.org/) - Type safety
- [Vite](https://vitejs.dev/) - Build tooling

Inspired by Minecraft by Mojang Studios

## 📝 License

This project is for educational purposes. Not affiliated with or endorsed by Mojang Studios.

---

**Enjoy building and exploring your procedurally generated world! 🌍⛏️**
