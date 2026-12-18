import * as THREE from 'three';

interface Voxel {
  x: number;
  y: number;
  z: number;
  color: THREE.ColorRepresentation;
}

const colors = {
  stone: 0x6c757d,
  stoneLight: 0x8d99ae,
  wall: 0xf1e9d2,
  wood: 0xb23a48,
  woodDark: 0x7a2530,
  roof: 0x2b3a67,
  roofLight: 0x3d5a80,
  gold: 0xffd166,
} as const;

function addBox(
  voxels: Voxel[],
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  color: THREE.ColorRepresentation,
): void {
  for (let x = x0; x <= x1; x++) {
    for (let y = y0; y <= y1; y++) {
      for (let z = z0; z <= z1; z++) {
        voxels.push({ x, y, z, color });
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
  addBox(voxels, -half, half, floorY, floorY, -half, half, colors.woodDark);

  for (let y = floorY + 1; y <= floorY + bodyHeight; y++) {
    for (let x = -half; x <= half; x++) {
      for (let z = -half; z <= half; z++) {
        if (Math.abs(x) !== half && Math.abs(z) !== half) continue;

        const corner = Math.abs(x) === half && Math.abs(z) === half;
        const beam = y === floorY + 1 || y === floorY + bodyHeight;
        let color: THREE.ColorRepresentation = colors.wall;
        if (corner || beam) color = colors.wood;

        const door = z === half && Math.abs(x) <= 1 && y < floorY + bodyHeight;
        if (door) {
          if (Math.abs(x) === 1 || y === floorY + 1) {
            color = colors.woodDark;
          } else {
            continue;
          }
        }

        voxels.push({ x, y, z, color });
      }
    }
  }

  const roofY = floorY + bodyHeight + 1;
  for (let layer = 0; layer < roofHeight; layer++) {
    const h = roofHalf - layer;
    const y = roofY + layer;
    for (let x = -h; x <= h; x++) {
      for (let z = -h; z <= h; z++) {
        const edge = Math.abs(x) === h || Math.abs(z) === h;
        const color = edge ? colors.roofLight : colors.roof;
        voxels.push({ x, y, z, color });
      }
    }
  }

  const eaveY = roofY + 1;
  const eave = roofHalf + 1;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      voxels.push({ x: sx * eave, y: eaveY, z: sz * eave, color: colors.roofLight });
      voxels.push({ x: sx * eave, y: roofY, z: sz * roofHalf, color: colors.roofLight });
      voxels.push({ x: sx * roofHalf, y: roofY, z: sz * eave, color: colors.roofLight });
    }
  }

  return roofY + roofHeight;
}

export function createPagoda(): THREE.InstancedMesh {
  const voxels: Voxel[] = [];

  addBox(voxels, -7, 7, 0, 1, -7, 7, colors.stone);
  addBox(voxels, -6, 6, 2, 2, -6, 6, colors.stoneLight);
  addBox(voxels, -2, 2, 0, 0, 8, 10, colors.stone);
  addBox(voxels, -2, 2, 0, 1, 8, 8, colors.stoneLight);

  let nextY = 3;
  nextY = addStory(voxels, nextY, 4, 4, 6, 3);
  nextY = addStory(voxels, nextY, 3, 3, 5, 3);
  nextY = addStory(voxels, nextY, 2, 3, 4, 3);

  addBox(voxels, -1, 1, nextY, nextY, -1, 1, colors.gold);
  voxels.push({ x: 0, y: nextY + 1, z: 0, color: colors.gold });
  voxels.push({ x: 0, y: nextY + 2, z: 0, color: colors.gold });
  voxels.push({ x: 0, y: nextY + 3, z: 0, color: colors.gold });

  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.05 });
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
  mesh.computeBoundingSphere();

  return mesh;
}
