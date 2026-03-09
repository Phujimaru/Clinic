import { $ } from '../../utils/dom.js';

export function getElements() {
  return {
    openBtn: $('#openUnitModal'),
    openBtnEdit: $('#openUnitModalFromEdit'),
    modal: $('#unitModal'),
    overlay: $('#unitModalOverlay'),
    closeBtn: $('#closeUnitModal'),

    toggleAdd: $('#toggleAddUnit'),
    addBox: $('#addUnitBox'),
    newUnitInput: $('#newUnitInput'),
    addUnitBtn: $('#addUnitBtn'),

    toggleManage: $('#toggleManageUnit'),
    deleteSelectedBtn: $('#deleteSelectedUnitBtn'),
    unitSelect: $('#medicineUnit'),
    editUnitSelect: $('#editMedicineUnit'),
    unitList: $('#unitList'),
  };
}
