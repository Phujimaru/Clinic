// features/imagePreview.js
import { $, show } from '../../utils/dom.js';

export function initImagePreview() {
  const fileInput = $('#medicineImage');
  const previewImg = $('#medicinePreview');
  if (!fileInput || !previewImg) return;

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];

    if (!file) {
      show(previewImg, false);
      previewImg.removeAttribute('src');
      return;
    }

    if (!file.type?.startsWith('image/')) {
      alert('กรุณาเลือกไฟล์รูปภาพเท่านั้น');
      fileInput.value = '';
      show(previewImg, false);
      previewImg.removeAttribute('src');
      return;
    }

    const url = URL.createObjectURL(file);
    previewImg.src = url;
    show(previewImg, true);
    previewImg.onload = () => URL.revokeObjectURL(url);
  });
}
