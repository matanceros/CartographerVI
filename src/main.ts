import { MapState } from './engine/mapState';
import { optimizeMayanCities } from './engine/optimizers/mayanCities';
import { MapControls } from './ui/controls';
import { HexRenderer } from './ui/renderer';
import { Toolbar } from './ui/toolbar';

// Grab the root <div id="app"> from index.html ('!' tells TypeScript this element definitely exists)
const app = document.querySelector<HTMLDivElement>('#app')!;

// Build the basic page layout containing the toolbar slot and the <canvas> drawing surface
document.body.style.margin = '0';
document.body.style.overflow = 'hidden';

app.innerHTML = `
  <div style="display: flex; height: 100vh; font-family: sans-serif; background: #1e242b; color: #eceff1;">
    <aside id="toolbar" style="width: 250px; padding: 12px; background: #161b22; border-right: 1px solid #30363d; overflow-y: auto; display: flex; flex-direction: column; gap: 14px;"></aside>
    <main style="flex: 1; display: flex; flex-direction: column; overflow: hidden;">
      <header id="topbar" style="height: 40px; padding: 0 14px; background: #161b22; border-bottom: 1px solid #30363d; display: flex; align-items: center; justify-content: space-between; font-size: 13px;"></header>
      <div id="canvas-wrap" style="flex: 1; overflow: hidden;">
        <canvas id="map" style="display: block; cursor: pointer;"></canvas>
      </div>
    </main>
  </div>
`;

// Grab references to the newly created <canvas> and <div id="toolbar"> elements
const canvas = document.querySelector<HTMLCanvasElement>('#map')!;
const toolbarEl = document.querySelector<HTMLDivElement>('#toolbar')!;
const topbarEl = document.querySelector<HTMLElement>('#topbar')!;

// Grab the flexible right-hand container that fills the remaining screen space next to the sidebar
const wrap = document.querySelector<HTMLDivElement>('#canvas-wrap')!;

// Updates the <canvas> resolution to match its wrapper's exact pixel dimensions whenever the window resizes
function resizeCanvas(): void {
  canvas.width = wrap.clientWidth;               // Match internal drawing width to container width (prevents blurry stretching)
  canvas.height = wrap.clientHeight;             // Match internal drawing height to container height
  renderer.centerOnMap(state.tiles);             // Re-fit hexSize and offsets to the new viewport size
  renderer.render(state.tiles, state.districts); // Redraw the map immediately so the canvas isn't blank after resizing
}

// Listen for browser window resizes and run resizeCanvas automatically
window.addEventListener('resize', resizeCanvas);

// 1. Generate a new map
const state = new MapState(6);

// 2. Create the canvas renderer
const renderer = new HexRenderer(canvas);

// 3. Create the mouse controller that connects canvas clicks to state + renderer
const controls = new MapControls(canvas, state, renderer, () => {
  toolbar.updateStats(state.getStats());
});


// 4. Create the toolbar and pass a callback so button clicks update MapControls
const toolbar = new Toolbar(
  toolbarEl, 
  topbarEl,
  brush => controls.setBrush(brush), 
  action => {
    if (action.kind === 'switch_tab') {
      state.setMapShape(action.shape);
      renderer.centerOnMap(state.tiles);
    } else if (action.kind === 'resize_rad') {
      state.resizeRadial(action.radius);
      renderer.centerOnMap(state.tiles);
    } else if (action.kind === 'resize_rect') {
      state.resizeRectangular(action.width, action.height, action.ax, action.ay);
      renderer.centerOnMap(state.tiles);
    } else if (action.kind === 'center_map') {
      renderer.centerOnMap(state.tiles);
    } else if (action.kind === 'optimize_maya') {
      if (!state.getCapital()) {
        alert('Place your Capital first!');
        return;
      }
      state.clearSatelliteCities();
      const optimalCoords = optimizeMayanCities(state);
      optimalCoords.forEach(coord => state.placeDistrict(coord, 'city_center'));
    } else if (action.kind === 'clear_satellites') {
      state.clearSatelliteCities();
    }
    renderer.render(state.tiles, state.districts);
    toolbar.updateStats(state.getStats());
  }
);

// 5. Resize canvas to fit viewport
resizeCanvas();
