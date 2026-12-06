import { hexDistance, hexToPixel } from '../engine/hex';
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



  // Main draw loop: wipes the canvas and redraws every tile and district pin
  render(tiles: Map<string, MapTile>, districts: PlacedDistrict[]): void {
    const cities = districts.filter(d => d.type === 'city_center');
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height); // Clear previous frame

    // Pass 1: Draw base terrain polygons and feature icons
    tiles.forEach(tile => {
      const { x, y } = hexToPixel(tile.coord, this.hexSize); // Get hex center relative to (0,0)
      const cx = x + this.offsetX;                           // Apply canvas padding
      const cy = y + this.offsetY;

      this.drawHex(cx, cy, TERRAIN_COLORS[tile.terrain]);    // Paint filled hexagon

      for (const city of cities) {
        if (hexDistance(tile.coord, city.coord) <= 3) {
          this.drawHex(cx, cy, 'rgba(255, 193, 7, 0.22)');
        }
      }

      this.drawRivers(cx, cy, tile.riverEdges);              // Draw rivers along edge indexes 0..5

      if (tile.feature !== 'none') {                         // Draw feature emoji below center if present
        this.ctx.font = '14px sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(FEATURE_LABELS[tile.feature], cx, cy + 12);
      }
    });

    // Pass 2: Draw district pins on top of terrain
    districts.forEach(d => {
      const { x, y } = hexToPixel(d.coord, this.hexSize);
      this.drawBadge(
        x + this.offsetX,
        y + this.offsetY,
        DISTRICT_SHORT[d.type],
        d.type === 'city_center' ? '#ffb300' : '#ffffff'     // Gold badge for City Center, white for districts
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
    this.ctx.fillStyle = bg;
    this.ctx.beginPath();
    this.ctx.arc(cx, cy, 15, 0, Math.PI * 2);                // Draw circle of radius 15px
    this.ctx.fill();
    this.ctx.strokeStyle = '#111';
    this.ctx.lineWidth = 1;
    this.ctx.stroke();

    this.ctx.fillStyle = '#111';
    this.ctx.font = 'bold 10px sans-serif';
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
      const startAngle = (Math.PI / 180) * (60 * (edge - 1) - 30);
      const endAngle = (Math.PI / 180) * (60 * edge - 30);

      this.ctx.beginPath();
      this.ctx.moveTo(cx + this.hexSize * Math.cos(startAngle), cy + this.hexSize * Math.sin(startAngle));
      this.ctx.lineTo(cx + this.hexSize * Math.cos(endAngle), cy + this.hexSize * Math.sin(endAngle));
      this.ctx.stroke();
    }
  }

}
