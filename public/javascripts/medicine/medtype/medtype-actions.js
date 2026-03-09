// typemed/actions.js
import { $, delegate } from '../../utils/dom.js';
import { api } from '../../utils/api.js';

const DEFAULT_TYPE_COLOR = '#8FB2F1';
const HEX_COLOR_RE = /^#([0-9A-F]{6})$/i;

const normalizeColor = (raw) => {
  const color = String(raw || '').trim().toUpperCase();
  if (!HEX_COLOR_RE.test(color)) return DEFAULT_TYPE_COLOR;
  return color;
};

const escapeHtml = (value) =>
  String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const removeEmptyState = (els) => {
  const empty = els.typeList?.querySelector('.type-item.empty[data-empty="true"]');
  if (empty) empty.remove();
};

const ensureEmptyState = (els) => {
  if (!els.typeList) return;
  const hasItems = Array.from(els.typeList.querySelectorAll('.type-item')).some(
    (item) => !item.classList.contains('empty')
  );
  if (hasItems || els.typeList.querySelector('.type-item.empty[data-empty="true"]')) return;

  const empty = document.createElement('div');
  empty.className = 'type-item empty';
  empty.dataset.empty = 'true';
  empty.innerHTML = '<span>ยังไม่มีประเภทยา</span>';
  els.typeList.appendChild(empty);
};

const getTypeSelects = (els) => [els.typeSelect, els.editTypeSelect].filter(Boolean);

const addTypeOption = (els, medtype, color) => {
  if (!medtype) return;
  getTypeSelects(els).forEach((selectEl) => {
    const existing = Array.from(selectEl.options).find((option) => option.value === medtype);
    if (existing) {
      existing.dataset.color = color;
      return;
    }

    const option = document.createElement('option');
    option.value = medtype;
    option.textContent = medtype;
    option.dataset.color = color;
    selectEl.appendChild(option);
  });
};

const updateTypeOption = (els, oldMedtype, newMedtype, color) => {
  if (!newMedtype) return;
  getTypeSelects(els).forEach((selectEl) => {
    const option = Array.from(selectEl.options).find((item) => item.value === oldMedtype);
    if (!option) {
      addTypeOption(els, newMedtype, color);
      return;
    }

    option.value = newMedtype;
    option.textContent = newMedtype;
    option.dataset.color = color;
  });
};

const removeTypeOption = (els, medtype) => {
  if (!medtype) return;
  getTypeSelects(els).forEach((selectEl) => {
    const option = Array.from(selectEl.options).find((item) => item.value === medtype);
    if (option) option.remove();
  });
};

const emitTypeChanged = (detail) => {
  document.dispatchEvent(
    new CustomEvent('medicine:type-changed', {
      detail: detail || {}
    })
  );
};

const syncMedicineCards = ({ oldMedtype, newMedtype, color }) => {
  const cards = Array.from(document.querySelectorAll('.medicine-card'));
  cards.forEach((card) => {
    if (String(card.dataset.typeName || '').trim() !== oldMedtype) return;
    card.dataset.typeName = newMedtype;
    card.dataset.typeColor = color;
    card.style.setProperty('--type-color', color);
    const tag = card.querySelector('.card-tag');
    if (tag) tag.textContent = newMedtype;
  });
};

const createTypeItemHtml = ({ medtype, color }) => `
  <div class="type-row">
    <div class="type-left">
      <label class="type-info">
        <input type="checkbox" class="type-checkbox" aria-label="เลือกประเภท">
        <span class="type-swatch" aria-hidden="true"></span>
        <span class="type-name">${escapeHtml(medtype)}</span>
      </label>
      <button class="type-edit" type="button" aria-label="แก้ไขประเภท">
        <i class="fa-solid fa-pen" aria-hidden="true"></i>
      </button>
    </div>
    <div class="type-actions">
      <button class="type-delete" type="button" aria-label="ลบประเภท">
        <i class="fa-solid fa-trash" aria-hidden="true"></i>
      </button>
    </div>
  </div>
  <div class="type-inline-editor" hidden>
    <input type="text" class="type-inline-input" placeholder="แก้ไขชื่อประเภทยา">
    <input type="color" class="type-inline-color" value="${color}" aria-label="เลือกสีประเภท">
    <button type="button" class="type-inline-save">บันทึก</button>
  </div>
`;

const applyTypeColor = (item, color) => {
  if (!item) return;
  const normalized = normalizeColor(color);
  item.dataset.color = normalized;
  item.style.setProperty('--type-color', normalized);
  const editorColor = $('.type-inline-color', item);
  if (editorColor && editorColor.value !== normalized.toLowerCase()) {
    editorColor.value = normalized.toLowerCase();
  }
};

export function bindActions({ els, state, ui }) {
  const getSelectedItems = () =>
    Array.from(els.typeList?.querySelectorAll('.type-item') || []).filter((item) => {
      if (item.classList.contains('empty')) return false;
      return $('.type-checkbox', item)?.checked;
    });

  els.openBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    ui.openModal();
  });
  els.openBtnEdit?.addEventListener('click', (e) => {
    e.preventDefault();
    ui.openModal();
  });
  els.closeBtn?.addEventListener('click', ui.closeModal);
  els.overlay?.addEventListener('click', ui.closeModal);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !els.modal.hidden) ui.closeModal();
  });

  els.toggleManage?.addEventListener('click', () => {
    ui.setManage(!state.manageMode);
    if (state.manageMode) ui.hideAddBox();
  });

  els.toggleAdd?.addEventListener('click', (e) => {
    e.preventDefault();
    if (state.manageMode) ui.setManage(false);
    ui.closeEditor();
    if (els.addBox.hidden) {
      if (els.newTypeColor) els.newTypeColor.value = DEFAULT_TYPE_COLOR.toLowerCase();
      ui.showAddBox();
      return;
    }
    ui.hideAddBox();
  });

  els.addTypeBtn?.addEventListener('click', async () => {
    const medtype = els.newTypeInput.value.trim();
    const color = normalizeColor(els.newTypeColor?.value);
    if (!medtype) return;

    try {
      const { type } = await api('/medicines/types', {
        method: 'POST',
        body: { medtype, color },
      });

      removeEmptyState(els);

      const item = document.createElement('div');
      item.className = 'type-item';
      item.dataset.id = type._id;
      item.innerHTML = createTypeItemHtml({
        medtype: type.medtype,
        color: normalizeColor(type.color),
      });

      applyTypeColor(item, type.color);
      els.typeList.appendChild(item);
      addTypeOption(els, type.medtype, normalizeColor(type.color));
      ui.applyManageToItem(item);
      ui.hideAddBox();
      ui.updateDeleteSelectedButton();
      emitTypeChanged({
        action: 'add',
        medtype: type.medtype,
        color: normalizeColor(type.color)
      });
    } catch (err) {
      window.alert(err.message || 'เพิ่มประเภทยาไม่สำเร็จ');
    }
  });

  delegate(els.typeList, 'click', '.type-edit', (_, btn) => {
    ui.openEditor(btn.closest('.type-item'));
  });

  delegate(els.typeList, 'click', '.type-inline-save', async (_, btn) => {
    const item = btn.closest('.type-item');
    const input = $('.type-inline-input', item);
    const colorInput = $('.type-inline-color', item);

    const newName = input.value.trim();
    const newColor = normalizeColor(colorInput?.value);
    if (!newName) return;

    const id = item.dataset.id;
    const previousName = $('.type-name', item).textContent.trim();
    const { type } = await api(`/medicines/types/${id}`, {
      method: 'PUT',
      body: { medtype: newName, color: newColor },
    });

    $('.type-name', item).textContent = type.medtype;
    applyTypeColor(item, type.color);
    updateTypeOption(els, previousName, type.medtype, normalizeColor(type.color));
    syncMedicineCards({
      oldMedtype: previousName,
      newMedtype: type.medtype,
      color: normalizeColor(type.color),
    });
    emitTypeChanged({
      action: 'update',
      oldMedtype: previousName,
      medtype: type.medtype,
      color: normalizeColor(type.color)
    });
    ui.closeEditor();
  });

  delegate(els.typeList, 'click', '.type-delete', async (_, btn) => {
    const item = btn.closest('.type-item');
    const medtypeName = $('.type-name', item)?.textContent.trim();
    await api(`/medicines/types/${item.dataset.id}`, { method: 'DELETE' });

    item.remove();
    removeTypeOption(els, medtypeName);
    ensureEmptyState(els);
    ui.updateDeleteSelectedButton();
    emitTypeChanged({
      action: 'delete',
      medtype: medtypeName
    });
  });

  delegate(els.typeList, 'change', '.type-checkbox', () => {
    ui.updateDeleteSelectedButton();
  });

  els.deleteSelectedBtn?.addEventListener('click', async () => {
    try {
      const selectedItems = getSelectedItems();
      if (!selectedItems.length) {
        ui.updateDeleteSelectedButton();
        return;
      }

      await Promise.all(
        selectedItems.map(async (item) => {
          const medtypeName = $('.type-name', item)?.textContent.trim();
          await api(`/medicines/types/${item.dataset.id}`, { method: 'DELETE' });
          item.remove();
          removeTypeOption(els, medtypeName);
          emitTypeChanged({
            action: 'delete',
            medtype: medtypeName
          });
        })
      );

      ensureEmptyState(els);
      ui.updateDeleteSelectedButton();
    } catch (err) {
      window.alert(err.message || 'ลบประเภทยาที่เลือกไม่สำเร็จ');
    }
  });
}
