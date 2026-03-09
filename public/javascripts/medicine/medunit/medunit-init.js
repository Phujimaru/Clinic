import { getElements } from './medunit-elements.js';
import { createState } from './medunit-state.js';
import { createUI } from './medunit-ui.js';
import { bindActions } from './medunit-actions.js';

export function initUnitModal() {
  const els = getElements();
  if (!els.modal || !els.unitList) return;

  const state = createState();
  const ui = createUI(els, state);

  bindActions({ els, state, ui });
  ui.setManage(false);
}
