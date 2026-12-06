// dialogue.js — typewriter dialogue and the NPC's memory: every line the
// keeper speaks depends on what has already happened, so re-reading a
// hotspot after the story moves on gives a different answer.
import { sound } from './sound.js';

// Snappy on purpose: ~14ms a character, and any click or Enter finishes
// the line at once. Pacing never leaves the player waiting.
const TYPE_MS_PER_CHAR = 14;

const box = document.getElementById('dialogue');
const textEl = document.getElementById('dialogue-text');
const speakerEl = document.getElementById('speaker');

let timer = null;
let fullText = '';
let onDone = null;

export function showDialogue(text, speaker = 'MARA', instant = false, done = null) {
  stopTyping();
  onDone = done;
  fullText = text;
  speakerEl.textContent = speaker;
  box.hidden = false;
  if (instant) {
    textEl.textContent = text;
    return;
  }
  textEl.textContent = '';
  let i = 0;
  timer = window.setInterval(() => {
    i += 2; // two characters a tick keeps the crawl brisk
    textEl.textContent = fullText.slice(0, i);
    if (i % 8 === 0) sound.click();
    if (i >= fullText.length) {
      stopTyping();
      if (onDone) { const cb = onDone; onDone = null; cb(); }
    }
  }, TYPE_MS_PER_CHAR);
}

export function completeDialogue() {
  if (timer !== null) {
    stopTyping();
    textEl.textContent = fullText;
    if (onDone) { const cb = onDone; onDone = null; cb(); }
    return true;
  }
  return false;
}

export function hideDialogue() {
  stopTyping();
  box.hidden = true;
  textEl.textContent = '';
}

export function dialogueVisible() { return !box.hidden; }
export function dialogueTyping() { return timer !== null; }

function stopTyping() {
  if (timer !== null) { window.clearInterval(timer); timer = null; }
}

// The keeper's lines, keyed by hotspot and story state. Mara remembers.
export function examineLine(hotspotId, state) {
  switch (hotspotId) {
    case 'lamp':
      if (state.lamp === 'lit') return 'She burns bright. Gull Rock is back on the charts — the ships will see us tonight.';
      if (state.lamp === 'oiled') return 'Oil is in. But the wick is burnt to a stub. I need a fresh one before she will catch.';
      if (state.wick) return 'The wick is ready, but the reservoir is dry as bone. Oil first, then the flame.';
      return 'The lamp is bone dry. No oil, no wick — no light for the ships tonight.';
    case 'radio':
      if (!state.radioHeard) return 'Only static. Wait — a voice, thin as thread, cutting through the storm…';
      return 'Only static now. The voice said its piece and went back to the sea.';
    case 'chest':
      if (state.chest === 'open') return 'Open. It smells of cedar and old storms. The spare wick is already in my hand.';
      return 'Locked tight. The brass keyhole winks at me, smug as a gull.';
    default:
      return 'Nothing to say about that.';
  }
}

export function radioHintLine() {
  return '\u201C\u2026keeper, the key turns twice, mind you. Twice, then the chest gives up its ghosts\u2026\u201D \u2014 then the voice is gone, and only the storm is left.';
}

export const INTRO_LINE =
  'Another night, another storm. The lamp is out \u2014 and the ships are coming in.';

export const CHEST_OPEN_LINE =
  'Click \u2014 click. Twice, just like the voice said. Inside: a spare wick, coiled like a sleeping snake.';

export const LAMP_OILED_LINE =
  'Oil glugs into the reservoir. Now \u2014 a wick.';

export const LAMP_LIT_LINE =
  'Wick in. Match struck. The dark steps back \u2014 THE LIGHT IS BACK.';

export const WIN_SUB = 'Gull Rock shines again. The ships find their way home.';
export const LOSE_SUB = 'Eight mistakes, and the storm kept count. The light is gone.';
