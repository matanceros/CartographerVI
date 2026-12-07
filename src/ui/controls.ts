import { hexKey, pixelToHex, getNearestEdge, hexToPixel } from '../engine/hex';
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

  // Tracks the last painted edge to avoid redundant work while dragging inside the same edge
  private lastPaintedEdgeKey: string | null = null;

  // true = adding rivers during drag, false = erasing rivers
  private riverPaintMode = true;

  // Panning controls
  private isPanning = false;
  private lastPanX = 0;
  private lastPanY = 0;

  // Takes references to the canvas, map data, and renderer so it can translate clicks into state updates
  constructor(
    private canvas: HTMLCanvasElement,
    private state: MapState,
    private renderer: HexRenderer,
    private onStateChange: () => void,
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
      if (e.button === 0) {
        this.isPainting = true;
        this.lastPaintedKey = null; // Reset so clicking the same hex twice in separate clicks still triggers
        this.lastPaintedEdgeKey = null;
        this.paintAt(e, true); // Pass `isInitialClick = true` so river brush decides add vs. erase
      }
      if (e.button === 1) {
        e.preventDefault(); // Prevents browser's default middle-click action
        this.isPanning = true;
        this.lastPanX = e.clientX;
        this.lastPanY = e.clientY;
      }
      
    });

    // Moving the mouse paints new hexes only if the button is held down (skip drag-painting for single-click river edges)
    this.canvas.addEventListener('mousemove', e => {
      if (this.isPanning) {
        this.renderer.offsetX += e.clientX - this.lastPanX;
        this.renderer.offsetY += e.clientY - this.lastPanY;
        this.lastPanX = e.clientX;
        this.lastPanY = e.clientY;
        this.renderer.render(this.state.tiles, this.state.districts);
        return;
      }
      if (this.isPainting) {
        this.paintAt(e, false);
      }
    });

    // Releasing the mouse button anywhere in the browser window stops painting
    window.addEventListener('mouseup', () => {
      this.isPainting = false;
      this.isPanning = false;
      this.lastPaintedKey = null;
      this.lastPaintedEdgeKey = null;
    });

    // Mouse wheels for zoom on viewport
    this.canvas.addEventListener('wheel', e => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 2 : -2;
      this.renderer.hexSize = Math.max(12, Math.min(48, this.renderer.hexSize + delta));
      this.renderer.render(this.state.tiles, this.state.districts);
    }, { passive: false });

  }

  // Converts cursor coordinates to a hex, updates MapState, and triggers a canvas redraw
  private paintAt(e: MouseEvent, isInitialClick: boolean): void {
    // Get canvas screen bounds to calculate cursor position relative to the canvas's top-left corner
    const rect = this.canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const coord = pixelToHex(
      mouseX - this.renderer.offsetX,
      mouseY - this.renderer.offsetY,
      this.renderer.hexSize
    );

    const key = hexKey(coord);
    
    // Special smooth drag-painting handling for rivers
    if (this.activeBrush.kind === 'river') {
      const center = hexToPixel(coord, this.renderer.hexSize);
      const cx = center.x + this.renderer.offsetX;
      const cy = center.y + this.renderer.offsetY;

      // Ignore clicks/drags near the middle of a hex so only deliberate border traces paint
      const distFromCenter = Math.hypot(mouseX - cx, mouseY - cy);
      if (distFromCenter < this.renderer.hexSize * 0.45) return;

      const edge = getNearestEdge(mouseX, mouseY, cx, cy);
      const edgeKey = `${key}:${edge}`; // Unique ID for this specific hex + edge (e.g., "2,-1:0")
      if (edgeKey === this.lastPaintedEdgeKey) return;
      this.lastPaintedEdgeKey = edgeKey;

      // On the initial click, check if this border already has a river: if empty -> paint, if full -> erase
      if (isInitialClick) {
        const tile = this.state.tiles.get(key);
        this.riverPaintMode = tile ? !tile.riverEdges.includes(edge) : true;
      }

      this.state.setRiver(coord, edge, this.riverPaintMode);
      this.renderer.render(this.state.tiles, this.state.districts);
      return;
    }

    // Skip if the mouse hasn't entered a new hex yet
    if (key === this.lastPaintedKey) return;
    this.lastPaintedKey = key;

    // Delegate the actual data mutation to MapState based on the active brush
    if (this.activeBrush.kind === 'terrain') this.state.setTerrain(coord, this.activeBrush.value);
    else if (this.activeBrush.kind === 'feature') this.state.setFeature(coord, this.activeBrush.value);
    else if (this.activeBrush.kind === 'district') this.state.placeDistrict(coord, this.activeBrush.value);
    else if (this.activeBrush.kind === 'erase') this.state.removeDistrict(coord);

    // Redraw the canvas to display the updated map
    this.renderer.render(this.state.tiles, this.state.districts);
    this.onStateChange?.();
  }
}
