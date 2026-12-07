# CartographerVI
Settlement optimizer for Civilization VI, built as coding project for learning purposes.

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
│   ├── mapState.ts      # Single source of truth for map tiles, non-destructive radial/rect memory, and mutations
│   ├── rules.ts         # Pure Civ 6 placement validation (city spacing, terrain rules, 3-tile radius)
│   └── optimizers/      # Pure TypeScript layout solvers (zero UI/DOM references)
│       └── mayanCities.ts # Exact Branch-and-Bound solver maximizing satellite cities within 6 tiles of Capital
└── ui/                  # Browser display layer (DOM events and  rendering only)
    ├── renderer.ts      # Draws terrain, features, rivers, zone borders, city rings, coords, and district badges
    ├── toolbar.ts       # Dual-container UI coordinator (topbar + left sidebar brush & optimizer controls)
    ├── controls.ts      # Canvas input handler (click-and-drag painting, middle-click panning, scroll-wheel zoom)
    └── panels/          # Modular sidebar UI sub-components
        ├── statsCard.ts # Live "EMPIRE YIELDS & CITIES" counter card
        └── mapSetup.ts  # Tabbed Radial/Rectangular map resizer with custom steppers and 3x3 anchor grid
```

## Optimizers

### Mayan City Placement
Solves the spatial packing problem for Mayan empire, which grants +10% to all yields for non-capital cities settled within **6 tiles** of the Capital.

* [x] **Search Space & Constraints:** Filters the map down to legal land tiles (`flat` or `hills`) within `hexDistance <= 6` of the Capital (`<= 90` candidate tiles regardless of total map size) while enforcing Civilization VI's minimum 3-tile spacing rule (`hexDistance >= 4` between all City Centers).
* [x] *Algorithm (Exact Branch-and-Bound):** Precomputes an `N × N` pairwise conflict table (`conflicts[i][j] = hexDistance(i, j) < 4`) so distance checks take O(1) time during search. A deterministic depth-first backtracking search explores **Include** and **Skip** branches at each candidate tile while pruning dead ends via upper-bound checks (`placedCities + remainingCandidates < bestCities`), guaranteeing the true mathematical maximum in milliseconds.
* [ ] **Tie-Breaking Heuristic:** When multiple valid configurations reach the same maximum city count, the solver selects the layout with the highest cumulative spot score.

#### Case Study: Why Exact Search Beats Intuition (`R = 4` vs. `R = 5` vs. `R = 6`)

<img width="985" height="380" alt="optimal-city-packing" src="https://github.com/user-attachments/assets/a983e49e-0cb1-43c3-a8f5-aa17570c0318" />

Testing unobstructed radial maps centered on a Capital at `[0, 0]` highlights how exact backtracking finds non-obvious packings that symmetrical heuristics miss:

| Grid Radius | Symmetrical Ring Layout | Exact Branch-and-Bound | Key Observations |
| :---: | :---: | :---: | :--- |
| **R = 4** | **7** cities (`1 + 6`) | **7** cities (`1 + 6`) | Tight boundary; a symmetrical ring at `dist = 4` is already optimal. |
| **R = 5** | **7** cities (`1 + 6`) | **8** cities (`1 + 7`) | Breaking symmetry—anchoring two cities at `dist = 4` (`[-2, -2]`, `[1, 3]`) and pushing five onto the `dist = 5` rim (`[2, -5]`, `[4, -3]`, `[5, 0]`, `[-3, 5]`, `[-4, 2]`)—unlocks an **8th city**. |
| **R = 6** | **13** cities (`1 + 6 + 6`) | **13** cities (`1 + 6 + 6`) | Two full concentric rings (`dist = 4` & `dist = 6`) fit cleanly around `[0, 0]`. |

## Special Thanks & Sources
* [Red Blob Games - Hexagonal Grids](https://www.redblobgames.com/grids/hexagons/)
* [Branch and Bound Algorithm](https://en.wikipedia.org/wiki/Branch_and_bound)

