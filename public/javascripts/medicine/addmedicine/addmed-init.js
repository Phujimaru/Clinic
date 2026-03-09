// javascripts/medicine/addmedicine/addmed-init.js

// utils
import { initCharCounters } from '../../utils/charcouter.js';

// feature: add medicine
import { initImagePreview } from './imagepreview.js';

// feature: medicine type modal
import { initTypeModal } from '../medtype/medtype-init.js';
import { initUnitModal } from '../medunit/medunit-init.js';
import { initBrandnameModal } from '../medbrandname/medbrandname-init.js';

// ---------- INIT ----------
document.addEventListener('DOMContentLoaded', () => {
  // count characters in form fields
  initCharCounters();

  initImagePreview();
  initTypeModal();
  initUnitModal();
  initBrandnameModal();
});
