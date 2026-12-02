// Broad outside envelope of the exported SPZ. No interior furniture collision:
// visual splats do not provide a dependable physical collider.
const regions = [
  { minX: -2.4, maxX: 3.0, minZ: -3.7, maxZ: 1.8 }, // living and dining room
  { minX: -0.3, maxX: 4.6, minZ: 1.4, maxZ: 3.25 }, // kitchen and its wide opening
];

function inside({ minX, maxX, minZ, maxZ }, x, z) {
  return x >= minX && x <= maxX && z >= minZ && z <= maxZ;
}

export function isWalkable(x, z) {
  return regions.some(region => inside(region, x, z));
}

// Slide against an edge rather than stopping diagonal movement entirely.
export function walkWithCollision(position, movement) {
  const x = position.x + movement.x;
  if (isWalkable(x, position.z)) position.x = x;
  const z = position.z + movement.z;
  if (isWalkable(position.x, z)) position.z = z;
}
