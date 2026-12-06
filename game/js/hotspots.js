// hotspots.js — the three usable hotspots: where they sit in the scene,
// where Mara stands to use them, and what the cursor promises.
export const HOTSPOTS = [
  {
    id: 'lamp',
    name: 'Brass Lamp',
    // the lamp fixture hanging in the middle of the arched window
    x: 640, y: 265, radius: 105,
    standX: 640,
    chipX: 640, chipY: 118,
  },
  {
    id: 'radio',
    name: 'Old Radio',
    // the wooden radio on its table, left wall
    x: 245, y: 468, radius: 85,
    standX: 330,
    chipX: 245, chipY: 368,
  },
  {
    id: 'chest',
    name: 'Sea-Chest',
    // the locked chest by the right wall
    x: 1035, y: 545, radius: 95,
    standX: 950,
    chipX: 1035, chipY: 420,
  },
];

export function hotspotAt(x, y) {
  for (const h of HOTSPOTS) {
    const dx = x - h.x;
    const dy = y - h.y;
    if (dx * dx + dy * dy <= h.radius * h.radius) return h;
  }
  return null;
}

export function hotspotById(id) {
  return HOTSPOTS.find((h) => h.id === id) || null;
}

// What the cursor label promises when hovering a hotspot.
export function cursorLabelFor(hotspot, state, selectedItem) {
  if (!hotspot) return '';
  if (selectedItem) {
    const itemName = selectedItem === 'oil' ? 'Oil Can' : 'Brass Key';
    return `Use ${itemName} on ${hotspot.name}`;
  }
  switch (hotspot.id) {
    case 'lamp':
      if (state.lamp === 'lit') return 'Admire Brass Lamp';
      if (state.lamp === 'oiled' && state.wick) return 'Light Brass Lamp';
      return 'Examine Brass Lamp';
    case 'radio':
      return state.radioHeard ? 'Listen to Old Radio' : 'Listen to Old Radio';
    case 'chest':
      return state.chest === 'open' ? 'Examine Sea-Chest' : 'Unlock Sea-Chest';
    default:
      return `Examine ${hotspot.name}`;
  }
}
