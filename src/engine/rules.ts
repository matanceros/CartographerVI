import { hexKey, hexDistance } from './hex';            // Distance calculations and convert HexCoord to string for lookups
import { MapState } from './mapState';
import { DistrictType, HexCoord } from './types';       // Hex coordinates and district types

export interface ValidationResult {
  valid: boolean;
  reason?: string;
}

// Check if city center can be placed
export function canPlaceCity(coord: HexCoord, state: MapState): ValidationResult {
  // Make sure tile exists
  const tile = state.tiles.get(hexKey(coord));
  if (!tile) return { valid: false, reason: 'Tile does not exist' };

  // Check terrain. Cities can only be settled on 'flat' or 'hills'.
  if (tile.terrain !== 'flat' && tile.terrain !== 'hills')
    return { valid: false, reason: 'City can only be settled on flat or hills terrain' };

  // City centers can only be placed OUTSIDE 3 tiles of another city center
  for (const district of state.districts) {
    if (district.type === 'city_center' && hexDistance(coord, district.coord) < 4) {
      return { valid: false, reason: 'City center too close to another city center' };
    }
  }

  return { valid: true };
}

// Check if district can be placed
export function canPlaceDistrict(coord: HexCoord, type: DistrictType, state: MapState): ValidationResult {
  const tile = state.tiles.get(hexKey(coord));
  if (!tile) return { valid: false, reason: 'Tile does not exist' };

  // Check if district is within 3 tiles of a city center
  let hasParentCity = false;
  // Loop through existing districts to check for city center within 3 tiles
  for (const district of state.districts) {
    if (district.type === 'city_center' && hexDistance(coord, district.coord) <= 3) {
      hasParentCity = true;
      break;
    }
  }

  // If no city center is found within 3 tiles, return invalid
  if (!hasParentCity) {
    return { valid: false, reason: 'District must be within 3 tiles of a city center' };
  }

  // Prevent placing districts on top of each other
  for (const district of state.districts) {
    if (hexDistance(coord, district.coord) === 0) {
      return { valid: false, reason: 'District already exists at this location' };
    }
  }

  // Check terrain rules for districts
  // Harbor requires a coast tile
  if (type === 'harbor' && tile.terrain !== 'coast')
    return { valid: false, reason: 'Harbor must be built on coast terrain' };

  // Other districts can only be built on 'flat' or 'hills' terrain
  if (type !== 'harbor' && tile.terrain !== 'flat' && tile.terrain !== 'hills')
    return { valid: false, reason: 'District must be built on flat or hills terrain' };

  return { valid: true };
}
