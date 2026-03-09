import { initCharCounters } from '../utils/charcouter.js';
import { initImagePreview } from './addmedicine/imagepreview.js';
import { initTypeModal } from './medtype/medtype-init.js';
import { initUnitModal } from './medunit/medunit-init.js';
import { initBrandnameModal } from './medbrandname/medbrandname-init.js';

document.addEventListener('DOMContentLoaded', () => {
  const page = document.querySelector('.medicines-page');
  if (!page) return;

  const editBtn = page.querySelector('.manage-btn');
  const deleteSelectedBtn = page.querySelector('.delete-selected-btn');
  const deleteAllBtn = page.querySelector('.delete-all-btn');
  const cancelEditBtn = page.querySelector('.cancel-edit-btn');
  const selectedCountEl = page.querySelector('.selected-count');
  const openAddMedicineBtn = page.querySelector('#openAddMedicineModal');
  const medicineSettingsDropdown = page.querySelector('.settings-dropdown');
  const medicineSettingsToggle = page.querySelector('#medicineSettingsToggle');
  const medicineSettingsMenu = page.querySelector('#medicineSettingsMenu');
  const quickOpenTypeBtn = page.querySelector('#quickOpenTypeModal');
  const quickOpenUnitBtn = page.querySelector('#quickOpenUnitModal');
  const quickOpenBrandnameBtn = page.querySelector('#quickOpenBrandnameModal');
  const categoryTabsContainer = page.querySelector('.category-tabs');
  const emptyNoMedicineBase = page.querySelector('#emptyNoMedicineBase');
  const emptyNoMedicineInType = page.querySelector('#emptyNoMedicineInType');

  const toggleFilterBtn = page.querySelector('#toggleFilterBtn');
  const filterPanel = page.querySelector('#filterPanel');
  const searchInput = page.querySelector('#medicineSearchInput');
  const typeFilterSelect = page.querySelector('#typeFilterSelect');
  const brandFilterSelect = page.querySelector('#brandFilterSelect');
  const statusFilterSelect = page.querySelector('#statusFilterSelect');
  const resetFilterBtn = page.querySelector('#resetFilterBtn');

  const deleteModal = page.querySelector('#deleteModal');
  const confirmDeleteBtn = page.querySelector('#confirmDelete');
  const deleteModalCloseTriggers = deleteModal?.querySelectorAll('[data-modal-close]') || [];

  const infoModal = page.querySelector('#medicineInfoModal');
  const infoPanel = page.querySelector('.medicine-popup__panel--info');
  const infoModalCloseTriggers = infoModal?.querySelectorAll('[data-info-modal-close]') || [];
  const infoDeleteBtn = infoModal?.querySelector('[data-info-delete]') || null;
  const infoEditBtn = infoModal?.querySelector('[data-info-edit]') || null;
  const infoActiveSwitch = infoModal?.querySelector('[data-info-active-switch]') || null;
  const infoImage = page.querySelector('#medicineInfoImage');
  const infoType = page.querySelector('#medicineInfoType');
  const infoTitle = page.querySelector('#medicineInfoTitle');
  const infoGenericEn = page.querySelector('#medicineInfoGenericEn');
  const infoBrand = page.querySelector('#medicineInfoBrand');
  const infoUnit = page.querySelector('#medicineInfoUnit');
  const infoUpdatedAt = page.querySelector('#medicineInfoUpdatedAt');
  const infoDescription = page.querySelector('#medicineInfoDescription');

  const addModal = page.querySelector('#addMedicineModal');
  const addModalCloseTriggers = addModal?.querySelectorAll('[data-add-modal-close]') || [];
  const editModal = page.querySelector('#editMedicineModal');
  const editModalCloseTriggers = editModal?.querySelectorAll('[data-edit-modal-close]') || [];
  const editDeleteBtn = page.querySelector('#editDeleteMedicineBtn');
  const editForm = page.querySelector('#editMedicineForm');
  const editImageInput = page.querySelector('#editMedicineImage');
  const editPreviewImage = page.querySelector('#editMedicinePreview');
  const editMedicineType = page.querySelector('#editMedicineType');
  const editMedicineUnit = page.querySelector('#editMedicineUnit');
  const editGenericNameTh = page.querySelector('#editGenericNameTh');
  const editGenericNameEn = page.querySelector('#editGenericNameEn');
  const editBrandName = page.querySelector('#editBrandName');
  const editDescription = page.querySelector('#editDescription');

  const medicines = Array.isArray(window.__medicines) ? window.__medicines : [];
  const medicineTypes = Array.isArray(window.__medicinetypes) ? window.__medicinetypes : [];
  const typeColorMap = new Map(
    medicineTypes.map((type) => [String(type?.medtype || '').trim(), String(type?.color || '#8FB2F1')])
  );

  let pendingDeleteMode = null; // 'selected' | 'all'
  let pendingDeleteIds = [];
  let activeInfoMedicineId = '';
  let activeEditMedicineId = '';
  let activeTypeFilter = 'all';
  let isUpdatingInfoActive = false;

  const getCards = () => Array.from(page.querySelectorAll('.medicine-card'));
  const getCheckboxes = () => Array.from(page.querySelectorAll('.card-checkbox'));
  const getCategoryTabs = () => Array.from(page.querySelectorAll('.category-tabs .category'));
  const getCategoryTabByFilter = (value) =>
    getCategoryTabs().find((tab) => String(tab.dataset.typeFilter || '').trim() === String(value || '').trim());
  const normalizeText = (value) => String(value || '').trim().toLocaleLowerCase('th-TH');
  const matchesTypeFilter = (card, selectedType) => {
    if (selectedType === 'all') return true;
    const cardType = String(card?.dataset.typeName || '').trim();
    return cardType === selectedType;
  };
  const matchesSearchFilter = (card, searchTerm) => {
    if (!searchTerm) return true;
    const nameTh = normalizeText(card?.dataset.nameTh);
    const nameEn = normalizeText(card?.dataset.nameEn);
    const brandName = normalizeText(card?.dataset.brandName);
    return nameTh.includes(searchTerm) || nameEn.includes(searchTerm) || brandName.includes(searchTerm);
  };
  const matchesDropdownTypeFilter = (card, selectedType) => {
    if (!selectedType || selectedType === 'all') return true;
    const cardType = String(card?.dataset.typeName || '').trim();
    return cardType === selectedType;
  };
  const matchesBrandFilter = (card, selectedBrand) => {
    if (!selectedBrand || selectedBrand === 'all') return true;
    const cardBrand = String(card?.dataset.brandName || '').trim();
    return cardBrand === selectedBrand;
  };
  const matchesStatusFilter = (card, selectedStatus) => {
    if (!selectedStatus || selectedStatus === 'all') return true;
    const isActive = String(card?.dataset.isActive || '').trim() === 'true';
    if (selectedStatus === 'active') return isActive;
    if (selectedStatus === 'inactive') return !isActive;
    return true;
  };

  const createTypeTabElement = (typeName) => {
    const btn = document.createElement('button');
    btn.className = 'category';
    btn.type = 'button';
    btn.dataset.typeFilter = typeName;
    btn.textContent = typeName;
    return btn;
  };

  const syncActiveTabUi = () => {
    getCategoryTabs().forEach((tab) => {
      const tabFilter = String(tab.dataset.typeFilter || 'all').trim() || 'all';
      tab.classList.toggle('active', tabFilter === activeTypeFilter);
    });
  };

  const ensureActiveTypeFilterValid = () => {
    if (activeTypeFilter === 'all') return;
    const exists = Boolean(getCategoryTabByFilter(activeTypeFilter));
    if (!exists) activeTypeFilter = 'all';
  };

  const applyFilters = () => {
    ensureActiveTypeFilterValid();
    syncActiveTabUi();

    const cards = getCards();
    let visibleCount = 0;
    const searchTerm = normalizeText(searchInput?.value || '');
    const selectedType = String(typeFilterSelect?.value || 'all').trim();
    const selectedBrand = String(brandFilterSelect?.value || 'all').trim();
    const selectedStatus = String(statusFilterSelect?.value || 'all').trim();
    const hasAnyFilter =
      activeTypeFilter !== 'all' ||
      Boolean(searchTerm) ||
      selectedType !== 'all' ||
      selectedBrand !== 'all' ||
      selectedStatus !== 'all';

    cards.forEach((card) => {
      const shouldShow =
        matchesTypeFilter(card, activeTypeFilter) &&
        matchesSearchFilter(card, searchTerm) &&
        matchesDropdownTypeFilter(card, selectedType) &&
        matchesBrandFilter(card, selectedBrand) &&
        matchesStatusFilter(card, selectedStatus);
      card.style.display = shouldShow ? '' : 'none';
      if (shouldShow) visibleCount += 1;
    });

    if (emptyNoMedicineBase) {
      emptyNoMedicineBase.hidden = cards.length > 0;
    }

    if (emptyNoMedicineInType) {
      emptyNoMedicineInType.hidden = !(
        cards.length > 0 &&
        hasAnyFilter &&
        visibleCount === 0
      );
    }
  };

  const formatDateTime = (value) => {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('th-TH', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const findMedicineById = (medicineId) => medicines.find((med) => String(med._id) === String(medicineId));
  const findCardByMedicineId = (medicineId) =>
    getCards().find((card) => String(card?.dataset.medicineId || '') === String(medicineId));
  const isMedicineActive = (medicine) => medicine?.isActive !== false;
  const resolveTypeColor = (medicine) => {
    const typeName = String(medicine?.medicineType || medicine?.medicineTypeLabel || '').trim();
    return typeColorMap.get(typeName) || '#8FB2F1';
  };
  const resolveInfoTypeColor = (medicine, typeColorOverride = '') =>
    isMedicineActive(medicine) ? (typeColorOverride || resolveTypeColor(medicine)) : '#5f6368';
  const syncCardActiveState = (medicineId, nextIsActive) => {
    const card = findCardByMedicineId(medicineId);
    if (!card) return;
    card.dataset.isActive = nextIsActive ? 'true' : 'false';
    card.classList.toggle('is-inactive', !nextIsActive);
  };
  const syncMedicineActiveState = (medicineId, nextIsActive) => {
    const medicine = findMedicineById(medicineId);
    if (medicine) medicine.isActive = nextIsActive;
    syncCardActiveState(medicineId, nextIsActive);
    applyFilters();
  };

  const updateSelectedCount = () => {
    const count = getCheckboxes().filter((cb) => cb.checked).length;
    selectedCountEl.textContent = count;
    deleteSelectedBtn.disabled = count === 0;
  };

  const clearSelection = () => {
    getCheckboxes().forEach((cb) => {
      cb.checked = false;
      cb.closest('.medicine-card')?.classList.remove('is-selected');
    });
    updateSelectedCount();
  };

  const openDeleteModal = (mode, ids = []) => {
    pendingDeleteMode = mode;
    pendingDeleteIds = Array.isArray(ids) ? ids.filter(Boolean) : [];
    deleteModal.classList.add('is-visible');
    deleteModal.setAttribute('aria-hidden', 'false');
  };

  const closeDeleteModal = () => {
    pendingDeleteMode = null;
    pendingDeleteIds = [];
    deleteModal.classList.remove('is-visible');
    deleteModal.setAttribute('aria-hidden', 'true');
  };

  const openAddModal = () => {
    if (!addModal) return;
    addModal.classList.add('is-open');
    addModal.setAttribute('aria-hidden', 'false');
  };

  const closeAddModal = () => {
    if (!addModal) return;
    addModal.classList.remove('is-open');
    addModal.setAttribute('aria-hidden', 'true');
  };

  const openManageModalByTrigger = (triggerId) => {
    const trigger = document.getElementById(triggerId);
    if (!trigger) return;
    trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  };

  const setSettingsMenuOpen = (isOpen) => {
    if (!medicineSettingsToggle || !medicineSettingsMenu) return;
    medicineSettingsToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    medicineSettingsMenu.hidden = !isOpen;
    medicineSettingsDropdown?.classList.toggle('is-open', isOpen);
  };

  const closeSettingsMenu = () => setSettingsMenuOpen(false);

  const openEditModal = (medicine) => {
    if (!editModal || !medicine || !editForm) return;

    activeEditMedicineId = String(medicine._id || '');
    editForm.action = `/medicines/${encodeURIComponent(String(medicine._id || ''))}/edit`;

    if (editGenericNameTh) editGenericNameTh.value = medicine.genericNameTh || '';
    if (editGenericNameEn) editGenericNameEn.value = medicine.genericNameEn || '';
    if (editBrandName) editBrandName.value = medicine.brandName || '';
    if (editDescription) editDescription.value = medicine.description || '';
    if (editMedicineType) editMedicineType.value = medicine.medicineType || '';
    if (editMedicineUnit) editMedicineUnit.value = medicine.unit || '';

    if (editPreviewImage) {
      if (medicine.image) {
        editPreviewImage.src = medicine.image;
        editPreviewImage.hidden = false;
      } else {
        editPreviewImage.src = '';
        editPreviewImage.hidden = true;
      }
    }

    if (editImageInput) editImageInput.value = '';

    const updateCounters = [editGenericNameTh, editGenericNameEn, editDescription];
    updateCounters.forEach((el) => {
      if (!el) return;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });

    editModal.classList.add('is-open');
    editModal.setAttribute('aria-hidden', 'false');
  };

  const closeEditModal = () => {
    if (!editModal) return;
    activeEditMedicineId = '';
    editModal.classList.remove('is-open');
    editModal.setAttribute('aria-hidden', 'true');
  };

  const fillInfoModal = (medicine, typeColorOverride = '') => {
    if (!medicine) return;
    const isActive = isMedicineActive(medicine);
    const typeColor = resolveInfoTypeColor(medicine, typeColorOverride);
    infoImage.src = medicine.image || '/images/drug-bg.jpg';
    infoType.textContent = medicine.medicineType || medicine.medicineTypeLabel || '-';
    infoType.style.color = typeColor;
    infoPanel?.classList.toggle('is-inactive', !isActive);
    infoModal?.style.setProperty('--type-color', typeColor);
    infoPanel?.style.setProperty('--type-color', typeColor);
    if (infoActiveSwitch) {
      infoActiveSwitch.checked = isActive;
      infoActiveSwitch.disabled = false;
    }
    infoTitle.textContent = medicine.genericNameTh || medicine.genericNameEn || '-';
    infoGenericEn.textContent = medicine.genericNameEn || '-';
    infoBrand.textContent = medicine.brandName || '-';
    if (infoUnit) infoUnit.textContent = medicine.unit || '-';
    if (infoUpdatedAt) {
      const updatedValueEl = infoUpdatedAt.querySelector('.medicine-info-value');
      if (updatedValueEl) updatedValueEl.textContent = formatDateTime(medicine.updatedAt);
      infoUpdatedAt.hidden = !medicine.updatedAt;
    }
    infoDescription.textContent = medicine.description || '-';
  };

  const openInfoModal = (medicine, typeColorOverride = '') => {
    if (!infoModal || !medicine) return;
    activeInfoMedicineId = String(medicine?._id || '');
    fillInfoModal(medicine, typeColorOverride);
    infoModal.classList.add('is-open');
    infoModal.setAttribute('aria-hidden', 'false');
  };

  const closeInfoModal = () => {
    if (!infoModal) return;
    activeInfoMedicineId = '';
    infoModal.classList.remove('is-open');
    infoModal.setAttribute('aria-hidden', 'true');
  };

  const requestDelete = async (mode, ids = []) => {
    const url = mode === 'selected' ? '/medicines/delete' : '/medicines/delete-all';
    const body = mode === 'selected' ? JSON.stringify({ ids }) : JSON.stringify({});

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || 'delete failed');
    }

    return res.json().catch(() => ({}));
  };
  const requestUpdateActiveStatus = async (medicineId, isActive) => {
    const res = await fetch(`/medicines/${encodeURIComponent(String(medicineId || ''))}/is-active`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive })
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || 'update active status failed');
    }

    return res.json().catch(() => ({}));
  };

  toggleFilterBtn?.addEventListener('click', () => {
    filterPanel?.classList.toggle('show');
    toggleFilterBtn.classList.toggle('active');
  });
  searchInput?.addEventListener('input', () => {
    clearSelection();
    applyFilters();
  });
  typeFilterSelect?.addEventListener('change', () => {
    clearSelection();
    applyFilters();
  });
  brandFilterSelect?.addEventListener('change', () => {
    clearSelection();
    applyFilters();
  });
  statusFilterSelect?.addEventListener('change', () => {
    clearSelection();
    applyFilters();
  });
  resetFilterBtn?.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    if (typeFilterSelect) typeFilterSelect.value = 'all';
    if (brandFilterSelect) brandFilterSelect.value = 'all';
    if (statusFilterSelect) statusFilterSelect.value = 'all';
    activeTypeFilter = 'all';
    clearSelection();
    applyFilters();
  });

  editBtn?.addEventListener('click', () => {
    const isEditing = page.classList.toggle('edit-mode');
    if (!isEditing) clearSelection();
    else updateSelectedCount();
  });

  cancelEditBtn?.addEventListener('click', () => {
    page.classList.remove('edit-mode');
    clearSelection();
  });

  getCards().forEach((card) => {
    card.addEventListener('click', (e) => {
      const isEditing = page.classList.contains('edit-mode');
      const checkbox = card.querySelector('.card-checkbox');

      if (e.target === checkbox) return;

      if (!isEditing) {
        const medicine = findMedicineById(card.dataset.medicineId);
        openInfoModal(medicine, card.dataset.typeColor || '');
        return;
      }

      if (!checkbox) return;
      checkbox.checked = !checkbox.checked;
      card.classList.toggle('is-selected', checkbox.checked);
      updateSelectedCount();
    });
  });

  getCheckboxes().forEach((cb) => {
    cb.addEventListener('click', (e) => e.stopPropagation());
    cb.addEventListener('change', () => {
      cb.closest('.medicine-card')?.classList.toggle('is-selected', cb.checked);
      updateSelectedCount();
    });
  });

  deleteSelectedBtn?.addEventListener('click', () => {
    if (getCheckboxes().every((cb) => !cb.checked)) return;
    openDeleteModal('selected');
  });

  deleteAllBtn?.addEventListener('click', () => {
    if (getCards().length === 0) return;
    openDeleteModal('all');
  });

  infoDeleteBtn?.addEventListener('click', () => {
    if (!activeInfoMedicineId) return;
    openDeleteModal('selected', [activeInfoMedicineId]);
  });

  infoEditBtn?.addEventListener('click', () => {
    if (!activeInfoMedicineId) return;
    const medicine = findMedicineById(activeInfoMedicineId);
    if (!medicine) return;
    closeInfoModal();
    openEditModal(medicine);
  });

  editDeleteBtn?.addEventListener('click', () => {
    if (!activeEditMedicineId) return;
    closeEditModal();
    openDeleteModal('selected', [activeEditMedicineId]);
  });

  confirmDeleteBtn?.addEventListener('click', async () => {
    if (!pendingDeleteMode) return;
    confirmDeleteBtn.disabled = true;

    try {
      if (pendingDeleteMode === 'selected') {
        const selectedCards = getCheckboxes()
          .filter((cb) => cb.checked)
          .map((cb) => cb.closest('.medicine-card'));

        const ids = pendingDeleteIds.length
          ? pendingDeleteIds
          : selectedCards.map((card) => card?.dataset.medicineId).filter(Boolean);
        if (!ids.length) {
          closeDeleteModal();
          updateSelectedCount();
          return;
        }

        await requestDelete('selected', ids);
        getCards()
          .filter((card) => ids.includes(String(card?.dataset.medicineId || '')))
          .forEach((card) => card?.remove());
        if (ids.includes(activeInfoMedicineId)) closeInfoModal();
      }

      if (pendingDeleteMode === 'all') {
        await requestDelete('all');
        getCards().forEach((card) => card.remove());
      }

      closeDeleteModal();
      applyFilters();
      updateSelectedCount();
    } catch (err) {
      console.error('DELETE ERROR:', err);
      window.alert('ลบข้อมูลไม่สำเร็จ กรุณาลองใหม่');
    } finally {
      confirmDeleteBtn.disabled = false;
    }
  });

  deleteModalCloseTriggers.forEach((el) => {
    el.addEventListener('click', closeDeleteModal);
  });

  openAddMedicineBtn?.addEventListener('click', openAddModal);
  medicineSettingsToggle?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = medicineSettingsToggle.getAttribute('aria-expanded') === 'true';
    setSettingsMenuOpen(!isOpen);
  });
  infoActiveSwitch?.addEventListener('click', (e) => {
    e.stopPropagation();
  });
  infoActiveSwitch?.addEventListener('change', async () => {
    if (!activeInfoMedicineId || isUpdatingInfoActive || !infoActiveSwitch) return;
    const prevMedicine = findMedicineById(activeInfoMedicineId);
    const previousValue = isMedicineActive(prevMedicine);
    const nextValue = infoActiveSwitch.checked;

    isUpdatingInfoActive = true;
    infoActiveSwitch.disabled = true;
    try {
      const data = await requestUpdateActiveStatus(activeInfoMedicineId, nextValue);
      const updatedIsActive = data?.medicine?.isActive === false ? false : true;
      syncMedicineActiveState(activeInfoMedicineId, updatedIsActive);
      const currentMedicine = findMedicineById(activeInfoMedicineId);
      const card = findCardByMedicineId(activeInfoMedicineId);
      if (currentMedicine) {
        fillInfoModal(currentMedicine, card?.dataset.typeColor || '');
      }
    } catch (err) {
      console.error('UPDATE ACTIVE ERROR:', err);
      infoActiveSwitch.checked = previousValue;
      window.alert('เปลี่ยนสถานะการใช้งานไม่สำเร็จ กรุณาลองใหม่');
    } finally {
      isUpdatingInfoActive = false;
      infoActiveSwitch.disabled = false;
    }
  });
  quickOpenTypeBtn?.addEventListener('click', () => {
    closeSettingsMenu();
    openManageModalByTrigger('openTypeModal');
  });
  quickOpenUnitBtn?.addEventListener('click', () => {
    closeSettingsMenu();
    openManageModalByTrigger('openUnitModal');
  });
  quickOpenBrandnameBtn?.addEventListener('click', () => {
    closeSettingsMenu();
    openManageModalByTrigger('openBrandnameModal');
  });
  addModalCloseTriggers.forEach((el) => {
    el.addEventListener('click', closeAddModal);
  });
  editModalCloseTriggers.forEach((el) => {
    el.addEventListener('click', closeEditModal);
  });

  editImageInput?.addEventListener('change', () => {
    const file = editImageInput.files?.[0];
    if (!editPreviewImage) return;

    if (!file) {
      editPreviewImage.src = '';
      editPreviewImage.hidden = true;
      return;
    }

    if (!file.type?.startsWith('image/')) {
      window.alert('กรุณาเลือกไฟล์รูปภาพเท่านั้น');
      editImageInput.value = '';
      editPreviewImage.src = '';
      editPreviewImage.hidden = true;
      return;
    }

    const url = URL.createObjectURL(file);
    editPreviewImage.src = url;
    editPreviewImage.hidden = false;
    editPreviewImage.onload = () => URL.revokeObjectURL(url);
  });

  infoModalCloseTriggers.forEach((el) => {
    el.addEventListener('click', closeInfoModal);
  });

  categoryTabsContainer?.addEventListener('click', (e) => {
    const tab = e.target?.closest('.category');
    if (!tab) return;

    const nextFilter = String(tab.dataset.typeFilter || 'all').trim() || 'all';
    if (nextFilter === activeTypeFilter) return;

    activeTypeFilter = nextFilter;
    clearSelection();
    applyFilters();
  });

  document.addEventListener('medicine:type-changed', (event) => {
    const detail = event?.detail || {};
    const action = String(detail.action || '').trim();
    const medtype = String(detail.medtype || '').trim();
    const oldMedtype = String(detail.oldMedtype || '').trim();

    if (!categoryTabsContainer) return;

    if (action === 'add' && medtype && !getCategoryTabByFilter(medtype)) {
      categoryTabsContainer.appendChild(createTypeTabElement(medtype));
    }

    if (action === 'update' && oldMedtype) {
      const tab = getCategoryTabByFilter(oldMedtype);
      if (tab && medtype) {
        tab.dataset.typeFilter = medtype;
        tab.textContent = medtype;
      }
      if (activeTypeFilter === oldMedtype) activeTypeFilter = medtype || 'all';
    }

    if (action === 'delete' && medtype) {
      const tab = getCategoryTabByFilter(medtype);
      if (tab) tab.remove();
      if (activeTypeFilter === medtype) activeTypeFilter = 'all';
    }

    applyFilters();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeSettingsMenu();
      if (deleteModal?.classList.contains('is-visible')) closeDeleteModal();
      if (infoModal?.classList.contains('is-open')) closeInfoModal();
      if (addModal?.classList.contains('is-open')) closeAddModal();
      if (editModal?.classList.contains('is-open')) closeEditModal();
    }
  });

  document.addEventListener('click', (e) => {
    if (!medicineSettingsDropdown) return;
    if (medicineSettingsDropdown.contains(e.target)) return;
    closeSettingsMenu();
  });

  initCharCounters(addModal || document);
  initCharCounters(editModal || document);
  initImagePreview();
  initTypeModal();
  initUnitModal();
  initBrandnameModal();

  const query = new URLSearchParams(window.location.search);
  const openMode = query.get('open');
  const openMedicineId = query.get('medicineId');

  if (openMode === 'add') openAddModal();
  if (openMode === 'edit' && openMedicineId) {
    const med = findMedicineById(openMedicineId);
    if (med) openEditModal(med);
  } else if (openMedicineId) {
    const med = findMedicineById(openMedicineId);
    if (med) openInfoModal(med);
  }

  if (openMode || openMedicineId) {
    const cleanUrl = `${window.location.pathname}${window.location.hash || ''}`;
    window.history.replaceState({}, '', cleanUrl);
  }

  applyFilters();
});

