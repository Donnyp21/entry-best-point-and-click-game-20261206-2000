// scene.js — the painted lamp room: an arched window over a storm sea, a
// brass lamp for the focal point, Mara the keeper in her red oilskin.
// The static layer (walls, sea, furniture) is pre-rendered once per story
// state; only rain, waves, flame, glow and Mara animate per frame.
import { HOTSPOTS } from './hotspots.js';

export const FLOOR_Y = 600;
const W = 1280;
const H = 720;

let staticCanvas = null;
let staticKey = '';

function stateKey(state) {
  return `${state.lamp}|${state.chest}|${state.wick}`;
}

function makeCanvas() {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  return c;
}

// ---- helpers -----------------------------------------------------------

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

// deterministic pseudo-random from an index (stable rain, stable waves)
function rand(i) {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

// ---- static layer ------------------------------------------------------

function paintStatic(state) {
  const c = makeCanvas();
  const ctx = c.getContext('2d');

  // Interior walls: cold stone, darker toward the edges.
  const wall = ctx.createLinearGradient(0, 0, W, 0);
  wall.addColorStop(0, '#2a2f4a');
  wall.addColorStop(0.5, '#3a4066');
  wall.addColorStop(1, '#262b45');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, W, H);

  // Stone courses.
  ctx.strokeStyle = 'rgba(12, 14, 30, 0.55)';
  ctx.lineWidth = 2;
  for (let y = 40; y < FLOOR_Y; y += 56) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  for (let row = 0; row < 11; row++) {
    const y = 40 + row * 56;
    const off = (row % 2) * 90;
    for (let x = off; x < W; x += 180) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 56); ctx.stroke();
    }
  }

  paintWindow(ctx, state);
  paintWallProps(ctx);
  paintFloor(ctx);
  paintRadio(ctx, state);
  paintChest(ctx, state);
  if (state.lamp === 'lit') paintLamplight(ctx);

  return c;
}

function paintWindow(ctx, state) {
  // Arched window: the sea view. Frame first, sky and sea clipped inside.
  const x0 = 440, x1 = 840, top = 66, bottom = 436;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0, bottom);
  ctx.lineTo(x0, 200);
  ctx.arc(640, 200, 200, Math.PI, 0);
  ctx.lineTo(x1, bottom);
  ctx.closePath();
  ctx.clip();

  // Dusk sky: bruised purple down to a burning orange horizon.
  const sky = ctx.createLinearGradient(0, top, 0, 330);
  sky.addColorStop(0, '#1c1440');
  sky.addColorStop(0.45, '#4a2a5e');
  sky.addColorStop(0.75, '#b35a2e');
  sky.addColorStop(1, '#e08a3c');
  ctx.fillStyle = sky;
  ctx.fillRect(x0, top, x1 - x0, 340);

  // Low sun, half-drowned in cloud.
  const sun = ctx.createRadialGradient(700, 300, 4, 700, 300, 90);
  sun.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
  sun.addColorStop(0.5, 'rgba(255, 150, 70, 0.5)');
  sun.addColorStop(1, 'rgba(255, 150, 70, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(x0, top, x1 - x0, 340);

  // Storm clouds, heavy and dark.
  ctx.fillStyle = 'rgba(28, 20, 48, 0.9)';
  for (let i = 0; i < 7; i++) {
    const cx = x0 + 20 + rand(i) * 360;
    const cy = top + 16 + rand(i + 20) * 90;
    ellipse(ctx, cx, cy, 70 + rand(i + 40) * 60, 20 + rand(i + 60) * 14);
    ctx.fill();
  }

  // The storm sea.
  const sea = ctx.createLinearGradient(0, 300, 0, bottom);
  sea.addColorStop(0, '#274b5e');
  sea.addColorStop(1, '#0e2433');
  ctx.fillStyle = sea;
  ctx.fillRect(x0, 300, x1 - x0, bottom - 300);

  // Wave crests, static base (the shimmer animates on top).
  ctx.strokeStyle = 'rgba(190, 220, 235, 0.5)';
  ctx.lineWidth = 3;
  for (let r = 0; r < 4; r++) {
    const y = 322 + r * 28;
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 20) {
      const yy = y + Math.sin(x / 55 + r * 2.1) * 5;
      if (x === x0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // A distant ship, small against the storm — the reason the light matters.
  ctx.fillStyle = '#10131f';
  ctx.fillRect(508, 316, 46, 8);
  ctx.fillRect(528, 296, 4, 20);
  ctx.fillRect(512, 306, 10, 4);
  ctx.restore();

  // Stone arch frame and mullions.
  ctx.strokeStyle = '#191d33';
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(x0, bottom);
  ctx.lineTo(x0, 200);
  ctx.arc(640, 200, 200, Math.PI, 0);
  ctx.lineTo(x1, bottom);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(242, 217, 140, 0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x0 + 13, bottom);
  ctx.lineTo(x0 + 13, 200);
  ctx.arc(640, 200, 187, Math.PI, 0);
  ctx.lineTo(x1 - 13, bottom);
  ctx.stroke();
  // Mullion cross.
  ctx.strokeStyle = '#191d33';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(640, 66); ctx.lineTo(640, bottom); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x0, 300); ctx.lineTo(x1, 300); ctx.stroke();

  // The brass lamp hangs in the window: the room's focal point.
  paintLamp(ctx, state);
}

function paintLamp(ctx, state) {
  const cx = 640, cy = 265;
  // Hanging chain and rod.
  ctx.strokeStyle = '#6b5a2e';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx, 66); ctx.lineTo(cx, cy - 78); ctx.stroke();
  // Brass housing.
  ctx.fillStyle = '#8a6a2a';
  ctx.beginPath(); ctx.moveTo(cx - 34, cy - 78); ctx.lineTo(cx + 34, cy - 78); ctx.lineTo(cx + 22, cy - 58); ctx.lineTo(cx - 22, cy - 58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8842f';
  ctx.fillRect(cx - 40, cy - 58, 80, 10);
  // Glass chamber.
  const glass = state.lamp === 'lit' ? 'rgba(255, 224, 140, 0.95)' : (state.lamp === 'oiled' ? 'rgba(210, 190, 130, 0.55)' : 'rgba(70, 78, 96, 0.85)');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy - 48);
  ctx.lineTo(cx + 34, cy - 48);
  ctx.lineTo(cx + 26, cy + 42);
  ctx.lineTo(cx - 26, cy + 42);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a4213';
  ctx.lineWidth = 4;
  ctx.stroke();
  // Wick stub / flame core.
  if (state.lamp === 'lit') {
    ctx.fillStyle = '#fff3b0';
    ellipse(ctx, cx, cy + 8, 12, 22);
    ctx.fill();
    ctx.fillStyle = '#ff9d2e';
    ellipse(ctx, cx, cy + 14, 7, 13);
    ctx.fill();
  } else {
    ctx.fillStyle = '#3a2f16';
    ctx.fillRect(cx - 3, cy + 18, 6, 22);
  }
  // Base and finial.
  ctx.fillStyle = '#8a6a2a';
  ctx.fillRect(cx - 30, cy + 42, 60, 9);
  ctx.beginPath(); ctx.arc(cx, cy + 58, 7, 0, Math.PI * 2); ctx.fill();
}

function paintWallProps(ctx) {
  // A pinned chart of the coast, left wall.
  ctx.save();
  ctx.translate(120, 170);
  ctx.rotate(-0.03);
  ctx.fillStyle = '#d8c49a';
  ctx.fillRect(0, 0, 120, 150);
  ctx.strokeStyle = '#8a6a2a';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, 120, 150);
  ctx.strokeStyle = '#5a4a2a';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(10, 110); ctx.quadraticCurveTo(50, 60, 110, 90); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(20, 40); ctx.lineTo(95, 55); ctx.stroke();
  ctx.fillStyle = '#a03030';
  ctx.beginPath(); ctx.arc(58, 88, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Coiled rope, right wall.
  ctx.strokeStyle = '#9a7d4a';
  ctx.lineWidth = 9;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(1150, 210, 34 - i * 9, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.strokeStyle = '#6b5a2e';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(1150, 176); ctx.lineTo(1150, 150); ctx.stroke();

  // A tin mug on the sill.
  ctx.fillStyle = '#7d8aa8';
  ctx.fillRect(856, 408, 26, 28);
  ctx.strokeStyle = '#4a5468';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(886, 422, 8, -Math.PI / 2, Math.PI / 2); ctx.stroke();
}

function paintFloor(ctx) {
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, H);
  floor.addColorStop(0, '#4a3624');
  floor.addColorStop(1, '#2c1f14');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);
  ctx.strokeStyle = 'rgba(20, 12, 6, 0.6)';
  ctx.lineWidth = 2;
  for (let y = FLOOR_Y + 28; y < H; y += 30) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  for (let x = 120; x < W; x += 240) {
    ctx.beginPath(); ctx.moveTo(x, FLOOR_Y); ctx.lineTo(x - 30, H); ctx.stroke();
  }
}

function paintRadio(ctx, state) {
  // Small table.
  ctx.fillStyle = '#5a4026';
  ctx.fillRect(180, 500, 150, 12);
  ctx.fillRect(192, 512, 12, 88);
  ctx.fillRect(306, 512, 12, 88);
  // Wooden radio box.
  ctx.fillStyle = '#6e4a22';
  roundRect(ctx, 200, 428, 110, 72, 8);
  ctx.fill();
  ctx.strokeStyle = '#3d2a12';
  ctx.lineWidth = 3;
  roundRect(ctx, 200, 428, 110, 72, 8);
  ctx.stroke();
  // Speaker grille.
  ctx.fillStyle = '#2c1e0e';
  ctx.beginPath(); ctx.arc(232, 464, 20, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 1.5;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(214, 464 + i * 7); ctx.lineTo(250, 464 + i * 7); ctx.stroke();
  }
  // Tuning dial, glowing faintly when the voice is in the air.
  ctx.fillStyle = state.radioHeard ? '#e8c25a' : '#d8c49a';
  ctx.beginPath(); ctx.arc(286, 452, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a2020';
  ctx.beginPath(); ctx.moveTo(286, 452); ctx.lineTo(286, 442); ctx.lineTo(294, 452); ctx.closePath(); ctx.fill();
  // Antenna.
  ctx.strokeStyle = '#b8bcc8';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(300, 428); ctx.lineTo(342, 356); ctx.stroke();
  ctx.fillStyle = '#e8c25a';
  ctx.beginPath(); ctx.arc(342, 356, 4, 0, Math.PI * 2); ctx.fill();
}

function paintChest(ctx, state) {
  const x = 960, y = 520, w = 150, h = 80;
  // Body.
  ctx.fillStyle = '#5a3a1e';
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.strokeStyle = '#2e1c0c';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 6);
  ctx.stroke();
  // Brass bands.
  ctx.fillStyle = '#a8842f';
  ctx.fillRect(x + 18, y, 10, h);
  ctx.fillRect(x + w - 28, y, 10, h);
  // Lid: closed, or swung open.
  if (state.chest === 'open') {
    ctx.fillStyle = '#6e4a22';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 46, y - 62);
    ctx.lineTo(x + 30, y - 78);
    ctx.lineTo(x + 76, y - 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2e1c0c';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Empty dark inside, wick already taken.
    ctx.fillStyle = '#140f08';
    ctx.fillRect(x + 8, y + 6, w - 16, 26);
  } else {
    ctx.fillStyle = '#6e4a22';
    roundRect(ctx, x - 4, y - 22, w + 8, 30, 12);
    ctx.fill();
    ctx.strokeStyle = '#2e1c0c';
    ctx.lineWidth = 3;
    roundRect(ctx, x - 4, y - 22, w + 8, 30, 12);
    ctx.stroke();
    // Brass keyhole.
    ctx.fillStyle = '#e8c25a';
    ctx.beginPath(); ctx.arc(x + w / 2, y + 34, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2e1c0c';
    ctx.beginPath(); ctx.arc(x + w / 2, y + 32, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x + w / 2 - 2, y + 34, 4, 10);
  }
}

function paintLamplight(ctx) {
  // Warm light spilling from the lit lamp across the room.
  const glow = ctx.createRadialGradient(640, 265, 20, 640, 265, 520);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.42)');
  glow.addColorStop(0.55, 'rgba(255, 190, 90, 0.16)');
  glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  // Light beams through the window mullions.
  ctx.fillStyle = 'rgba(255, 220, 140, 0.10)';
  ctx.beginPath();
  ctx.moveTo(560, 300); ctx.lineTo(720, 300); ctx.lineTo(820, FLOOR_Y); ctx.lineTo(460, FLOOR_Y);
  ctx.closePath();
  ctx.fill();
}

// ---- dynamic layer + Mara ------------------------------------------------

export function drawScene(ctx, state, t, mara, focusedId) {
  const key = stateKey(state);
  if (!staticCanvas || staticKey !== key) {
    staticCanvas = paintStatic(state);
    staticKey = key;
  }
  ctx.drawImage(staticCanvas, 0, 0);

  // Lightning: a rare, brief flash over the sea.
  const cycle = t % 9000;
  if (cycle < 140) {
    ctx.fillStyle = `rgba(220, 230, 255, ${0.22 * (1 - cycle / 140)})`;
    ctx.fillRect(440, 66, 400, 370);
  }

  // Rain inside the window.
  ctx.strokeStyle = 'rgba(200, 220, 245, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 46; i++) {
    const rx = 452 + rand(i) * 376;
    const speed = 0.55 + rand(i + 100) * 0.5;
    const ry = 80 + ((t * speed + rand(i + 200) * 340) % 340);
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 6, ry + 16);
  }
  ctx.stroke();

  // Sea shimmer.
  ctx.strokeStyle = 'rgba(220, 240, 255, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let r = 0; r < 3; r++) {
    const y = 330 + r * 30 + Math.sin(t / 900 + r) * 3;
    for (let x = 452; x <= 828; x += 24) {
      const yy = y + Math.sin(x / 48 + t / 700 + r) * 4;
      if (x === 452) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
  }
  ctx.stroke();

  // Lamp flame flicker when lit.
  if (state.lamp === 'lit') {
    const f = Math.sin(t / 90) * 3 + Math.sin(t / 47) * 2;
    ctx.fillStyle = 'rgba(255, 243, 176, 0.9)';
    ellipse(ctx, 640 + f * 0.3, 273 + f * 0.2, 13 + f * 0.2, 24 + f * 0.4);
    ctx.fill();
  }

  drawHotspotGlow(ctx, t, focusedId);
  drawMara(ctx, mara, t);
}

function drawHotspotGlow(ctx, t, focusedId) {
  const pulse = 0.32 + 0.2 * Math.sin(t / 320);
  for (const h of HOTSPOTS) {
    const focused = h.id === focusedId;
    const alpha = focused ? 0.75 : pulse;
    ctx.strokeStyle = `rgba(242, 217, 140, ${alpha})`;
    ctx.lineWidth = focused ? 4 : 2.5;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.ellipse(h.x, h.y, h.radius, h.radius * 0.82, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Soft halo.
    const halo = ctx.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.radius + 26);
    halo.addColorStop(0, `rgba(255, 220, 130, ${focused ? 0.20 : 0.10})`);
    halo.addColorStop(1, 'rgba(255, 220, 130, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.ellipse(h.x, h.y, h.radius + 26, (h.radius + 26) * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMara(ctx, mara, t) {
  const x = mara.x;
  const bob = mara.walking ? Math.abs(Math.sin(t / 110)) * 4 : Math.sin(t / 900) * 1.5;
  const y = FLOOR_Y - bob;
  const dir = mara.dir; // 1 facing right, -1 facing left

  ctx.save();
  ctx.translate(x, y);

  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ellipse(ctx, 0, 2, 34, 8);
  ctx.fill();

  // Boots.
  ctx.fillStyle = '#2b1d12';
  ctx.fillRect(-14, -16, 12, 16);
  ctx.fillRect(3, -16, 12, 16);

  // Red oilskin coat: flared, silhouette-readable.
  ctx.fillStyle = '#a52a26';
  ctx.beginPath();
  ctx.moveTo(-20, -108);
  ctx.lineTo(20, -108);
  ctx.lineTo(30, -18);
  ctx.lineTo(-30, -18);
  ctx.closePath();
  ctx.fill();
  // Coat shading and belt.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(-20, -108, 8, 90);
  ctx.fillStyle = '#5a1a16';
  ctx.fillRect(-28, -52, 56, 7);
  ctx.fillStyle = '#e8c25a';
  ctx.fillRect(-4, -52, 8, 7);

  // Arms: one slightly out, holding nothing yet.
  ctx.strokeStyle = '#8e231f';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-16, -98); ctx.lineTo(-26, -58); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16, -98); ctx.lineTo(26 + dir * 4, -58); ctx.stroke();

  // Yellow scarf, end trailing behind.
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(-13, -116, 26, 12);
  ctx.beginPath();
  ctx.moveTo(-8, -108);
  ctx.lineTo(-8 - dir * 26, -96 + Math.sin(t / 300) * 3);
  ctx.lineTo(-8 - dir * 26, -88 + Math.sin(t / 300) * 3);
  ctx.lineTo(-2, -106);
  ctx.closePath();
  ctx.fill();

  // Head, hair bun, face in profile hint.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(0, -132, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e1c12';
  ctx.beginPath(); ctx.arc(-1, -136, 15, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.beginPath(); ctx.arc(-4, -150, 7, 0, Math.PI * 2); ctx.fill();
  // Hood rim of the oilskin.
  ctx.strokeStyle = '#a52a26';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, -132, 16, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();

  ctx.restore();
}
