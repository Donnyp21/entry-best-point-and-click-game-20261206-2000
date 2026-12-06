// puzzle.js — the story's state machine: one chain, dictated by the story
// (oil, then a hint, then the key, then the wick, then the flame), plus the
// storm meter: eight wrong item-uses and the storm takes the light.
import { showDialogue, examineLine, radioHintLine, CHEST_OPEN_LINE, LAMP_OILED_LINE, LAMP_LIT_LINE, WIN_SUB, LOSE_SUB } from './dialogue.js';
import { sound } from './sound.js';

export const MAX_WRONG = 8;

export function freshState() {
  return {
    lamp: 'dry', // 'dry' | 'oiled' | 'lit'
    chest: 'locked', // 'locked' | 'open'
    wick: false,
    radioHeard: false,
    wrong: 0,
    won: false,
    lost: false,
  };
}

export function isOver(state) { return state.won || state.lost; }

const WRONG_LINES = {
  'oil-lamp': 'Already oiled. It needs a wick now, not more oil.',
  'key-lamp': 'The key will not light anything. Wrong tool, Mara.',
  'oil-radio': 'Oil on the radio? I would drown the only voice out here.',
  'key-radio': 'The radio has no keyhole. It has static, and opinions.',
  'oil-chest': 'Oiling a locked chest. That is not how locks work.',
  'key-chest-open': 'Already open. The wick is in my hand.',
};

// Resolve one use of an inventory item on a hotspot. Returns true when the
// use advanced the story, false when it was a wrong use (storm grows).
export function useItem(state, itemId, hotspotId, ui) {
  if (isOver(state)) return false;

  if (itemId === 'oil' && hotspotId === 'lamp' && state.lamp === 'dry') {
    state.lamp = 'oiled';
    ui.markItemUsed('oil');
    sound.pour();
    showDialogue(LAMP_OILED_LINE);
    ui.refresh();
    return true;
  }
  if (itemId === 'key' && hotspotId === 'chest' && state.chest === 'locked') {
    state.chest = 'open';
    state.wick = true;
    ui.markItemUsed('key');
    sound.unlockChest();
    showDialogue(CHEST_OPEN_LINE);
    ui.refresh();
    return true;
  }

  // Everything else is a wrong use: the storm notices.
  state.wrong += 1;
  sound.wrong();
  const key = `${itemId}-${hotspotId}${hotspotId === 'chest' && state.chest === 'open' ? '-open' : ''}`;
  showDialogue(WRONG_LINES[key] || 'That does nothing. The storm laughs, somewhere far off.');
  ui.refresh();
  if (state.wrong >= MAX_WRONG) lose(state, ui);
  return false;
}

// Resolve a plain click (no item selected) on a hotspot.
export function examine(state, hotspotId, ui) {
  if (isOver(state)) return;

  if (hotspotId === 'radio' && !state.radioHeard) {
    state.radioHeard = true;
    sound.radioStatic();
    showDialogue(radioHintLine(), 'RADIO');
    ui.refresh();
    return;
  }
  if (hotspotId === 'lamp' && state.lamp === 'oiled' && state.wick) {
    lightLamp(state, ui);
    return;
  }
  if (hotspotId === 'lamp' && state.lamp === 'dry' && state.wick) {
    showDialogue('The wick is ready, but the reservoir is dry as bone. Oil first, then the flame.');
    return;
  }
  showDialogue(examineLine(hotspotId, state), hotspotId === 'radio' ? 'RADIO' : 'MARA');
}

function lightLamp(state, ui) {
  state.lamp = 'lit';
  state.won = true;
  sound.win();
  showDialogue(LAMP_LIT_LINE);
  ui.showBanner(true, 'THE LIGHT IS BACK', WIN_SUB);
  ui.refresh();
}

function lose(state, ui) {
  state.lost = true;
  sound.lose();
  showDialogue('The wind tears the words out of my mouth. The storm has taken the light.');
  ui.showBanner(false, 'THE STORM TOOK THE LIGHT', LOSE_SUB);
  ui.refresh();
}

export function restart(state, ui) {
  const next = freshState();
  Object.assign(state, next);
  ui.hideBanner();
  ui.refresh();
}
