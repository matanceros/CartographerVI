import { AnchorX, AnchorY, MapStats } from '../engine/mapState';
import { DistrictType, FeatureType, TerrainType } from '../engine/types';
import { buildMapSetupPanel } from './panels/mapSetup';
import { StatsCard } from './panels/statsCard';

export type Brush =
  | { kind: 'terrain'; value: TerrainType }
  | { kind: 'feature'; value: FeatureType }
  | { kind: 'district'; value: DistrictType }
  | { kind: 'river' }
  | { kind: 'erase' };

export type MapAction =

  | { kind: 'switch_tab'; shape: 'rad' | 'rect' }
  | { kind: 'resize_rad'; radius: number }
  | { kind: 'resize_rect'; width: number; height: number; ax: AnchorX; ay: AnchorY }
  | { kind: 'center_map' }
  | { kind: 'optimize_maya' }
  | { kind: 'clear_satellites' };

interface ToolGroup {
  label: string;
  items: Array<{ text: string; brush: Brush }>;
}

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
  private activeButton: HTMLButtonElement | null = null;
  private statsCard!: StatsCard;

  constructor(
    private sidebarEl: HTMLElement,
    private topbarEl: HTMLElement,
    private onSelectBrush: (brush: Brush) => void,
    private onMapAction: (action: MapAction) => void
  ) {
    this.buildTopbar();
    this.buildSidebar();
  }

  private buildTopbar(): void {
    this.topbarEl.innerHTML = '';

    const title = document.createElement('strong');
    title.textContent = 'CartographerVI';
    this.topbarEl.appendChild(title);

    const rightGroup = document.createElement('div');
    rightGroup.style.cssText = 'display: flex; align-items: center; gap: 12px;';

    const hint = document.createElement('span');
    hint.textContent = 'Scroll to Zoom · Middle-Drag to Pan';
    hint.style.cssText = 'color: #8b949e; font-size: 12px;';
    rightGroup.appendChild(hint);

    const centerBtn = document.createElement('button');
    centerBtn.textContent = 'Center Map';
    centerBtn.style.cursor = 'pointer';
    centerBtn.addEventListener('click', () => this.onMapAction({ kind: 'center_map' }));
    rightGroup.appendChild(centerBtn);

    this.topbarEl.appendChild(rightGroup);
  }

  private buildSidebar(): void {
    this.sidebarEl.innerHTML = '';

    this.statsCard = new StatsCard(this.sidebarEl);
    buildMapSetupPanel(this.sidebarEl, this.onMapAction);

    TOOL_GROUPS.forEach((group, groupIdx) => {
      const section = document.createElement('div');
      section.style.cssText = 'display: flex; flex-direction: column; gap: 6px;';

      const title = document.createElement('strong');
      title.textContent = group.label;
      section.appendChild(title);

      const grid = document.createElement('div');
      grid.style.cssText = 'display: grid; grid-template-columns: 1fr 1fr; gap: 4px;';

      group.items.forEach((item, itemIdx) => {
        const btn = document.createElement('button');
        btn.textContent = item.text;
        btn.style.cssText = 'cursor: pointer; padding: 4px 6px;';

        btn.addEventListener('click', () => {
          this.highlightButton(btn);
          this.onSelectBrush(item.brush);
        });

        if (groupIdx === 0 && itemIdx === 1) {
          this.highlightButton(btn);
        }

        grid.appendChild(btn);
      });

      section.appendChild(grid);
      this.sidebarEl.appendChild(section);
    });

    const optSection = document.createElement('div');
    optSection.style.cssText = 'display: flex; flex-direction: column; gap: 6px; padding-top: 10px; border-top: 1px solid #30363d;';

    const optTitle = document.createElement('strong');
    optTitle.textContent = 'Optimizer';
    optSection.appendChild(optTitle);

    const optBtn = document.createElement('button');
    optBtn.textContent = 'Optimize Maya Cities';
    optBtn.style.cssText = 'cursor: pointer; padding: 6px; font-weight: bold;';
    optBtn.addEventListener('click', () => this.onMapAction({ kind: 'optimize_maya' }));
    optSection.appendChild(optBtn);

    const clearBtn = document.createElement('button');
    clearBtn.textContent = 'Reset Satellite Cities';
    clearBtn.style.cssText = 'cursor: pointer; padding: 4px 6px;';
    clearBtn.addEventListener('click', () => this.onMapAction({ kind: 'clear_satellites' }));
    optSection.appendChild(clearBtn);

    this.sidebarEl.appendChild(optSection);
  }

  private highlightButton(btn: HTMLButtonElement): void {
    if (this.activeButton) {
      this.activeButton.style.background = '';
      this.activeButton.style.color = '';
      this.activeButton.style.fontWeight = '';
    }
    btn.style.background = '#bbdefb';
    btn.style.color = '#111';
    btn.style.fontWeight = 'bold';
    this.activeButton = btn;
  }

  updateStats(stats: MapStats): void {
    this.statsCard.update(stats);
  }
}
