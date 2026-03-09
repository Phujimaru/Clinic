const bindCounter = (field) => {
  if (!field || field.dataset.counterBound === 'true') return;

  const maxLength = Number(field.getAttribute('maxlength') || 0);
  if (!maxLength) return;

  const fieldRoot = field.closest('.field') || field.parentElement || document;
  const counter = fieldRoot.querySelector('.char-counter');
  if (!counter) return;

  const update = () => {
    const length = String(field.value || '').length;
    counter.textContent = `${length}/${maxLength}`;
  };

  field.addEventListener('input', update);
  field.dataset.counterBound = 'true';
  update();
};

export const initCharCounters = (root = document) => {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  const fields = root.querySelectorAll('input[maxlength], textarea[maxlength]');
  fields.forEach((field) => bindCounter(field));
};
