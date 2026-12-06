import { DistrictType, FeatureType, TerrainType } from '../engine/types';

// A "discriminated union" type: a Brush can be ONE of these 4 exact shapes
export type Brush =
  | { kind: 'terrain'; value: TerrainType }
  | { kind: 'feature'; value: FeatureType }
  | { kind: 'district'; value: DistrictType }
  | { kind: 'river' }
  | { kind: 'erase' };

// Blueprint for a labeled row/cluster of buttons in the toolbar
interface ToolGroup {
  label: string;
  items: { text: string; brush: Brush }[];
}

// Pure data catalog of all available paint tools (add Wonders or City-States here later!)
const TOOL_GROUPS: ToolGroup[] = [
  {
    label: 'Terrain',
    items: [
      { text: 'Flat', brush: { kind: 'terrain', value: 'flat' } },
      { text: 'Hills', brush: { kind: 'terrain', value: 'hills' } },
      { text: 'Mountain', brush: { kind: 'terrain', value: 'mountain' } },
      { text: 'Coast', brush: { kind: 'terrain', value: 'coast' } },
      { text: 'Ocean', brush: { kind: 'terrain', value: 'ocean' } },
      { text: 'River Edge', brush: { kind: 'river' } },
    ],
  },
  {
    label: 'Features',
    items: [
      { text: 'Clear Feature', brush: { kind: 'feature', value: 'none' } },
      { text: 'Woods', brush: { kind: 'feature', value: 'woods' } },
      { text: 'Rainforest', brush: { kind: 'feature', value: 'rainforest' } },
      { text: 'Reef', brush: { kind: 'feature', value: 'reef' } },
    ],
  },
  {
    label: 'Pins',
    items: [
      { text: 'City', brush: { kind: 'district', value: 'city_center' } },
      { text: 'Campus', brush: { kind: 'district', value: 'campus' } },
      { text: 'Industrial', brush: { kind: 'district', value: 'industrial_zone' } },
      { text: 'Commercial', brush: { kind: 'district', value: 'commercial_hub' } },
      { text: 'Harbor', brush: { kind: 'district', value: 'harbor' } },
      { text: 'Aqueduct', brush: { kind: 'district', value: 'aqueduct' } },
      { text: 'Erase Pin', brush: { kind: 'erase' } },
    ],
  },
];

export class Toolbar {
  // Keeps a reference to whichever <button> is currently highlighted so we can un-highlight it later
  private activeButton: HTMLButtonElement | null = null;

  // Receives the HTML container and a callback function (`onSelectBrush`) to notify when a tool is clicked
  constructor(
    private container: HTMLElement,
    private onSelectBrush: (brush: Brush) => void
  ) {
    this.build(); // Build the DOM buttons immediately upon creation
  }

  // Loops through TOOL_GROUPS and dynamically creates HTML <button> elements
  private build(): void {
    this.container.innerHTML = ''; // Clear anything currently inside the toolbar container

    TOOL_GROUPS.forEach((group, groupIdx) => {
      // Create a flex wrapper for this category (e.g., "Terrain: [Flat] [Hills]...")
      const groupRow = document.createElement('div');
      groupRow.style.cssText = 'display: flex; align-items: center; gap: 4px; margin-right: 10px;';

      // Create the bold category label
      const title = document.createElement('strong');
      title.textContent = `${group.label}:`;
      groupRow.appendChild(title);

      // Create one <button> for each item in the group
      group.items.forEach((item, itemIdx) => {
        const btn = document.createElement('button');
        btn.textContent = item.text;
        btn.style.cursor = 'pointer';

        // When clicked: visually highlight this button and pass its Brush object to the callback
        btn.addEventListener('click', () => {
          this.highlightButton(btn);
          this.onSelectBrush(item.brush);
        });

        // Highlight 'Hills' (group 0, item 1) by default to match MapControls' initial brush
        if (groupIdx === 0 && itemIdx === 1) {
          this.highlightButton(btn);
        }

        groupRow.appendChild(btn); // Add button to the group's row
      });

      this.container.appendChild(groupRow); // Add the completed group row to the toolbar
    });
  }

  // Removes highlight styling from the previous button and applies it to the newly clicked button
  private highlightButton(btn: HTMLButtonElement): void {
    if (this.activeButton) {
      this.activeButton.style.background = '';
      this.activeButton.style.fontWeight = '';
    }
    btn.style.background = '#bbdefb';
    btn.style.fontWeight = 'bold';
    this.activeButton = btn;
  }
}
