import { hexKey, pixelToHex } from '../engine/hex';
import { MapState } from '../engine/mapState';
import { HexRenderer } from './renderer';
import { Brush } from './toolbar';

export class MapControls {
  // Stores whichever brush is currently active (defaults to painting Hills)
  private activeBrush: Brush = { kind: 'terrain', value: 'hills' };

  // Tracks whether the left mouse button is currently held down
  private isPainting = false;

  // Stores the last painted "q,r" key to avoid redundant work while dragging inside the same hex
  private lastPaintedKey: string | null = null;

  // Takes references to the canvas, map data, and renderer so it can translate clicks into state updates
  constructor(
    private canvas: HTMLCanvasElement,
    private state: MapState,
    private renderer: HexRenderer
  ) {
    this.bindMouseEvents(); // Attach mouse listeners right away
  }

  // Public method called by Toolbar whenever the user clicks a new tool button
  setBrush(brush: Brush): void {
    this.activeBrush = brush;
  }

  // Wires up click-and-drag painting across mousedown, mousemove, and mouseup
  private bindMouseEvents(): void {
    // Pressing mouse down starts painting immediately on the clicked hex
    this.canvas.addEventListener('mousedown', e => {
      this.isPainting = true;
      this.lastPaintedKey = null; // Reset so clicking the same hex twice in separate clicks still triggers
      this.paintAt(e);
    });

    // Moving the mouse paints new hexes only if the button is held down
    this.canvas.addEventListener('mousemove', e => {
      if (this.isPainting) this.paintAt(e);
    });

    // Releasing the mouse button anywhere in the browser window stops painting
    window.addEventListener('mouseup', () => {
      this.isPainting = false;
      this.lastPaintedKey = null;
    });
  }

  // Converts cursor coordinates to a hex, updates MapState, and triggers a canvas redraw
  private paintAt(e: MouseEvent): void {
    // Get canvas screen bounds to calculate cursor position relative to the canvas's top-left corner
    const rect = this.canvas.getBoundingClientRect();

    // Convert pixel position into axial (q, r) coordinates
    const coord = pixelToHex(
      e.clientX - rect.left - this.renderer.offsetX,
      e.clientY - rect.top - this.renderer.offsetY,
      this.renderer.hexSize
    );

    // Skip if the mouse hasn't entered a new hex yet
    const key = hexKey(coord);
    if (key === this.lastPaintedKey) return;
    this.lastPaintedKey = key;

    // Delegate the actual data mutation to MapState based on the active brush
    if (this.activeBrush.kind === 'terrain') this.state.setTerrain(coord, this.activeBrush.value);
    else if (this.activeBrush.kind === 'feature') this.state.setFeature(coord, this.activeBrush.value);
    else if (this.activeBrush.kind === 'district') this.state.placeDistrict(coord, this.activeBrush.value);
    else if (this.activeBrush.kind === 'erase') this.state.removeDistrict(coord);

    // Redraw the canvas to display the updated map
    this.renderer.render(this.state.tiles, this.state.districts);
  }
}
