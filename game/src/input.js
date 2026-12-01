// Input for Verdant Hollow: mouse clicks on beds, tool and seed shortcuts.
// The canvas is 760x560 logical pixels; CSS scales it 1:1, so offsets map directly.
import { CROP_IDS } from './crops.js';
import { plotAt } from './render.js';

const TOOL_KEYS = { q: 'trowel', w: 'can', e: 'basket' };

/**
 * Wire up the canvas and keyboard. `actions` is the set of game actions the
 * main module provides (applyTool, selectTool, selectSeed, endDay, uproot).
 * Returns the live UI state the renderer reads (hovered plot, mouse position).
 */
export function bindInput(canvas, actions) {
  const ui = { hoverPlot: -1, mouseX: 0, mouseY: 0, mouseInside: false, time: 0 };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event);
    ui.mouseX = p.x; ui.mouseY = p.y; ui.mouseInside = true;
    ui.hoverPlot = plotAt(p.x, p.y);
  });
  canvas.addEventListener('mouseleave', () => {
    ui.mouseInside = false;
    ui.hoverPlot = -1;
  });
  canvas.addEventListener('click', (event) => {
    const p = canvasPoint(event);
    const index = plotAt(p.x, p.y);
    if (index >= 0) actions.applyTool(index, p);
  });
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    const p = canvasPoint(event);
    const index = plotAt(p.x, p.y);
    if (index >= 0) actions.uproot(index);
  });

  window.addEventListener('keydown', (event) => {
    if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA')) return;
    const key = event.key.toLowerCase();
    if (TOOL_KEYS[key]) {
      actions.selectTool(TOOL_KEYS[key]);
      event.preventDefault();
    } else if (key >= '1' && key <= String(CROP_IDS.length)) {
      actions.selectSeed(CROP_IDS[Number(key) - 1]);
      event.preventDefault();
    } else if (key === ' ') {
      actions.endDay();
      event.preventDefault();
    } else if (key === 'h') {
      actions.harvestAll();
      event.preventDefault();
    }
  });

  return ui;
}
