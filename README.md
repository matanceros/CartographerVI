# CartographerVI
Settlement optimizer for Civilization VI, built as coding project for learning purposes.

* Built with TypeScript, scaffolding with AI.
* Project is built with intent to learn TS with the aid of AI tools.

# Folder architecture
```
CartographerVI/
├── index.html               # The webpage shell; Vite injects src/main.ts here
└── src/
    ├── main.ts              # The "glue" layer: holds app state and connects clicks to the engine & renderer
    ├── engine/              # Pure TypeScript (NO canvas, HTML, or DOM references allowed here)
    │   ├── types.ts         # Shared data blueprints (what a Tile, Coordinate, or District looks like)
    │   └── hex.ts           # Pure geometry math (axial coordinates, distances, pixel conversions)
    └── ui/                  # Browser display layer (only reads data and draws to <canvas>)
        └── renderer.ts      # Takes MapTile and PlacedDistrict arrays and paints them onto the screen
```