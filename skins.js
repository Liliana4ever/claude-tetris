'use strict';

const SKIN_STORAGE_KEY = 'tetris.skin';

const RETRO_COLORS = [
  null,
  '#4dd0e1', // I - cyan
  '#ffd54f', // O - yellow
  '#ba68c8', // T - purple
  '#81c784', // S - green
  '#e57373', // Z - red
  '#7986cb', // J - indigo
  '#ffb74d', // L - orange
];

const NEON_COLORS = [
  null,
  '#00e5ff',
  '#fff176',
  '#e040fb',
  '#00e676',
  '#ff1744',
  '#536dfe',
  '#ff9100',
];

const PASTEL_COLORS = [
  null,
  '#a7d8de',
  '#f6e2a3',
  '#d3b6dd',
  '#b8ddb8',
  '#f0b8b8',
  '#b8bfe8',
  '#f2ceac',
];

const PIXEL_COLORS = [
  null,
  '#4dd0e1',
  '#ffd54f',
  '#ba68c8',
  '#81c784',
  '#e57373',
  '#7986cb',
  '#ffb74d',
];

function drawRoundedRect(context, x, y, w, h, r) {
  context.beginPath();
  if (typeof context.roundRect === 'function') {
    context.roundRect(x, y, w, h, r);
  } else {
    context.moveTo(x + r, y);
    context.lineTo(x + w - r, y);
    context.quadraticCurveTo(x + w, y, x + w, y + r);
    context.lineTo(x + w, y + h - r);
    context.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    context.lineTo(x + r, y + h);
    context.quadraticCurveTo(x, y + h, x, y + h - r);
    context.lineTo(x, y + r);
    context.quadraticCurveTo(x, y, x + r, y);
    context.closePath();
  }
}

const SKINS = {
  retro: {
    name: 'Retro',
    colors: RETRO_COLORS,
    background: null,
    gridColor: '#22222e',
    drawBlock(context, x, y, colorIndex, size, alpha) {
      if (!colorIndex) return;
      const color = this.colors[colorIndex];
      context.globalAlpha = alpha ?? 1;
      context.fillStyle = color;
      context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
      // highlight
      context.fillStyle = 'rgba(255,255,255,0.12)';
      context.fillRect(x * size + 1, y * size + 1, size - 2, 4);
      context.shadowBlur = 0;
      context.shadowColor = 'transparent';
      context.globalAlpha = 1;
    },
  },

  neon: {
    name: 'Neon',
    colors: NEON_COLORS,
    background: '#000000',
    gridColor: '#111827',
    drawBlock(context, x, y, colorIndex, size, alpha) {
      if (!colorIndex) return;
      const color = this.colors[colorIndex];
      context.globalAlpha = alpha ?? 1;
      context.shadowColor = color;
      context.shadowBlur = 14;
      context.fillStyle = color;
      context.fillRect(x * size + 2, y * size + 2, size - 4, size - 4);
      // sharper inner core, drawn without shadow to keep it crisp
      context.shadowBlur = 0;
      context.shadowColor = 'transparent';
      context.strokeStyle = 'rgba(255,255,255,0.5)';
      context.lineWidth = 1;
      context.strokeRect(x * size + 2.5, y * size + 2.5, size - 5, size - 5);
      context.globalAlpha = 1;
    },
  },

  pastel: {
    name: 'Pastel',
    colors: PASTEL_COLORS,
    background: '#fdf6f0',
    gridColor: '#e8dfe0',
    drawBlock(context, x, y, colorIndex, size, alpha) {
      if (!colorIndex) return;
      const color = this.colors[colorIndex];
      context.globalAlpha = alpha ?? 1;
      const r = Math.max(2, size * 0.18);
      drawRoundedRect(context, x * size + 1.5, y * size + 1.5, size - 3, size - 3, r);
      context.fillStyle = color;
      context.fill();
      // soft highlight
      context.fillStyle = 'rgba(255,255,255,0.35)';
      drawRoundedRect(context, x * size + 3, y * size + 3, size - 6, (size - 6) * 0.35, r * 0.6);
      context.fill();
      context.shadowBlur = 0;
      context.shadowColor = 'transparent';
      context.globalAlpha = 1;
    },
  },

  pixel: {
    name: 'Pixel Art',
    colors: PIXEL_COLORS,
    background: null,
    gridColor: '#22222e',
    drawBlock(context, x, y, colorIndex, size, alpha) {
      if (!colorIndex) return;
      const color = this.colors[colorIndex];
      context.globalAlpha = alpha ?? 1;
      const px = x * size + 1;
      const py = y * size + 1;
      const s = size - 2;
      context.fillStyle = color;
      context.fillRect(px, py, s, s);

      // simple pixel/noise texture drawn with small contrasting squares
      context.fillStyle = 'rgba(0,0,0,0.18)';
      const cell = Math.max(2, Math.floor(s / 5));
      for (let ty = 0; ty < s; ty += cell * 2) {
        for (let tx = 0; tx < s; tx += cell * 2) {
          context.fillRect(px + tx, py + ty, cell, cell);
        }
      }
      context.fillStyle = 'rgba(255,255,255,0.2)';
      for (let ty = cell; ty < s; ty += cell * 2) {
        for (let tx = cell; tx < s; tx += cell * 2) {
          context.fillRect(px + tx, py + ty, cell, cell);
        }
      }

      // outline for a blocky pixel-art border
      context.strokeStyle = 'rgba(0,0,0,0.35)';
      context.lineWidth = 1;
      context.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);

      context.shadowBlur = 0;
      context.shadowColor = 'transparent';
      context.globalAlpha = 1;
    },
  },
};

let activeSkin = SKINS.retro;

function setSkin(name) {
  const skin = SKINS[name] || SKINS.retro;
  activeSkin = skin;
  try {
    localStorage.setItem(SKIN_STORAGE_KEY, name in SKINS ? name : 'retro');
  } catch (e) {
    // ignore storage errors (e.g. private browsing, disabled storage)
  }
  if (typeof onSkinChange === 'function') {
    onSkinChange(skin);
  }
}

function loadSkinPreference() {
  let stored = 'retro';
  try {
    const value = localStorage.getItem(SKIN_STORAGE_KEY);
    if (value && SKINS[value]) stored = value;
  } catch (e) {
    stored = 'retro';
  }
  activeSkin = SKINS[stored] || SKINS.retro;
  return stored;
}
