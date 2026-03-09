import { getElements } from './medbrandname-elements.js';
import { createState } from './medbrandname-state.js';
import { createUI } from './medbrandname-ui.js';
import { bindActions } from './medbrandname-actions.js';

export function initBrandnameModal() {
  const els = getElements();
  if (!els.modal || !els.brandnameList) return;

  const state = createState();
  const ui = createUI(els, state);

  bindActions({ els, state, ui });
  ui.setManage(false);
}
