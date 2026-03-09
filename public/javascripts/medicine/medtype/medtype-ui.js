// typemed/ui.js
import { $, $$, show, lockBodyScroll } from '../../utils/dom.js';

export function createUI(els, state) {
  const hideAddBox = () => {
    show(els.addBox, false);
    if (els.newTypeInput) els.newTypeInput.value = '';
    if (els.newTypeColor) els.newTypeColor.value = '#8fb2f1';
  };

  const showAddBox = () => {
    show(els.addBox, true);
    els.newTypeInput?.focus();
  };

  const closeEditor = () => {
    const item = state.editingItem;
    if (!item) return;

    show($('.type-inline-editor', item), false);
    show($('.type-row', item), true);
    $('.type-inline-input', item).value = '';

    state.editingItem = null;
  };

  const openEditor = (item) => {
    if (!item || state.manageMode) return;

    if (state.editingItem && state.editingItem !== item) closeEditor();
    state.editingItem = item;

    show($('.type-row', item), false);
    show($('.type-inline-editor', item), true);

    const input = $('.type-inline-input', item);
    input.value = $('.type-name', item).textContent.trim();
    const colorInput = $('.type-inline-color', item);
    if (colorInput) colorInput.value = item.dataset.color || '#8fb2f1';
    input.focus();

    hideAddBox();
  };

  const applyManageToItem = (item) => {
    if (!item) return;

    const checkbox = $('.type-checkbox', item);
    const deleteBtn = $('.type-delete', item);
    const editBtn = $('.type-edit', item);

    if (checkbox) checkbox.style.display = state.manageMode ? 'inline-block' : 'none';
    if (deleteBtn) deleteBtn.style.display = state.manageMode ? 'inline-flex' : 'none';
    if (editBtn) editBtn.style.display = state.manageMode ? 'none' : 'inline-flex';

    if (state.manageMode) closeEditor();
  };

  const updateDeleteSelectedButton = () => {
    if (!els.deleteSelectedBtn) return;
    const selectedCount = $$('.type-checkbox:checked', els.typeList).length;
    els.deleteSelectedBtn.hidden = !state.manageMode;
    els.deleteSelectedBtn.disabled = !state.manageMode || selectedCount === 0;
  };

  const setManage = (on) => {
    state.manageMode = !!on;
    els.toggleManage?.classList.toggle('active', state.manageMode);
    $$('.type-item', els.typeList).forEach((item) => {
      const checkbox = $('.type-checkbox', item);
      if (checkbox && !state.manageMode) checkbox.checked = false;
      applyManageToItem(item);
    });
    updateDeleteSelectedButton();
  };

  const openModal = () => {
    show(els.modal, true);
    show(els.overlay, true);
    lockBodyScroll(true);
    closeEditor();
    setManage(false);
  };

  const closeModal = () => {
    show(els.modal, false);
    show(els.overlay, false);
    lockBodyScroll(false);
    closeEditor();
    hideAddBox();
    setManage(false);
  };

  return {
    openModal,
    closeModal,
    openEditor,
    closeEditor,
    showAddBox,
    hideAddBox,
    setManage,
    applyManageToItem,
    updateDeleteSelectedButton,
  };
}
