// Restricts terrain values to exact strings (prevents typos like 'hill' vs 'hills')
export type TerrainType = 'flat' | 'hills' | 'mountain' | 'coast' | 'ocean';

// Restricts tile features to valid Civ 6 overlays
export type FeatureType = 'none' | 'woods' | 'rainforest' | 'reef';

// Defines the valid city center and district pins
export type DistrictType =
  | 'city_center'
  | 'campus'
  | 'industrial_zone'
  | 'commercial_hub'
  | 'harbor'
  | 'aqueduct';

// Represents a position on a hex grid using 2D axial coordinates (column q, row r)
export interface HexCoord {
  q: number;
  r: number;
}

// Describes everything stored on a single map hex
export interface MapTile {
  coord: HexCoord;        // Where this tile sits on the grid
  terrain: TerrainType;   // Base elevation/water type
  feature: FeatureType;   // Woods, rainforest, reef, or none
  riverEdges: number[];   // Array of hex edges (0 to 5) that border a river
}

// Represents a city or district placed on top of a tile
export interface PlacedDistrict {
  coord: HexCoord;        // Which hex this pin occupies
  type: DistrictType;     // What kind of district it is
  cityId: string;         // Which city owns this district (for 3-tile radius & scoring)
}
