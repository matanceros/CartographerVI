import { hexKey, pixelToHex } from './engine/hex';
import { DistrictType, FeatureType, MapTile, PlacedDistrict, TerrainType } from './engine/types';
import { HexRenderer } from './ui/renderer';

// Discriminated union type describing whatever paint tool is currently active
type Brush =
  | { kind: 'terrain'; value: TerrainType }
  | { kind: 'feature'; value: FeatureType }
  | { kind: 'district'; value: DistrictType }
  | { kind: 'erase' };

const tiles = new Map<string, MapTile>();                    // Stores all map tiles keyed by "q,r"
let districts: PlacedDistrict[] = [];                        // List of placed cities and districts
let activeBrush: Brush = { kind: 'terrain', value: 'hills' }; // Default selected brush on load

// Generate a rectangular 10x10 grid by shifting q leftwards every 2 rows
for (let r = 0; r < 10; r++) {
  for (let q = -Math.floor(r / 2); q < 10 - Math.floor(r / 2); q++) {
    tiles.set(hexKey({ q, r }), { coord: { q, r }, terrain: 'flat', feature: 'none', riverEdges: [] });
  }
}

// Inject toolbar buttons and the <canvas> element into index.html's #app container
const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  <div style="font-family: sans-serif; padding: 12px;">
    <h2 style="margin: 0 0 8px;">CartographerVI — Map Sandbox</h2>
    <div id="toolbar" style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px;">
      <strong>Terrain:</strong>
      <button data-t="flat">Flat</button>
      <button data-t="hills">Hills</button>
      <button data-t="mountain">Mountain</button>
      <button data-t="coast">Coast</button>
      <button data-t="ocean">Ocean</button>
      <strong style="margin-left: 8px;">Features:</strong>
      <button data-f="none">Clear Feature</button>
      <button data-f="woods">Woods</button>
      <button data-f="rainforest">Rainforest</button>
      <button data-f="reef">Reef</button>
      <strong style="margin-left: 8px;">Pins:</strong>
      <button data-d="city_center">City</button>
      <button data-d="campus">Campus</button>
      <button data-d="industrial_zone">Industrial</button>
      <button data-d="commercial_hub">Commercial</button>
      <button data-d="harbor">Harbor</button>
      <button data-d="aqueduct">Aqueduct</button>
      <button data-erase="true" style="margin-left: 8px;">Erase Pin</button>
    </div>
    <canvas id="map" width="760" height="580" style="border: 1px solid #999; background: #eceff1; cursor: pointer;"></canvas>
  </div>
`;

const canvas = document.querySelector<HTMLCanvasElement>('#map')!;
const renderer = new HexRenderer(canvas);
renderer.render(tiles, districts);                           // Perform initial draw on page load

// Attach click listeners to every toolbar button to switch the activeBrush
document.querySelectorAll('#toolbar button').forEach(btn => {
  btn.addEventListener('click', () => {
    const t = btn.getAttribute('data-t') as TerrainType | null;
    const f = btn.getAttribute('data-f') as FeatureType | null;
    const d = btn.getAttribute('data-d') as DistrictType | null;
    const erase = btn.getAttribute('data-erase');

    if (t) activeBrush = { kind: 'terrain', value: t };
    else if (f) activeBrush = { kind: 'feature', value: f };
    else if (d) activeBrush = { kind: 'district', value: d };
    else if (erase) activeBrush = { kind: 'erase' };
  });
});

// Listen for clicks on the canvas, convert mouse position to hex coordinates, and update map state
canvas.addEventListener('click', e => {
  const rect = canvas.getBoundingClientRect();               // Get canvas position on screen
  const coord = pixelToHex(
    e.clientX - rect.left - renderer.offsetX,                // Mouse X relative to grid origin (0,0)
    e.clientY - rect.top - renderer.offsetY,                 // Mouse Y relative to grid origin (0,0)
    renderer.hexSize
  );
  const key = hexKey(coord);
  const tile = tiles.get(key);
  if (!tile) return;                                         // Ignore clicks outside the 10x10 map

  // Apply the active brush to the clicked tile
  if (activeBrush.kind === 'terrain') {
    tile.terrain = activeBrush.value;
    tile.feature = 'none';                                   // Clear existing feature when terrain changes
  } else if (activeBrush.kind === 'feature') {
    tile.feature = activeBrush.value;
  } else if (activeBrush.kind === 'district') {
    districts = districts.filter(d => hexKey(d.coord) !== key); // Replace any existing pin on this hex
    districts.push({ coord, type: activeBrush.value, cityId: 'city-1' });
  } else if (activeBrush.kind === 'erase') {
    districts = districts.filter(d => hexKey(d.coord) !== key); // Remove pin from this hex
  }

  renderer.render(tiles, districts);                         // Redraw canvas to reflect changes
});
