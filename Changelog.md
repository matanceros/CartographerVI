# Changelog

## 2026-12-07a
### Added
- **Mayan City-Packing Optimizer (`src/engine/optimizers/mayanCities.ts`):** Implemented an exact Branch-and-Bound solver that finds the mathematical maximum number of satellite cities within 6 tiles of the Capital, breaking ties via freshwater river, coastal, and workable land scores.
- **Non-Destructive Dual-Map Memory (`src/engine/mapState.ts`):** Added separate persistent backing stores (`radAllTiles` and `rectAllTiles`) so switching between Radial and Rectangular tabs preserves both maps independently, with `resizeRadial` masking/revealing outer rings, `resizeRectangular` shifting the viewport window via a 9-point anchor (`AnchorX`, `AnchorY`), plus `getCapital()`, `clearSatelliteCities()`, and `getStats()`.
- **Reusable Zone Perimeter & Coordinate Rendering (`src/ui/renderer.ts`):** Added `strokeHexEdge` and `drawZoneBorder` to trace outer perimeters for circular AoE zones (starting with the 6-tile Mayan Capital bonus ring), bounding-box `centerOnMap` auto-zoom, proportional badge scaling, zoom-responsive `[q, r]` coordinate labels, and visibility filtering for masked outer pins.
- **Viewport Navigation & Modular Sidebar UI (`src/ui/controls.ts`, `src/ui/toolbar.ts`, `src/ui/panels/statsCard.ts`, `src/ui/panels/mapSetup.ts`, `src/main.ts`):** Switched to a scrollable dark left sidebar + full-height responsive canvas layout with scroll-wheel zoom, middle-click drag panning, a live `EMPIRE YIELDS & CITIES` counter card, and a tabbed Radial/Rectangular map setup panel with custom `-`/`+` numeric steppers and a `3 × 3` Photoshop-style growth anchor grid.

### Changed
- **River Edge Detection (`src/engine/mapState.ts`):** Fixed logic bug in `setRiver` which allowed rivers to be drawn on coast tiles and edges adjacent to coast tiles.

## 2026-12-06d
### Added
- **River Edge Geometry (`src/engine/hex.ts`):** Added `getNearestEdge` angle detection (`+90°` alignment) and `getOppositeEdge` neighbor lookup to map clicks to exact hex borders (`0..5`).
- **Synchronized River State (`src/engine/mapState.ts`):** Added `setRiver` and `toggleRiver` to automatically sync shared border edges across adjacent tiles while blocking ocean rivers.
- **River Rendering (`src/ui/renderer.ts`):** Rendered thick rounded blue river segments along active tile edges.
- **Continuous River Drag-Painting (`src/ui/toolbar.ts`, `src/ui/controls.ts`):** Added a `River Edge` brush with initial-click add/erase mode latching, center dead-zone filtering, and edge-level drag tracking.

## 2026-12-06c
### Added
- **Placement Validation (`src/engine/rules.ts`):** Added pure rule checks enforcing minimum 3-tile spacing between City Centers (`distance >= 4`), passable land rules (`flat`/`hills`), coastal restrictions for Harbors, occupancy checks, and 3-tile workable city radius limits for districts.
- **City Workable Rings (`src/ui/renderer.ts`):** Rendered translucent gold territory overlays within 3 hexes of every placed City Center, with additive shading on overlapping city zones.
- **Parent City Linking (`src/engine/mapState.ts`):** Automatically assigns newly placed districts to the nearest City Center's `cityId`.

## - 2026-12-06b
### Changed
- **Refactored Architecture:** Extracted state management into `src/engine/mapState.ts`, brush palette UI into `src/ui/toolbar.ts`, and mouse click-and-drag handling into `src/ui/controls.ts`, slimming `src/main.ts` down to pure initialization wiring.

## 2026-12-06a
### Added
- Initial Vite + TypeScript project scaffold.
- Pointy-top axial hex grid math (`src/engine/hex.ts`) and core data models (`src/engine/types.ts`).
- HTML5 `<canvas>` hex renderer (`src/ui/renderer.ts`) with terrain colors, feature icons (`woods`, `rainforest`, `reef`), and district badges.
- Click-and-drag painting controls for terrain, features, and district pins.
