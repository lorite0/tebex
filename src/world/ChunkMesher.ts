import * as THREE from 'three';
import { Chunk, CHUNK_SIZE, CHUNK_HEIGHT } from './Chunk';
import { BlockType, BlockRegistry } from './BlockType';

/**
 * Face directions for meshing
 */
enum FaceDirection {
  NORTH = 0,
  SOUTH = 1,
  EAST = 2,
  WEST = 3,
  TOP = 4,
  BOTTOM = 5
}

interface Face {
  x: number;
  y: number;
  z: number;
  direction: FaceDirection;
  blockType: BlockType;
}

/**
 * Greedy meshing algorithm for chunk optimization
 */
export class ChunkMesher {
  private static readonly TEXTURE_ATLAS_SIZE = 16;

  /**
   * Build optimized mesh for a chunk using greedy meshing
   */
  static buildMesh(
    chunk: Chunk,
    getBlockWorld: (x: number, y: number, z: number) => BlockType
  ): THREE.Mesh {
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const colors: number[] = [];

    let indexOffset = 0;

    const worldX = chunk.chunkX * CHUNK_SIZE;
    const worldZ = chunk.chunkZ * CHUNK_SIZE;

    // Helper to check if a face should be rendered
    const shouldRenderFace = (x: number, y: number, z: number, direction: FaceDirection): boolean => {
      let nx = x, ny = y, nz = z;

      switch (direction) {
        case FaceDirection.NORTH: nz--; break;
        case FaceDirection.SOUTH: nz++; break;
        case FaceDirection.EAST: nx++; break;
        case FaceDirection.WEST: nx--; break;
        case FaceDirection.TOP: ny++; break;
        case FaceDirection.BOTTOM: ny--; break;
      }

      const neighborBlock = getBlockWorld(worldX + nx, ny, worldZ + nz);
      return BlockRegistry.isTransparent(neighborBlock) && neighborBlock !== chunk.getBlock(x, y, z);
    };

    // Collect all visible faces
    const faces: Face[] = [];

    for (let y = 0; y < CHUNK_HEIGHT; y++) {
      for (let z = 0; z < CHUNK_SIZE; z++) {
        for (let x = 0; x < CHUNK_SIZE; x++) {
          const blockType = chunk.getBlock(x, y, z);

          if (blockType === BlockType.AIR || !BlockRegistry.isSolid(blockType)) {
            continue;
          }

          // Check all six faces
          for (let dir = 0; dir < 6; dir++) {
            if (shouldRenderFace(x, y, z, dir)) {
              faces.push({ x, y, z, direction: dir, blockType });
            }
          }
        }
      }
    }

    // Greedy meshing for each direction
    for (let dir = 0; dir < 6; dir++) {
      const dirFaces = faces.filter(f => f.direction === dir);
      const merged = this.greedyMesh(dirFaces, dir);

      for (const quad of merged) {
        this.addQuad(
          positions, normals, uvs, indices, colors,
          quad, indexOffset
        );
        indexOffset += 4;
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);

    geometry.computeBoundingSphere();

    const material = new THREE.MeshLambertMaterial({
      vertexColors: true,
      side: THREE.FrontSide
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(chunk.chunkX * CHUNK_SIZE, 0, chunk.chunkZ * CHUNK_SIZE);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    return mesh;
  }

  /**
   * Greedy meshing algorithm - merges adjacent faces of the same type
   */
  private static greedyMesh(faces: Face[], direction: FaceDirection): any[] {
    if (faces.length === 0) return [];

    const quads: any[] = [];
    const processed = new Set<string>();

    faces.sort((a, b) => {
      if (a.y !== b.y) return a.y - b.y;
      if (a.z !== b.z) return a.z - b.z;
      return a.x - b.x;
    });

    for (const face of faces) {
      const key = `${face.x},${face.y},${face.z}`;
      if (processed.has(key)) continue;

      let width = 1;
      let height = 1;

      // Determine axis based on direction
      const isVertical = direction === FaceDirection.TOP || direction === FaceDirection.BOTTOM;
      const isNorthSouth = direction === FaceDirection.NORTH || direction === FaceDirection.SOUTH;

      // Try to extend width
      if (isVertical || isNorthSouth) {
        while (width < CHUNK_SIZE) {
          const nextFace = faces.find(f =>
            f.x === face.x + width &&
            f.y === face.y &&
            f.z === face.z &&
            f.blockType === face.blockType &&
            !processed.has(`${f.x},${f.y},${f.z}`)
          );
          if (!nextFace) break;
          width++;
        }
      }

      // Try to extend height
      heightLoop: while (height < CHUNK_HEIGHT) {
        for (let w = 0; w < width; w++) {
          const dx = isVertical || isNorthSouth ? w : 0;
          const dy = isVertical ? 0 : height;
          const dz = isNorthSouth ? 0 : isVertical ? w : height;

          const nextKey = `${face.x + dx},${face.y + dy},${face.z + dz}`;
          const nextFace = faces.find(f =>
            f.x === face.x + dx &&
            f.y === face.y + dy &&
            f.z === face.z + dz &&
            f.blockType === face.blockType
          );

          if (!nextFace || processed.has(nextKey)) {
            break heightLoop;
          }
        }
        height++;
      }

      // Mark all merged faces as processed
      for (let h = 0; h < height; h++) {
        for (let w = 0; w < width; w++) {
          const dx = isVertical || isNorthSouth ? w : 0;
          const dy = isVertical ? 0 : h;
          const dz = isNorthSouth ? 0 : isVertical ? w : h;
          processed.add(`${face.x + dx},${face.y + dy},${face.z + dz}`);
        }
      }

      quads.push({
        x: face.x,
        y: face.y,
        z: face.z,
        width,
        height,
        direction,
        blockType: face.blockType
      });
    }

    return quads;
  }

  /**
   * Add a quad to the mesh data
   */
  private static addQuad(
    positions: number[],
    normals: number[],
    uvs: number[],
    indices: number[],
    colors: number[],
    quad: any,
    indexOffset: number
  ): void {
    const { x, y, z, width, height, direction, blockType } = quad;

    let vertices: number[] = [];
    let normal: number[] = [];
    let ao: number[] = [1, 1, 1, 1]; // Ambient occlusion values

    // Define vertices based on direction
    switch (direction) {
      case FaceDirection.NORTH: // -Z
        vertices = [
          x, y, z,
          x + width, y, z,
          x + width, y + height, z,
          x, y + height, z
        ];
        normal = [0, 0, -1];
        break;

      case FaceDirection.SOUTH: // +Z
        vertices = [
          x + width, y, z + 1,
          x, y, z + 1,
          x, y + height, z + 1,
          x + width, y + height, z + 1
        ];
        normal = [0, 0, 1];
        break;

      case FaceDirection.WEST: // -X
        vertices = [
          x, y, z + 1,
          x, y, z,
          x, y + height, z,
          x, y + height, z + 1
        ];
        normal = [-1, 0, 0];
        break;

      case FaceDirection.EAST: // +X
        vertices = [
          x + 1, y, z,
          x + 1, y, z + 1,
          x + 1, y + height, z + 1,
          x + 1, y + height, z
        ];
        normal = [1, 0, 0];
        break;

      case FaceDirection.TOP: // +Y
        vertices = [
          x, y + 1, z,
          x + width, y + 1, z,
          x + width, y + 1, z + 1,
          x, y + 1, z + 1
        ];
        normal = [0, 1, 0];
        break;

      case FaceDirection.BOTTOM: // -Y
        vertices = [
          x, y, z + 1,
          x + width, y, z + 1,
          x + width, y, z,
          x, y, z
        ];
        normal = [0, -1, 0];
        break;
    }

    // Add vertices
    positions.push(...vertices);

    // Add normals (same for all 4 vertices)
    for (let i = 0; i < 4; i++) {
      normals.push(...normal);
    }

    // Get texture coordinates
    const blockProps = BlockRegistry.get(blockType);
    let texIndex = 0;

    if (blockProps && typeof blockProps.textures === 'object') {
      if (direction === FaceDirection.TOP) texIndex = blockProps.textures.top;
      else if (direction === FaceDirection.BOTTOM) texIndex = blockProps.textures.bottom;
      else texIndex = blockProps.textures.side;
    } else if (blockProps && typeof blockProps.textures === 'number') {
      texIndex = blockProps.textures;
    }

    const texX = texIndex % this.TEXTURE_ATLAS_SIZE;
    const texY = Math.floor(texIndex / this.TEXTURE_ATLAS_SIZE);
    const texSize = 1.0 / this.TEXTURE_ATLAS_SIZE;

    // UV coordinates scaled by quad size
    const uvWidth = direction === FaceDirection.TOP || direction === FaceDirection.BOTTOM ? width :
                    direction === FaceDirection.NORTH || direction === FaceDirection.SOUTH ? width : 1;
    const uvHeight = direction === FaceDirection.TOP || direction === FaceDirection.BOTTOM ? 1 :
                     direction === FaceDirection.EAST || direction === FaceDirection.WEST ? height : height;

    uvs.push(
      texX * texSize, texY * texSize,
      (texX + uvWidth) * texSize, texY * texSize,
      (texX + uvWidth) * texSize, (texY + uvHeight) * texSize,
      texX * texSize, (texY + uvHeight) * texSize
    );

    // Add colors with ambient occlusion
    for (let i = 0; i < 4; i++) {
      const brightness = ao[i] * (direction === FaceDirection.TOP ? 1.0 :
                                   direction === FaceDirection.BOTTOM ? 0.5 :
                                   0.8);
      colors.push(brightness, brightness, brightness);
    }

    // Add indices for two triangles
    indices.push(
      indexOffset, indexOffset + 1, indexOffset + 2,
      indexOffset, indexOffset + 2, indexOffset + 3
    );
  }
}
