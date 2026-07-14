/**
 * Tiny DOM component kit for glasses UI.
 *
 * These are factories returning plain DOM nodes — no virtual DOM, no state.
 * Interactive components come out focusable (`.focusable` + tabindex) so they
 * automatically participate in D-pad navigation. Styling lives in
 * `theme/lensmyth.css`; apps layer their own CSS on top.
 */

/**
 * Hyperscript-style element builder.
 * `el('p', { class: 'date', text: '—' })`
 * Props: `class`, `text`, `dataset`, `on<Event>` handlers; the rest become
 * attributes. Nullish children are skipped.
 * @param {string} tag
 * @param {Record<string, any>} [props]
 * @param {...(Node|string|null|undefined)} children
 * @returns {HTMLElement}
 */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else node.setAttribute(k, v);
  }
  node.append(...children.filter((c) => c != null));
  return node;
}

/**
 * Make any node participate in D-pad focus; `onSelect` fires on pinch.
 * @param {HTMLElement} node
 * @param {(e: Event) => void} [onSelect]
 * @returns {HTMLElement}
 */
export function focusable(node, onSelect) {
  node.classList.add('focusable');
  node.tabIndex = 0;
  if (onSelect) node.addEventListener('click', onSelect);
  return node;
}

/**
 * Screen header row: big title plus an optional right-side node.
 * @param {string} title
 * @param {Node|string} [right]
 * @returns {HTMLElement}
 */
export function header(title, right) {
  return el('header', { class: 'hud-header' }, el('h1', { text: title }), right);
}

/**
 * Menu card: glyph + label + sub-label. `autofocus: true` marks it as the
 * screen's initial focus target.
 */
export function card({ glyph, label, sub, onSelect, autofocus = false }) {
  const node = focusable(
    el(
      'li',
      { class: 'card' },
      el('span', { class: 'card-glyph', text: glyph ?? '' }),
      el('span', { class: 'card-label', text: label }),
      el('span', { class: 'card-sub', text: sub ?? '' }),
    ),
    onSelect,
  );
  if (autofocus) node.dataset.autofocus = '';
  return node;
}

/** Vertical card list. */
export function menu(...cards) {
  return el('ul', { class: 'menu' }, ...cards);
}

/** Pill button (the primary action style). */
export function button(label, onSelect, { autofocus = false } = {}) {
  const node = focusable(el('button', { class: 'action', type: 'button', text: label }), onSelect);
  if (autofocus) node.dataset.autofocus = '';
  return node;
}

/** Centered content column filling the screen. */
export function center(...children) {
  return el('div', { class: 'center' }, ...children);
}

/** Persistent bottom hint line ("Swipe to move · Pinch to select"). */
export function hint(text) {
  return el('footer', { class: 'hint', text });
}
