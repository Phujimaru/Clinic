// medtype/medtype-init.js
import { getElements } from './medtype-elements.js';
import { createState } from './medtype-state.js';
import { createUI } from './medtype-ui.js';
import { bindActions } from './medtype-actions.js';

export function initTypeModal() {
  const els = getElements();
  if (!els.modal || !els.typeList) return;

  const state = createState();
  const ui = createUI(els, state);

  bindActions({ els, state, ui });

  ui.setManage(false);
}
