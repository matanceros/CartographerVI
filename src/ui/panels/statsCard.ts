import { MapStats } from '../../engine/mapState';

export class StatsCard {
  private cityCountEl!: HTMLSpanElement;
  private sciEl!: HTMLSpanElement;
  private goldEl!: HTMLSpanElement;
  private prodEl!: HTMLSpanElement;
  private faithEl!: HTMLSpanElement;
  private cultEl!: HTMLSpanElement;

  constructor(parent: HTMLElement) {
    const card = document.createElement('div');
    card.style.cssText = 'background: #1c2128; border: 1px solid #30363d; border-radius: 6px; padding: 8px; display: flex; flex-direction: column; gap: 8px;';

    const header = document.createElement('div');
    header.style.cssText = 'display: flex; justify-content: space-between; align-items: center; font-size: 11px; font-weight: bold; letter-spacing: 0.5px;';

    const title = document.createElement('span');
    title.textContent = 'EMPIRE YIELDS & CITIES';
    title.style.color = '#8b949e';
    header.appendChild(title);

    this.cityCountEl = document.createElement('span');
    this.cityCountEl.textContent = '0 CITIES';
    this.cityCountEl.style.color = '#ffb300';
    header.appendChild(this.cityCountEl);
    card.appendChild(header);

    const grid = document.createElement('div');
    grid.style.cssText = 'display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; text-align: center;';

    const makeBox = (label: string, color: string): HTMLSpanElement => {
      const box = document.createElement('div');
      box.style.cssText = 'background: #161b22; border: 1px solid #30363d; border-radius: 4px; padding: 5px 2px;';

      const lbl = document.createElement('span');
      lbl.textContent = label;
      lbl.style.cssText = `display: block; font-size: 10px; font-weight: bold; color: ${color}; margin-bottom: 2px;`;

      const val = document.createElement('span');
      val.textContent = '+0';
      val.style.cssText = `display: block; font-size: 13px; font-weight: bold; color: ${color};`;

      box.appendChild(lbl);
      box.appendChild(val);
      grid.appendChild(box);
      return val;
    };

    this.sciEl = makeBox('Sci', '#4fc3f7');
    this.goldEl = makeBox('Gold', '#ffd54f');
    this.prodEl = makeBox('Prod', '#ff8a65');
    this.faithEl = makeBox('Faith', '#eceff1');
    this.cultEl = makeBox('Cult', '#ce93d8');

    card.appendChild(grid);
    parent.appendChild(card);
  }

  update(stats: MapStats): void {
    this.cityCountEl.textContent = `${stats.cities} ${stats.cities === 1 ? 'CITY' : 'CITIES'}`;
    this.sciEl.textContent = `+${stats.science}`;
    this.goldEl.textContent = `+${stats.gold}`;
    this.prodEl.textContent = `+${stats.production}`;
    this.faithEl.textContent = `+${stats.faith}`;
    this.cultEl.textContent = `+${stats.culture}`;
  }
}
