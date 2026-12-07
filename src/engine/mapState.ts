import { hexDistance, hexKey, getOppositeEdge } from './hex';
import { DistrictType, FeatureType, HexCoord, MapTile, PlacedDistrict, TerrainType } from './types';
import { canPlaceCity, canPlaceDistrict, ValidationResult } from './rules';   // City and district placement rules

// Exports number of cities & resources
export interface MapStats {
  cities: number;
  science: number;
  gold: number;
  production: number;
  faith: number;
  culture: number;
}

// Export anchor for dynamic resizing
export type AnchorX = 0 | 0.5 | 1; // 0 = Left, 0.5 = Center, 1 = Right
export type AnchorY = 0 | 0.5 | 1; // 0 = Top,  0.5 = Middle, 1 = Bottom

export class MapState {
  // Separate persistent backing stores so switching tabs preserves BOTH maps independently
  private radAllTiles = new Map<string, MapTile>();
  private radDistricts: PlacedDistrict[] = [];
  private radRadius = 6;

  private rectAllTiles = new Map<string, MapTile>(); // Permanent tiles keyed by "col,row"
  private rectDistricts: PlacedDistrict[] = [];
  private rectWidth = 10;
  private rectHeight = 10;
  private viewCol0 = 0; // Top-left column of the visible rectangular window
  private viewRow0 = 0; // Top-left row of the visible rectangular window

  // Stores every visible hex tile keyed by "q,r" (e.g., "2,-1") for instant O(1) lookup
  public tiles = new Map<string, MapTile>();

  // Stores all active placed cities and districts as a list
  public districts: PlacedDistrict[] = [];

  // Tracks the current map shape: 'rect' for rectangular or 'rad' for radial
  public mapShape: 'rect' | 'rad' = 'rad';

  // Runs automatically when you call `new MapState(6)`
  constructor(initialRadius = 6) {
    this.seedRectStore();       // Pre-seed rectangular store so switching tabs is instant
    this.resizeRadial(initialRadius); // Start on Radial map by default
  }

  // Switches between 'rad' and 'rect' without wiping either map's painted state
  setMapShape(shape: 'rad' | 'rect'): void {
    this.mapShape = shape;
    if (shape === 'rad') {
      this.resizeRadial(this.radRadius);
    } else {
      this.syncRectVisibleTiles();
    }
  }

  // Non-destructively expands or hides outer rings around { q: 0, r: 0 }
  resizeRadial(radius: number): void {
    this.mapShape = 'rad';
    this.radRadius = radius;

    // 1. Ensure backing store has tiles up to `radius` (never overwrites existing painted tiles)
    for (let q = -radius; q <= radius; q++) {
      const rMin = Math.max(-radius, -q - radius);
      const rMax = Math.min(radius, -q + radius);
      for (let r = rMin; r <= rMax; r++) {
        const key = hexKey({ q, r });
        if (!this.radAllTiles.has(key)) {
          this.radAllTiles.set(key, { coord: { q, r }, terrain: 'flat', feature: 'none', riverEdges: [] });
        }
      }
    }

    // 2. Expose only tiles within `radius` in `this.tiles` (hides outer rings without deleting them)
    this.tiles.clear();
    this.radAllTiles.forEach((tile, key) => {
      if (hexDistance(tile.coord, { q: 0, r: 0 }) <= radius) {
        this.tiles.set(key, tile);
      }
    });
    this.districts = this.radDistricts;
  }

  // Reversible Photoshop-style anchored resize for Rectangular maps
  resizeRectangular(newW: number, newH: number, ax: AnchorX, ay: AnchorY): void {
    this.mapShape = 'rect';

    // Symmetric step helper so growing then shrinking (e.g. 6 -> 7 -> 6) returns to the exact same position
    const calcWindowShift = (oldSize: number, newSize: number, anchor: number): number => {
      if (anchor === 0) return 0;                    // Left / Top pinned: canvas grows Right / Down
      if (anchor === 1) return -(newSize - oldSize); // Right / Bottom pinned: canvas grows Left / Up
      return -((newSize - oldSize) / 2);             // Center pinned: canvas grows equally on both sides
    };


    this.viewCol0 += calcWindowShift(this.rectWidth, newW, ax);
    this.viewRow0 += calcWindowShift(this.rectHeight, newH, ay);
    this.rectWidth = newW;
    this.rectHeight = newH;

    this.seedRectStore();
    this.syncRectVisibleTiles();
  }

  private seedRectStore(): void {
    for (let rOff = 0; rOff < this.rectHeight; rOff++) {
      for (let cOff = 0; cOff < this.rectWidth; cOff++) {
        const col = this.viewCol0 + cOff;
        const row = this.viewRow0 + rOff;
        const offsetKey = `${col},${row}`;
        if (!this.rectAllTiles.has(offsetKey)) {
          this.rectAllTiles.set(offsetKey, {
            coord: { q: col - Math.floor(row / 2), r: row },
            terrain: 'flat',
            feature: 'none',
            riverEdges: [],
          });
        }
      }
    }
  }

  private syncRectVisibleTiles(): void {
    this.tiles.clear();
    for (let rOff = 0; rOff < this.rectHeight; rOff++) {
      for (let cOff = 0; cOff < this.rectWidth; cOff++) {
        const col = this.viewCol0 + cOff;
        const row = this.viewRow0 + rOff;
        const tile = this.rectAllTiles.get(`${col},${row}`);
        if (tile) this.tiles.set(hexKey(tile.coord), tile);
      }
    }
    this.districts = this.rectDistricts;
  }
  
  // Helper to keep the active tab's district list synced after any pin edit
  private syncDistrictStore(): void {
    if (this.mapShape === 'rad') this.radDistricts = this.districts;
    else this.rectDistricts = this.districts;
  }

  // Changes a hex's base terrain and wipes any incompatible feature on it
  setTerrain(coord: HexCoord, terrain: TerrainType): void {
    const tile = this.tiles.get(hexKey(coord)); // Find the tile at (q, r)
    if (!tile) return;                          // Exit safely if coordinate is outside the map
    tile.terrain = terrain;                     // Apply new terrain
    tile.feature = 'none';                      // Reset feature so e.g. woods don't remain on ocean
  }

  // Sets a terrain feature (woods, rainforest, reef, or none) on a hex
  setFeature(coord: HexCoord, feature: FeatureType): void {
    const tile = this.tiles.get(hexKey(coord));
    if (!tile) return;
    tile.feature = feature;
  }

  // Validates placement rules first, then adds the city or district if legal
  placeDistrict(coord: HexCoord, type: DistrictType): ValidationResult {
    const result = type === 'city_center'
      ? canPlaceCity(coord, this)
      : canPlaceDistrict(coord, type, this);

    if (!result.valid) {
      return result;
    }

    const cityId = type === 'city_center'
      ? hexKey(coord)
      : this.findNearestCityId(coord);

    this.districts.push({ coord, type, cityId });
    this.syncDistrictStore();
    return { valid: true };
  }

  // Helper method to find the closest visible city_center within range and return its "q,r" key
  private findNearestCityId(coord: HexCoord): string {
    let closestId = 'unknown';
    let minDistance = Infinity;

    for (const d of this.districts) {
      if (d.type === 'city_center' && this.tiles.has(hexKey(d.coord))) {
        const dist = hexDistance(coord, d.coord);
        if (dist < minDistance) {
          minDistance = dist;
          closestId = hexKey(d.coord);
        }
      }
    }

    return closestId;
  }

  // Deletes any city or district pin on the specified hex
  removeDistrict(coord: HexCoord): void {
    const key = hexKey(coord);
    this.districts = this.districts.filter(d => hexKey(d.coord) !== key);
    this.syncDistrictStore();
  }

  // Explicitly adds (hasRiver = true) or removes (hasRiver = false) a river on `edge` and syncs the neighbor
  setRiver(coord: HexCoord, edge: number, hasRiver: boolean): void {
    const tile = this.tiles.get(hexKey(coord));
    if (!tile || tile.terrain === 'ocean' || tile.terrain === 'coast') return;

    const { neighbor, oppositeEdge } = getOppositeEdge(coord, edge);
    const neighborTile = this.tiles.get(hexKey(neighbor));
    if (!neighborTile || neighborTile.terrain === 'ocean' || neighborTile.terrain === 'coast') return;

    this.applyEdgeValue(tile.riverEdges, edge, hasRiver);
    this.applyEdgeValue(neighborTile.riverEdges, oppositeEdge, hasRiver);
  }

  // Helper: ensures `edge` is either present or absent based on `hasRiver`
  private applyEdgeValue(edges: number[], edge: number, hasRiver: boolean): void {
    const index = edges.indexOf(edge);
    if (hasRiver && index === -1) {
      edges.push(edge);
    } else if (!hasRiver && index !== -1) {
      edges.splice(index, 1);
    }
  }

  // Helper: returns the first visible placed city_center or undefined if no cities exist
  getCapital(): PlacedDistrict | undefined {
    return this.districts.find(d => d.type === 'city_center' && this.tiles.has(hexKey(d.coord)));
  }

  // Optimizer-mayanCities: Keeps the Capital (first city_center) and removes all other cities and districts
  clearSatelliteCities(): void {
    const capital = this.getCapital();
    this.districts = capital ? [capital] : [];
    this.syncDistrictStore();
  }

  // Optimizer-mayanCities: Removes every placed city and district from the map
  clearAllPins(): void {
    this.districts = [];
    this.syncDistrictStore();
  }

  // Get stats for cities & resources
  getStats(): MapStats {
    const cities = this.districts.filter(
      d => d.type === 'city_center' && this.tiles.has(hexKey(d.coord))
    ).length;

    return {
      cities,
      science: 0,    // Ready for scoring.ts
      gold: 0,       // Ready for scoring.ts
      production: 0, // Ready for scoring.ts
      faith: 0,      // Ready for scoring.ts
      culture: 0,    // Ready for scoring.ts
    };
  }
}
