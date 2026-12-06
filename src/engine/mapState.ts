import { hexKey } from './hex';
import { DistrictType, FeatureType, HexCoord, MapTile, PlacedDistrict, TerrainType } from './types';

export class MapState {
  // Stores every hex tile keyed by "q,r" (e.g., "2,-1") for instant O(1) lookup
  public tiles = new Map<string, MapTile>();

  // Stores all placed cities and districts as a list
  public districts: PlacedDistrict[] = [];

  // Runs automatically when you call `new MapState(10, 10)`
  constructor(width = 10, height = 10) {
    // Loops through rows (r) and columns (q) to create a rectangular hex grid
    for (let r = 0; r < height; r++) {
      // Shifts q leftward every 2 rows so pointy-top hex rows align into a rectangle instead of a slanted rhombus
      for (let q = -Math.floor(r / 2); q < width - Math.floor(r / 2); q++) {
        this.tiles.set(hexKey({ q, r }), {
          coord: { q, r },
          terrain: 'flat',   // Every tile starts as flat land
          feature: 'none',   // No woods/rainforest/reef initially
          riverEdges: [],    // No river borders initially
        });
      }
    }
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

  // Places a city or district pin on a hex, replacing any pin already on that hex
  placeDistrict(coord: HexCoord, type: DistrictType, cityId = 'city-1'): void {
    const key = hexKey(coord);
    if (!this.tiles.has(key)) return;           // Ignore clicks outside the map grid
    // Filter out any existing district at this exact coordinate so pins don't overlap
    this.districts = this.districts.filter(d => hexKey(d.coord) !== key);
    // Add the new pin to the array
    this.districts.push({ coord, type, cityId });
  }

  // Deletes any city or district pin on the specified hex
  removeDistrict(coord: HexCoord): void {
    const key = hexKey(coord);
    this.districts = this.districts.filter(d => hexKey(d.coord) !== key);
  }
}
