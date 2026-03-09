import { $, delegate } from '../../utils/dom.js';
import { api } from '../../utils/api.js';

const escapeHtml = (value) =>
  String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const removeEmptyState = (els) => {
  const empty = els.unitList?.querySelector('.type-item.empty[data-empty="true"]');
  if (empty) empty.remove();
};

const ensureEmptyState = (els) => {
  if (!els.unitList) return;
  const hasItems = Array.from(els.unitList.querySelectorAll('.type-item')).some(
    (item) => !item.classList.contains('empty')
  );
  if (hasItems || els.unitList.querySelector('.type-item.empty[data-empty="true"]')) return;

  const empty = document.createElement('div');
  empty.className = 'type-item empty';
  empty.dataset.empty = 'true';
  empty.innerHTML = '<span>ยังไม่มีหน่วยยา</span>';
  els.unitList.appendChild(empty);
};

const getUnitSelects = (els) => [els.unitSelect, els.editUnitSelect].filter(Boolean);

const addUnitOption = (els, name) => {
  if (!name) return;
  getUnitSelects(els).forEach((selectEl) => {
    const existing = Array.from(selectEl.options).find((option) => option.value === name);
    if (existing) return;

    const option = document.createElement('option');
    option.value = name;
    option.textContent = name;
    selectEl.appendChild(option);
  });
};

const updateUnitOption = (els, oldName, newName) => {
  if (!newName) return;
  getUnitSelects(els).forEach((selectEl) => {
    const option = Array.from(selectEl.options).find((item) => item.value === oldName);
    if (!option) {
      addUnitOption(els, newName);
      return;
    }

    option.value = newName;
    option.textContent = newName;
  });
};

const removeUnitOption = (els, name) => {
  if (!name) return;
  getUnitSelects(els).forEach((selectEl) => {
    const option = Array.from(selectEl.options).find((item) => item.value === name);
    if (option) option.remove();
  });
};

const createUnitItemHtml = ({ name }) => `
  <div class="type-row">
    <div class="type-left">
      <label class="type-info">
        <input type="checkbox" class="type-checkbox" aria-label="เลือกหน่วยยา">
        <span class="type-name">${escapeHtml(name)}</span>
      </label>
      <button class="type-edit" type="button" aria-label="แก้ไขหน่วยยา">
        <i class="fa-solid fa-pen" aria-hidden="true"></i>
      </button>
    </div>
    <div class="type-actions">
      <button class="type-delete" type="button" aria-label="ลบหน่วยยา">
        <i class="fa-solid fa-trash" aria-hidden="true"></i>
      </button>
    </div>
  </div>
  <div class="type-inline-editor" hidden>
    <input type="text" class="type-inline-input" placeholder="แก้ไขชื่อหน่วยยา">
    <button type="button" class="type-inline-save">บันทึก</button>
  </div>
`;

export function bindActions({ els, state, ui }) {
  const getSelectedItems = () =>
    Array.from(els.unitList?.querySelectorAll('.type-item') || []).filter((item) => {
      if (item.classList.contains('empty')) return false;
      return $('.type-checkbox', item)?.checked;
    });

  const buildUnitSelect = (units = []) => {
    const optionsHtml = units
      .map((unit) => {
        const name = String(unit?.name || '').trim();
        if (!name) return '';
        return `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`;
      })
      .join('');

    getUnitSelects(els).forEach((selectEl) => {
      const currentValue = selectEl.value;
      selectEl.innerHTML = `
        <option value="" disabled>เลือกหน่วย/ปริมาตร</option>
        ${optionsHtml}
      `;

      const hasCurrent = units.some((unit) => String(unit?.name || '').trim() === currentValue);
      if (hasCurrent) {
        selectEl.value = currentValue;
      } else {
        selectEl.selectedIndex = 0;
      }
    });
  };

  const buildUnitList = (units = []) => {
    if (!els.unitList) return;
    if (!units.length) {
      els.unitList.innerHTML = `
        <div class="type-item empty" data-empty="true">
          <span>ยังไม่มีหน่วยยา</span>
        </div>
      `;
      return;
    }

    els.unitList.innerHTML = units
      .map((unit) => {
        const name = String(unit?.name || '').trim();
        if (!name) return '';
        return `
          <div class="type-item" data-id="${escapeHtml(unit._id)}" style="--type-color: #d7dbe5;">
            ${createUnitItemHtml({ name })}
          </div>
        `;
      })
      .join('');

    ui.setManage(state.manageMode);
  };

  const reloadUnitsFromServer = async () => {
    const { units } = await api('/medicines/units');
    const normalizedUnits = Array.isArray(units)
      ? units.filter((unit) => String(unit?.name || '').trim())
      : [];
    buildUnitSelect(normalizedUnits);
    buildUnitList(normalizedUnits);
  };

  const openAndReload = () => {
    ui.openModal();
    reloadUnitsFromServer().catch((err) => {
      console.error('LOAD UNIT ERROR:', err);
      window.alert(err.message || 'โหลดหน่วยยาไม่สำเร็จ');
    });
  };

  els.openBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    openAndReload();
  });
  els.openBtnEdit?.addEventListener('click', (e) => {
    e.preventDefault();
    openAndReload();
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
      ui.showAddBox();
      return;
    }
    ui.hideAddBox();
  });

  els.addUnitBtn?.addEventListener('click', async () => {
    try {
      const name = els.newUnitInput.value.trim();
      if (!name) return;

      const { unit } = await api('/medicines/units', {
        method: 'POST',
        body: { name },
      });

      removeEmptyState(els);

      const item = document.createElement('div');
      item.className = 'type-item';
      item.dataset.id = unit._id;
      item.style.setProperty('--type-color', '#d7dbe5');
      item.innerHTML = createUnitItemHtml({ name: unit.name });

      els.unitList.appendChild(item);
      addUnitOption(els, unit.name);
      ui.applyManageToItem(item);
      ui.hideAddBox();
      ui.updateDeleteSelectedButton();
    } catch (err) {
      console.error('CREATE UNIT ERROR:', err);
      window.alert(err.message || 'เพิ่มหน่วยยาไม่สำเร็จ');
    }
  });

  delegate(els.unitList, 'click', '.type-edit', (_, btn) => {
    ui.openEditor(btn.closest('.type-item'));
  });

  delegate(els.unitList, 'click', '.type-inline-save', async (_, btn) => {
    try {
      const item = btn.closest('.type-item');
      const input = $('.type-inline-input', item);
      const newName = input.value.trim();
      if (!newName) return;

      const id = item.dataset.id;
      const previousName = $('.type-name', item).textContent.trim();
      const { unit } = await api(`/medicines/units/${id}`, {
        method: 'PUT',
        body: { name: newName },
      });

      $('.type-name', item).textContent = unit.name;
      updateUnitOption(els, previousName, unit.name);
      ui.closeEditor();
    } catch (err) {
      console.error('UPDATE UNIT ERROR:', err);
      window.alert(err.message || 'แก้ไขหน่วยยาไม่สำเร็จ');
    }
  });

  delegate(els.unitList, 'click', '.type-delete', async (_, btn) => {
    try {
      const item = btn.closest('.type-item');
      const unitName = $('.type-name', item)?.textContent.trim();
      await api(`/medicines/units/${item.dataset.id}`, { method: 'DELETE' });

      item.remove();
      removeUnitOption(els, unitName);
      ensureEmptyState(els);
      ui.updateDeleteSelectedButton();
    } catch (err) {
      console.error('DELETE UNIT ERROR:', err);
      window.alert(err.message || 'ลบหน่วยยาไม่สำเร็จ');
    }
  });

  delegate(els.unitList, 'change', '.type-checkbox', () => {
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
          const unitName = $('.type-name', item)?.textContent.trim();
          await api(`/medicines/units/${item.dataset.id}`, { method: 'DELETE' });
          item.remove();
          removeUnitOption(els, unitName);
        })
      );

      ensureEmptyState(els);
      ui.updateDeleteSelectedButton();
    } catch (err) {
      console.error('DELETE BULK UNIT ERROR:', err);
      window.alert(err.message || 'ลบหน่วยยาที่เลือกไม่สำเร็จ');
    }
  });

  reloadUnitsFromServer().catch((err) => {
    console.error('LOAD UNIT ERROR:', err);
  });
}
