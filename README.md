# CartographerVI
Settlement optimizer for Civilization VI, built as coding project for learning purposes.

* Built with TypeScript, scaffolding with AI.
* Project is built with intent to learn TS with the aid of AI tools.

## Folder architecture
```
CartographerVI/
├── index.html               # The webpage shell; Vite injects src/main.ts here
├── package.json             # Project metadata, scripts (dev, build), and dev dependencies
├── tsconfig.json            # TypeScript compiler configuration
└── src/
    ├── main.ts              # The "glue" layer: wires MapState, HexRenderer, MapControls, and Toolbar
    ├── engine/              # Pure TypeScript (NO canvas, HTML, or DOM references allowed here)
    │   ├── types.ts         # Shared data blueprints (Terrain, Feature, District, MapTile, HexCoord)
    │   ├── hex.ts           # Pure geometry math (axial coordinates, distances, pixel conversions, edge detection)
    │   ├── mapState.ts      # Single source of truth for map tiles, placed districts, river borders, and state mutations
    │   └── rules.ts         # Pure Civ 6 placement validation (city spacing, terrain rules, 3-tile radius)
    └── ui/                  # Browser display layer (DOM events and  rendering only)
        ├── renderer.ts      # Draws terrain, features, rivers, 3-tile city rings, and district badges to 
        ├── toolbar.ts       # Data-driven brush palette and active button highlighting
        └── controls.ts      # Canvas mouse input handler (click-and-drag painting for tiles and river edges)
```

## Changelog

### - 2026-12-06d
#### Added
- **River Edge Geometry (`src/engine/hex.ts`):** Added `getNearestEdge` angle detection (`+90°` alignment) and `getOppositeEdge` neighbor lookup to map clicks to exact hex borders (`0..5`).
- **Synchronized River State (`src/engine/mapState.ts`):** Added `setRiver` and `toggleRiver` to automatically sync shared border edges across adjacent tiles while blocking ocean rivers.
- **River Rendering (`src/ui/renderer.ts`):** Rendered thick rounded blue river segments along active tile edges.
- **Continuous River Drag-Painting (`src/ui/toolbar.ts`, `src/ui/controls.ts`):** Added a `River Edge` brush with initial-click add/erase mode latching, center dead-zone filtering, and edge-level drag tracking.

### - 2026-12-06c
#### Added
- **Placement Validation (`src/engine/rules.ts`):** Added pure rule checks enforcing minimum 3-tile spacing between City Centers (`distance >= 4`), passable land rules (`flat`/`hills`), coastal restrictions for Harbors, occupancy checks, and 3-tile workable city radius limits for districts.
- **City Workable Rings (`src/ui/renderer.ts`):** Rendered translucent gold territory overlays within 3 hexes of every placed City Center, with additive shading on overlapping city zones.
- **Parent City Linking (`src/engine/mapState.ts`):** Automatically assigns newly placed districts to the nearest City Center's `cityId`.

### - 2026-12-06b
#### Changed
- **Refactored Architecture:** Extracted state management into `src/engine/mapState.ts`, brush palette UI into `src/ui/toolbar.ts`, and mouse click-and-drag handling into `src/ui/controls.ts`, slimming `src/main.ts` down to pure initialization wiring.

### - 2026-12-06a
#### Added
- Initial Vite + TypeScript project scaffold.
- Pointy-top axial hex grid math (`src/engine/hex.ts`) and core data models (`src/engine/types.ts`).
- HTML5 `<canvas>` hex renderer (`src/ui/renderer.ts`) with terrain colors, feature icons (`woods`, `rainforest`, `reef`), and district badges.
- Click-and-drag painting controls for terrain, features, and district pins.
