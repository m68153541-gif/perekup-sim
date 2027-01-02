// Игровая логика: генерация объявлений, торг продавца, покупатели.
const GOAL = 5000000;
let PLAYER_NAME = 'игрок';

function rnd(a, b) { return a + Math.random() * (b - a); }
function rndInt(a, b) { return Math.floor(rnd(a, b + 1)); }
function choice(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function round10(n) { return Math.max(10, Math.round(n / 10) * 10); }
function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function fmtN(n) { return Math.round(n).toLocaleString('ru-RU'); }
function fmt(n) { return fmtN(n) + ' ₽'; }
function fmtShort(n) {
  if (n >= 1000000) return (n / 1000000).toFixed(n % 1000000 === 0 ? 0 : 1).replace('.', ',') + ' млн';
  if (n >= 1000) return Math.round(n / 1000) + ' тыс';
  return String(n);
}
function fmtTime(ts) {
  const d = new Date(ts);
  const now = new Date();
  const hh = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  const same = d.toDateString() === now.toDateString();
  const yest = new Date(now.getTime() - 86400000).toDateString() === d.toDateString();
  const today = (window.T && T('time.today')) || 'сегодня';
  const yda = (window.T && T('time.yesterday')) || 'вчера';
  return (same ? today : (yest ? yda : String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0'))) + ' ' + hh;
}

function defById(id) { return DEFECTS.find(d => d.id === id); }
function defectsOf(model) { return DEFECTS.filter(d => d.types.indexOf(model.t) >= 0); }
function defectHitSum(defs) { return defs.reduce((a, id) => a + (defById(id) ? defById(id).hit : 0), 0); }
function defectRepairCost(model, id) { const d = defById(id); return d ? round10(model.p * d.rc) : 0; }
function repairCostAll(model, defs) { return defs.reduce((a, id) => a + defectRepairCost(model, id), 0); }
function fairPrice(model, defs) {
  const H = Math.min(0.9, defectHitSum(defs));
  return model.p * Math.max(0.12, 1 - H);
}
function fullName(model) { return model.b + ' ' + model.n; }

function pickDefects(model) {
  const pool = defectsOf(model).slice();
  const r = Math.random();
  if (r < 0.07) return []; // редко всё целое
  let count;
  if (r < 0.40) count = 1;
  else if (r < 0.73) count = 2;
  else if (r < 0.90) count = 3;
  else if (r < 0.975) count = 4;
  else count = Math.min(pool.length, 5); // «сразу всё»
  const out = [];
  let totalW = pool.reduce((a, d) => a + d.w, 0);
  while (out.length < count && pool.length) {
    let pick = Math.random() * totalW, chosen = null;
    for (const d of pool) { pick -= d.w; if (pick <= 0) { chosen = d; break; } }
    if (!chosen) chosen = pool[0];
    out.push(chosen.id);
    totalW -= chosen.w;
    pool.splice(pool.indexOf(chosen), 1);
  }
  return out;
}

const CITIES = ['Москва', 'Санкт-Петербург', 'Казань', 'Екатеринбург', 'Новосибирск', 'Нижний Новгород', 'Самара', 'Краснодар', 'Ростов-на-Дону', 'Уфа', 'Воронеж', 'Пермь', 'Челябинск', 'Волгоград', 'Красноярск', 'Саратов', 'Тюмень', 'Ижевск', 'Барнаул', 'Владивосток'];
const STREETS = ['ул. Ленина', 'ул. Советская', 'пр-т Мира', 'ул. Молодёжная', 'ул. Гагарина', 'ул. Пушкина', 'ул. Лесная', 'ул. Центральная'];

function genPhone() {
  return '+7 999 ' + rndInt(100, 999) + '-' + rndInt(1000, 9999);
}
function genEmail() {
  const dom = choice(['mail.ru', 'yandex.ru', 'gmail.com', 'bk.ru', 'inbox.ru']);
  const nick = ['prodam', 'sale', 'otdam', 'bazar', 'torg'][rndInt(0, 4)] + rndInt(10, 999);
  return nick + '@' + dom;
}

function descFor(model, personaKey, defects) {
  const names = defects.map(id => defById(id).short);
  const noDef = defects.length === 0;
  const defTxt = noDef ? '' : ' (' + names.join(', ') + ')';
  const defCap = noDef ? 'всё в идеале, как новый' : names.join(', ') + ' — остальное ок';
  const T = {
    schoolboy: [
      'Продаю ' + fullName(model) + ', состояние норм' + defTxt + '. Бро, забирай, мне на новый надо.',
      fullName(model) + '. ' + defCap + '. Остальное рабочее, проверяй при встрече.',
      'Срочно продам ' + fullName(model) + '. ' + defCap + '. Цена реально норм, не душни.'
    ],
    grandpa: [
      'Продаю свой ' + fullName(model) + ' бережно' + defTxt + '. Всё честно, батенька.',
      fullName(model) + ', ' + defCap + '. Хранил как положено, можете посмотреть.',
      'Отдам ' + fullName(model) + '. ' + defCap + '. Недорого, потому и пишу.'
    ],
    mom: [
      'Продаю ' + fullName(model) + ' сыночка' + defTxt + '. Обращался бережно, куплен новый.',
      fullName(model) + ', ' + defCap + '. Мне это в тягость, продаю за символическую для такого цену.',
      'Отдаю ' + fullName(model) + '. ' + defCap + '. Не пишите, если цена не устраивает.'
    ],
    girl: [
      'Продаю ' + fullName(model) + ')' + defTxt + '. Немного расстроена, нужны деньги.',
      fullName(model) + ', ' + defCap + ') Не кусается, честно.',
      'Мой ' + fullName(model) + '. ' + defCap + '. Забирал бы кто-нибудь)'
    ],
    granny: [
      'Здравствуйте, милок. Продаю ' + fullName(model) + defTxt + '. Внучек подарил, да не понадобился.',
      fullName(model) + '. ' + defCap + '. Помогите, сынок, продать.',
      'Отдаю ' + fullName(model) + '. ' + defCap + '. Звоните, милок.'
    ],
    dude: [
      'Продаю ' + fullName(model) + defTxt + '. Всё честно, без сюрпризов.',
      fullName(model) + '. ' + defCap + '. Цена окончательная, торг минимальный.',
      'Отдам ' + fullName(model) + '. ' + defCap + '. Пишите по делу.'
    ],
    skuf: [
      'Продаю ' + fullName(model) + defTxt + '. Сравнивал цены полдня.',
      fullName(model) + ', ' + defCap + '. Цена адекватная, не за копейки.',
      'Отдам ' + fullName(model) + '. ' + defCap + '. Спрашивайте, отвечу.'
    ],
    alt: [
      'Продаю ' + fullName(model) + defTxt + '. Деньги на концерт, так что забирайте)',
      fullName(model) + '. ' + defCap + '. Кавайный девайс, но мне не актуально.',
      'Отдаю ' + fullName(model) + '. ' + defCap + '. Не душни, и всё будет чики-пуки.'
    ],
    kid: [
      'Здравствуйте. Продаю ' + fullName(model) + defTxt + '. Я не баловался, честно.',
      fullName(model) + '. ' + defCap + '. Мне нужно на игру. Мама разрешила продать.',
      'Продаю ' + fullName(model) + '. ' + defCap + '. Цена как в объявлении.'
    ],
    plain: [
      'Продаю ' + fullName(model) + defTxt + '. Состояние прозрачное, всё честно.',
      fullName(model) + '. ' + defCap + '. Торг возможен в разумных пределах.',
      'Отдам ' + fullName(model) + '. ' + defCap + '. Пишите, отвечу на вопросы.'
    ]
  };
  const arr = T[personaKey] || T.plain;
  return choice(arr);
}

// ---------- создание объявления ----------
function makeListing(state) {
  const budget = Math.max(state.money, 800);
  const maxAffordable = Math.max(budget * 3.2, 3000);
  let pool = PHONES.filter(p => p.p <= maxAffordable);
  if (!pool.length) pool = PHONES.slice(0, 6);
  let weights = pool.map(p => 1 / (1 + p.p / (budget * 1.3)));
  let pick = Math.random() * weights.reduce((a, b) => a + b, 0);
  let model = pool[0];
  for (let i = 0; i < pool.length; i++) { pick -= weights[i]; if (pick <= 0) { model = pool[i]; break; } }

  const pkey = choice(PERSONA_KEYS);
  const persona = PERSONAS[pkey];
  const defects = pickDefects(model);
  const fair = fairPrice(model, defects);
  const mult = persona.bias * rnd(0.86, 1.12);
  let ask = round10(fair * mult);
  let floor = round10(fair * rnd(persona.floor, persona.floor + 0.06));
  if (floor >= ask) floor = Math.max(round10(ask * 0.9), round10(ask - 10));
  if (floor > ask) floor = ask;
  const name = choice(persona.names);
  const ts = Date.now() - rndInt(0, 26 * 3600 * 1000);
  return {
    id: 'L' + (state.uid++),
    model: model.id,
    persona: pkey,
    sellerName: name,
    phone: genPhone(),
    email: genEmail(),
    city: choice(CITIES),
    addr: choice(STREETS) + ', ' + rndInt(1, 80),
    ts: ts,
    defects: defects,
    desc: descFor(model, pkey, defects),
    market: model.p,
    fair: Math.round(fair),
    ask: ask,
    floor: floor,
    seed: rndInt(0, 9999),
    chat: null
  };
}

function genListings(state, n) {
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < n * 6) {
    const L = makeListing(state);
    if (out.filter(x => x.model === L.model).length >= 2) continue;
    out.push(L);
  }
  return out;
}

// ---------- торг с продавцом ----------
function parseOffer(text) {
  if (!text) return null;
  const t = String(text).toLowerCase().replace(/\u00a0/g, ' ').replace(/₽|руб\.?|р\.?/g, ' ');
  let m = t.match(/(\d[\d\s]{0,9})\s*(к|тыс)/);
  if (m) return Math.round(parseFloat(m[1].replace(/\s/g, '')) * 1000);
  const nums = t.match(/\d[\d\s]{1,10}/g);
  if (!nums) return null;
  for (const n of nums) {
    const v = parseInt(n.replace(/\s/g, ''), 10);
    if (!isNaN(v) && v >= 30) return v;
  }
  return null;
}

function startSellerChat(listing) {
  if (!listing.chat) {
    listing.chat = {
      ask: listing.ask, floor: listing.floor, startAsk: listing.ask,
      rounds: 0, status: 'open', dealPrice: null,
      msgs: [{ from: 'them', text: pickLine(PERSONAS[listing.persona], 'nooffer', { price: listing.ask, name: fullName(PHONES[listing.model]) }) }]
    };
  }
  return listing.chat;
}

const REFUSE_LINES = [
  'Не, за такую цену даже разговаривать не буду. {price} — и всё.',
  'Нет. {price}. Это даже не смешно.',
  'Мимо. {price}, и я не сдвинусь.',
  'Даже не просите. {price}.',
  'Слушай, у нас с тобой разные представления о цене. {price}.'
];

function pickLine(persona, kind, data) {
  if (kind === 'refuse' && Math.random() < 0.4) {
    return choice(REFUSE_LINES)
      .replace(/\{price\}/g, fmt((data && data.price) || 0))
      .replace(/\{player\}/g, PLAYER_NAME);
  }
  const useKind = kind === 'refuse' ? 'low' : kind;
  const arr = (persona.lines && persona.lines[useKind]) || persona.lines.counter;
  let t = choice(arr);
  return t
    .replace(/\{price\}/g, fmt((data && data.price) || 0))
    .replace(/\{offer\}/g, fmt((data && data.offer) || 0))
    .replace(/\{def\}/g, (data && data.def) || 'нюансы')
    .replace(/\{name\}/g, (data && data.name) || 'телефон')
    .replace(/\{player\}/g, PLAYER_NAME);
}

// Умный торг продавца: иногда отказ, иногда уступка, иногда согласие по цене игрока (но не ниже floor)
function sellerStep(chat, offer, personaKey) {
  if (chat.status === 'deal') return { kind: 'closed', price: chat.dealPrice };
  if (chat.status === 'final') return { kind: 'final', price: chat.ask };
  if (offer == null) return { kind: 'nooffer', price: chat.ask };
  chat.rounds++;
  const rr = chat.rounds;
  const stubborn = (typeof STUBBORN !== 'undefined' && STUBBORN[personaKey] != null) ? STUBBORN[personaKey] : 0.5;
  if (offer >= chat.ask) {
    chat.status = 'deal';
    chat.dealPrice = chat.ask;
    return { kind: 'accept', price: chat.ask };
  }
  if (rr > 8) {
    chat.status = 'final';
    return { kind: 'final', price: chat.ask };
  }
  // Слишком низкое предложение
  if (offer < chat.floor) {
    const soft = Math.random() < (0.50 - stubborn * 0.28) * (rr <= 2 ? 1 : 0.55);
    if (soft) {
      const step = (chat.ask - chat.floor) * (0.03 + Math.random() * 0.05);
      chat.ask = Math.max(chat.floor, round10(chat.ask - step));
      return { kind: 'low', price: chat.ask, offer: offer };
    }
    return { kind: 'refuse', price: chat.ask, offer: offer };
  }
  // Предложение в диапазоне [floor, ask)
  const ratio = offer / chat.ask;
  if (ratio >= 0.97 || (ratio >= 0.93 && rr >= 2)) {
    chat.status = 'deal';
    chat.dealPrice = round10(offer);
    chat.ask = chat.dealPrice;
    return { kind: 'accept', price: chat.dealPrice };
  }
  // Иногда просто отказ (упёрся)
  // чуть сговорчивее: отказ реже, уступка щедрее
  const refuseChance = (0.11 + stubborn * 0.26) * (rr <= 1 ? 1.2 : 0.75);
  if (Math.random() < refuseChance) {
    return { kind: 'refuse', price: chat.ask, offer: offer };
  }
  // Частичная уступка в сторону предложения, но не ниже floor
  const greed = 0.36 + Math.random() * 0.24 + stubborn * 0.13;
  let newAsk = round10(chat.ask - (chat.ask - offer) * greed);
  if (newAsk < chat.floor) newAsk = chat.floor;
  if (newAsk > chat.ask) newAsk = chat.ask;
  if (newAsk <= offer * 1.02) {
    chat.status = 'deal';
    chat.dealPrice = Math.max(offer, chat.floor);
    chat.ask = chat.dealPrice;
    return { kind: 'accept', price: chat.dealPrice };
  }
  chat.ask = newAsk;
  return { kind: 'counter', price: newAsk, offer: offer };
}

// ---------- покупатели моих объявлений ----------
function createBuyers(sale) {
  const model = PHONES[sale.model];
  const fair = fairPrice(model, sale.defects);
  const count = rndInt(3, 6);
  const pkeys = PERSONA_KEYS.slice();
  const times = [];
  for (let i = 0; i < count; i++) times.push(rndInt(0, 15000));
  times.sort((a, b) => a - b);
  const base = Date.now();
  const buyers = [];
  for (let i = 0; i < count; i++) {
    const pkey = pkeys.splice(rndInt(0, pkeys.length - 1), 1)[0] || choice(PERSONA_KEYS);
    const persona = PERSONAS[pkey];
    let max = round10(fair * rnd(0.90, 1.10));
    if (max > sale.ask * 1.22) max = round10(sale.ask * 1.22);
    if (max < sale.ask * 0.55) max = round10(sale.ask * 0.75);
    const offer = round10(Math.max(100, max * rnd(0.64, 0.88)));
    buyers.push({
      id: 'B' + base.toString(36) + i,
      persona: pkey,
      name: choice(persona.names),
      max: max,
      offer: offer,
      rounds: 0,
      msgs: [],
      status: 'waiting',
      arrival: base + times[i],
      dealPrice: null
    });
  }
  return buyers;
}

function buyerIntro(buyer, sale) {
  const model = PHONES[sale.model];
  const who = PLAYER_NAME && PLAYER_NAME !== 'игрок' ? 'Здравствуйте, ' + PLAYER_NAME + '! ' : 'Здравствуйте! ';
  return who + choice(BUYER_OPEN)
    .replace(/\{name\}/g, fullName(model))
    .replace(/\{offer\}/g, fmt(buyer.offer));
}

// playerPrice — число или null
function buyerStep(buyer, sale, playerPrice) {
  // покупатели чуть сговорчивее: выше потолок и быстрее идут навстречу
  if (buyer.status === 'deal' || buyer.status === 'left') return { kind: 'closed' };
  if (playerPrice == null) return { kind: 'nooffer' };
  if (playerPrice <= buyer.offer) {
    buyer.status = 'deal';
    buyer.dealPrice = playerPrice;
    return { kind: 'deal', price: playerPrice };
  }
  if (playerPrice <= buyer.max) {
    if (buyer.rounds === 0) {
      buyer.rounds++;
      const nw = Math.min(playerPrice, Math.max(buyer.offer, round10(playerPrice * 0.97)));
      buyer.offer = nw;
      return { kind: 'push', price: nw };
    }
    buyer.status = 'deal';
    buyer.dealPrice = playerPrice;
    return { kind: 'deal', price: playerPrice };
  }
  buyer.rounds++;
  if (buyer.rounds >= 4) {
    buyer.status = 'left';
    return { kind: 'leave' };
  }
  const nw = Math.min(buyer.max, round10(buyer.offer + (Math.min(playerPrice, buyer.max) - buyer.offer) * 0.68));
  buyer.offer = nw;
  if (nw >= buyer.max * 0.995) return { kind: 'max', price: nw };
  return { kind: 'raise', price: nw };
}



