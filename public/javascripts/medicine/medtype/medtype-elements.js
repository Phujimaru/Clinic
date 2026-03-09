// typemed/elements.js
import { $ } from '../../utils/dom.js';

export function getElements() {
  return {
    openBtn: $('#openTypeModal'),
    openBtnEdit: $('#openTypeModalFromEdit'),
    modal: $('#typeModal'),
    overlay: $('#typeModalOverlay'),
    closeBtn: $('#closeTypeModal'),

    toggleAdd: $('#toggleAddType'),
    addBox: $('#addTypeBox'),
    newTypeInput: $('#newTypeInput'),
    newTypeColor: $('#newTypeColor'),
    addTypeBtn: $('#addTypeBtn'),

    toggleManage: $('#toggleManage'),
    deleteSelectedBtn: $('#deleteSelectedTypeBtn'),
    typeSelect: $('#medicineType'),
    editTypeSelect: $('#editMedicineType'),
    typeList: $('#typeList'),
  };
}
