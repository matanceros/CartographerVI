import { getNeighbors, hexDistance, hexKey } from '../hex';
import { MapState } from '../mapState';
import { canPlaceCity } from '../rules';
import { HexCoord, MapTile } from '../types';

// Scores a single candidate tile so ties between equal city counts favor rivers, coast, and workable land
function scoreCitySpot(tile: MapTile, state: MapState): number {
  let score = 0;

  // +4 bonus for freshwater river access (critical for housing without Aqueducts)
  if (tile.riverEdges.length > 0) {
    score += 4;
  }

  // +1 bonus if adjacent to at least one Coast tile
  const hasCoast = getNeighbors(tile.coord).some(n => state.tiles.get(hexKey(n))?.terrain === 'coast');
  if (hasCoast) {
    score += 1;
  }

  // +0.5 for every passable land tile ('flat' or 'hills') within the city's 3-tile workable radius
  state.tiles.forEach(nearby => {
    const dist = hexDistance(tile.coord, nearby.coord);
    if (dist > 0 && dist <= 3 && (nearby.terrain === 'flat' || nearby.terrain === 'hills')) {
      score += 0.5;
    }
  });

  return score;
}

// Randomly shuffles an array in place using the unbiased Fisher-Yates algorithm
function shuffle<T>(items: T[]): T[] {
  const copy = [...items];     // Clone so we don't mutate the original candidate list
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1)); // Pick random index from 0..i
    [copy[i], copy[j]] = [copy[j], copy[i]];       // Swap elements i and j
  }
  return copy;
}

// Finds the provably maximum number of satellite cities within 6 tiles of the Capital,
// breaking ties using the highest total terrain/river score.
export function optimizeMayanCities(state: MapState): HexCoord[] {
  const capital = state.getCapital();
  if (!capital) return [];

  // 1. Gather all valid candidate tiles within 6 hexes of the Capital
  const candidates: { coord: HexCoord; score: number }[] = [];
  state.tiles.forEach(tile => {
    const distToCap = hexDistance(tile.coord, capital.coord);
    if (distToCap <= 6 && canPlaceCity(tile.coord, state).valid) {
      candidates.push({
        coord: tile.coord,
        score: scoreCitySpot(tile, state),
      });
    }
  });

  const n = candidates.length;
  if (n === 0) return [];

  // Sort candidates by score descending so high-value spots (rivers/coast) are explored first,
  // quickly establishing a strong bestScore bound to prune weaker branches early.
  candidates.sort((a, b) => b.score - a.score);

  // Precompute conflict table: conflicts[i][j] is true if candidates i and j are within 3 tiles (dist < 4)
  const conflicts: boolean[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => hexDistance(candidates[i].coord, candidates[j].coord) < 4)
  );

  let bestIndices: number[] = [];
  let bestScore = -1;
  const current: number[] = [];

  // Exact Branch-and-Bound depth-first search
  function search(idx: number, currentScore: number): void {
    // Upper-bound prune: even if EVERY remaining candidate fit, could we reach bestIndices.length?
    const maxPossibleCount = current.length + (n - idx);
    if (maxPossibleCount < bestIndices.length) return;

    // Base case: reached end of candidate list
    if (idx === n) {
      if (
        current.length > bestIndices.length ||
        (current.length === bestIndices.length && currentScore > bestScore)
      ) {
        bestIndices = [...current];
        bestScore = currentScore;
      }
      return;
    }

    // Branch A: Try placing candidate `idx` if it doesn't conflict with any already-placed city
    let hasConflict = false;
    for (let i = 0; i < current.length; i++) {
      if (conflicts[idx][current[i]]) {
        hasConflict = true;
        break;
      }
    }

    if (!hasConflict) {
      current.push(idx);
      search(idx + 1, currentScore + candidates[idx].score);
      current.pop(); // Backtrack
    }

    // Branch B: Try skipping candidate `idx` (only if skipping can still match or beat bestIndices.length)
    if (current.length + (n - idx - 1) >= bestIndices.length) {
      search(idx + 1, currentScore);
    }
  }

  search(0, 0);

  return bestIndices.map(i => candidates[i].coord);
}
