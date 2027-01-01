// Мультяшные «фотографии» телефонов — SVG, у каждой модели свой силуэт и цвет
let _artUid = 0;
const ART_BG = [
  ['#e0f2fe', '#bae6fd'],
  ['#fef3c7', '#fde68a'],
  ['#ede9fe', '#ddd6fe'],
  ['#dcfce7', '#bbf7d0'],
  ['#ffe4e6', '#fecdd3'],
  ['#e0e7ff', '#c7d2fe'],
  ['#f1f5f9', '#cbd5e1'],
  ['#ffedd5', '#fed7aa'],
];

function _lens(x, y, r) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#0b1220" stroke="#334155" stroke-width="2"/>` +
         `<circle cx="${x}" cy="${y}" r="${(r * 0.60).toFixed(1)}" fill="#1e293b"/>` +
         `<circle cx="${(x - r * 0.28).toFixed(1)}" cy="${(y - r * 0.28).toFixed(1)}" r="${(r * 0.24).toFixed(1)}" fill="#93c5fd" opacity=".85"/>` +
         `<circle cx="${(x + r * 0.26).toFixed(1)}" cy="${(y + r * 0.30).toFixed(1)}" r="${(r * 0.15).toFixed(1)}" fill="#7dd3fc" opacity=".55"/>`;
}

function _artSmart(m, u) {
  const bw = 98, bh = 190, rx = 24;
  const x = -bw / 2, y = -bh / 2;
  let s = '';
  s += `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="${rx}" fill="url(#${u}b)" stroke="rgba(0,0,0,.35)" stroke-width="1.6"/>`;
  s += `<rect x="${x + 4}" y="${y + 4}" width="${bw - 8}" height="${bh - 8}" rx="${rx - 4}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/>`;
  // блик
  s += `<polygon points="${x + 8},${y + 30} ${x + 34},${y} ${x + 56},${y} ${x + 8},${y + 62}" fill="#fff" opacity=".10"/>`;
  const mx = x + 22, my = y + 24;
  const modFill = 'rgba(8,12,20,.55)';
  if (m.cam === 'single') {
    s += _lens(mx, my, 13);
  } else if (m.cam === 'dual') {
    s += `<rect x="${mx - 15}" y="${my - 29}" width="30" height="58" rx="15" fill="${modFill}"/>`;
    s += _lens(mx, my - 14, 10.5) + _lens(mx, my + 14, 10.5);
  } else if (m.cam === 'triple') {
    s += `<rect x="${mx - 15}" y="${my - 42}" width="30" height="84" rx="15" fill="${modFill}"/>`;
    s += _lens(mx, my - 26, 10.5) + _lens(mx, my, 10.5) + _lens(mx, my + 26, 10.5);
  } else if (m.cam === 'quad') {
    s += `<rect x="${mx - 28}" y="${my - 28}" width="58" height="58" rx="16" fill="${modFill}"/>`;
    s += _lens(mx - 12, my - 12, 10.5) + _lens(mx + 13, my - 12, 10.5) + _lens(mx - 12, my + 13, 10.5) + _lens(mx + 13, my + 13, 10.5);
  } else if (m.cam === 'square') {
    s += `<rect x="${mx - 26}" y="${my - 24}" width="56" height="56" rx="16" fill="${modFill}"/>`;
    s += _lens(mx - 12, my - 10, 10.5) + _lens(mx - 12, my + 14, 10.5) + _lens(mx + 13, my - 10, 10.5);
  } else if (m.cam === 'pill') {
    s += `<rect x="${mx - 14}" y="${my - 26}" width="28" height="56" rx="14" fill="${modFill}"/>`;
    s += _lens(mx, my - 12, 10) + _lens(mx, my + 12, 10);
  } else if (m.cam === 'visor') {
    s += `<rect x="${x + 14}" y="${my - 18}" width="72" height="20" rx="10" fill="${modFill}"/>`;
    s += _lens(x + 28, my - 8, 8.5) + _lens(x + 74, my - 8, 8.5);
  } else if (m.cam === 'triple-h') {
    s += `<rect x="${x + 14}" y="${my - 12}" width="72" height="26" rx="10" fill="${modFill}"/>`;
    s += _lens(x + 28, my + 1, 8.5) + _lens(x + 50, my + 1, 8.5) + _lens(x + 72, my + 1, 8.5);
  }
  // логотип
  const brand = m.b === 'Apple' ? 'iPhone' : m.b.toUpperCase();
  s += `<text x="0" y="${y + bh - 30}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="11" letter-spacing="1" fill="rgba(255,255,255,.62)">${brand}</text>`;
  // боковые кнопки
  s += `<rect x="${-bw / 2 - 3}" y="-40" width="4" height="26" rx="2" fill="rgba(0,0,0,.35)"/>`;
  s += `<rect x="${bw / 2 - 1}" y="-52" width="4" height="34" rx="2" fill="rgba(0,0,0,.35)"/>`;
  return s;
}

function _artButton(m, u) {
  const bw = 78, bh = 172, rx = 16;
  const x = -bw / 2, y = -bh / 2;
  let s = '';
  s += `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="${rx}" fill="url(#${u}b)" stroke="rgba(0,0,0,.4)" stroke-width="1.6"/>`;
  s += `<rect x="${x + 4}" y="${y + 4}" width="${bw - 8}" height="${bh - 8}" rx="${rx - 4}" fill="none" stroke="rgba(255,255,255,.2)" stroke-width="1.1"/>`;
  // динамик и бренд
  s += `<rect x="-16" y="${y + 10}" width="32" height="5" rx="2.5" fill="rgba(0,0,0,.4)"/>`;
  s += `<text x="0" y="${y + 30}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="10" fill="rgba(255,255,255,.85)">${m.b.toUpperCase()}</text>`;
  // экран
  s += `<rect x="${x + 11}" y="${y + 36}" width="${bw - 22}" height="46" rx="5" fill="#b9d9e8" stroke="rgba(0,0,0,.45)" stroke-width="1.4"/>`;
  s += `<rect x="${x + 14}" y="${y + 39}" width="${bw - 28}" height="12" rx="3" fill="rgba(255,255,255,.35)"/>`;
  // софт-клавиши
  s += `<rect x="${-4}" y="${y + 88}" width="8" height="6" rx="2" fill="rgba(255,255,255,.6)"/>`;
  s += `<rect x="${-26}" y="${y + 87}" width="14" height="7" rx="3" fill="rgba(255,255,255,.45)"/>`;
  s += `<rect x="${12}" y="${y + 87}" width="14" height="7" rx="3" fill="rgba(255,255,255,.45)"/>`;
  // клавиатура 4x3
  const kx = [-22, 0, 22], ky = [y + 104, y + 122, y + 140, y + 158];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      s += `<rect x="${kx[c] - 8}" y="${ky[r] - 5.5}" width="16" height="11" rx="4" fill="rgba(255,255,255,.72)" stroke="rgba(0,0,0,.18)" stroke-width=".6"/>`;
    }
  }
  return s;
}

function phoneArt(model, seed) {
  const u = 'g' + (_artUid++);
  const bg = ART_BG[Math.abs(seed | 0) % ART_BG.length];
  const W = 320, H = 230;
  const inner = model.t === 'b' ? _artButton(model, u) : _artSmart(model, u);
  const rot = ((seed % 5) - 2) * 1.6; // лёгкий разный наклон
  const c1 = 40 + (seed % 4) * 30, c2 = 250 - (seed % 3) * 30;
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
    <defs>
      <linearGradient id="${u}bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/>
      </linearGradient>
      <linearGradient id="${u}b" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${model.c}"/><stop offset="1" stop-color="${model.c2}"/>
      </linearGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#${u}bg)"/>
    <circle cx="${c1}" cy="26" r="44" fill="#fff" opacity=".28"/>
    <circle cx="${c2}" cy="${H - 14}" r="62" fill="#fff" opacity=".18"/>
    <ellipse cx="160" cy="198" rx="58" ry="10" fill="#000" opacity=".13"/>
    <g transform="translate(160,112) rotate(${rot.toFixed(1)}) scale(0.94)">
      ${inner}
    </g>
  </svg>`;
}
