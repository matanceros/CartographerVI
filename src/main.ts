import { MapState } from './engine/mapState';
import { MapControls } from './ui/controls';
import { HexRenderer } from './ui/renderer';
import { Toolbar } from './ui/toolbar';

// Grab the root <div id="app"> from index.html ('!' tells TypeScript this element definitely exists)
const app = document.querySelector<HTMLDivElement>('#app')!;

// Build the basic page layout containing the toolbar slot and the <canvas> drawing surface
app.innerHTML = `
  <div style="font-family: sans-serif; padding: 12px;">
    <h2 style="margin: 0 0 8px;">CartographerVI — Map Sandbox</h2>
    <div id="toolbar" style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px;"></div>
    <canvas id="map" width="760" height="580" style="border: 1px solid #999; background: #eceff1; cursor: pointer;"></canvas>
  </div>
`;

// Grab references to the newly created <canvas> and <div id="toolbar"> elements
const canvas = document.querySelector<HTMLCanvasElement>('#map')!;
const toolbarEl = document.querySelector<HTMLDivElement>('#toolbar')!;

// 1. Create the pure data model (10x10 hex grid)
const state = new MapState(10, 10);

// 2. Create the canvas renderer
const renderer = new HexRenderer(canvas);

// 3. Create the mouse controller that connects canvas clicks to state + renderer
const controls = new MapControls(canvas, state, renderer);

// 4. Create the toolbar and pass a callback (`brush => controls.setBrush(brush)`) so button clicks update MapControls
new Toolbar(toolbarEl, brush => controls.setBrush(brush));

// 5. Perform the initial render so the blank 10x10 map appears immediately on page load
renderer.render(state.tiles, state.districts);
