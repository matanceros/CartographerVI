import { hexDistance, hexKey, getOppositeEdge } from './hex';
import { DistrictType, FeatureType, HexCoord, MapTile, PlacedDistrict, TerrainType } from './types';
import { canPlaceCity, canPlaceDistrict, ValidationResult } from './rules';   // City and district placement rules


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

  // Validates placement rules first, then adds the city or district if legal
  placeDistrict(coord: HexCoord, type: DistrictType): ValidationResult {
    // Run the matching rule check (city rules vs. district rules)
      // `? :` is a ternary operator, equivalent to `if (type === 'city_center') ... else ...`
      // Read as: `<question> ? <if-true> : <if-false>`
    const result = type === 'city_center'
      ? canPlaceCity(coord, this)     // `this` refers to the current MapState instance
      : canPlaceDistrict(coord, type, this);

    // If invalid, stop immediately and return the failure reason
    if (!result.valid) {
      return result;
    }

    // Determine which city owns this pin (cities own themselves; districts attach to the nearest city)
    const cityId = type === 'city_center'
      ? hexKey(coord)
      : this.findNearestCityId(coord);

    // Step 4: Save the valid pin into this.districts
    this.districts.push({ coord, type, cityId });
    return { valid: true };
  }

  // Helper method to find the closest city_center within range and return its "q,r" key
    // `private` limits this method to only be callable from within the MapState class
  private findNearestCityId(coord: HexCoord): string {
    let closestId = 'unknown';
    // If starting with `0`, nothing will ever be <0 and check never triggers
    // Starting with `Infinity` guarantees the first city checked always becomes 
    // the initial "closest city," and any closer city after that replaces it
    let minDistance = Infinity;   

    for (const d of this.districts) {
      if (d.type === 'city_center') {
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
  }

    // Toggles a river along `edge` of `coord`, and syncs the shared border on the neighboring tile
  toggleRiver(coord: HexCoord, edge: number): void {
    const tile = this.tiles.get(hexKey(coord));
    if (!tile || tile.terrain === 'ocean') return; // Ignore clicks outside map or on deep ocean

    // Toggle the edge on the clicked tile
    this.toggleEdgeInArray(tile.riverEdges, edge);

    // Find the neighbor sharing this border and toggle its opposite edge so both tiles stay in sync
    const { neighbor, oppositeEdge } = getOppositeEdge(coord, edge);
    const neighborTile = this.tiles.get(hexKey(neighbor));
    if (neighborTile && neighborTile.terrain !== 'ocean') {
      this.toggleEdgeInArray(neighborTile.riverEdges, oppositeEdge);
    }
  }

  // Helper: adds `edge` to the array if missing, or removes it if already present
  private toggleEdgeInArray(edges: number[], edge: number): void {
    const index = edges.indexOf(edge); // Returns -1 if not found, or its position (0..5) if found
    if (index === -1) {
      edges.push(edge);                // Add river edge
    } else {
      edges.splice(index, 1);          // Remove 1 item at `index`
    }
  }
  
  // Explicitly adds (hasRiver = true) or removes (hasRiver = false) a river on `edge` and syncs the neighbor
  setRiver(coord: HexCoord, edge: number, hasRiver: boolean): void {
    const tile = this.tiles.get(hexKey(coord));
    if (!tile || tile.terrain === 'ocean') return;

    this.applyEdgeValue(tile.riverEdges, edge, hasRiver);

    const { neighbor, oppositeEdge } = getOppositeEdge(coord, edge);
    const neighborTile = this.tiles.get(hexKey(neighbor));
    if (neighborTile && neighborTile.terrain !== 'ocean') {
      this.applyEdgeValue(neighborTile.riverEdges, oppositeEdge, hasRiver);
    }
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

}

