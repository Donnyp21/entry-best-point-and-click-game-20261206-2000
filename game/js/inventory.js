// inventory.js — the pack: exactly two objects, Oil Can and Brass Key.
// One click selects, a second click (or Esc) deselects. Used-up items dim
// but stay visible, so the strip always shows the same two objects.
export const ITEMS = [
  { id: 'oil', name: 'Oil Can', key: '1', svg: '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><path d="M6 14h14l4 12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" fill="#c9973f" stroke="#7a5a1d" stroke-width="1.5"/><path d="M20 14l8-6-2 4 3 2-4 2z" fill="#c9973f" stroke="#7a5a1d" stroke-width="1.5"/><rect x="10" y="8" width="6" height="6" rx="2" fill="#8a6a2a" stroke="#5a4213" stroke-width="1.5"/></svg>' },
  { id: 'key', name: 'Brass Key', key: '2', svg: '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><circle cx="10" cy="16" r="6" fill="none" stroke="#e8c25a" stroke-width="3.5"/><path d="M16 16h12M24 16v5M28 16v4" stroke="#e8c25a" stroke-width="3.5" stroke-linecap="round"/></svg>' },
];

const slotsEl = document.getElementById('slots');

let selectedId = null;
let usedIds = new Set();
let onSelect = null;

function render() {
  slotsEl.innerHTML = '';
  for (const item of ITEMS) {
    const el = document.createElement('div');
    el.className = 'slot' + (selectedId === item.id ? ' selected' : '') + (usedIds.has(item.id) ? ' used' : '');
    el.dataset.item = item.id;
    el.title = `${item.name} (press ${item.key})`;
    const icon = document.createElement('span');
    icon.className = 'icon';
    icon.innerHTML = item.svg;
    const label = document.createElement('span');
    label.textContent = item.name;
    el.appendChild(icon);
    el.appendChild(label);
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      toggle(item.id);
    });
    slotsEl.appendChild(el);
  }
}

export function initInventory(selectCallback) {
  onSelect = selectCallback;
  render();
}

export function toggle(itemId) {
  selectedId = selectedId === itemId ? null : itemId;
  render();
  if (onSelect) onSelect(selectedId);
}

export function selectByKey(key) {
  const item = ITEMS.find((i) => i.key === key);
  if (item) toggle(item.id);
}

export function select(itemId) {
  selectedId = itemId;
  render();
  if (onSelect) onSelect(selectedId);
}

export function deselect() {
  if (selectedId !== null) {
    selectedId = null;
    render();
    if (onSelect) onSelect(null);
  }
}

export function selectedItem() { return selectedId; }

export function markUsed(itemId) {
  usedIds.add(itemId);
  if (selectedId === itemId) selectedId = null;
  render();
}

export function resetInventory() {
  selectedId = null;
  usedIds = new Set();
  render();
}

export function itemName(itemId) {
  const item = ITEMS.find((i) => i.id === itemId);
  return item ? item.name : itemId;
}
