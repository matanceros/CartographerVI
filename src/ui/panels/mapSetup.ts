import { AnchorX, AnchorY } from '../../engine/mapState';
import { MapAction } from '../toolbar';

const ANCHOR_ARROWS = ['↖', '↑', '↗', '←', '•', '→', '↙', '↓', '↘'];
const ANCHOR_POINTS: Array<[AnchorX, AnchorY]> = [
  [0, 0],
  [0.5, 0],
  [1, 0],
  [0, 0.5],
  [0.5, 0.5],
  [1, 0.5],
  [0, 1],
  [0.5, 1],
  [1, 1],
];


export function buildMapSetupPanel(parent: HTMLElement, onMapAction: (action: MapAction) => void): void {
  const section = document.createElement('div');
  section.style.cssText = 'display: flex; flex-direction: column; gap: 8px; padding-bottom: 10px; border-bottom: 1px solid #30363d;';

  const tabBar = document.createElement('div');
  tabBar.style.cssText = 'display: grid; grid-template-columns: 1fr 1fr; gap: 4px;';

  const radTabBtn = document.createElement('button');
  radTabBtn.textContent = 'Radial';
  radTabBtn.style.cssText = 'cursor: pointer; padding: 4px;';

  const rectTabBtn = document.createElement('button');
  rectTabBtn.textContent = 'Rectangular';
  rectTabBtn.style.cssText = 'cursor: pointer; padding: 4px;';

  tabBar.appendChild(radTabBtn);
  tabBar.appendChild(rectTabBtn);
  section.appendChild(tabBar);

const makeSlider = (
  box: HTMLElement,
  label: string,
  min: number,
  max: number,
  init: number,
  onChange: (v: number) => void,
  step = 1,
) => {
  const row = document.createElement("div");
  row.style.cssText = "display: flex; flex-direction: column; gap: 3px;";

  const top = document.createElement("div");
  top.style.cssText =
    "display: flex; justify-content: space-between; align-items: center; font-size: 11px;";

  const lbl = document.createElement("span");
  lbl.textContent = label;
  lbl.style.color = "#8b949e";
  top.appendChild(lbl);

  // Custom [- ] [ 10 ] [ +] stepper group (avoids macOS native number-spinner snap-back)
  const stepper = document.createElement("div");
  stepper.style.cssText = "display: flex; align-items: center; gap: 2px;";

  const minusBtn = document.createElement("button");
  minusBtn.textContent = "-";
  minusBtn.style.cssText =
    "width: 20px; height: 20px; padding: 0; cursor: pointer;";

  const num = document.createElement("input");
  num.type = "text";
  num.inputMode = "numeric";
  num.value = String(init);
  num.style.cssText = "width: 34px; text-align: center;";

  const plusBtn = document.createElement("button");
  plusBtn.textContent = "+";
  plusBtn.style.cssText =
    "width: 20px; height: 20px; padding: 0; cursor: pointer;";

  stepper.appendChild(minusBtn);
  stepper.appendChild(num);
  stepper.appendChild(plusBtn);
  top.appendChild(stepper);

  const slider = document.createElement("input");
  slider.type = "range";
  slider.min = String(min);
  slider.max = String(max);
  slider.step = String(step);
  slider.value = String(init);
  slider.style.cssText = "width: 100%; cursor: pointer;";

  // Single helper to clamp, snap to `step`, sync all 3 controls, and trigger resize
  const applyValue = (raw: number) => {
    const snapped = Math.round((raw - min) / step) * step + min;
    const val = Math.max(min, Math.min(max, snapped));
    num.value = String(val);
    slider.value = String(val);
    onChange(val);
  };

  slider.addEventListener("input", () => applyValue(Number(slider.value)));
  minusBtn.addEventListener("click", () =>
    applyValue(Number(slider.value) - step),
  );
  plusBtn.addEventListener("click", () =>
    applyValue(Number(slider.value) + step),
  );
  num.addEventListener("change", () => {
    const parsed = Number(num.value);
    applyValue(Number.isNaN(parsed) ? Number(slider.value) : parsed);
  });

  row.appendChild(top);
  row.appendChild(slider);
  box.appendChild(row);
};

  // Panel A: Radial
  const radPanel = document.createElement('div');
  radPanel.style.cssText = 'display: flex; flex-direction: column; gap: 6px;';
  makeSlider(radPanel, 'MAP RADIUS:', 3, 14, 6, r => onMapAction({ kind: 'resize_rad', radius: r }));

  // Panel B: Rectangular + 3x3 Anchor Grid
  const rectPanel = document.createElement('div');
  rectPanel.style.cssText = 'display: none; flex-direction: column; gap: 8px;';

  let w = 10;
  let h = 10;
  let ax: AnchorX = 0.5;
  let ay: AnchorY = 0.5;

  const fireRect = () => onMapAction({ kind: 'resize_rect', width: w, height: h, ax, ay });
  makeSlider(rectPanel, 'WIDTH (Q):', 4, 24, 10, val => { w = val; fireRect(); }, 2);
  makeSlider(rectPanel, 'HEIGHT (R):', 4, 24, 10, val => { h = val; fireRect(); }, 2);

  const anchorRow = document.createElement('div');
  anchorRow.style.cssText = 'display: flex; align-items: center; justify-content: space-between; font-size: 11px; color: #8b949e;';
  anchorRow.textContent = 'Anchor Point:';

  const anchorGrid = document.createElement('div');
  anchorGrid.style.cssText = 'display: grid; grid-template-columns: repeat(3, 22px); gap: 2px;';

  // Lookup arrow pointing from the pinned square (dx, dy in -1..1) toward each neighbor
  const getGrowthArrow = (dx: number, dy: number): string => {
    if (dx === 0 && dy === 0) return '■';
    if (dx === -1 && dy === -1) return '↖';
    if (dx === 0 && dy === -1) return '↑';
    if (dx === 1 && dy === -1) return '↗';
    if (dx === -1 && dy === 0) return '←';
    if (dx === 1 && dy === 0) return '→';
    if (dx === -1 && dy === 1) return '↙';
    if (dx === 0 && dy === 1) return '↓';
    if (dx === 1 && dy === 1) return '↘';
    return '';
  };

  const btns: Array<{ btn: HTMLButtonElement; px: AnchorX; py: AnchorY }> = [];
  const refreshAnchor = () => {
    // Convert anchor coordinates (0, 0.5, 1) to grid indices (0, 1, 2)
    const activeCol = ax * 2;
    const activeRow = ay * 2;

    btns.forEach(item => {
      const col = item.px * 2;
      const row = item.py * 2;
      const dx = col - activeCol;
      const dy = row - activeRow;
      const isPinned = dx === 0 && dy === 0;
      const isNeighbor = Math.abs(dx) <= 1 && Math.abs(dy) <= 1;

      item.btn.textContent = isNeighbor ? getGrowthArrow(dx, dy) : '';
      item.btn.style.background = isPinned ? '#ffb300' : isNeighbor ? '#21262d' : '#161b22';
      item.btn.style.color = isPinned ? '#111' : '#eceff1';
      item.btn.style.fontWeight = isPinned ? 'bold' : 'normal';
    });
  };

  ANCHOR_POINTS.forEach(([px, py], i) => {
    const btn = document.createElement('button');
    btn.textContent = ANCHOR_ARROWS[i];
    btn.style.cssText = 'width: 22px; height: 22px; padding: 0; cursor: pointer; border: 1px solid #30363d; font-size: 11px;';
    btn.addEventListener('click', () => {
      ax = px;
      ay = py;
      refreshAnchor();
    });
    btns.push({ btn, px, py });
    anchorGrid.appendChild(btn);
  });
  refreshAnchor();

  anchorRow.appendChild(anchorGrid);
  rectPanel.appendChild(anchorRow);

  const setTab = (shape: 'rad' | 'rect') => {
    const isRad = shape === 'rad';
    radPanel.style.display = isRad ? 'flex' : 'none';
    rectPanel.style.display = isRad ? 'none' : 'flex';
    radTabBtn.style.background = isRad ? '#bbdefb' : '';
    radTabBtn.style.color = isRad ? '#111' : '';
    radTabBtn.style.fontWeight = isRad ? 'bold' : '';
    rectTabBtn.style.background = !isRad ? '#bbdefb' : '';
    rectTabBtn.style.color = !isRad ? '#111' : '';
    rectTabBtn.style.fontWeight = !isRad ? 'bold' : '';
  };

  radTabBtn.addEventListener('click', () => { setTab('rad'); onMapAction({ kind: 'switch_tab', shape: 'rad' }); });
  rectTabBtn.addEventListener('click', () => { setTab('rect'); onMapAction({ kind: 'switch_tab', shape: 'rect' }); });

  setTab('rad');
  section.appendChild(radPanel);
  section.appendChild(rectPanel);
  parent.appendChild(section);
}
