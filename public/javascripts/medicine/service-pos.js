(function () {
  const root = document.getElementById('service-pos-root');
  if (!root) return;

  const currency = (value) => Number(value || 0).toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  const cards = Array.from(root.querySelectorAll('[data-medicine-card]'));
  const searchInput = document.getElementById('serviceSearchInput');
  const typeFilterContainer = document.getElementById('serviceTypeFilter');
  const onlyLowBtn = document.getElementById('serviceOnlyLowBtn');
  const customerSection = document.getElementById('serviceCustomerSection');
  const cartSection = document.getElementById('serviceCartSection');
  const customerPill = document.getElementById('serviceCustomerPill');
  const cartList = document.getElementById('serviceCartList');
  const tenderedInput = document.getElementById('serviceTenderedInput');
  const subtotalText = document.getElementById('serviceSubtotalText');
  const grandTotalText = document.getElementById('serviceGrandTotalText');
  const changeText = document.getElementById('serviceChangeText');
  const clearCartBtn = document.getElementById('serviceClearCartBtn');
  const checkoutBtn = document.getElementById('serviceCheckoutBtn');
  const lockBanner = document.getElementById('serviceLockBanner');

  const firstNameInput = document.getElementById('serviceCustomerFirstName');
  const lastNameInput = document.getElementById('serviceCustomerLastName');
  const contactInput = document.getElementById('serviceCustomerContact');
  const confirmCustomerBtn = document.getElementById('serviceConfirmCustomerBtn');
  const resetCustomerBtn = document.getElementById('serviceResetCustomerBtn');
  const customerStatus = document.getElementById('serviceCustomerStatus');

  const confirmModal = document.getElementById('serviceConfirmModal');
  const confirmCheckoutBtn = document.getElementById('serviceConfirmCheckoutBtn');
  const closeConfirmModalNodes = Array.from(document.querySelectorAll('[data-close-confirm-modal]'));

  const cart = new Map();
  let activeType = 'all';
  let onlyLow = false;
  let isCustomerConfirmed = false;
  let isCompletingCheckout = false;

  const parsePositiveInt = (value, fallback = 1) => {
    const num = Math.floor(Number(value || 0));
    return num > 0 ? num : fallback;
  };

  const clampQtyByStock = (value, stockQty) => {
    const maxQty = Math.max(1, Math.floor(Number(stockQty || 0)));
    return Math.max(1, Math.min(maxQty, parsePositiveInt(value, 1)));
  };

  const escapeHtml = (value) => String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const getCustomerPayload = () => ({
    firstName: String(firstNameInput?.value || '').trim(),
    lastName: String(lastNameInput?.value || '').trim(),
    contact: String(contactInput?.value || '').trim()
  });

  const validateCustomer = () => {
    const customer = getCustomerPayload();
    if (!customer.firstName || !customer.lastName || !customer.contact) {
      return { ok: false, customer };
    }
    return { ok: true, customer };
  };

  const setServiceLocked = (locked) => {
    root.classList.toggle('is-locked', locked);
    if (lockBanner) lockBanner.hidden = !locked;
  };

  const setCustomerConfirmedState = (confirmed) => {
    isCustomerConfirmed = confirmed;
    root.classList.toggle('is-customer-confirmed', confirmed);
    if (customerSection) customerSection.hidden = confirmed;
    if (cartSection) cartSection.hidden = !confirmed;
  };

  const ensureCustomerConfirmed = () => {
    if (isCustomerConfirmed) return true;
    window.alert('กรุณายืนยันข้อมูลลูกค้าก่อนเลือกยา');
    return false;
  };

  const updateSummary = () => {
    let subtotal = 0;
    cart.forEach((item) => {
      subtotal += Number(item.qty || 0) * Number(item.price || 0);
    });

    const grandTotal = Math.max(0, subtotal);
    const tendered = Math.max(0, Number(tenderedInput?.value || 0));
    const change = Math.max(0, tendered - grandTotal);

    subtotalText.textContent = currency(subtotal);
    grandTotalText.textContent = currency(grandTotal);
    changeText.textContent = currency(change);
  };

  const syncFilters = () => {
    const keyword = String(searchInput?.value || '').trim().toLowerCase();
    cards.forEach((card) => {
      const name = String(card.dataset.name || '').toLowerCase();
      const type = String(card.dataset.type || '').toLowerCase();
      const isLow = card.dataset.low === '1';
      const matchedKeyword = !keyword || name.includes(keyword) || type.includes(keyword);
      const matchedType = activeType === 'all' || String(card.dataset.type || '') === activeType;
      const matchedLow = !onlyLow || isLow;
      card.style.display = matchedKeyword && matchedType && matchedLow ? '' : 'none';
    });
  };

  const renderCart = () => {
    if (!cart.size) {
      cartList.innerHTML = '<div class="service-cart-empty">ยังไม่มีรายการขาย เลือกยาทางซ้ายเพื่อเริ่ม</div>';
      updateSummary();
      return;
    }

    cartList.innerHTML = '';
    cart.forEach((item) => {
      const row = document.createElement('article');
      row.className = 'service-cart-item';
      row.setAttribute('data-cart-id', item.id);
      row.innerHTML = `
        <div class="service-cart-item-main">
          <div>
            <h4 class="service-cart-item-title">${escapeHtml(item.name)}</h4>
            <span class="service-cart-item-type">${escapeHtml(item.type || '-')}</span>
          </div>
          <button type="button" class="service-cart-remove" data-remove-item>ลบ</button>
        </div>
        <div class="service-cart-row">
          <label>
            จำนวน
            <input type="number" min="1" max="${item.stockQty}" value="${item.qty}" data-cart-field="qty">
          </label>
          <label>
            ราคาต่อหน่วย
            <input type="number" min="0" step="0.01" value="${Number(item.price || 0).toFixed(2)}" data-cart-field="price">
          </label>
        </div>
      `;
      cartList.appendChild(row);
    });

    updateSummary();
  };

  const setConfirmModalOpen = (open) => {
    if (!confirmModal) return;
    confirmModal.classList.toggle('is-open', open);
    confirmModal.setAttribute('aria-hidden', open ? 'false' : 'true');
  };

  const getGrandTotalValue = () => {
    let subtotal = 0;
    cart.forEach((item) => {
      subtotal += Number(item.qty || 0) * Number(item.price || 0);
    });
    return Math.max(0, subtotal);
  };

  const buildReceiptData = () => {
    const customer = getCustomerPayload();
    const now = new Date();
    const items = Array.from(cart.values()).map((item) => ({
      medicineId: item.id,
      name: item.name,
      type: item.type || '-',
      unit: item.unit || '',
      qty: Number(item.qty || 0),
      price: Number(item.price || 0),
      amount: Number(item.qty || 0) * Number(item.price || 0)
    }));

    const grandTotal = getGrandTotalValue();
    const tendered = Math.max(0, Number(tenderedInput?.value || 0));
    const change = Math.max(0, tendered - grandTotal);

    return {
      receiptNo: `RX-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`,
      createdAt: now.toISOString(),
      customer,
      items,
      summary: {
        grandTotal,
        tendered,
        change
      }
    };
  };

  const completeCheckout = async () => {
    if (isCompletingCheckout) return;
    isCompletingCheckout = true;

    const payload = {
      items: Array.from(cart.values()).map((item) => ({
        medicineId: item.id,
        quantity: Number(item.qty || 0)
      }))
    };

    if (checkoutBtn) checkoutBtn.disabled = true;

    try {
      const response = await fetch('/stock-medicine/dispense', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 409 && Array.isArray(data.shortages) && data.shortages.length) {
          const shortageText = data.shortages
            .map((row) => `- รหัสยา ${row.medicineId}: ขอ ${row.requested} เหลือ ${row.available}`)
            .join('\n');
          window.alert(`สต็อกไม่พอ:\n${shortageText}`);
        } else {
          window.alert(data.message || 'บันทึกรายการจ่ายยาไม่สำเร็จ');
        }
        return;
      }

      const receiptData = buildReceiptData();
      window.sessionStorage.setItem('serviceReceiptData', JSON.stringify(receiptData));
      window.location.href = '/medicines/service/receipt';
    } catch (_err) {
      window.alert('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    } finally {
      if (checkoutBtn) checkoutBtn.disabled = false;
      isCompletingCheckout = false;
    }
  };

  root.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    if (target.matches('[data-qty-step]')) {
      if (!ensureCustomerConfirmed()) return;
      const card = target.closest('[data-medicine-card]');
      if (!card) return;
      const qtyInput = card.querySelector('[data-qty-input]');
      if (!(qtyInput instanceof HTMLInputElement)) return;
      const stockQty = Math.max(1, Number(card.dataset.stock || 0));
      const step = Number(target.getAttribute('data-qty-step') || 0);
      const next = clampQtyByStock(parsePositiveInt(qtyInput.value, 1) + step, stockQty);
      qtyInput.value = String(next);
    }

    if (target.matches('[data-add-cart]')) {
      if (!ensureCustomerConfirmed()) return;
      const card = target.closest('[data-medicine-card]');
      if (!card) return;
      const id = String(card.dataset.medicineId || '').trim();
      if (!id) return;

      const qtyInput = card.querySelector('[data-qty-input]');
      const stockQty = Math.max(0, Number(card.dataset.stock || 0));
      const pickedQty = qtyInput instanceof HTMLInputElement
        ? clampQtyByStock(qtyInput.value, stockQty || 1)
        : 1;
      if (qtyInput instanceof HTMLInputElement) {
        qtyInput.value = String(pickedQty);
      }

      const basePrice = Math.max(0, Number(card.dataset.price || 0));
      const existing = cart.get(id);
      const nextQty = Math.min(stockQty, (existing ? existing.qty : 0) + pickedQty);
      if (nextQty <= 0) return;

      cart.set(id, {
        id,
        name: String(card.dataset.name || '-'),
        type: String(card.dataset.type || ''),
        unit: String(card.dataset.unit || ''),
        qty: nextQty,
        price: existing ? existing.price : basePrice,
        stockQty
      });
      renderCart();
    }

    if (target.matches('[data-remove-item]')) {
      if (!ensureCustomerConfirmed()) return;
      const itemNode = target.closest('[data-cart-id]');
      if (!itemNode) return;
      const id = String(itemNode.getAttribute('data-cart-id') || '').trim();
      if (!id) return;
      cart.delete(id);
      renderCart();
    }
  });

  cartList.addEventListener('input', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    if (!ensureCustomerConfirmed()) return;
    const field = target.getAttribute('data-cart-field');
    if (!field) return;

    const itemNode = target.closest('[data-cart-id]');
    if (!itemNode) return;
    const id = String(itemNode.getAttribute('data-cart-id') || '').trim();
    const item = cart.get(id);
    if (!item) return;

    if (field === 'qty') {
      item.qty = clampQtyByStock(target.value, item.stockQty);
      target.value = String(item.qty);
    }

    if (field === 'price') {
      item.price = Math.max(0, Number(target.value || 0));
    }

    cart.set(id, item);
    updateSummary();
  });

  searchInput?.addEventListener('input', syncFilters);

  typeFilterContainer?.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (!target.matches('[data-type-filter]')) return;
    activeType = String(target.getAttribute('data-type-filter') || 'all');
    Array.from(typeFilterContainer.querySelectorAll('[data-type-filter]')).forEach((node) => {
      node.classList.toggle('is-active', node === target);
    });
    syncFilters();
  });

  onlyLowBtn?.addEventListener('click', () => {
    onlyLow = !onlyLow;
    onlyLowBtn.classList.toggle('is-active', onlyLow);
    syncFilters();
  });

  tenderedInput?.addEventListener('input', updateSummary);

  root.addEventListener('input', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    if (!target.matches('[data-qty-input]')) return;
    const card = target.closest('[data-medicine-card]');
    if (!card) return;
    const stockQty = Math.max(1, Number(card.dataset.stock || 0));
    target.value = String(clampQtyByStock(target.value, stockQty));
  });

  confirmCustomerBtn?.addEventListener('click', () => {
    const result = validateCustomer();
    if (!result.ok) {
      window.alert('กรุณากรอกชื่อ นามสกุล และช่องทางการติดต่อให้ครบ');
      return;
    }

    setCustomerConfirmedState(true);
    setServiceLocked(false);
    if (customerPill) {
      customerPill.textContent = `ผู้ซื้อ: ${result.customer.firstName} ${result.customer.lastName} | ${result.customer.contact}`;
    }
    if (customerStatus) {
      customerStatus.textContent = `ยืนยันแล้ว: ${result.customer.firstName} ${result.customer.lastName} (${result.customer.contact})`;
      customerStatus.classList.add('is-success');
    }
  });

  resetCustomerBtn?.addEventListener('click', () => {
    setCustomerConfirmedState(false);
    setServiceLocked(true);
    if (customerPill) customerPill.textContent = '';
    cart.clear();
    renderCart();
    if (customerStatus) {
      customerStatus.textContent = 'ยังไม่ยืนยันข้อมูลลูกค้า';
      customerStatus.classList.remove('is-success');
    }
  });

  clearCartBtn?.addEventListener('click', () => {
    if (!ensureCustomerConfirmed()) return;
    cart.clear();
    renderCart();
  });

  checkoutBtn?.addEventListener('click', () => {
    if (!ensureCustomerConfirmed()) return;
    if (!cart.size) {
      window.alert('ยังไม่มีรายการยาในตะกร้า');
      return;
    }
    setConfirmModalOpen(true);
  });

  closeConfirmModalNodes.forEach((node) => {
    node.addEventListener('click', () => {
      setConfirmModalOpen(false);
    });
  });

  confirmCheckoutBtn?.addEventListener('click', () => {
    setConfirmModalOpen(false);
    completeCheckout();
  });

  setServiceLocked(true);
  setCustomerConfirmedState(false);
  syncFilters();
  renderCart();
})();
