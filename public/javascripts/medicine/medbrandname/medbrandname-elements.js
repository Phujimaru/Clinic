import { $ } from '../../utils/dom.js';

export function getElements() {
  return {
    openBtn: $('#openBrandnameModal'),
    openBtnEdit: $('#openBrandnameModalFromEdit'),
    modal: $('#brandnameModal'),
    overlay: $('#brandnameModalOverlay'),
    closeBtn: $('#closeBrandnameModal'),

    toggleAdd: $('#toggleAddBrandname'),
    addBox: $('#addBrandnameBox'),
    newBrandnameInput: $('#newBrandnameInput'),
    addBrandnameBtn: $('#addBrandnameBtn'),

    toggleManage: $('#toggleManageBrandname'),
    deleteSelectedBtn: $('#deleteSelectedBrandnameBtn'),
    brandSelect: $('#medicineBrandName'),
    editBrandSelect: $('#editBrandName'),
    brandnameList: $('#brandnameList'),
  };
}
