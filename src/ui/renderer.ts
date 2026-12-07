import { getOppositeEdge, hexDistance, hexToPixel, hexKey } from '../engine/hex';
import { DistrictType, FeatureType, MapTile, PlacedDistrict, TerrainType } from '../engine/types';

// Lookup table mapping each terrain type to a hex fill color
const TERRAIN_COLORS: Record<TerrainType, string> = {
  flat: '#9ccc65',
  hills: '#689f38',
  mountain: '#78909c',
  coast: '#4fc3f7',
  ocean: '#0288d1',
};

// Lookup table mapping features to simple visual icons
const FEATURE_LABELS: Record<FeatureType, string> = {
  none: '',
  woods: '🌲',
  rainforest: '🌴',
  reef: '🪸',
};

// Short 3–4 letter labels drawn inside district circles
const DISTRICT_SHORT: Record<DistrictType, string> = {
  city_center: 'CITY',
  campus: 'CMP',
  industrial_zone: 'IND',
  commercial_hub: 'COM',
  harbor: 'HRB',
  aqueduct: 'AQU',
};

export class HexRenderer {
  private ctx: CanvasRenderingContext2D; // The 2D drawing paintbrush provided by the <canvas>
  public hexSize = 34;                   // Radius (center to corner) of each hexagon in pixels
  public offsetX = 90;                   // Left padding so hex (0,0) isn't clipped at the canvas edge
  public offsetY = 80;                   // Top padding so row 0 isn't clipped at the top edge

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!; // Grab the 2D rendering context ('!' tells TS it's not null)
  }

  centerOnMap(tiles: Map<string, MapTile>): void {
    if (tiles.size === 0) return;

    // Measure bounding box using hexSize = 1
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;

    tiles.forEach(tile => {
      const { x, y } = hexToPixel(tile.coord, 1);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    });

    // Add 1 hex radius of padding on each side (+2 total) 
    // Then, calc best fit
    const padding = 32;
    const spanX = maxX - minX + 2;
    const spanY = maxY - minY + 2;

    const fitX = (this.canvas.width - padding * 2) / spanX
    const fitY = (this.canvas.height - padding * 2) / spanY

    // Pick tighter axis fit and clamp between 12px (readability issue)
    this.hexSize = Math.max(12, Math.min(40, Math.floor(Math.min(fitX, fitY))));

    // Center scaled bounding box inside the canvas
    this.offsetX = this.canvas.width / 2 - (minX + maxX) / 2 * this.hexSize;
    this.offsetY = this.canvas.height / 2 - (minY + maxY) / 2 * this.hexSize;
  }

  // Main draw loop: wipes the canvas and redraws every tile and district pin
    render(tiles: Map<string, MapTile>, districts: PlacedDistrict[]): void {
    const visibleDistricts = districts.filter(d => tiles.has(hexKey(d.coord)));
    const cities = visibleDistricts.filter(d => d.type === 'city_center');
    const capital = cities[0];  
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // LAYER 1 (Bottom): Base terrain, 3-tile gold city rings, rivers, and feature icons
    tiles.forEach(tile => {
      const { x, y } = hexToPixel(tile.coord, this.hexSize);
      const cx = x + this.offsetX;
      const cy = y + this.offsetY;

      // 1a. Base terrain color
      this.drawHex(cx, cy, TERRAIN_COLORS[tile.terrain]);

      // 1b. 3-tile workable gold tint for each city (stays crisp without a competing 6-tile fill!)
      for (const city of cities) {
        if (hexDistance(tile.coord, city.coord) <= 3) {
          this.drawHex(cx, cy, 'rgba(255, 193, 7, 0.25)');
        }
      }

      // 1c. Blue river edges
      this.drawRivers(cx, cy, tile.riverEdges);

      // 1d. Feature icons (woods, rainforest, reef)
      if (tile.feature !== 'none') {
        this.ctx.font = '14px sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(FEATURE_LABELS[tile.feature], cx, cy + 12);
      }

      this.drawCoords(cx, cy, tile.coord);
    });

    // LAYER 2 (Middle): Outer perimeter borders for AoE zones (Mayan 6-tile, Colosseum, Zoo, Factory)
    if (capital) {
      this.drawZoneBorder(tiles, capital.coord, 6, '#00838f'); // Crisp teal 6-tile perimeter
    }

    // LAYER 3 (Top): District and City Center circular pins
    districts.forEach(d => {
      const { x, y } = hexToPixel(d.coord, this.hexSize);
      this.drawBadge(
        x + this.offsetX,
        y + this.offsetY,
        DISTRICT_SHORT[d.type],
        d.type === 'city_center' ? '#ffb300' : '#ffffff'
      );
    });

    
  }


  // Traces a 6-sided pointy-top polygon around (cx, cy) and fills/strokes it
  private drawHex(cx: number, cy: number, fill: string): void {
    this.ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 180) * (60 * i - 30);         // -30° starts at top-right corner for pointy-top hexes
      const px = cx + this.hexSize * Math.cos(angle);
      const py = cy + this.hexSize * Math.sin(angle);
      if (i === 0) this.ctx.moveTo(px, py);                  // Move pen to first vertex
      else this.ctx.lineTo(px, py);                          // Draw line to next vertex
    }
    this.ctx.closePath();                                    // Connect 6th vertex back to 1st
    this.ctx.fillStyle = fill;
    this.ctx.fill();                                         // Fill interior color
    this.ctx.strokeStyle = '#263238';
    this.ctx.lineWidth = 1.5;
    this.ctx.stroke();                                       // Draw dark border outline
  }

  // Draws a circular pin with centered text for a city or district
  private drawBadge(cx: number, cy: number, label: string, bg: string): void {
    const radius = Math.max(9, this.hexSize * 0.45);
    const fontSize = Math.max(8, Math.floor(radius * 0.65));
    
    this.ctx.fillStyle = bg;
    this.ctx.beginPath();
    this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);                // Draw circle of radius 15px
    this.ctx.fill();
    this.ctx.strokeStyle = '#111';
    this.ctx.lineWidth = 1;
    this.ctx.stroke();

    this.ctx.fillStyle = '#111';
    this.ctx.font = `bold ${fontSize}px sans-serif`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(label, cx, cy);                        // Center text label inside circle
  }

  // Draws thick blue lines along every border index stored in tile.riverEdges
  private drawRivers(cx: number, cy: number, riverEdges: number[]): void {
    if (riverEdges.length === 0) return; // Skip tiles with no rivers

    this.ctx.strokeStyle = '#0277bd';    // Deep river blue
    this.ctx.lineWidth = 5;              // Thick enough to stand out clearly over hex borders
    this.ctx.lineCap = 'round';          // Rounds line endpoints so river bends connect smoothly at corners

    for (const edge of riverEdges) {
      // Pointy-top hex vertices sit at (-30° + 60° * i). Edge `edge` connects corner (edge - 1) to corner (edge).
      this.strokeHexEdge(cx, cy, edge);
    }
  }

  // Helper: strokes a single border edge (0..5) of a pointy-top hex centered at (cx, cy)
  private strokeHexEdge(cx: number, cy: number, edge: number): void {
    const startAngle = (Math.PI / 180) * (60 * (edge - 1) - 30);
    const endAngle = (Math.PI / 180) * (60 * edge - 30);

    this.ctx.beginPath();
    this.ctx.moveTo(cx + this.hexSize * Math.cos(startAngle), cy + this.hexSize * Math.sin(startAngle));
    this.ctx.lineTo(cx + this.hexSize * Math.cos(endAngle), cy + this.hexSize * Math.sin(endAngle));
    this.ctx.stroke();
  }

  // Draws a crisp perimeter border around any circular AoE zone (Mayan 6-tile, Colosseum, Factory, etc.)
  private drawZoneBorder(
    tiles: Map<string, MapTile>,
    center: { q: number; r: number },
    radius: number,
    color: string
  ): void {
    this.ctx.save(); // Save current canvas line styles
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 3.5;
    this.ctx.lineCap = 'round';

    tiles.forEach(tile => {
      if (hexDistance(tile.coord, center) > radius) return; // Skip tiles outside the zone

      const { x, y } = hexToPixel(tile.coord, this.hexSize);
      const cx = x + this.offsetX;
      const cy = y + this.offsetY;

      // Check all 6 neighbors; if a neighbor is outside `radius`, this edge is on the perimeter!
      for (let edge = 0; edge < 6; edge++) {
        const { neighbor } = getOppositeEdge(tile.coord, edge);
        if (hexDistance(neighbor, center) > radius) {
          this.strokeHexEdge(cx, cy, edge);
        }
      }
    });

    this.ctx.restore(); // Restore previous canvas line styles
  }

  // Draws subtle [q, r] coordinates near the bottom of each hex when zoomed in enough to read
  private drawCoords(cx: number, cy: number, coord: { q: number; r: number }): void {
    // Scale font proportionally to hexSize (8px at default size 34), and hide if smaller than 6px
    const fontSize = Math.floor(this.hexSize * (8 / 34));
    if (fontSize < 6) return;

    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'; // Black at 50% opacity
    this.ctx.font = `${fontSize}px sans-serif`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'bottom';

    // Position near the bottom vertex of the pointy-top hex (cy + hexSize * 0.85)
    this.ctx.fillText(`[${coord.q}, ${coord.r}]`, cx, cy + this.hexSize * 0.85);
  }

}
