export const $ = (selector, root = document) => {
  if (!root || typeof root.querySelector !== 'function') return null;
  return root.querySelector(selector);
};

export const $$ = (selector, root = document) => {
  if (!root || typeof root.querySelectorAll !== 'function') return [];
  return Array.from(root.querySelectorAll(selector));
};

export const show = (element, visible) => {
  if (!element) return;
  element.hidden = !visible;
};

export const lockBodyScroll = (locked) => {
  document.body.style.overflow = locked ? 'hidden' : '';
};

export const delegate = (root, eventName, selector, handler) => {
  if (!root || typeof root.addEventListener !== 'function') return () => {};

  const listener = (event) => {
    if (!(event.target instanceof Element)) return;
    const matched = event.target.closest(selector);
    if (!matched || !root.contains(matched)) return;
    handler(event, matched);
  };

  root.addEventListener(eventName, listener);
  return () => root.removeEventListener(eventName, listener);
};
