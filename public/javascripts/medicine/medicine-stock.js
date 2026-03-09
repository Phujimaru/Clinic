(() => {
  const page = document.querySelector('.medicine-stock-page');
  const modal = page?.querySelector('#stockModal');
  const openBtn = page?.querySelector('.add-stock-btn');
  const manageBtn = page?.querySelector('.manage-btn');
  const deleteSelectedBtn = page?.querySelector('.delete-selected-btn');
  const deleteAllBtn = page?.querySelector('.delete-all-btn');
  const cancelEditBtn = page?.querySelector('.cancel-edit-btn');
  const selectedCountEl = page?.querySelector('.selected-count');
  const closeBtns = page?.querySelectorAll('[data-modal-close]') || [];
  const itemsBody = page?.querySelector('#stockItemsBody');
  const addRowBtn = page?.querySelector('.add-row-btn');
  const saveBtn = page?.querySelector('.modal-save');
  const deleteLotBtn = page?.querySelector('.modal-delete-lot');
  const stockModalTitle = page?.querySelector('#stockModal .modal-header h2');
  const modalItemsCheckAll = page?.querySelector('#modalItemsCheckAll');
  const modalItemManageBtn = page?.querySelector('.modal-item-manage-btn');
  const modalItemDeleteSelectedBtn = page?.querySelector('.modal-item-delete-selected-btn');
  const modalItemDeleteAllBtn = page?.querySelector('.modal-item-delete-all-btn');
  const modalItemCancelBtn = page?.querySelector('.modal-item-cancel-btn');
  const modalItemSelectedCount = page?.querySelector('.modal-item-selected-count');
  const summaryItems = page?.querySelector('#summaryItems');
  const summaryTotal = page?.querySelector('#summaryTotal');
  const stockTableBody = page?.querySelector('#stockTableBody');
  const refreshBtn = page?.querySelector('.refresh-btn');
  const stockDateFilterInput = page?.querySelector('#stockDateFilterInput');
  const stockLotFilterInput = page?.querySelector('#stockLotFilterInput');
  const stockSortFieldSelect = page?.querySelector('#stockSortFieldSelect');
  const stockSortDirectionBtn = page?.querySelector('#stockSortDirectionBtn');
  const stockDeleteModal = page?.querySelector('#stockDeleteModal');
  const stockDeleteModalCloseTriggers = stockDeleteModal?.querySelectorAll('[data-stock-delete-modal-close]') || [];
  const confirmStockDeleteBtn = page?.querySelector('#confirmStockDelete');
  const stockDeleteModalTitle = stockDeleteModal?.querySelector('.delete-modal__title');
  const stockDeleteModalText = stockDeleteModal?.querySelector('.delete-modal__text');
  const stockInfoModal = page?.querySelector('#stockInfoModal');
  const stockInfoCloseBtns = stockInfoModal?.querySelectorAll('[data-info-modal-close]') || [];
  const stockInfoTitle = page?.querySelector('#stockInfoModalTitle');
  const stockInfoEditBtn = page?.querySelector('#stockInfoEditBtn');
  const stockInfoDeleteBtn = page?.querySelector('#stockInfoDeleteBtn');
  const stockInfoReceivedDate = page?.querySelector('#stockInfoReceivedDate');
  const stockInfoReceivedTime = page?.querySelector('#stockInfoReceivedTime');
  const stockInfoItemCount = page?.querySelector('#stockInfoItemCount');
  const stockInfoTotalPrice = page?.querySelector('#stockInfoTotalPrice');
  const stockInfoGrid = page?.querySelector('#stockInfoGrid');
  const stockMain = page?.querySelector('.stock-main');
  const replenishPanel = page?.querySelector('.replenish-panel');
  const replenishPanelBody = page?.querySelector('#replenishPanelBody');

  if (!page || !modal || !itemsBody || !stockTableBody) return;

  const allMedicines = Array.isArray(window.__medicines) ? window.__medicines : [];
  const getActiveMedicines = () => allMedicines.filter((medicine) => medicine?.isActive !== false);
  const medicineById = new Map(
    allMedicines
      .filter((medicine) => medicine && medicine._id)
      .map((medicine) => [String(medicine._id), medicine])
  );
  const stockApiBase = window.__stockApiBase || '/stock-medicine';
  const stockLots = Array.isArray(window.__initialStockLots) ? [...window.__initialStockLots] : [];
  const selectedLotIds = new Set();
  let sortDirection = 'desc';
  let pendingDeleteMode = null;
  let pendingDeleteIds = [];
  const defaultDeleteModalTitle = 'ยืนยันการลบ';
  const defaultDeleteModalText = 'คุณต้องการลบล็อตยาที่เลือกใช่หรือไม่ ข้อมูลจะไม่สามารถกู้คืนได้';
  let items = [];
  const selectedItemIndexes = new Set();
  let isModalItemEditMode = false;
  let editingLotId = '';
  let editingLotNo = '';
  let infoModalLotId = '';
  const LOW_STOCK_THRESHOLD = 10;
  const REPLENISH_TARGET_QTY = 30;

  const createEmptyItem = () => ({
    medicineId: '',
    medicineType: '-',
    expiryDate: '',
    unitCost: 0,
    qty: 1,
  });

  const mapLotItemToFormItem = (item) => ({
    medicineId: String(item?.medicineId || item?.medicine?._id || item?.medicine || ''),
    medicineType: item?.medicineType || item?.medicine?.medicineType || '-',
    expiryDate: item?.expiryDate ? String(item.expiryDate).slice(0, 10) : '',
    unitCost: Number(item?.unitCost || 0),
    qty: Math.max(1, Number(item?.quantity || item?.qty || 1)),
  });

  const setStockModalTitle = (lotNo = '') => {
    if (!stockModalTitle) return;
    stockModalTitle.textContent = lotNo ? `รหัสล็อต: ${lotNo}` : 'เพิ่มล็อตยา';
    if (deleteLotBtn) deleteLotBtn.hidden = !lotNo;
  };

  const formatPrice = (value) => Number(value || 0).toLocaleString('th-TH');
  const formatExpiryDate = (value) => {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleDateString('th-TH');
  };
  const escapeHtml = (value) => String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const parseDateLike = (value) => {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  };

  const parseReceivedDateTime = (lot) => {
    const direct = parseDateLike(lot?.createdAt || lot?.receivedAt || lot?.receivedDateTime);
    if (direct) return direct;

    const dateText = String(lot?.receivedDate || '').trim();
    if (!dateText) return null;
    const parts = dateText.split('/').map((part) => Number(part));
    if (parts.length !== 3 || parts.some((part) => Number.isNaN(part))) return null;

    let [day, month, year] = parts;
    if (year > 2400) year -= 543;
    const date = new Date(year, month - 1, day, 0, 0, 0, 0);
    return Number.isNaN(date.getTime()) ? null : date;
  };

  const getEarliestExpiryDate = (lot) => {
    const lotItems = Array.isArray(lot?.items) ? lot.items : [];
    const timestamps = lotItems
      .map((item) => parseDateLike(item?.expiryDate))
      .filter(Boolean)
      .map((date) => date.getTime());
    if (!timestamps.length) return null;
    return new Date(Math.min(...timestamps));
  };

  const getDateKey = (date) => {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const parseFilterDateKey = (value) => {
    const raw = String(value || '').trim();
    if (!raw) return '';

    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;

    const slashMatch = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
    if (!slashMatch) return '';

    const day = Number(slashMatch[1]);
    const month = Number(slashMatch[2]);
    let year = Number(slashMatch[3]);
    if ([day, month, year].some((num) => Number.isNaN(num))) return '';
    if (year > 2400) year -= 543;
    if (year < 100) year += 2000;

    const date = new Date(year, month - 1, day, 0, 0, 0, 0);
    if (Number.isNaN(date.getTime())) return '';
    return getDateKey(date);
  };

  const formatReceivedDate = (lot) => {
    const receivedDate = parseReceivedDateTime(lot);
    if (receivedDate) return receivedDate.toLocaleDateString('th-TH');
    return String(lot?.receivedDate || '-');
  };

  const formatReceivedTime = (lot) => {
    const receivedDate = parseReceivedDateTime(lot);
    if (receivedDate) {
      return `${receivedDate.toLocaleTimeString('th-TH', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      })} \u0E19.`;
    }

    const raw = String(lot?.receivedTime || '').trim();
    if (!raw) return '-';

    const match = raw.match(/(\d{1,2}):(\d{2})/);
    if (!match) return raw;
    const hh = match[1].padStart(2, '0');
    const mm = match[2];
    return `${hh}:${mm} \u0E19.`;
  };

  const getVisibleStockLots = () => {
    const dateFilterValue = String(stockDateFilterInput?.value || '').trim();
    const dateFilterKey = parseFilterDateKey(dateFilterValue);
    const lotFilterValue = String(stockLotFilterInput?.value || '').trim().toLowerCase();
    const sortField = String(stockSortFieldSelect?.value || 'received');

    const filtered = stockLots.filter((lot) => {
      const lotNo = String(lot?.lotNo || '').toLowerCase();
      const receivedDateKey = getDateKey(parseReceivedDateTime(lot));
      const isDateMatch = !dateFilterValue || !dateFilterKey || receivedDateKey === dateFilterKey;
      const isLotMatch = !lotFilterValue || lotNo.includes(lotFilterValue);
      return isDateMatch && isLotMatch;
    });

    return [...filtered].sort((a, b) => {
      const aReceived = parseReceivedDateTime(a)?.getTime() ?? null;
      const bReceived = parseReceivedDateTime(b)?.getTime() ?? null;
      const aExpiry = getEarliestExpiryDate(a)?.getTime() ?? null;
      const bExpiry = getEarliestExpiryDate(b)?.getTime() ?? null;

      const compareNullable = (first, second, desc = false) => {
        if (first === null && second === null) return 0;
        if (first === null) return 1;
        if (second === null) return -1;
        return desc ? second - first : first - second;
      };

      if (sortField === 'expiry') return compareNullable(aExpiry, bExpiry, sortDirection === 'desc');
      return compareNullable(aReceived, bReceived, sortDirection === 'desc');
    });
  };

  const getHeaderSelectAllCheckbox = () =>
    page.querySelector('.stock-table thead .col-check input[type="checkbox"]');

  const updateSelectedCount = () => {
    if (selectedCountEl) selectedCountEl.textContent = String(selectedLotIds.size);
    if (deleteSelectedBtn) deleteSelectedBtn.disabled = selectedLotIds.size === 0;
  };

  const syncHeaderCheckboxState = () => {
    const selectAllCheckbox = getHeaderSelectAllCheckbox();
    if (!selectAllCheckbox) return;
    const visibleLots = getVisibleStockLots();
    if (!visibleLots.length) {
      selectAllCheckbox.checked = false;
      selectAllCheckbox.indeterminate = false;
      return;
    }
    const selectedInView = visibleLots.filter((lot) => selectedLotIds.has(String(lot._id))).length;
    selectAllCheckbox.checked = selectedInView > 0 && selectedInView === visibleLots.length;
    selectAllCheckbox.indeterminate = selectedInView > 0 && selectedInView < visibleLots.length;
  };

  const clearSelection = () => {
    selectedLotIds.clear();
    updateSelectedCount();
    syncHeaderCheckboxState();
  };

  const updateModalItemSelectionUI = () => {
    if (modalItemSelectedCount) modalItemSelectedCount.textContent = String(selectedItemIndexes.size);
    if (modalItemDeleteSelectedBtn) modalItemDeleteSelectedBtn.disabled = selectedItemIndexes.size === 0;
    if (!modalItemsCheckAll) return;
    if (!items.length) {
      modalItemsCheckAll.checked = false;
      modalItemsCheckAll.indeterminate = false;
      return;
    }
    const selectedCount = [...selectedItemIndexes].filter((index) => index >= 0 && index < items.length).length;
    modalItemsCheckAll.checked = selectedCount > 0 && selectedCount === items.length;
    modalItemsCheckAll.indeterminate = selectedCount > 0 && selectedCount < items.length;
  };

  const setModalItemEditMode = (enabled) => {
    isModalItemEditMode = Boolean(enabled);
    modal.classList.toggle('item-edit-mode', isModalItemEditMode);
    if (!isModalItemEditMode) selectedItemIndexes.clear();
    updateModalItemSelectionUI();
  };

  const calcRowTotal = (item) => Number(item.unitCost || 0) * Number(item.qty || 0);

  const updateSummary = () => {
    const totalItems = items.reduce((sum, item) => sum + Number(item.qty || 0), 0);
    const totalAmount = items.reduce((sum, item) => sum + calcRowTotal(item), 0);
    summaryItems.textContent = totalItems;
    summaryTotal.textContent = formatPrice(totalAmount);
  };

  const getReplenishCandidates = () => {
    const stockByMedicine = new Map();
    const lotsByNewest = [...stockLots].sort((a, b) => {
      const aTime = parseReceivedDateTime(a)?.getTime() ?? 0;
      const bTime = parseReceivedDateTime(b)?.getTime() ?? 0;
      return bTime - aTime;
    });

    lotsByNewest.forEach((lot) => {
      const lotItems = Array.isArray(lot?.items) ? lot.items : [];
      lotItems.forEach((item) => {
        const medicineId = String(item?.medicineId || '').trim();
        if (!medicineId) return;
        const quantity = Math.max(0, Number(item?.quantity || 0));

        if (!stockByMedicine.has(medicineId)) {
          const medicine = medicineById.get(medicineId);
          stockByMedicine.set(medicineId, {
            medicineId,
            medicineName: String(item?.medicineName || medicine?.genericNameTh || medicine?.genericNameEn || '-'),
            medicineType: String(item?.medicineType || medicine?.medicineType || '-'),
            medicineImage: String(item?.medicineImage || medicine?.image || '/images/drug-bg.jpg'),
            totalQty: 0,
            latestUnitCost: Math.max(0, Number(item?.unitCost || 0))
          });
        }

        const row = stockByMedicine.get(medicineId);
        row.totalQty += quantity;
      });
    });

    return Array.from(stockByMedicine.values())
      .filter((item) => item.totalQty <= LOW_STOCK_THRESHOLD)
      .map((item) => ({
        ...item,
        recommendQty: Math.max(1, REPLENISH_TARGET_QTY - item.totalQty)
      }))
      .sort((a, b) => a.totalQty - b.totalQty || String(a.medicineName || '').localeCompare(String(b.medicineName || ''), 'th'));
  };

  const renderReplenishPanel = () => {
    if (!replenishPanelBody) return;
    const candidates = getReplenishCandidates();
    if (!candidates.length) {
      replenishPanelBody.innerHTML = '<div class="replenish-empty">ยังไม่มียาใกล้หมดที่ต้องเติมคลัง</div>';
      return;
    }

    replenishPanelBody.innerHTML = candidates
      .map((item) => `
        <button type="button" class="replenish-item" data-replenish-add="${escapeHtml(item.medicineId)}">
          <div class="replenish-item-media">
            <img src="${escapeHtml(item.medicineImage || '/images/drug-bg.jpg')}"
              alt="${escapeHtml(item.medicineName)}"
              loading="lazy"
              onerror="this.onerror=null;this.src='/images/drug-bg.jpg'">
          </div>
          <div class="replenish-item-body">
            <div class="replenish-item-name">${escapeHtml(item.medicineName)}</div>
            <div class="replenish-item-type">${escapeHtml(item.medicineType || '-')}</div>
            <div class="replenish-item-meta">
              <span>คงเหลือ ${Number(item.totalQty || 0).toLocaleString('th-TH')} ชิ้น</span>
              <strong>แนะนำเพิ่ม ${Number(item.recommendQty || 0).toLocaleString('th-TH')} ชิ้น</strong>
            </div>
          </div>
          <div class="replenish-item-go">
            <span class="material-symbols-outlined" aria-hidden="true">arrow_forward_ios</span>
          </div>
        </button>
      `)
      .join('');
  };

  const syncReplenishPanelHeight = () => {
    if (!stockMain || !replenishPanel) return;

    if (window.matchMedia('(max-width: 768px)').matches) {
      page.style.removeProperty('--replenish-panel-height');
      return;
    }

    const mainHeight = Math.round(stockMain.getBoundingClientRect().height);
    if (mainHeight > 0) page.style.setProperty('--replenish-panel-height', `${mainHeight}px`);
  };

  const renderItems = () => {
    itemsBody.innerHTML = '';
    items.forEach((item, index) => {
      const selectableMedicines = [...getActiveMedicines()];
      const selectedMedicine = medicineById.get(String(item.medicineId || ''));
      if (
        selectedMedicine &&
        !selectableMedicines.some((medicine) => String(medicine?._id || '') === String(selectedMedicine._id))
      ) {
        selectableMedicines.push(selectedMedicine);
      }
      const row = document.createElement('tr');
      const isSelected = selectedItemIndexes.has(index);
      row.innerHTML = `
        <td class="modal-row-check"><input type="checkbox" class="modal-item-row-check" data-index="${index}" ${isSelected ? 'checked' : ''}></td>
        <td>${index + 1}</td>
        <td>
          <select class="row-medicine" data-index="${index}">
            <option value="">เลือกยา</option>
            ${selectableMedicines.map((med) => `
              <option value="${med._id}">${med.genericNameTh || med.genericNameEn || 'ไม่ระบุชื่อยา'}</option>
            `).join('')}
          </select>
        </td>
        <td class="row-type">${item.medicineType || '-'}</td>
        <td><input type="date" class="row-expiry" data-index="${index}" value="${item.expiryDate || ''}"></td>
        <td><input type="number" class="row-price" data-index="${index}" min="0" value="${item.unitCost || 0}"></td>
        <td><input type="number" class="row-qty" data-index="${index}" min="1" value="${item.qty || 1}"></td>
        <td class="row-total" data-index="${index}">${formatPrice(calcRowTotal(item))} บาท</td>
        <td>
          <button class="row-remove" data-index="${index}" type="button" title="ลบ">
            <span class="material-symbols-outlined">delete</span>
          </button>
        </td>
      `;
      itemsBody.appendChild(row);
      const select = row.querySelector('.row-medicine');
      select.value = item.medicineId || '';
    });
    updateSummary();
    updateModalItemSelectionUI();
  };

  const renderStockTable = () => {
    const visibleLots = getVisibleStockLots();
    stockTableBody.innerHTML = '';

    if (!visibleLots.length) {
      const emptyRow = document.createElement('tr');
      emptyRow.className = 'empty-row';
      emptyRow.innerHTML = '<td colspan="6">ไม่พบข้อมูลล็อตยาตามเงื่อนไขที่เลือก</td>';
      stockTableBody.appendChild(emptyRow);
      syncHeaderCheckboxState();
      updateSelectedCount();
      renderReplenishPanel();
      syncReplenishPanelHeight();
      return;
    }

    visibleLots.forEach((lot) => {
      const lotId = String(lot?._id || '');
      const isSelected = selectedLotIds.has(lotId);
      const row = document.createElement('tr');
      row.className = `stock-clickable-row${isSelected ? ' is-selected' : ''}`;
      row.setAttribute('data-lot-id', lotId);
      row.innerHTML = `
        <td class="col-check"><input type="checkbox" class="row-check" ${isSelected ? 'checked' : ''}></td>
        <td>${lot.lotNo || '-'}</td>
        <td class="stock-time-cell">${formatReceivedDate(lot)}</td>
        <td>${Number(lot.itemCount || 0)} ชิ้น</td>
        <td>${formatPrice(lot.totalPrice)} บาท</td>
        <td class="col-actions">
          <div class="action-group">
            <button class="row-edit-btn" type="button" data-row-edit="${lotId}" title="แก้ไขล็อตยา">
              <span class="material-symbols-outlined" aria-hidden="true">edit</span>
            </button>
            <button class="row-delete-btn" type="button" data-row-delete="${lotId}" title="ลบล็อตยา">
              <span class="material-symbols-outlined" aria-hidden="true">delete</span>
            </button>
          </div>
        </td>
      `;
      stockTableBody.appendChild(row);
    });

    syncHeaderCheckboxState();
    updateSelectedCount();
    renderReplenishPanel();
    syncReplenishPanelHeight();
  };

  const syncSortDirectionButton = () => {
    if (!stockSortDirectionBtn) return;
    stockSortDirectionBtn.setAttribute('data-direction', sortDirection);
    stockSortDirectionBtn.setAttribute(
      'title',
      sortDirection === 'desc' ? 'เรียงจากมากไปน้อย' : 'เรียงจากน้อยไปมาก'
    );
  };

  const defaultMedicineImage = '/images/drug-bg.jpg';
  const resolveMedicineImage = (item) => {
    const fromLot = String(item?.medicineImage || '').trim();
    if (fromLot) return fromLot;
    const fromMedicineData = medicineById.get(String(item?.medicineId || ''))?.image;
    return String(fromMedicineData || '').trim() || defaultMedicineImage;
  };

  const resolveMedicineName = (item) => {
    if (String(item?.medicineName || '').trim()) return item.medicineName;
    const medicine = medicineById.get(String(item?.medicineId || ''));
    return medicine?.genericNameTh || medicine?.genericNameEn || '-';
  };

  const resolveMedicineType = (item) => {
    if (String(item?.medicineType || '').trim() && item.medicineType !== '-') return item.medicineType;
    const medicine = medicineById.get(String(item?.medicineId || ''));
    return medicine?.medicineType || '-';
  };

  const renderStockInfoModal = (lot) => {
    if (!stockInfoModal || !stockInfoGrid) return;
    const lotItems = Array.isArray(lot?.items) ? lot.items : [];
    stockInfoTitle.textContent = `รหัสล็อต : ${lot?.lotNo || '-'}`;
    stockInfoReceivedDate.textContent = lot?.receivedDate || '-';
    stockInfoReceivedTime.textContent = formatReceivedTime(lot);
    stockInfoItemCount.textContent = Number(lot?.itemCount || 0);
    stockInfoTotalPrice.textContent = formatPrice(lot?.totalPrice || 0);

    if (!lotItems.length) {
      stockInfoGrid.innerHTML = '<div class="stock-item-empty">ไม่พบรายการยาในล็อตนี้</div>';
      return;
    }

    stockInfoGrid.innerHTML = lotItems
      .map((item) => `
        <article class="stock-item-card">
          <div class="stock-item-thumb">
            <img src="${escapeHtml(resolveMedicineImage(item))}"
              alt="${escapeHtml(resolveMedicineName(item))}"
              loading="lazy"
              onerror="this.onerror=null;this.src='${defaultMedicineImage}'">
          </div>
          <div class="stock-item-body">
            <div class="stock-item-title">${escapeHtml(resolveMedicineName(item))}</div>
            <div class="stock-item-chip">${escapeHtml(resolveMedicineType(item))}</div>
            <div class="stock-item-meta-row">
              <div class="stock-item-meta">ราคา: ${formatPrice(item.unitCost || 0)} บาท</div>
              <div class="stock-item-meta">จำนวน: ${Number(item.quantity || 0)} ชิ้น</div>
            </div>
            <div class="stock-item-meta">รวม: ${formatPrice((item.unitCost || 0) * (item.quantity || 0))} บาท</div>
            <div class="stock-item-meta">วันหมดอายุ: ${formatExpiryDate(item.expiryDate)}</div>
          </div>
        </article>
      `)
      .join('');
  };

  const openStockInfoModal = (lot) => {
    if (!stockInfoModal || !lot) return;
    infoModalLotId = String(lot._id || '');
    renderStockInfoModal(lot);
    stockInfoModal.classList.add('is-open');
    stockInfoModal.setAttribute('aria-hidden', 'false');
  };

  const closeStockInfoModal = () => {
    if (!stockInfoModal) return;
    infoModalLotId = '';
    stockInfoModal.classList.remove('is-open');
    stockInfoModal.setAttribute('aria-hidden', 'true');
  };

  const setDeleteModalContent = (title = defaultDeleteModalTitle, text = defaultDeleteModalText, confirmText = 'ลบ') => {
    if (stockDeleteModalTitle) stockDeleteModalTitle.textContent = title;
    if (stockDeleteModalText) stockDeleteModalText.textContent = text;
    if (confirmStockDeleteBtn) confirmStockDeleteBtn.textContent = confirmText;
  };

  const openDeleteModal = (mode, ids = [], content = {}) => {
    if (!stockDeleteModal) return;
    pendingDeleteMode = mode;
    pendingDeleteIds = Array.isArray(ids)
      ? ids.filter((id) => id !== undefined && id !== null && String(id).trim() !== '')
      : [];
    setDeleteModalContent(content.title, content.text, content.confirmText);
    stockDeleteModal.classList.add('is-visible');
    stockDeleteModal.setAttribute('aria-hidden', 'false');
  };

  const closeDeleteModal = () => {
    if (!stockDeleteModal) return;
    pendingDeleteMode = null;
    pendingDeleteIds = [];
    setDeleteModalContent();
    stockDeleteModal.classList.remove('is-visible');
    stockDeleteModal.setAttribute('aria-hidden', 'true');
  };

  const requestDelete = async (mode, ids = []) => {
    const url = mode === 'selected' ? `${stockApiBase}/delete` : `${stockApiBase}/delete-all`;
    const body = mode === 'selected' ? JSON.stringify({ ids }) : JSON.stringify({});

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data?.message || 'ไม่สามารถลบล็อตยาได้');
    return data;
  };

  const removeLotsFromState = (ids = []) => {
    const idSet = new Set(ids.map((id) => String(id)));
    for (let index = stockLots.length - 1; index >= 0; index -= 1) {
      if (idSet.has(String(stockLots[index]?._id || ''))) stockLots.splice(index, 1);
    }
  };

  const resetFilters = () => {
    if (stockDateFilterInput) stockDateFilterInput.value = '';
    if (stockLotFilterInput) stockLotFilterInput.value = '';
    if (stockSortFieldSelect) stockSortFieldSelect.value = 'received';
    sortDirection = 'desc';
    page.classList.remove('edit-mode');
    clearSelection();
    syncSortDirectionButton();
    renderStockTable();
  };

  const openCreateModal = (presetItems = []) => {
    if (!getActiveMedicines().length) {
      window.alert('ยังไม่มียาที่เปิดใช้งานสำหรับเพิ่มล็อต');
      return;
    }
    editingLotId = '';
    editingLotNo = '';
    setStockModalTitle('');
    setModalItemEditMode(false);
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    const safePresetItems = (Array.isArray(presetItems) ? presetItems : [])
      .map((item) => ({
        ...createEmptyItem(),
        medicineId: String(item?.medicineId || '').trim(),
        medicineType: String(item?.medicineType || '-'),
        expiryDate: String(item?.expiryDate || '').trim(),
        unitCost: Math.max(0, Number(item?.unitCost || 0)),
        qty: Math.max(1, Number(item?.qty || 1))
      }))
      .filter((item) => item.medicineId);
    items = safePresetItems.length ? safePresetItems : [createEmptyItem()];
    renderItems();
  };

  const openEditModal = (lot) => {
    if (!lot) return;
    editingLotId = String(lot._id || '');
    editingLotNo = String(lot.lotNo || '');
    setStockModalTitle(editingLotNo);
    setModalItemEditMode(false);
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    items = (Array.isArray(lot.items) ? lot.items : []).map(mapLotItemToFormItem);
    if (!items.length) items = [createEmptyItem()];
    renderItems();
  };

  const closeModal = () => {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    editingLotId = '';
    editingLotNo = '';
    setStockModalTitle('');
    setModalItemEditMode(false);
  };

  const saveStockLot = async () => {
    const payloadItems = items
      .map((item) => ({
        medicineId: String(item.medicineId || '').trim(),
        quantity: Number(item.qty || 0),
        unitCost: Number(item.unitCost || 0),
        expiryDate: item.expiryDate || null,
      }))
      .filter((item) => item.medicineId && item.quantity > 0);

    if (!payloadItems.length) {
      window.alert('กรุณาเลือกรายการยาอย่างน้อย 1 รายการ');
      return;
    }

    saveBtn.disabled = true;
    try {
      const isEditMode = Boolean(editingLotId);
      const response = await fetch(isEditMode ? `${stockApiBase}/${editingLotId}/update` : `${stockApiBase}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: payloadItems })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || 'ไม่สามารถบันทึกล็อตยาได้');

      if (data?.lot) {
        if (isEditMode) {
          const updatedId = String(data.lot._id || editingLotId);
          const index = stockLots.findIndex((lot) => String(lot?._id || '') === updatedId);
          if (index >= 0) stockLots.splice(index, 1, data.lot);
          else stockLots.unshift(data.lot);
        } else {
          stockLots.unshift(data.lot);
        }
      }
      renderStockTable();
      if (infoModalLotId && data?.lot && String(data.lot._id || '') === infoModalLotId) {
        renderStockInfoModal(data.lot);
      }
      closeModal();
    } catch (err) {
      window.alert(err.message || 'เกิดข้อผิดพลาดในการบันทึก');
    } finally {
      saveBtn.disabled = false;
    }
  };

  const openReplenishModalByMedicine = (medicineId) => {
    const targetId = String(medicineId || '').trim();
    if (!targetId) return;

    const candidate = getReplenishCandidates().find((item) => String(item.medicineId || '') === targetId);
    if (!candidate) return;

    openCreateModal([{
      medicineId: targetId,
      medicineType: candidate.medicineType || '-',
      qty: Math.max(1, Number(candidate.recommendQty || 1)),
      unitCost: Math.max(0, Number(candidate.latestUnitCost || 0)),
      expiryDate: ''
    }]);
  };

  openBtn?.addEventListener('click', openCreateModal);
  closeBtns.forEach((btn) => btn.addEventListener('click', closeModal));
  stockInfoCloseBtns.forEach((btn) => btn.addEventListener('click', closeStockInfoModal));
  stockDeleteModalCloseTriggers.forEach((btn) => btn.addEventListener('click', closeDeleteModal));
  stockInfoEditBtn?.addEventListener('click', () => {
    if (!infoModalLotId) return;
    const lot = stockLots.find((item) => String(item?._id || '') === infoModalLotId);
    if (!lot) return;
    closeStockInfoModal();
    openEditModal(lot);
  });
  stockInfoDeleteBtn?.addEventListener('click', () => {
    if (!infoModalLotId) return;
    const lot = stockLots.find((item) => String(item?._id || '') === infoModalLotId);
    const lotNo = lot?.lotNo || '-';
    openDeleteModal(
      'lot-single',
      [infoModalLotId],
      {
        title: 'ยืนยันการลบ',
        text: `คุณต้องการลบล็อตยา ${lotNo} ใช่หรือไม่ ข้อมูลจะไม่สามารถกู้คืนได้`,
        confirmText: 'ลบ'
      }
    );
  });
  modalItemManageBtn?.addEventListener('click', () => setModalItemEditMode(true));
  modalItemCancelBtn?.addEventListener('click', () => setModalItemEditMode(false));
  modalItemDeleteSelectedBtn?.addEventListener('click', () => {
    if (!selectedItemIndexes.size) return;
    openDeleteModal(
      'items-selected',
      [...selectedItemIndexes],
      {
        title: 'ยืนยันการลบรายการยา',
        text: `คุณต้องการลบรายการยาที่เลือก ${selectedItemIndexes.size} รายการใช่หรือไม่ ข้อมูลจะไม่สามารถกู้คืนได้`,
        confirmText: 'ลบ'
      }
    );
  });
  modalItemDeleteAllBtn?.addEventListener('click', () => {
    if (!items.length) return;
    openDeleteModal(
      'items-all',
      [],
      {
        title: 'ยืนยันการลบรายการยา',
        text: 'คุณต้องการลบรายการยาทั้งหมดในล็อตนี้ใช่หรือไม่ ข้อมูลจะไม่สามารถกู้คืนได้',
        confirmText: 'ลบ'
      }
    );
  });
  modalItemsCheckAll?.addEventListener('change', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    selectedItemIndexes.clear();
    if (target.checked) {
      items.forEach((_, index) => selectedItemIndexes.add(index));
    }
    renderItems();
  });
  deleteLotBtn?.addEventListener('click', async () => {
    if (!editingLotId) return;
    openDeleteModal(
      'lot-single',
      [editingLotId],
      {
        title: 'ยืนยันการลบ',
        text: `คุณต้องการลบล็อตยา ${editingLotNo || '-'} ใช่หรือไม่ ข้อมูลจะไม่สามารถกู้คืนได้`,
        confirmText: 'ลบ'
      }
    );
  });

  addRowBtn?.addEventListener('click', () => {
    items.push(createEmptyItem());
    renderItems();
  });

  replenishPanelBody?.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const trigger = target.closest('[data-replenish-add]');
    if (!trigger) return;
    const medicineId = String(trigger.getAttribute('data-replenish-add') || '').trim();
    openReplenishModalByMedicine(medicineId);
  });

  refreshBtn?.addEventListener('click', resetFilters);
  stockDateFilterInput?.addEventListener('change', renderStockTable);
  stockDateFilterInput?.addEventListener('input', renderStockTable);
  stockLotFilterInput?.addEventListener('input', renderStockTable);
  stockSortFieldSelect?.addEventListener('change', renderStockTable);
  stockSortDirectionBtn?.addEventListener('click', () => {
    sortDirection = sortDirection === 'desc' ? 'asc' : 'desc';
    syncSortDirectionButton();
    renderStockTable();
  });

  manageBtn?.addEventListener('click', () => {
    const isEditing = page.classList.toggle('edit-mode');
    if (!isEditing) clearSelection();
    else updateSelectedCount();
  });

  cancelEditBtn?.addEventListener('click', () => {
    page.classList.remove('edit-mode');
    clearSelection();
    renderStockTable();
  });

  deleteSelectedBtn?.addEventListener('click', () => {
    if (!selectedLotIds.size) return;
    openDeleteModal('selected');
  });

  deleteAllBtn?.addEventListener('click', () => {
    if (!stockLots.length) return;
    openDeleteModal(
      'all',
      [],
      {
        title: 'ยืนยันการลบทั้งหมด',
        text: 'คุณต้องการลบล็อตยาทั้งหมดใช่หรือไม่ ข้อมูลจะไม่สามารถกู้คืนได้',
        confirmText: 'ลบ'
      }
    );
  });

  confirmStockDeleteBtn?.addEventListener('click', async () => {
    if (!pendingDeleteMode || !confirmStockDeleteBtn) return;
    confirmStockDeleteBtn.disabled = true;
    try {
      if (pendingDeleteMode === 'selected') {
        const ids = pendingDeleteIds.length ? pendingDeleteIds : [...selectedLotIds];
        if (!ids.length) {
          closeDeleteModal();
          return;
        }
        await requestDelete('selected', ids);
        removeLotsFromState(ids);
        ids.forEach((id) => selectedLotIds.delete(String(id)));
      } else if (pendingDeleteMode === 'all') {
        await requestDelete('all');
        stockLots.splice(0, stockLots.length);
        selectedLotIds.clear();
      } else if (pendingDeleteMode === 'lot-single') {
        const ids = pendingDeleteIds.map((id) => String(id));
        if (!ids.length) {
          closeDeleteModal();
          return;
        }
        await requestDelete('selected', ids);
        removeLotsFromState(ids);
        ids.forEach((id) => selectedLotIds.delete(String(id)));
        if (editingLotId && ids.includes(String(editingLotId))) closeModal();
        if (infoModalLotId && ids.includes(String(infoModalLotId))) closeStockInfoModal();
      } else if (pendingDeleteMode === 'items-selected') {
        const indexSet = new Set(
          pendingDeleteIds
            .map((value) => Number(value))
            .filter((value) => Number.isInteger(value) && value >= 0)
        );
        items = items.filter((_, index) => !indexSet.has(index));
        if (!items.length) items = [createEmptyItem()];
        selectedItemIndexes.clear();
        renderItems();
      } else if (pendingDeleteMode === 'items-all') {
        items = [createEmptyItem()];
        selectedItemIndexes.clear();
        renderItems();
        setModalItemEditMode(false);
      } else if (pendingDeleteMode === 'item-single') {
        const index = Number(pendingDeleteIds[0]);
        if (Number.isInteger(index) && index >= 0 && index < items.length) {
          items.splice(index, 1);
        }
        if (!items.length) items = [createEmptyItem()];
        selectedItemIndexes.clear();
        renderItems();
      }
      closeDeleteModal();
      renderStockTable();
    } catch (err) {
      window.alert(err.message || 'ลบล็อตยาไม่สำเร็จ กรุณาลองใหม่');
    } finally {
      confirmStockDeleteBtn.disabled = false;
    }
  });

  getHeaderSelectAllCheckbox()?.addEventListener('change', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    const visibleLots = getVisibleStockLots();
    if (target.checked) visibleLots.forEach((lot) => selectedLotIds.add(String(lot._id)));
    else visibleLots.forEach((lot) => selectedLotIds.delete(String(lot._id)));
    renderStockTable();
  });

  itemsBody.addEventListener('change', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (target.classList.contains('modal-item-row-check')) {
      const index = Number(target.getAttribute('data-index'));
      if (Number.isNaN(index)) return;
      if (target instanceof HTMLInputElement && target.checked) selectedItemIndexes.add(index);
      else selectedItemIndexes.delete(index);
      updateModalItemSelectionUI();
      return;
    }
    const index = Number(target.getAttribute('data-index'));
    if (Number.isNaN(index) || !items[index]) return;

    if (target.classList.contains('row-medicine')) {
      const medicine = allMedicines.find((med) => String(med?._id || '') === String(target.value || ''));
      items[index].medicineId = target.value;
      items[index].medicineType = medicine?.medicineType || '-';
      const typeCell = target.closest('tr')?.querySelector('.row-type');
      if (typeCell) typeCell.textContent = items[index].medicineType;
    }

    if (target.classList.contains('row-expiry')) items[index].expiryDate = target.value;
    if (target.classList.contains('row-price')) items[index].unitCost = Number(target.value || 0);
    if (target.classList.contains('row-qty')) {
      items[index].qty = Math.max(1, Number(target.value || 1));
      target.value = String(items[index].qty);
    }

    const totalCell = itemsBody.querySelector(`.row-total[data-index="${index}"]`);
    if (totalCell) totalCell.textContent = `${formatPrice(calcRowTotal(items[index]))} บาท`;
    updateSummary();
  });

  itemsBody.addEventListener('click', (event) => {
    const target = event.target;
    const button = target.closest('.row-remove');
    if (!button) return;
    const index = Number(button.getAttribute('data-index'));
    if (Number.isNaN(index)) return;
    openDeleteModal(
      'item-single',
      [index],
      {
        title: 'ยืนยันการลบรายการยา',
        text: 'คุณต้องการลบรายการยานี้ใช่หรือไม่ ข้อมูลจะไม่สามารถกู้คืนได้',
        confirmText: 'ลบ'
      }
    );
  });

  stockTableBody.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    const row = target.closest('tr[data-lot-id]');
    if (!row) return;
    const lotId = String(row.getAttribute('data-lot-id') || '');

    if (target.closest('[data-row-delete]')) {
      openDeleteModal('selected', [lotId]);
      return;
    }

    if (target.closest('[data-row-edit]')) {
      const lot = stockLots.find((item) => String(item?._id || '') === lotId);
      if (!lot) return;
      openEditModal(lot);
      return;
    }

    if (target.closest('.row-check')) return;

    if (page.classList.contains('edit-mode')) {
      if (selectedLotIds.has(lotId)) selectedLotIds.delete(lotId);
      else selectedLotIds.add(lotId);
      renderStockTable();
      return;
    }

    const lot = stockLots.find((item) => String(item._id) === lotId);
    if (!lot) return;
    openStockInfoModal(lot);
  });

  stockTableBody.addEventListener('change', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    if (!target.classList.contains('row-check')) return;

    const row = target.closest('tr[data-lot-id]');
    if (!row) return;
    const lotId = String(row.getAttribute('data-lot-id') || '');
    if (target.checked) selectedLotIds.add(lotId);
    else selectedLotIds.delete(lotId);
    row.classList.toggle('is-selected', target.checked);
    updateSelectedCount();
    syncHeaderCheckboxState();
  });

  saveBtn?.addEventListener('click', saveStockLot);
  window.addEventListener('resize', syncReplenishPanelHeight);

  syncSortDirectionButton();
  updateSelectedCount();
  renderStockTable();
})();

