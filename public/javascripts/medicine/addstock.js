(() => {
  const itemsBody = document.getElementById('addStockItemsBody');
  const addRowBtn = document.getElementById('addStockAddRow');
  const saveBtn = document.getElementById('addStockSave');
  const summaryItems = document.getElementById('addStockSummaryItems');
  const summaryTotal = document.getElementById('addStockSummaryTotal');
  const lotNoInput = document.getElementById('addStockLotNo');
  const supplierInput = document.getElementById('addStockSupplier');
  const receivedAtInput = document.getElementById('addStockReceivedAt');

  if (!itemsBody || !saveBtn) return;

  const medicines = Array.isArray(window.__addStockMedicines) ? window.__addStockMedicines : [];
  const stockApiBase = window.__stockApiBase || '/stock-medicine';

  let items = [];

  const createItem = () => ({
    medicineId: '',
    medicineType: '-',
    expiryDate: '',
    unitCost: 0,
    quantity: 1,
  });

  const formatPrice = (value) => Number(value || 0).toLocaleString('th-TH');
  const rowTotal = (item) => Number(item.unitCost || 0) * Number(item.quantity || 0);

  const updateSummary = () => {
    const totalQty = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    const totalPrice = items.reduce((sum, item) => sum + rowTotal(item), 0);

    summaryItems.textContent = totalQty;
    summaryTotal.textContent = formatPrice(totalPrice);
  };

  const render = () => {
    itemsBody.innerHTML = '';

    items.forEach((item, index) => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${index + 1}</td>
        <td>
          <select class="row-medicine" data-index="${index}">
            <option value="">เลือกยา</option>
            ${medicines.map((med) => `
              <option value="${med._id}">${med.genericNameTh || med.genericNameEn || 'ไม่ระบุชื่อยา'}</option>
            `).join('')}
          </select>
        </td>
        <td class="row-type">${item.medicineType || '-'}</td>
        <td><input class="row-expiry" data-index="${index}" type="date" value="${item.expiryDate || ''}"></td>
        <td><input class="row-price" data-index="${index}" type="number" min="0" value="${item.unitCost || 0}"></td>
        <td><input class="row-qty" data-index="${index}" type="number" min="1" value="${item.quantity || 1}"></td>
        <td class="row-total" data-index="${index}">${formatPrice(rowTotal(item))} บาท</td>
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
  };

  const addRow = () => {
    items.push(createItem());
    render();
  };

  addRowBtn?.addEventListener('click', addRow);

  itemsBody.addEventListener('change', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    const index = Number(target.getAttribute('data-index'));
    if (Number.isNaN(index) || !items[index]) return;

    if (target.classList.contains('row-medicine')) {
      const medicine = medicines.find((med) => med._id === target.value);
      items[index].medicineId = target.value;
      items[index].medicineType = medicine?.medicineType || '-';
      const typeCell = target.closest('tr')?.querySelector('.row-type');
      if (typeCell) typeCell.textContent = items[index].medicineType;
    }

    if (target.classList.contains('row-expiry')) {
      items[index].expiryDate = target.value;
    }

    if (target.classList.contains('row-price')) {
      items[index].unitCost = Number(target.value || 0);
    }

    if (target.classList.contains('row-qty')) {
      items[index].quantity = Math.max(1, Number(target.value || 1));
      target.value = items[index].quantity;
    }

    const totalCell = itemsBody.querySelector(`.row-total[data-index="${index}"]`);
    if (totalCell) totalCell.textContent = `${formatPrice(rowTotal(items[index]))} บาท`;

    updateSummary();
  });

  itemsBody.addEventListener('click', (event) => {
    const button = event.target.closest('.row-remove');
    if (!button) return;

    const index = Number(button.getAttribute('data-index'));
    if (Number.isNaN(index)) return;

    items.splice(index, 1);
    if (!items.length) items.push(createItem());
    render();
  });

  saveBtn.addEventListener('click', async () => {
    const payloadItems = items
      .map((item) => ({
        medicineId: String(item.medicineId || '').trim(),
        quantity: Number(item.quantity || 0),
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
      const response = await fetch(`${stockApiBase}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lotNo: lotNoInput?.value || '',
          supplier: supplierInput?.value || '',
          receivedAt: receivedAtInput?.value || '',
          items: payloadItems
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.message || 'ไม่สามารถบันทึกล็อตยาได้');
      }

      window.location.href = '/medicines/stock';
    } catch (err) {
      window.alert(err.message || 'เกิดข้อผิดพลาดในการบันทึก');
    } finally {
      saveBtn.disabled = false;
    }
  });

  addRow();
})();
