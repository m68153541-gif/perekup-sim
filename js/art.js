// «Фотографии» телефонов — SVG: объёмный корпус, блики, мягкая тень, сочные фоны с пятнами и стикерами
let _artUid = 0;

const ART_BG = [
  ['#dbeafe', '#93c5fd', '#3b82f6'],
  ['#fef3c7', '#fcd34d', '#f59e0b'],
  ['#ede9fe', '#c4b5fd', '#7c3aed'],
  ['#dcfce7', '#86efac', '#22c55e'],
  ['#ffe4e6', '#fda4af', '#f43f5e'],
  ['#e0e7ff', '#a5b4fc', '#6366f1'],
  ['#f1f5f9', '#cbd5e1', '#64748b'],
  ['#ffedd5', '#fdba74', '#f97316'],
  ['#cffafe', '#67e8f9', '#06b6d4'],
  ['#fce7f3', '#f9a8d4', '#ec4899'],
];

function _lens(x, y, r, u) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#0b1220" stroke="rgba(255,255,255,.35)" stroke-width="1.4"/>` +
    `<circle cx="${x}" cy="${y}" r="${(r * 0.72).toFixed(1)}" fill="url(#${u}lens)"/>` +
    `<circle cx="${x}" cy="${y}" r="${(r * 0.34).toFixed(1)}" fill="#0a0f1a"/>` +
    `<circle cx="${(x - r * 0.30).toFixed(1)}" cy="${(y - r * 0.32).toFixed(1)}" r="${(r * 0.22).toFixed(1)}" fill="#e0f2fe" opacity=".95"/>` +
    `<ellipse cx="${(x + r * 0.28).toFixed(1)}" cy="${(y + r * 0.34).toFixed(1)}" rx="${(r * 0.16).toFixed(1)}" ry="${(r * 0.10).toFixed(1)}" fill="#7dd3fc" opacity=".6"/>`;
}

function _artSmart(m, u) {
  const bw = 98, bh = 190, rx = 26;
  const x = -bw / 2, y = -bh / 2;
  let s = '';
  // корпус
  s += `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="${rx}" fill="url(#${u}b)" stroke="rgba(0,0,0,.45)" stroke-width="1.6"/>`;
  s += `<rect x="${x + 3.5}" y="${y + 3.5}" width="${bw - 7}" height="${bh - 7}" rx="${rx - 4}" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.1"/>`;
  // объёмный блик
  s += `<polygon points="${x + 6},${y + 34} ${x + 34},${y + 2} ${x + 58},${y + 2} ${x + 6},${y + 70}" fill="#fff" opacity=".16"/>`;
  s += `<polygon points="${x + bw - 6},${y + bh - 34} ${x + bw - 34},${y + bh - 2} ${x + bw - 58},${y + bh - 2} ${x + bw - 6},${y + bh - 70}" fill="#fff" opacity=".07"/>`;
  // камера
  const mx = x + 23, my = y + 25;
  const modFill = 'rgba(6,10,18,.72)';
  if (m.cam === 'single') {
    s += _lens(mx, my, 13, u);
  } else if (m.cam === 'dual') {
    s += `<rect x="${mx - 15}" y="${my - 29}" width="30" height="58" rx="15" fill="${modFill}" stroke="rgba(255,255,255,.18)" stroke-width="1"/>`;
    s += _lens(mx, my - 14, 10.5, u) + _lens(mx, my + 14, 10.5, u);
  } else if (m.cam === 'triple') {
    s += `<rect x="${mx - 15}" y="${my - 42}" width="30" height="84" rx="15" fill="${modFill}" stroke="rgba(255,255,255,.18)" stroke-width="1"/>`;
    s += _lens(mx, my - 26, 10.5, u) + _lens(mx, my, 10.5, u) + _lens(mx, my + 26, 10.5, u);
  } else if (m.cam === 'quad') {
    s += `<rect x="${mx - 28}" y="${my - 28}" width="58" height="58" rx="17" fill="${modFill}" stroke="rgba(255,255,255,.18)" stroke-width="1"/>`;
    s += _lens(mx - 12, my - 12, 10.5, u) + _lens(mx + 13, my - 12, 10.5, u) + _lens(mx - 12, my + 13, 10.5, u) + _lens(mx + 13, my + 13, 10.5, u);
  } else if (m.cam === 'square') {
    s += `<rect x="${mx - 27}" y="${my - 25}" width="58" height="58" rx="17" fill="${modFill}" stroke="rgba(255,255,255,.18)" stroke-width="1"/>`;
    s += _lens(mx - 12, my - 10, 10.5, u) + _lens(mx - 12, my + 14, 10.5, u) + _lens(mx + 13, my - 10, 10.5, u) + `<circle cx="${mx + 13}" cy="${my + 14}" r="4.5" fill="#fde68a" opacity=".9"/>`;
  } else if (m.cam === 'pill') {
    s += `<rect x="${mx - 14}" y="${my - 26}" width="28" height="56" rx="14" fill="${modFill}" stroke="rgba(255,255,255,.18)" stroke-width="1"/>`;
    s += _lens(mx, my - 12, 10, u) + _lens(mx, my + 12, 10, u);
  } else if (m.cam === 'visor') {
    s += `<rect x="${x + 13}" y="${my - 19}" width="74" height="22" rx="11" fill="${modFill}" stroke="rgba(255,255,255,.18)" stroke-width="1"/>`;
    s += _lens(x + 28, my - 8, 8.5, u) + _lens(x + 74, my - 8, 8.5, u) + `<circle cx="${x + 51}" cy="${my - 8}" r="3" fill="#fde68a"/>`;
  } else if (m.cam === 'triple-h') {
    s += `<rect x="${x + 14}" y="${my - 12}" width="72" height="26" rx="11" fill="${modFill}"/>`;
    s += _lens(x + 28, my + 1, 8.5, u) + _lens(x + 50, my + 1, 8.5, u) + _lens(x + 72, my + 1, 8.5, u);
  }
  // логотип
  const brand = m.b === 'Apple' ? 'iPhone' : m.b.toUpperCase();
  s += `<text x="0" y="${y + bh - 28}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="11" letter-spacing="1.2" fill="rgba(255,255,255,.72)">${brand}</text>`;
  // боковые кнопки
  s += `<rect x="${-bw / 2 - 3.5}" y="-42" width="4.5" height="26" rx="2" fill="rgba(0,0,0,.5)"/>`;
  s += `<rect x="${bw / 2 - 1}" y="-54" width="4.5" height="34" rx="2" fill="rgba(0,0,0,.5)"/>`;
  return s;
}

function _artButton(m, u) {
  const bw = 78, bh = 174, rx = 18;
  const x = -bw / 2, y = -bh / 2;
  let s = '';
  s += `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="${rx}" fill="url(#${u}b)" stroke="rgba(0,0,0,.45)" stroke-width="1.6"/>`;
  s += `<rect x="${x + 3.5}" y="${y + 3.5}" width="${bw - 7}" height="${bh - 7}" rx="${rx - 4}" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="1.1"/>`;
  s += `<polygon points="${x + 6},${y + 30} ${x + 30},${y + 2} ${x + 44},${y + 2} ${x + 6},${y + 52}" fill="#fff" opacity=".15"/>`;
  // динамик и бренд
  s += `<rect x="-15" y="${y + 10}" width="30" height="5" rx="2.5" fill="rgba(0,0,0,.5)"/>`;
  s += `<text x="0" y="${y + 30}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="10" letter-spacing=".6" fill="rgba(255,255,255,.9)">${m.b.toUpperCase()}</text>`;
  // экран с обоями
  s += `<rect x="${x + 11}" y="${y + 36}" width="${bw - 22}" height="48" rx="6" fill="url(#${u}scr)" stroke="rgba(0,0,0,.5)" stroke-width="1.5"/>`;
  s += `<circle cx="${x + 24}" cy="${y + 50}" r="8" fill="#fff" opacity=".35"/>`;
  s += `<path d="M ${x + 12} ${y + 76} Q ${x + 30} ${y + 58} ${x + 50} ${y + 70} T ${x + bw - 12} ${y + 62} L ${x + bw - 12} ${y + 82} L ${x + 12} ${y + 82} Z" fill="#fff" opacity=".25"/>`;
  // софт-клавиши
  s += `<rect x="-4" y="${y + 90}" width="8" height="6" rx="2" fill="rgba(255,255,255,.7)"/>`;
  s += `<rect x="-27" y="${y + 89}" width="15" height="8" rx="3.5" fill="rgba(255,255,255,.5)"/>`;
  s += `<rect x="12" y="${y + 89}" width="15" height="8" rx="3.5" fill="rgba(255,255,255,.5)"/>`;
  // клавиатура 4x3
  const kx = [-22, 0, 22], ky = [y + 106, y + 124, y + 142, y + 160];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      s += `<rect x="${kx[c] - 8.5}" y="${ky[r] - 6}" width="17" height="12" rx="4.5" fill="rgba(255,255,255,.82)" stroke="rgba(0,0,0,.22)" stroke-width=".6"/>`;
      s += `<rect x="${kx[c] - 5}" y="${ky[r] - 4}" width="10" height="2.4" rx="1.2" fill="rgba(0,0,0,.18)"/>`;
    }
  }
  return s;
}

function _spark(x, y, r, col, op) {
  return `<path d="M ${x} ${y - r} L ${x + r * 0.28} ${y - r * 0.28} L ${x + r} ${y} L ${x + r * 0.28} ${y + r * 0.28} L ${x} ${y + r} L ${x - r * 0.28} ${y + r * 0.28} L ${x - r} ${y} L ${x - r * 0.28} ${y - r * 0.28} Z" fill="${col}" opacity="${op}"/>`;
}

function phoneArt(model, seed) {
  const u = 'g' + (_artUid++);
  const bg = ART_BG[Math.abs(seed | 0) % ART_BG.length];
  const W = 320, H = 230;
  const inner = model.t === 'b' ? _artButton(model, u) : _artSmart(model, u);
  const rot = ((seed % 7) - 3) * 1.8;
  const c1 = 34 + (seed % 5) * 26, c2 = 290 - (seed % 4) * 32;
  const accent = (typeof BRAND_COLOR !== 'undefined' && BRAND_COLOR[model.b]) || bg[2];
  const sparkles =
    _spark(38 + (seed % 3) * 12, 30 + (seed % 4) * 8, 9, '#fff', .8) +
    _spark(W - 46 - (seed % 5) * 10, 40 + (seed % 3) * 14, 7, '#fff', .7) +
    _spark(W - 30, H - 44 - (seed % 4) * 10, 5, '#fff', .65) +
    _spark(52, H - 36, 6, '#fff', .6);
  const hh = (model.t === 'b' ? 188 : 196) * 0.86;
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
    <defs>
      <linearGradient id="${u}bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/>
      </linearGradient>
      <radialGradient id="${u}spot" cx="50%" cy="38%" r="62%">
        <stop offset="0" stop-color="#fff" stop-opacity=".65"/>
        <stop offset="1" stop-color="#fff" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${u}b" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${model.c}"/>
        <stop offset=".55" stop-color="${model.c}"/>
        <stop offset="1" stop-color="${model.c2}"/>
      </linearGradient>
      <linearGradient id="${u}scr" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#7dd3fc"/>
        <stop offset="1" stop-color="${accent}"/>
      </linearGradient>
      <linearGradient id="${u}lens" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#1e3a8a"/>
        <stop offset="1" stop-color="#0b1220"/>
      </linearGradient>
      <filter id="${u}sh" x="-40%" y="-40%" width="180%" height="200%">
        <feGaussianBlur stdDeviation="9"/>
      </filter>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#${u}bg)"/>
    <circle cx="${c1}" cy="${24}" r="66" fill="#fff" opacity=".30"/>
    <circle cx="${c2}" cy="${H + 6}" r="92" fill="${bg[2]}" opacity=".30"/>
    <circle cx="${W - c1}" cy="${c2}" r="46" fill="${bg[2]}" opacity=".22"/>
    <rect width="${W}" height="${H}" fill="url(#${u}spot)"/>
    ${sparkles}
    <ellipse cx="160" cy="${H - 26}" rx="64" ry="12" fill="#0f172a" opacity=".22" filter="url(#${u}sh)"/>
    <g transform="translate(160,112) rotate(${rot.toFixed(1)}) scale(0.90)">
      <ellipse cx="0" cy="${hh / 2 + 6}" rx="46" ry="8" fill="#0f172a" opacity=".25" filter="url(#${u}sh)"/>
      ${inner}
    </g>
  </svg>`;
}
