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
  const empty = els.brandnameList?.querySelector('.type-item.empty[data-empty="true"]');
  if (empty) empty.remove();
};

const ensureEmptyState = (els) => {
  if (!els.brandnameList) return;
  const hasItems = Array.from(els.brandnameList.querySelectorAll('.type-item')).some(
    (item) => !item.classList.contains('empty')
  );
  if (hasItems || els.brandnameList.querySelector('.type-item.empty[data-empty="true"]')) return;

  const empty = document.createElement('div');
  empty.className = 'type-item empty';
  empty.dataset.empty = 'true';
  empty.innerHTML = '<span>ยังไม่มียี่ห้อยา</span>';
  els.brandnameList.appendChild(empty);
};

const getBrandSelects = (els) => [els.brandSelect, els.editBrandSelect].filter(Boolean);

const addBrandOption = (els, name) => {
  if (!name) return;
  getBrandSelects(els).forEach((selectEl) => {
    const existing = Array.from(selectEl.options).find((option) => option.value === name);
    if (existing) return;

    const option = document.createElement('option');
    option.value = name;
    option.textContent = name;
    selectEl.appendChild(option);
  });
};

const updateBrandOption = (els, oldName, newName) => {
  if (!newName) return;
  getBrandSelects(els).forEach((selectEl) => {
    const option = Array.from(selectEl.options).find((item) => item.value === oldName);
    if (!option) {
      addBrandOption(els, newName);
      return;
    }

    option.value = newName;
    option.textContent = newName;
  });
};

const removeBrandOption = (els, name) => {
  if (!name) return;
  getBrandSelects(els).forEach((selectEl) => {
    const option = Array.from(selectEl.options).find((item) => item.value === name);
    if (option) option.remove();
  });
};

const createBrandnameItemHtml = ({ name }) => `
  <div class="type-row">
    <div class="type-left">
      <label class="type-info">
        <input type="checkbox" class="type-checkbox" aria-label="เลือกยี่ห้อยา">
        <span class="type-name">${escapeHtml(name)}</span>
      </label>
      <button class="type-edit" type="button" aria-label="แก้ไขยี่ห้อยา">
        <i class="fa-solid fa-pen" aria-hidden="true"></i>
      </button>
    </div>
    <div class="type-actions">
      <button class="type-delete" type="button" aria-label="ลบยี่ห้อยา">
        <i class="fa-solid fa-trash" aria-hidden="true"></i>
      </button>
    </div>
  </div>
  <div class="type-inline-editor" hidden>
    <input type="text" class="type-inline-input" placeholder="แก้ไขชื่อยี่ห้อยา">
    <button type="button" class="type-inline-save">บันทึก</button>
  </div>
`;

export function bindActions({ els, state, ui }) {
  const getSelectedItems = () =>
    Array.from(els.brandnameList?.querySelectorAll('.type-item') || []).filter((item) => {
      if (item.classList.contains('empty')) return false;
      return $('.type-checkbox', item)?.checked;
    });

  const buildBrandSelect = (brandnames = []) => {
    getBrandSelects(els).forEach((selectEl) => {
      const currentValue = selectEl.value;
      const optionsHtml = brandnames
        .map((brandname) => {
          const name = String(brandname?.name || '').trim();
          if (!name) return '';
          return `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`;
        })
        .join('');

      selectEl.innerHTML = `
        <option value="">ไม่ระบุยี่ห้อ</option>
        ${optionsHtml}
      `;

      const hasCurrent = brandnames.some(
        (brandname) => String(brandname?.name || '').trim() === currentValue
      );
      selectEl.value = hasCurrent ? currentValue : '';
    });
  };

  const buildBrandnameList = (brandnames = []) => {
    if (!els.brandnameList) return;
    if (!brandnames.length) {
      els.brandnameList.innerHTML = `
        <div class="type-item empty" data-empty="true">
          <span>ยังไม่มียี่ห้อยา</span>
        </div>
      `;
      return;
    }

    els.brandnameList.innerHTML = brandnames
      .map((brandname) => {
        const name = String(brandname?.name || '').trim();
        if (!name) return '';
        return `
          <div class="type-item" data-id="${escapeHtml(brandname._id)}" style="--type-color: #d7dbe5;">
            ${createBrandnameItemHtml({ name })}
          </div>
        `;
      })
      .join('');

    ui.setManage(state.manageMode);
  };

  const reloadBrandnamesFromServer = async () => {
    const { brandnames } = await api('/medicines/brandnames');
    const normalizedBrandnames = Array.isArray(brandnames)
      ? brandnames.filter((brandname) => String(brandname?.name || '').trim())
      : [];
    buildBrandSelect(normalizedBrandnames);
    buildBrandnameList(normalizedBrandnames);
  };

  const openAndReload = () => {
    ui.openModal();
    reloadBrandnamesFromServer().catch((err) => {
      console.error('LOAD BRANNAME MEDICINE ERROR:', err);
      window.alert(err.message || 'โหลดยี่ห้อยาไม่สำเร็จ');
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

  els.addBrandnameBtn?.addEventListener('click', async () => {
    try {
      const name = els.newBrandnameInput.value.trim();
      if (!name) return;

      const { brandname } = await api('/medicines/brandnames', {
        method: 'POST',
        body: { name },
      });

      removeEmptyState(els);

      const item = document.createElement('div');
      item.className = 'type-item';
      item.dataset.id = brandname._id;
      item.style.setProperty('--type-color', '#d7dbe5');
      item.innerHTML = createBrandnameItemHtml({ name: brandname.name });

      els.brandnameList.appendChild(item);
      addBrandOption(els, brandname.name);
      ui.applyManageToItem(item);
      ui.hideAddBox();
      ui.updateDeleteSelectedButton();
    } catch (err) {
      console.error('CREATE BRANNAME MEDICINE ERROR:', err);
      window.alert(err.message || 'เพิ่มยี่ห้อยาไม่สำเร็จ');
    }
  });

  delegate(els.brandnameList, 'click', '.type-edit', (_, btn) => {
    ui.openEditor(btn.closest('.type-item'));
  });

  delegate(els.brandnameList, 'click', '.type-inline-save', async (_, btn) => {
    try {
      const item = btn.closest('.type-item');
      const input = $('.type-inline-input', item);
      const newName = input.value.trim();
      if (!newName) return;

      const id = item.dataset.id;
      const previousName = $('.type-name', item).textContent.trim();
      const { brandname } = await api(`/medicines/brandnames/${id}`, {
        method: 'PUT',
        body: { name: newName },
      });

      $('.type-name', item).textContent = brandname.name;
      updateBrandOption(els, previousName, brandname.name);
      ui.closeEditor();
    } catch (err) {
      console.error('UPDATE BRANNAME MEDICINE ERROR:', err);
      window.alert(err.message || 'แก้ไขยี่ห้อยาไม่สำเร็จ');
    }
  });

  delegate(els.brandnameList, 'click', '.type-delete', async (_, btn) => {
    try {
      const item = btn.closest('.type-item');
      const brandName = $('.type-name', item)?.textContent.trim();
      await api(`/medicines/brandnames/${item.dataset.id}`, { method: 'DELETE' });

      item.remove();
      removeBrandOption(els, brandName);
      ensureEmptyState(els);
      ui.updateDeleteSelectedButton();
    } catch (err) {
      console.error('DELETE BRANNAME MEDICINE ERROR:', err);
      window.alert(err.message || 'ลบยี่ห้อยาไม่สำเร็จ');
    }
  });

  delegate(els.brandnameList, 'change', '.type-checkbox', () => {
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
          const brandName = $('.type-name', item)?.textContent.trim();
          await api(`/medicines/brandnames/${item.dataset.id}`, { method: 'DELETE' });
          item.remove();
          removeBrandOption(els, brandName);
        })
      );

      ensureEmptyState(els);
      ui.updateDeleteSelectedButton();
    } catch (err) {
      console.error('DELETE BULK BRANNAME MEDICINE ERROR:', err);
      window.alert(err.message || 'ลบยี่ห้อยาที่เลือกไม่สำเร็จ');
    }
  });

  reloadBrandnamesFromServer().catch((err) => {
    console.error('LOAD BRANNAME MEDICINE ERROR:', err);
  });
}

