import { HexCoord } from './types';

// Converts { q: 2, r: -1 } into "2,-1" so we can store tiles in a fast JavaScript Map<string, MapTile>
export const hexKey = (c: HexCoord): string => `${c.q},${c.r}`;

// The 6 unit vectors pointing to each adjacent neighbor in axial coordinates
const AXIAL_DIRECTIONS: HexCoord[] = [
  { q: 1, r: 0 }, { q: 1, r: -1 }, { q: 0, r: -1 },
  { q: -1, r: 0 }, { q: -1, r: 1 }, { q: 0, r: 1 },
];

// Calculates exact step distance between two hexes (converts axial to 3D cube coords implicitly via -q-r)
export function hexDistance(a: HexCoord, b: HexCoord): number {
  return (Math.abs(a.q - b.q) + Math.abs(a.q + a.r - b.q - b.r) + Math.abs(a.r - b.r)) / 2;
}

// Returns an array of the 6 neighboring HexCoords around coordinate c
export function getNeighbors(c: HexCoord): HexCoord[] {
  return AXIAL_DIRECTIONS.map(d => ({ q: c.q + d.q, r: c.r + d.r }));
}

// Converts axial grid coordinates (q, r) into screen pixel center (x, y) for pointy-top hexagons
// See https://www.redblobgames.com/grids/hexagons/#pixel-to-hex for details on the math
export function hexToPixel(c: HexCoord, size: number): { x: number; y: number } {
  const x = size * (Math.sqrt(3) * c.q + (Math.sqrt(3) / 2) * c.r);
  const y = size * ((3 / 2) * c.r);
  return { x, y };
}

// Reverse math: takes a mouse click's (x, y) pixel position and finds the nearest fractional hex
export function pixelToHex(x: number, y: number, size: number): HexCoord {
  const q = ((Math.sqrt(3) / 3) * x - (1 / 3) * y) / size;
  const r = ((2 / 3) * y) / size;
  return axialRound({ q, r }); // Snaps fractional coordinates to the exact integer hex
}

// Rounds fractional axial coordinates by converting to cube coordinates (q + r + s = 0) and fixing the largest rounding error
function axialRound(frac: { q: number; r: number }): HexCoord {
  let q = Math.round(frac.q);
  let r = Math.round(frac.r);
  const s = Math.round(-frac.q - frac.r);

  const qDiff = Math.abs(q - frac.q);
  const rDiff = Math.abs(r - frac.r);
  const sDiff = Math.abs(s - (-frac.q - frac.r));

  // Reset whichever coordinate had the largest rounding drift so q + r + s === 0 holds true
  if (qDiff > rDiff && qDiff > sDiff) q = -r - s;
  else if (rDiff > sDiff) r = -q - s;

  return { q, r };
}

// Lookup table mapping each hex edge (0..5) to its exact adjacent neighbor offset
const EDGE_NEIGHBOR_OFFSETS: HexCoord[] = [
  { q: 1, r: -1 }, // Edge 0: Top-Right
  { q: 1, r: 0 },  // Edge 1: Right
  { q: 0, r: 1 },  // Edge 2: Bottom-Right
  { q: -1, r: 1 }, // Edge 3: Bottom-Left
  { q: -1, r: 0 }, // Edge 4: Left
  { q: 0, r: -1 }, // Edge 5: Top-Left
];

// Given mouse click (px, py) and hex center (cx, cy), finds which of the 6 edges (0..5) is closest
export function getNearestEdge(px: number, py: number, cx: number, cy: number): number {
  // Math.atan2 returns the angle from hex center to mouse click in radians (-PI to +PI), converted to degrees (-180 to +180)
  const angleDeg = (Math.atan2(py - cy, px - cx) * 180) / Math.PI;

  // Shift angle by +60° so Edge 0 (top-right, -60° to 0°) maps cleanly into 0°..60°, and wrap negatives via +360
  const shifted = (angleDeg + 360 + 90) % 360;

  // Divide the 360° circle into six 60° pie slices (0, 1, 2, 3, 4, or 5)
  return Math.floor(shifted / 60);
}

// Finds the neighboring tile across `edge` and calculates its matching opposite edge index
export function getOppositeEdge(coord: HexCoord, edge: number): { neighbor: HexCoord; oppositeEdge: number } {
  const offset = EDGE_NEIGHBOR_OFFSETS[edge];
  return {
    neighbor: { q: coord.q + offset.q, r: coord.r + offset.r },
    oppositeEdge: (edge + 3) % 6, // Opposite side of a 6-sided shape is always 3 steps around (wraps 6->0, 7->1, etc.)
  };
}
