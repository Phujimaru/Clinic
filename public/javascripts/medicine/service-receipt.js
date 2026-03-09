(function () {
  const payloadRaw = window.sessionStorage.getItem('serviceReceiptData');
  if (!payloadRaw) {
    window.alert('ไม่พบข้อมูลใบเสร็จ');
    window.location.href = '/medicines/service';
    return;
  }

  let receipt;
  try {
    receipt = JSON.parse(payloadRaw);
  } catch (_err) {
    window.alert('ข้อมูลใบเสร็จไม่ถูกต้อง');
    window.location.href = '/medicines/service';
    return;
  }

  const body = document.getElementById('receiptTableBody');
  const metaText = document.getElementById('receiptMetaText');
  const customerText = document.getElementById('receiptCustomerText');
  const grandTotalText = document.getElementById('receiptGrandTotalText');
  const tenderedText = document.getElementById('receiptTenderedText');
  const changeText = document.getElementById('receiptChangeText');
  const downloadBtn = document.getElementById('receiptDownloadBtn');

  const formatMoney = (value) => Number(value || 0).toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  const displayUnit = () => 'ชิ้น';

  const createdAt = new Date(receipt.createdAt || Date.now());
  const createdDateText = createdAt.toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  const createdTimeText = createdAt.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });

  metaText.textContent = `เลขที่ ${receipt.receiptNo || '-'} | วันที่ ${createdDateText} ${createdTimeText}`;
  customerText.textContent = `ผู้ซื้อ: ${receipt.customer?.firstName || '-'} ${receipt.customer?.lastName || '-'} | ติดต่อ: ${receipt.customer?.contact || '-'}`;

  const items = Array.isArray(receipt.items) ? receipt.items : [];
  if (!items.length) {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td colspan="4">ไม่พบรายการยา</td>';
    body.appendChild(tr);
  } else {
    items.forEach((item) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${String(item.name || '-')}</td>
        <td>${Number(item.qty || 0).toLocaleString('th-TH')} ${displayUnit()}</td>
        <td>${formatMoney(item.price)}</td>
        <td>${formatMoney(item.amount)}</td>
      `;
      body.appendChild(tr);
    });
  }

  grandTotalText.textContent = formatMoney(receipt.summary?.grandTotal);
  tenderedText.textContent = formatMoney(receipt.summary?.tendered);
  changeText.textContent = formatMoney(receipt.summary?.change);

  const downloadAsJpg = () => {
    const width = 1400;
    const pagePadding = 48;
    const cardX = pagePadding;
    const cardY = pagePadding;
    const cardWidth = width - (pagePadding * 2);
    const rowHeight = 52;
    const tableHeaderHeight = 46;
    const tableTop = cardY + 250;
    const summaryHeight = 162;
    const tableBodyHeight = Math.max(items.length, 1) * rowHeight;
    const cardHeight = (tableTop - cardY) + tableHeaderHeight + tableBodyHeight + summaryHeight + 48;
    const canvasHeight = cardY + cardHeight + pagePadding;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = canvasHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const roundedRect = (x, y, w, h, r) => {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + w - radius, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx.lineTo(x + w, y + h - radius);
      ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      ctx.lineTo(x + radius, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
    };

    const bgGradient = ctx.createLinearGradient(0, 0, width, canvasHeight);
    bgGradient.addColorStop(0, '#eef5ff');
    bgGradient.addColorStop(0.6, '#e7f0ff');
    bgGradient.addColorStop(1, '#ddebff');
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, width, canvasHeight);

    roundedRect(cardX, cardY, cardWidth, cardHeight, 26);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#d6e1f0';
    ctx.lineWidth = 2;
    ctx.stroke();

    const topBarGradient = ctx.createLinearGradient(cardX, 0, cardX + cardWidth, 0);
    topBarGradient.addColorStop(0, '#1e3a8a');
    topBarGradient.addColorStop(0.5, '#2563eb');
    topBarGradient.addColorStop(1, '#0ea5e9');
    ctx.fillStyle = topBarGradient;
    roundedRect(cardX, cardY, cardWidth, 8, 8);
    ctx.fill();

    ctx.fillStyle = '#0f3f72';
    ctx.font = '700 52px "Google Sans", "Noto Sans Thai", sans-serif';
    ctx.fillText('ใบเสร็จการจ่ายยา', cardX + 42, cardY + 88);

    const badgeText = receipt.receiptNo || '-';
    const badgePaddingX = 20;
    ctx.font = '600 24px "Google Sans", "Noto Sans Thai", sans-serif';
    const badgePrefix = 'เลขที่ ';
    const badgeSuffix = String(badgeText || '-');
    let badgeContent = `${badgePrefix}${badgeSuffix}`;
    const badgeTextWidth = ctx.measureText(badgeContent).width;
    const maxBadgeWidth = 360;
    const badgeWidth = Math.min(maxBadgeWidth, Math.ceil(badgeTextWidth + (badgePaddingX * 2)));
    const maxTextWidth = badgeWidth - (badgePaddingX * 2);
    if (ctx.measureText(badgeContent).width > maxTextWidth) {
      let shortCode = badgeSuffix;
      while (shortCode.length > 0 && ctx.measureText(`${badgePrefix}${shortCode}\u2026`).width > maxTextWidth) {
        shortCode = shortCode.slice(0, -1);
      }
      badgeContent = `${badgePrefix}${shortCode || '-'}\u2026`;
    }
    const badgeX = cardX + cardWidth - badgeWidth - 42;
    const badgeY = cardY + 40;
    roundedRect(badgeX, badgeY, badgeWidth, 52, 26);
    ctx.fillStyle = '#edf4ff';
    ctx.fill();
    ctx.strokeStyle = '#d2e4ff';
    ctx.stroke();
    ctx.fillStyle = '#1d4ed8';
    ctx.font = '600 24px "Google Sans", "Noto Sans Thai", sans-serif';
    ctx.fillText(badgeContent, badgeX + badgePaddingX, badgeY + 34);

    ctx.fillStyle = '#334155';
    ctx.font = '500 24px "Google Sans", "Noto Sans Thai", sans-serif';
    ctx.fillText(`วันที่ ${createdDateText} ${createdTimeText}`, cardX + 42, cardY + 145);
    ctx.fillText(`ผู้ซื้อ ${receipt.customer?.firstName || '-'} ${receipt.customer?.lastName || '-'} | ติดต่อ ${receipt.customer?.contact || '-'}`, cardX + 42, cardY + 190);

    const xName = cardX + 44;
    const xQty = cardX + cardWidth - 430;
    const xPrice = cardX + cardWidth - 270;
    const xAmount = cardX + cardWidth - 110;
    let y = tableTop + 30;

    ctx.fillStyle = '#e2ecfb';
    roundedRect(cardX + 26, y - 30, cardWidth - 52, tableHeaderHeight, 12);
    ctx.fill();
    ctx.fillStyle = '#1e3a8a';
    ctx.font = '700 22px "Google Sans", "Noto Sans Thai", sans-serif';
    ctx.fillText('รายการยา', xName, y);
    ctx.fillText('จำนวน', xQty, y);
    ctx.fillText('ราคา', xPrice, y);
    ctx.fillText('รวม', xAmount, y);
    y += 44;

    ctx.font = '500 22px "Google Sans", "Noto Sans Thai", sans-serif';
    ctx.fillStyle = '#0f172a';
    if (!items.length) {
      ctx.fillText('ไม่พบรายการยา', xName, y + 4);
      y += rowHeight;
    } else {
      items.forEach((item) => {
        ctx.fillText(String(item.name || '-').slice(0, 42), xName, y);
        ctx.fillText(`${Number(item.qty || 0).toLocaleString('th-TH')} ${displayUnit()}`, xQty, y);
        ctx.fillText(formatMoney(item.price), xPrice, y);
        ctx.fillText(formatMoney(item.amount), xAmount, y);
        y += rowHeight;
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cardX + 30, y - 24);
        ctx.lineTo(cardX + cardWidth - 30, y - 24);
        ctx.stroke();
      });
    }

    const summaryY = y + 28;
    const summaryX = cardX + cardWidth - 530;
    roundedRect(summaryX, summaryY, 490, 144, 16);
    ctx.fillStyle = '#f3f8ff';
    ctx.fill();
    ctx.strokeStyle = '#d6e4f8';
    ctx.stroke();

    ctx.fillStyle = '#0f3f72';
    ctx.font = '700 32px "Google Sans", "Noto Sans Thai", sans-serif';
    ctx.fillText(`ยอดสุทธิ ${formatMoney(receipt.summary?.grandTotal)} บาท`, summaryX + 22, summaryY + 44);
    ctx.font = '600 30px "Google Sans", "Noto Sans Thai", sans-serif';
    ctx.fillText(`รับเงิน ${formatMoney(receipt.summary?.tendered)} บาท`, summaryX + 22, summaryY + 88);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillText(`เงินทอน ${formatMoney(receipt.summary?.change)} บาท`, summaryX + 22, summaryY + 128);

    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/jpeg', 0.95);
    link.download = `${receipt.receiptNo || 'receipt'}.jpg`;
    link.click();
  };

  downloadBtn?.addEventListener('click', downloadAsJpg);
})();
