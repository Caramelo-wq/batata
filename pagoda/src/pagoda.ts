import * as THREE from 'three';

interface Voxel {
  x: number;
  y: number;
  z: number;
  color: THREE.ColorRepresentation;
}

const palette = {
  stone: [0x6b7280, 0x7c8794, 0x8b95a5],
  wall: [0xf3e9d2],
  wood: [0xa93226],
  woodDark: [0x5d1f1a],
  roof: [0x263c5a],
  roofEdge: [0x3f5f87],
  gold: [0xffd166, 0xf4b942],
  window: [0x152238],
} as const;

type Colors = readonly THREE.ColorRepresentation[];

function variant(values: Colors, x: number, y: number, z: number): THREE.ColorRepresentation {
  const index = Math.abs(x * 31 + y * 17 + z * 13) % values.length;
  return values[index];
}

function addVoxel(
  voxels: Voxel[],
  x: number,
  y: number,
  z: number,
  color: THREE.ColorRepresentation,
): void {
  voxels.push({ x, y, z, color });
}

function addBox(
  voxels: Voxel[],
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  colors: Colors,
): void {
  for (let x = x0; x <= x1; x++) {
    for (let y = y0; y <= y1; y++) {
      for (let z = z0; z <= z1; z++) {
        addVoxel(voxels, x, y, z, variant(colors, x, y, z));
      }
    }
  }
}

function addStory(
  voxels: Voxel[],
  floorY: number,
  half: number,
  bodyHeight: number,
  roofHalf: number,
  roofHeight: number,
): number {
  addBox(voxels, -half - 1, half + 1, floorY, floorY, -half - 1, half + 1, palette.woodDark);

  for (let y = floorY + 1; y <= floorY + bodyHeight; y++) {
    for (let x = -half; x <= half; x++) {
      for (let z = -half; z <= half; z++) {
        const sideX = Math.abs(x) === half;
        const sideZ = Math.abs(z) === half;
        if (!sideX && !sideZ) continue;

        const corner = sideX && sideZ;
        const beam = y === floorY + bodyHeight;
        let color: THREE.ColorRepresentation = corner || beam ? palette.wood[0] : palette.wall[0];

        const windowRow = y > floorY + 1 && y < floorY + bodyHeight;
        const frontDoor = sideZ && z === half && Math.abs(x) <= 1;
        const sideWindow = (sideX && z === 0) || (sideZ && z === -half && x === 0);
        if (windowRow && frontDoor) {
          color = Math.abs(x) === 1 ? palette.woodDark[0] : palette.window[0];
        } else if (windowRow && sideWindow) {
          color = palette.window[0];
        }

        addVoxel(voxels, x, y, z, color);
      }
    }
  }

  const roofY = floorY + bodyHeight + 1;
  for (let layer = 0; layer < roofHeight; layer++) {
    const h = Math.max(1, roofHalf - Math.round((layer * roofHalf) / roofHeight));
    const y = roofY + layer;
    for (let x = -h; x <= h; x++) {
      for (let z = -h; z <= h; z++) {
        const edge = Math.abs(x) === h || Math.abs(z) === h;
        addVoxel(voxels, x, y, z, edge ? palette.roofEdge[0] : palette.roof[0]);
      }
    }
  }

  return roofY + roofHeight;
}

export function createPagoda(): THREE.InstancedMesh {
  const voxels: Voxel[] = [];

  addBox(voxels, -9, 9, 0, 1, -9, 9, palette.stone);
  addBox(voxels, -8, 8, 2, 2, -8, 8, palette.stone);
  addBox(voxels, -4, 4, 0, 0, 10, 12, palette.stone);
  addBox(voxels, -4, 4, 0, 1, 10, 10, palette.stone);
  addBox(voxels, -4, 4, 0, 2, 9, 9, palette.stone);

  let nextY = 3;
  nextY = addStory(voxels, nextY, 5, 5, 8, 5);
  nextY = addStory(voxels, nextY, 4, 4, 7, 5);
  nextY = addStory(voxels, nextY, 3, 4, 6, 4);

  addBox(voxels, -1, 1, nextY, nextY, -1, 1, palette.gold);
  addVoxel(voxels, 0, nextY + 1, 0, palette.gold[0]);
  addVoxel(voxels, 0, nextY + 2, 0, palette.gold[1]);

  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshLambertMaterial();
  const mesh = new THREE.InstancedMesh(geometry, material, voxels.length);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  voxels.forEach((voxel, index) => {
    dummy.position.set(voxel.x, voxel.y, voxel.z);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    mesh.setColorAt(index, color.set(voxel.color));
  });

  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.computeBoundingBox();
  mesh.computeBoundingSphere();

  return mesh;
}
