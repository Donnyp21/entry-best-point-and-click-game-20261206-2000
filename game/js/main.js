// main.js — boot, game loop, input (mouse + keyboard), Mara's walk, the
// HUD wiring (chips, storm meter, cursor label, banners) and the ?shot=
// staging used for the entry's screenshots.
import { drawScene, FLOOR_Y } from './scene.js';
import { HOTSPOTS, hotspotAt, hotspotById, cursorLabelFor } from './hotspots.js';
import { showDialogue, completeDialogue, hideDialogue, dialogueTyping, dialogueVisible, INTRO_LINE, radioHintLine, CHEST_OPEN_LINE, LAMP_LIT_LINE, WIN_SUB, LOSE_SUB } from './dialogue.js';
import { initInventory, selectedItem, deselect, selectByKey, select, markUsed, resetInventory } from './inventory.js';
import { freshState, useItem, examine, restart, isOver, MAX_WRONG } from './puzzle.js';
import { sound } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const chipsEl = document.getElementById('chips');
const labelEl = document.getElementById('cursor-label');
const stormFill = document.getElementById('storm-fill');
const bannerEl = document.getElementById('banner');
const bannerTitle = document.getElementById('banner-title');
const bannerSub = document.getElementById('banner-sub');

const WALK_SPEED = 300; // px per second

const state = freshState();
const mara = { x: 640, dir: 1, walking: false, targetX: null, pending: null };
let focusedIndex = -1;
let hoverHotspot = null;
let lastFrame = performance.now();

// ---- HUD: chips ---------------------------------------------------------

const chipEls = new Map();
for (const h of HOTSPOTS) {
  const el = document.createElement('div');
  el.className = 'chip';
  el.textContent = h.name;
  el.style.left = `${h.chipX}px`;
  el.style.top = `${h.chipY}px`;
  chipsEl.appendChild(el);
  chipEls.set(h.id, el);
}

function refreshChips() {
  for (const h of HOTSPOTS) {
    chipEls.get(h.id).classList.toggle('focused', HOTSPOTS.indexOf(h) === focusedIndex);
  }
}

// ---- HUD: storm meter, banner ------------------------------------------

function refreshStorm() {
  const remaining = MAX_WRONG - state.wrong;
  stormFill.style.width = `${(remaining / MAX_WRONG) * 100}%`;
  stormFill.classList.toggle('low', remaining <= 3);
  stormFill.title = `${remaining} of ${MAX_WRONG} mistakes left before the storm wins`;
}

function showBanner(won, title, sub) {
  bannerTitle.textContent = title;
  bannerSub.textContent = sub;
  bannerEl.classList.toggle('lost', !won);
  bannerEl.hidden = false;
}

function hideBanner() { bannerEl.hidden = true; }

// The ui object the puzzle module calls back into.
const ui = {
  markItemUsed(id) { markUsed(id); },
  refresh() { refreshStorm(); },
  showBanner(won, title, sub) { showBanner(won, title, sub); },
  hideBanner() { hideBanner(); },
};

// ---- walking + interaction ----------------------------------------------

function walkTo(hotspot, action) {
  mara.targetX = hotspot.standX;
  mara.pending = { hotspot, action };
  mara.walking = true;
  mara.dir = hotspot.standX >= mara.x ? 1 : -1;
}

function arrive() {
  mara.walking = false;
  mara.targetX = null;
  const pending = mara.pending;
  mara.pending = null;
  if (!pending) return;
  if (isOver(state)) return;
  const { hotspot, action } = pending;
  if (action.type === 'examine') examine(state, hotspot.id, ui);
  else if (action.type === 'use') useItem(state, action.itemId, hotspot.id, ui);
}

function activateHotspot(hotspot) {
  if (isOver(state)) return;
  sound.unlock();
  const item = selectedItem();
  if (item) {
    deselect();
    walkTo(hotspot, { type: 'use', itemId: item });
  } else {
    walkTo(hotspot, { type: 'examine' });
  }
}

function doRestart() {
  restart(state, ui);
  resetInventory();
  hideDialogue();
  mara.x = 640;
  mara.dir = 1;
  mara.walking = false;
  mara.targetX = null;
  mara.pending = null;
  focusedIndex = -1;
  refreshChips();
  refreshStorm();
  showDialogue(INTRO_LINE);
}

// ---- input: mouse --------------------------------------------------------

function canvasPos(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) * (canvas.width / rect.width),
    y: (ev.clientY - rect.top) * (canvas.height / rect.height),
  };
}

canvas.addEventListener('mousemove', (ev) => {
  const p = canvasPos(ev);
  hoverHotspot = hotspotAt(p.x, p.y);
  if (hoverHotspot) {
    labelEl.textContent = cursorLabelFor(hoverHotspot, state, selectedItem());
    labelEl.style.left = `${ev.clientX - canvas.getBoundingClientRect().left}px`;
    labelEl.style.top = `${ev.clientY - canvas.getBoundingClientRect().top}px`;
    labelEl.hidden = false;
    canvas.style.cursor = 'pointer';
  } else {
    labelEl.hidden = true;
    canvas.style.cursor = 'default';
  }
});

canvas.addEventListener('mouseleave', () => {
  hoverHotspot = null;
  labelEl.hidden = true;
});

canvas.addEventListener('click', (ev) => {
  sound.unlock();
  if (dialogueTyping()) { completeDialogue(); return; }
  const p = canvasPos(ev);
  const hotspot = hotspotAt(p.x, p.y);
  if (hotspot) activateHotspot(hotspot);
});

document.getElementById('dialogue').addEventListener('click', () => {
  if (dialogueTyping()) completeDialogue();
});

// ---- input: keyboard -----------------------------------------------------

window.addEventListener('keydown', (ev) => {
  if (ev.key === 'Tab') {
    ev.preventDefault();
    focusedIndex = (focusedIndex + 1) % HOTSPOTS.length;
    refreshChips();
    sound.click();
  } else if (ev.key === 'Enter' || ev.key === ' ') {
    if (dialogueTyping()) { completeDialogue(); ev.preventDefault(); return; }
    if (focusedIndex >= 0) {
      ev.preventDefault();
      activateHotspot(HOTSPOTS[focusedIndex]);
    }
  } else if (ev.key === '1' || ev.key === '2') {
    selectByKey(ev.key);
    sound.pick();
  } else if (ev.key === 'Escape') {
    deselect();
  } else if (ev.key === 'r' || ev.key === 'R') {
    doRestart();
  }
});

// ---- game loop -----------------------------------------------------------

function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;

  if (mara.walking && mara.targetX !== null) {
    const dx = mara.targetX - mara.x;
    const step = WALK_SPEED * dt;
    if (Math.abs(dx) <= step) {
      mara.x = mara.targetX;
      arrive();
    } else {
      mara.x += Math.sign(dx) * step;
      mara.dir = Math.sign(dx);
      if (Math.random() < dt * 6) sound.step();
    }
  }

  drawScene(ctx, state, now, mara, focusedIndex >= 0 ? HOTSPOTS[focusedIndex].id : null);
  requestAnimationFrame(frame);
}

// ---- ?shot= staging (real renders of the game's own code) ----------------

function stageShot(shot) {
  if (!shot) return;
  if (shot === 'cover') {
    // Default state, intro line shown in full: scene + Mara + 3 hotspots +
    // a dialogue line + the two-object inventory, all at once. Mara stands
    // clear of the dialogue box (x 110-810) so she reads whole.
    mara.x = 920;
    mara.dir = -1;
    showDialogue(INTRO_LINE, 'MARA', true);
  } else if (shot === 'radio') {
    state.lamp = 'oiled';
    state.radioHeard = true;
    mara.x = 900;
    mara.dir = -1;
    showDialogue(radioHintLine(), 'RADIO', true);
  } else if (shot === 'chest') {
    state.chest = 'open';
    state.wick = true;
    mara.x = 950;
    showDialogue(CHEST_OPEN_LINE, 'MARA', true);
  } else if (shot === 'win') {
    state.lamp = 'lit';
    state.wick = true;
    state.chest = 'open';
    state.won = true;
    mara.x = 920;
    mara.dir = -1;
    showDialogue(LAMP_LIT_LINE, 'MARA', true);
    showBanner(true, 'THE LIGHT IS BACK', WIN_SUB);
  }
  refreshStorm();
}

// ---- boot ----------------------------------------------------------------

initInventory(() => { /* selection change: cursor label refreshes on mousemove */ });
refreshStorm();
refreshChips();

const params = new URLSearchParams(window.location.search);
stageShot(params.get('shot'));
if (!params.get('shot')) showDialogue(INTRO_LINE);

requestAnimationFrame(frame);

// Test hook: the play-test drives the real game through this, no shortcuts.
window.__game = {
  state,
  mara,
  activateHotspot: (id) => activateHotspot(hotspotById(id)),
  selectItem: (id) => select(id),
  restart: doRestart,
  dialogueVisible,
  dialogueText: () => document.getElementById('dialogue-text').textContent,
  bannerVisible: () => !bannerEl.hidden,
  bannerTitle: () => bannerTitle.textContent,
  stormRemaining: () => MAX_WRONG - state.wrong,
  inventoryCount: () => document.querySelectorAll('#slots .slot').length,
};
