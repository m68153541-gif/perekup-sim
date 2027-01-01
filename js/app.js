// Интерфейс, состояние, Telegram WebApp, настройки
const SAVE_KEY = 'perekup_sim_v2';
let state = null;
let tab = 'feed';
let overlay = null; // {type:'item'|'seller'|'buyer'|'settings', ...}
let tg = null;

function newState() {
  return {
    money: 3500, passed: false, listings: [], inv: [], sales: [], uid: 1,
    bought: 0, sold: 0, earned: 0, repairSel: null, intro: false,
    settings: { lang: 'ru', theme: 'light', haptics: true },
    player: null
  };
}
function normalize(s) {
  if (!s.settings) s.settings = { lang: 'ru', theme: 'light', haptics: true };
  if (!s.settings.lang) s.settings.lang = 'ru';
  if (!s.settings.theme) s.settings.theme = 'light';
  if (s.settings.haptics == null) s.settings.haptics = true;
  return s;
}
function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (s && typeof s.money === 'number') return normalize(s);
  } catch (e) {}
  return null;
}
function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
}

function haptic(kind) {
  if (!state || !state.settings.haptics) return;
  try {
    if (tg && tg.HapticFeedback) {
      if (kind === 'success' || kind === 'error') tg.HapticFeedback.notificationOccurred(kind);
      else tg.HapticFeedback.impactOccurred(kind || 'light');
    } else if (navigator.vibrate) {
      navigator.vibrate(kind === 'medium' ? 25 : 12);
    }
  } catch (e) {}
}

// ---------- toast / modal ----------
let _toastTimer = null;
function showToast(t) {
  const el = document.getElementById('toast');
  el.textContent = t;
  el.classList.add('show');
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}
function showModal(html) {
  const m = document.getElementById('modal');
  m.innerHTML = '<div class="modal-card">' + html + '</div>';
  m.classList.remove('hidden');
}
function closeModal() {
  const m = document.getElementById('modal');
  m.classList.add('hidden');
  m.innerHTML = '';
}

function checkGoal() {
  if (state.money >= GOAL && !state.passed) {
    state.passed = true;
    save();
    showModal('<h3>' + T('goal.title') + '</h3><p>' + T('goal.text', { v: fmt(state.money) }) + '</p><div class="modal-actions"><button class="btn primary" onclick="closeModal()">' + T('goal.btn') + '</button></div>');
  }
}

// ---------- язык / тема ----------
function applyLang() {
  LANG = state.settings.lang || 'ru';
  document.documentElement.lang = LANG;
  document.querySelector('.hint').textContent = T('hint');
  document.title = T('app.name') + ' — ' + T('hint');
  const nav = document.querySelectorAll('#nav button');
  const keys = ['tab.feed', 'tab.inv', 'tab.repair', 'tab.sales'];
  nav.forEach((b, i) => { b.lastChild.textContent = T(keys[i]); });
  document.getElementById('langLabel').textContent = T('app.name');
  document.getElementById('gearBtn').title = T('settings.title');
}
function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.settings.theme || 'light');
}
function setLang(l) { state.settings.lang = l; save(); applyLang(); render(); }
function setTheme(th) { state.settings.theme = th; save(); applyTheme(); renderOverlayIfSettings(); haptic('light'); }
function toggleHaptics() { state.settings.haptics = !state.settings.haptics; save(); haptic('medium'); renderOverlayIfSettings(); }
function renderOverlayIfSettings() { if (overlay && overlay.type === 'settings') renderOverlay(); }

// ---------- рендер ----------
function render() {
  document.getElementById('wallet').textContent = fmt(state.money);
  document.getElementById('goalFill').style.width = Math.min(100, state.money / GOAL * 100) + '%';
  document.getElementById('goalText').textContent = T('goal.progress', { v: fmt(state.money) });
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  const sc = document.getElementById('screen');
  const keep = sc.scrollTop;
  if (tab === 'feed') sc.innerHTML = feedHTML();
  else if (tab === 'inv') sc.innerHTML = invHTML();
  else if (tab === 'repair') sc.innerHTML = repairHTML();
  else sc.innerHTML = salesHTML();
  renderOverlay();
  void keep;
}

function renderOverlay() {
  const ov = document.getElementById('overlay');
  if (!overlay) { ov.classList.add('hidden'); ov.innerHTML = ''; return; }
  ov.classList.remove('hidden');
  if (overlay.type === 'item') ov.innerHTML = itemHTML(overlay.id);
  else if (overlay.type === 'seller') ov.innerHTML = sellerChatHTML(overlay.id);
  else if (overlay.type === 'buyer') ov.innerHTML = buyerChatHTML(overlay.sale, overlay.buyer);
  else if (overlay.type === 'settings') ov.innerHTML = settingsHTML();
  const msgs = ov.querySelector('.msgs');
  if (msgs) msgs.scrollTop = msgs.scrollHeight;
}

// ---------- лента ----------
function cardHTML(L) {
  const m = PHONES[L.model];
  const defs = L.defects.map(defById);
  const defHtml = defs.length
    ? '<div class="defect">' + T('card.defect', { d: esc(defs.map(d => d.short).join(', ')) }) + '</div>'
    : '<div class="defect ok">' + T('card.ok') + '</div>';
  return '<div class="card" onclick="openItem(\'' + L.id + '\')">' +
    '<div class="photo">' + phoneArt(m, L.seed) + '</div>' +
    '<div class="info">' +
      '<div><div class="price">' + fmt(L.ask) + '</div>' +
      '<div class="name">' + esc(fullName(m)) + '</div>' + defHtml + '</div>' +
      '<div class="meta">' + esc(L.city) + ' · ' + fmtTime(L.ts) + ' · ' + esc(L.sellerName) + '</div>' +
    '</div></div>';
}

function feedHTML() {
  let h = '<div class="feed-head">' +
    '<span class="chip">' + T('feed.chip', { n: state.listings.length }) + '</span>' +
    '<button class="refresh-btn" onclick="refreshFeed()"><span class="ico">⟳</span> ' + T('feed.refresh') + '</button></div>';
  if (!state.listings.length) h += '<div class="empty">' + T('feed.empty') + '</div>';
  h += '<div class="cards">';
  state.listings.forEach(L => { h += cardHTML(L); });
  h += '</div>';
  return h;
}

function refreshFeed() {
  haptic('light');
  state.listings = genListings(state, rndInt(12, 15));
  overlay = null;
  save();
  render();
  showToast(T('toast.refreshed'));
}

function openItem(id) { haptic('light'); overlay = { type: 'item', id: id }; renderOverlay(); }
function closeOverlay() { overlay = null; renderOverlay(); }

// ---------- страница товара ----------
function itemHTML(id) {
  const L = state.listings.find(x => x.id === id);
  if (!L) return '<div class="page-head"><button class="back" onclick="closeOverlay()">←</button><div class="page-title">' + T('item.missing') + '</div></div>';
  const m = PHONES[L.model];
  const fairEst = Math.round(fairPrice(m, L.defects));
  let defList;
  if (!L.defects.length) {
    defList = '<ul class="def-list"><li class="none">' + T('item.none') + '</li></ul>';
  } else {
    defList = '<ul class="def-list">' + L.defects.map(did => {
      const d = defById(did);
      return '<li><span>' + esc(d.name) + '</span><span class="cost">' + T('item.repair', { v: fmt(defectRepairCost(m, did)) }) + '</span></li>';
    }).join('') + '</ul>';
  }
  return '<div class="page-head"><button class="back" onclick="closeOverlay()">←</button><div class="page-title">' + esc(fullName(m)) + '</div></div>' +
    '<div class="page-body">' +
      '<div class="hero">' + phoneArt(m, L.seed) + '</div>' +
      '<div class="price-row"><span class="big-price">' + fmt(L.ask) + '</span><span class="market-hint">' + T('item.market', { v: fmt(fairEst) }) + '</span></div>' +
      '<div class="prod-title">' + esc(fullName(m)) + '</div>' +
      '<div class="prod-sub">' + m.y + ' · ' + T(m.t === 'b' ? 'kind.button' : 'kind.smart') + ' · ' + esc(L.city) + '</div>' +
      '<div class="block"><h4>' + T('item.desc') + '</h4><p>' + esc(L.desc) + '</p></div>' +
      '<div class="block"><h4>' + T('item.broken') + '</h4>' + defList + '</div>' +
      '<div class="block"><h4>' + T('item.seller') + '</h4><div class="contact"><b>' + esc(L.sellerName) + '</b> · ' + esc(T('persona.' + L.persona)) + '<br>📞 ' + esc(L.phone) + '<br>✉ ' + esc(L.email) + '<br>📍 ' + esc(L.city) + ', ' + esc(L.addr) + '</div></div>' +
      '<div class="action-row"><button class="btn" onclick="openSeller(\'' + L.id + '\')">' + T('item.write') + '</button>' +
      '<button class="btn primary" onclick="buyNow(\'' + L.id + '\')">' + T('item.buy', { v: fmt(L.chat && L.chat.status === 'deal' ? L.chat.dealPrice : L.ask) }) + '</button></div>' +
    '</div>';
}

function buyNow(id) {
  const L = state.listings.find(x => x.id === id);
  if (!L) return;
  const price = L.chat && L.chat.status === 'deal' ? L.chat.dealPrice : L.ask;
  if (state.money < price) { haptic('error'); showToast(T('toast.notEnough', { v: fmt(price - state.money) })); return; }
  state.money -= price;
  state.inv.push({ uid: state.uid++, model: L.model, defects: L.defects.slice(), paid: price });
  state.bought = (state.bought || 0) + 1;
  state.listings = state.listings.filter(x => x.id !== id);
  overlay = null;
  save();
  render();
  haptic('success');
  showToast(T('toast.bought', { m: fullName(PHONES[L.model]), v: fmt(price) }));
  checkGoal();
}

// ---------- чат с продавцом ----------
function openSeller(id) {
  const L = state.listings.find(x => x.id === id);
  if (!L) return;
  startSellerChat(L);
  const ch = L.chat;
  if (!ch.greeted) {
    ch.greeted = true;
    if (PLAYER_NAME && PLAYER_NAME !== 'игрок') ch.msgs[0].text = 'Здравствуйте, ' + PLAYER_NAME + '! ' + ch.msgs[0].text;
  }
  overlay = { type: 'seller', id: id };
  save();
  renderOverlay();
}

function sellerChatHTML(id) {
  const L = state.listings.find(x => x.id === id);
  if (!L || !L.chat) return '<div class="page-head"><button class="back" onclick="closeOverlay()">←</button><div class="page-title">' + T('chat.input_seller') + '</div></div>';
  const ch = L.chat;
  const m = PHONES[L.model];
  const P = PERSONAS[L.persona];
  let msgs = '';
  ch.msgs.forEach(msg => {
    if (msg.from === 'sys') msgs += '<div class="msg sys">' + esc(msg.text) + '</div>';
    else msgs += '<div class="msg ' + (msg.from === 'me' ? 'me' : 'them') + '">' + esc(msg.text) + '</div>';
  });
  if (ch.typing) msgs += '<div class="msg them typing">' + T('chat.typing') + '</div>';
  const dealBtn = ch.status === 'deal'
    ? '<button class="btn green" onclick="buyNow(\'' + L.id + '\')">' + T('chat.buy', { v: fmt(ch.dealPrice) }) + '</button>'
    : '<button class="btn primary" onclick="buyNow(\'' + L.id + '\')">' + T('chat.buy', { v: fmt(ch.ask) }) + '</button>';
  let sugg = '';
  if (ch.status === 'open') {
    const o1 = round10(ch.ask * 0.9), o2 = round10(ch.ask * 0.8);
    sugg += '<button class="sugg" onclick="quickOffer(\'' + L.id + '\', ' + o1 + ')">' + T('chat.offer', { v: fmt(o1) }) + '</button>';
    sugg += '<button class="sugg" onclick="quickOffer(\'' + L.id + '\', ' + o2 + ')">' + T('chat.offer', { v: fmt(o2) }) + '</button>';
    sugg += '<button class="sugg" onclick="quickDefect(\'' + L.id + '\')">' + T('chat.defect') + '</button>';
  }
  return '<div class="chat-wrap">' +
    '<div class="page-head"><button class="back" onclick="openItem(\'' + L.id + '\')">←</button><div class="page-title">' + esc(L.sellerName) + '</div><div class="market-hint">' + fmt(ch.ask) + '</div></div>' +
    '<div class="chat-meta"><div class="avatar" style="background:' + P.avatar + '">' + esc(L.sellerName[0]) + '</div><div><b>' + esc(fullName(m)) + '</b> · ' + esc(T('persona.' + L.persona)) + '<br>' + esc(ch.status === 'deal' ? T('chat.agreed', { v: fmt(ch.dealPrice) }) : T('chat.trading', { v: fmt(ch.ask) })) + '</div></div>' +
    '<div class="msgs">' + msgs + '</div>' +
    '<div class="chat-suggest">' + sugg + dealBtn + '</div>' +
    '<div class="chat-input"><input id="chatInput" placeholder="' + T('chat.input_seller') + '" onkeydown="if(event.key===\'Enter\')sendSellerMsg()">' +
    '<button class="send-btn" onclick="sendSellerMsg()">➤</button></div>' +
    '</div>';
}

function quickOffer(id, price) { sellerSay(id, T('chat.offer_msg', { v: fmtN(price) })); }
function quickDefect(id) {
  const L = state.listings.find(x => x.id === id);
  if (!L) return;
  const names = L.defects.map(d => defById(d).name.toLowerCase());
  const txt = names.length ? T('chat.defect_msg', { d: names.join(', ') }) : T('chat.defect_none');
  sellerSay(id, txt);
}

const STYLE_HINT = {
  schoolboy: 'школьник, сленг: бро, сорян, внатуре, капец, чисто, варик',
  grandpa: 'пожилой дед, «сынок», «батенька», вежливо, спокойно',
  mom: 'яжемамка — эмоциональная мама, гордится сыном, «сыночка», «мне это в тягость»',
  girl: 'милая молодая девушка, «хи-хи», «ой», добрая, но торгуется',
  granny: 'бабушка, «милок», «батюшка», «внучек»',
  dude: 'обычный мужик, прямо, по делу, немногословно',
  skuf: 'скучающий мужчина лет 40, ворчливый, уверен что знает цену',
  alt: 'альтушка, «чувак», «внатуре», «кавайно», эмоциональная',
  kid: 'ребёнок 9–10 лет, «дяденька», «мама сказала», наивно',
  plain: 'обычный продавец, нейтрально, вежливо'
};

function sellerPrompt(L, ch, res) {
  const P = PERSONAS[L.persona];
  const m = PHONES[L.model];
  let task;
  if (res.kind === 'accept') task = 'Ты согласился на ' + ch.dealPrice + ' ₽. Подтверди сделку коротко.';
  else if (res.kind === 'final') task = 'Ты назвал окончательную цену ' + ch.ask + ' ₽. Скажи, что это последнее слово.';
  else if (res.kind === 'low' || res.kind === 'refuse') task = 'Покупатель предложил слишком мало (' + res.offer + ' ₽). Откажи с лёгким недовольством и назови свою цену ' + ch.ask + ' ₽.';
  else if (res.kind === 'counter') task = 'Назови свою новую цену ' + ch.ask + ' ₽ — это твоя уступка, ниже не отдашь.';
  else task = 'Ответь по делу и назови цену ' + ch.ask + ' ₽.';
  return 'Ты играешь роль продавца на барахолке. Персонаж: ' + P.label + ' по имени ' + L.sellerName + '. Манера: ' + STYLE_HINT[L.persona] + '. ' +
    'Ты продаёшь ' + fullName(m) + ' за ' + ch.ask + ' ₽. Твоя минимальная цена ' + ch.floor + ' ₽ — ниже неё не соглашайся никогда. ' +
    (L.defects.length ? 'Известные поломки: ' + L.defects.map(d => defById(d).short).join(', ') + '. ' : 'Поломок нет. ') +
    task + ' Правила: 1–2 коротких предложения, по-русски, от первого лица, в роли, разговорно. Обязательно назови свою цену числом. Не раскрывай, что ты ИИ. Верни ТОЛЬКО текст своего сообщения.';
}

async function sellerSay(id, text) {
  const L = state.listings.find(x => x.id === id);
  if (!L || !L.chat) return;
  const ch = L.chat;
  ch.msgs.push({ from: 'me', text: text });
  haptic('light');
  if (ch.status === 'deal') {
    ch.msgs.push({ from: 'sys', text: T('chat.already') });
    save(); renderOverlay(); return;
  }
  const offer = parseOffer(text);
  const res = sellerStep(ch, offer, L.persona);
  const P = PERSONAS[L.persona];
  const data = { price: res.price, offer: offer, def: L.defects.map(x => defById(x).short).slice(0, 2).join(', ') || 'нюансы', name: fullName(PHONES[L.model]) };
  let line = pickLine(P, res.kind, data);

  ch.typing = true; save(); renderOverlay();
  let ai = null;
  if (AI.on) {
    const hist = ch.msgs.filter(m => !m.text.includes('печатает')).slice(-7, -1);
    ai = await aiComplete(sellerPrompt(L, ch, res), hist, text);
    if (ai && !/\d/.test(ai)) ai = null;
    if (ai) ai = ai.replace(/^["«]|["»]$/g, '').trim();
  }
  ch.typing = false;
  if (ai) line = ai;
  ch.msgs.push({ from: 'them', text: line });
  if (res.kind === 'accept') ch.msgs.push({ from: 'sys', text: T('chat.deal_sys', { v: fmt(ch.dealPrice) }) });
  save();
  renderOverlay();
}

async function sendSellerMsg() {
  const inp = document.getElementById('chatInput');
  if (!inp) return;
  const text = inp.value.trim();
  if (!text) return;
  inp.value = '';
  if (overlay && overlay.type === 'seller') await sellerSay(overlay.id, text);
}

// ---------- инвентарь ----------
function invHTML() {
  let h = '<div class="feed-head"><span class="chip">' + T('inv.title', { n: state.inv.length }) + '</span><button class="refresh-btn" onclick="refreshFeed()"><span class="ico">⟳</span> ' + T('feed.refresh') + '</button></div>';
  if (!state.inv.length) { h += '<div class="empty">' + T('inv.empty') + '</div>'; return h; }
  state.inv.slice().reverse().forEach(it => {
    const m = PHONES[it.model];
    const defs = it.defects.map(defById);
    h += '<div class="inv-card">' +
      '<div class="photo">' + phoneArt(m, it.uid) + '</div>' +
      '<div class="body">' +
        '<div class="nm">' + esc(fullName(m)) + '</div>' +
        '<div class="sub">' + T('inv.paid', { v: fmt(it.paid), r: fmt(Math.round(fairPrice(m, it.defects))) }) + '</div>' +
        (defs.length ? '<div class="dl">⚠ ' + esc(defs.map(d => d.short).join(', ')) + '</div>' : '<div class="ok">' + T('inv.ideal') + '</div>') +
        '<div style="display:flex;gap:6px;margin-top:7px">' +
          (defs.length ? '<button class="btn small" onclick="gotoRepair(' + it.uid + ')">' + T('inv.repair') + '</button>' : '') +
          '<button class="btn small primary" onclick="openSellModal(' + it.uid + ')">' + T('inv.sell') + '</button>' +
        '</div>' +
      '</div></div>';
  });
  return h;
}

function gotoRepair(uid) { state.repairSel = uid; tab = 'repair'; save(); render(); }

// ---------- ремонт ----------
function repairHTML() {
  if (!state.inv.length) return '<div class="empty">' + T('repair.empty') + '</div>';
  let it = state.inv.find(x => x.uid === state.repairSel);
  if (!it) { it = state.inv[state.inv.length - 1]; state.repairSel = it.uid; }
  const m = PHONES[it.model];
  let h = '<div class="sec-title">' + T('repair.pick') + '</div><div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:8px">';
  state.inv.forEach(x => {
    const mm = PHONES[x.model];
    h += '<button class="sugg" style="' + (x.uid === it.uid ? 'border-color:#00aaff;background:#eef8ff' : '') + '" onclick="gotoRepair(' + x.uid + ')">' + esc(mm.b + ' ' + mm.n) + '</button>';
  });
  h += '</div>';
  h += '<div class="inv-card"><div class="photo">' + phoneArt(m, it.uid) + '</div><div class="body"><div class="nm">' + esc(fullName(m)) + '</div><div class="sub">' + T('inv.paid', { v: fmt(it.paid), r: fmt(Math.round(m.p)) }) + '</div></div></div>';
  if (!it.defects.length) {
    h += '<div class="block"><p style="color:#15803d">' + T('repair.done') + '</p><div class="action-row"><button class="btn primary" onclick="openSellModal(' + it.uid + ')">' + T('repair.sellBtn') + '</button></div></div>';
    return h;
  }
  h += '<div class="sec-title">' + T('repair.broken') + '</div>';
  it.defects.forEach(did => {
    const d = defById(did);
    const cost = defectRepairCost(m, did);
    const can = state.money >= cost;
    h += '<div class="defrow"><div><div class="dn">' + esc(d.name) + '</div><div class="ds">' + T('repair.loss', { v: fmt(m.p * d.hit) }) + '</div></div>' +
      '<button class="btn small ' + (can ? 'primary' : '') + '" ' + (can ? '' : 'disabled') + ' onclick="repairDefect(' + it.uid + ',\'' + did + '\')">' + T('repair.fix', { v: fmt(cost) }) + '</button></div>';
  });
  const all = repairCostAll(m, it.defects);
  h += '<div class="action-row"><button class="btn" ' + (state.money >= all ? '' : 'disabled') + ' onclick="repairAll(' + it.uid + ')">' + T('repair.fixAll', { v: fmt(all) }) + '</button></div>';
  h += '<div class="block" style="margin-top:12px"><p style="font-size:12px;color:#6b7280">' + T('repair.tip') + '</p></div>';
  return h;
}

function repairDefect(uid, did) {
  const it = state.inv.find(x => x.uid === uid);
  if (!it) return;
  const m = PHONES[it.model];
  const cost = defectRepairCost(m, did);
  if (state.money < cost) { haptic('error'); showToast(T('toast.notEnough', { v: fmt(cost - state.money) })); return; }
  state.money -= cost;
  it.defects = it.defects.filter(x => x !== did);
  save(); render(); haptic('light');
  showToast(T('toast.repaired', { d: defById(did).name, v: fmt(cost) }));
}

function repairAll(uid) {
  const it = state.inv.find(x => x.uid === uid);
  if (!it) return;
  const m = PHONES[it.model];
  const total = repairCostAll(m, it.defects);
  if (state.money < total) { haptic('error'); showToast(T('toast.notEnough', { v: fmt(total - state.money) })); return; }
  state.money -= total;
  it.defects = [];
  save(); render(); haptic('light');
  showToast(T('toast.repairedAll', { v: fmt(total) }));
}

// ---------- продажа ----------
function openSellModal(uid) {
  const it = state.inv.find(x => x.uid === uid);
  if (!it) return;
  const m = PHONES[it.model];
  const fair = Math.round(fairPrice(m, it.defects));
  const maxAllowed = round10(it.paid * 1.7);
  const suggest = Math.min(round10(fair * 1.03), maxAllowed);
  const defTxt = it.defects.length ? T('sell.descDef', { d: it.defects.map(d => defById(d).short).join(', ') }) : T('sell.descIdeal');
  const desc = T('sell.descTpl', { m: fullName(m), d: defTxt });
  showModal('<h3>' + T('sell.title') + '</h3>' +
    '<p>' + esc(fullName(m)) + ' · ' + T(it.defects.length ? 'sell.withDef' : 'sell.ideal') + '</p>' +
    '<label>' + T('sell.price') + '</label><input type="number" id="sellPrice" value="' + suggest + '" min="50" max="' + maxAllowed + '" step="10">' +
    '<div style="font-size:11.5px;color:#8a94a3;margin-top:4px">' + T('sell.maxHint', { v: fmt(maxAllowed), p: fmt(it.paid) }) + '</div>' +
    '<label>' + T('sell.desc') + '</label><textarea id="sellDesc">' + esc(desc) + '</textarea>' +
    '<div class="modal-actions"><button class="btn" onclick="closeModal()">' + T('sell.cancel') + '</button><button class="btn primary" onclick="createSale(' + uid + ')">' + T('sell.submit') + '</button></div>');
}

function createSale(uid) {
  const it = state.inv.find(x => x.uid === uid);
  if (!it) return;
  const priceEl = document.getElementById('sellPrice');
  const descEl = document.getElementById('sellDesc');
  const price = Math.round(Number(priceEl.value) || 0);
  if (price < 50) { haptic('error'); showToast(T('sell.tooLow')); return; }
  const maxAllowed = round10(it.paid * 1.7);
  if (price > maxAllowed) { haptic('error'); showToast(T('sell.tooHigh', { v: fmt(maxAllowed) })); return; }
  const desc = (descEl.value || '').trim();
  state.inv = state.inv.filter(x => x.uid !== uid);
  const sale = { uid: 'S' + (state.uid++), model: it.model, defects: it.defects, ask: price, desc: desc, created: Date.now(), status: 'active', buyers: [], paid: it.paid || 0 };
  sale.buyers = createBuyers(sale);
  state.sales.unshift(sale);
  closeModal();
  tab = 'sales';
  save(); render(); haptic('success');
  showToast(T('sell.done'));
}

function cancelSale(saleUid) {
  const s = state.sales.find(x => x.uid === saleUid);
  if (!s || s.status !== 'active') return;
  state.sales = state.sales.filter(x => x.uid !== saleUid);
  state.inv.push({ uid: state.uid++, model: s.model, defects: s.defects.slice(), paid: s.paid || 0 });
  save(); render();
  showToast(T('toast.canceled'));
}

function deleteBuyer(saleUid, buyerId) {
  const s = state.sales.find(x => x.uid === saleUid);
  if (!s) return;
  s.buyers = s.buyers.filter(b => b.id !== buyerId);
  if (overlay && overlay.type === 'buyer' && overlay.sale === saleUid && overlay.buyer === buyerId) { overlay = null; }
  haptic('medium');
  save(); render();
  showToast(T('sales.deleted'));
}

function salesHTML() {
  const active = state.sales.filter(s => s.status === 'active').length;
  let h = '<div class="stat-sales">' +
    '<div class="stat"><div class="v">' + (state.sold || 0) + '</div><div class="l">' + T('sales.sold') + '</div></div>' +
    '<div class="stat"><div class="v">' + fmtShort(state.earned || 0) + ' ₽</div><div class="l">' + T('sales.revenue') + '</div></div>' +
    '<div class="stat"><div class="v">' + active + '</div><div class="l">' + T('sales.active') + '</div></div></div>';
  if (!state.sales.length) { h += '<div class="empty">' + T('sales.empty') + '</div>'; return h; }
  state.sales.forEach(s => {
    const m = PHONES[s.model];
    const defs = s.defects.map(defById);
    const sold = s.status === 'sold';
    let buyers = '';
    if (!sold) {
      s.buyers.forEach(b => {
        if (b.status === 'waiting') return;
        const newbie = b.status === 'active' && b.rounds === 0;
        const sub = b.status === 'active' ? T('sales.offers', { v: fmt(b.offer) }) : (b.status === 'left' ? T('sales.left') : T('sales.wait'));
        buyers += '<div class="buyer-row" onclick="openBuyer(\'' + s.uid + '\',\'' + b.id + '\')">' +
          '<div style="min-width:0"><div class="bn">' + (newbie ? '<span class="dotnew"></span>' : '') + esc(b.name) + ' · ' + esc(T('persona.' + b.persona)) + '</div>' +
          '<div style="font-size:11px;color:#8a94a3">' + esc(sub) + '</div></div>' +
          '<div style="display:flex;align-items:center;gap:4px"><div class="bo">' + fmt(b.offer) + ' →</div>' +
          '<button class="trash" title="' + T('sales.deleted') + '" onclick="event.stopPropagation();deleteBuyer(\'' + s.uid + '\',\'' + b.id + '\')">🗑</button></div></div>';
      });
      if (!s.buyers.some(b => b.status !== 'waiting')) buyers = '<div class="sub" style="margin-top:6px;font-size:11.5px;color:#8a94a3">' + T('sales.waiting') + '</div>';
    } else {
      buyers = '<div class="st sold">' + T('sales.soldFor', { v: fmt(s.soldFor) }) + (s.soldTo ? ' · ' + esc(s.soldTo) : '') + '</div>';
    }
    h += '<div class="sale-card"><div class="photo">' + phoneArt(m, (s.uid.length + s.model) | 0) + '</div><div class="body">' +
      '<div class="nm" style="font-weight:700;font-size:13.5px">' + esc(fullName(m)) + '</div>' +
      '<div class="st' + (sold ? ' sold' : '') + '">' + (sold ? '' : T('sales.tag', { v: fmt(s.ask) })) + '</div>' +
      (defs.length ? '<div class="dl" style="font-size:11.5px;color:#c2410c">⚠ ' + esc(defs.map(d => d.short).join(', ')) + '</div>' : '') +
      buyers +
      (sold ? '' : '<button class="link-btn" onclick="cancelSale(\'' + s.uid + '\')">' + T('sales.remove') + '</button>') +
      '</div></div>';
  });
  return h;
}

// ---------- чат с покупателем ----------
function openBuyer(saleUid, buyerId) { overlay = { type: 'buyer', sale: saleUid, buyer: buyerId }; renderOverlay(); }

function buyerLine(b, sale, kind) {
  const pre = (typeof BUYER_PREFIX !== 'undefined' && BUYER_PREFIX[b.persona]) || '';
  switch (kind) {
    case 'intro': return buyerIntro(b, sale);
    case 'push': return pre + choice(BUYER_PUSH) + ' Готов за ' + fmt(b.offer) + '.';
    case 'raise': return pre + 'подниму до ' + fmt(b.offer) + ', но это уже с натяжкой. Берёте?';
    case 'max': return pre + choice(BUYER_MAX).replace('{offer}', fmt(b.offer));
    case 'leave': return pre + choice(BUYER_LEAVE);
    case 'deal': return choice(BUYER_DEAL);
    default: return pre + 'так что, договоримся? Предлагаю ' + fmt(b.offer) + ' ₽.';
  }
}

function buyerChatHTML(saleUid, buyerId) {
  const sale = state.sales.find(x => x.uid === saleUid);
  const b = sale && sale.buyers.find(y => y.id === buyerId);
  if (!sale || !b) return '<div class="page-head"><button class="back" onclick="overlay=null;renderOverlay()">←</button><div class="page-title">' + T('sales.active') + '</div></div>';
  const P = PERSONAS[b.persona];
  const m = PHONES[sale.model];
  let msgs = '';
  b.msgs.forEach(msg => {
    if (msg.from === 'sys') msgs += '<div class="msg sys">' + esc(msg.text) + '</div>';
    else msgs += '<div class="msg ' + (msg.from === 'me' ? 'me' : 'them') + '">' + esc(msg.text) + '</div>';
  });
  if (b.typing) msgs += '<div class="msg them typing">' + T('chat.typing') + '</div>';
  let sugg = '';
  if (b.status === 'active') {
    sugg += '<button class="sugg" onclick="acceptBuyer(\'' + sale.uid + '\',\'' + b.id + '\')">' + T('chat.accept', { v: fmt(b.offer) }) + '</button>';
    sugg += '<button class="sugg" onclick="buyerHold(\'' + sale.uid + '\',\'' + b.id + '\')">' + T('chat.hold', { v: fmt(sale.ask) }) + '</button>';
  }
  const statusLine = sale.status === 'sold' ? T('chat.sold_for', { v: fmt(sale.soldFor) }) : T('chat.your_price', { v: fmt(sale.ask) });
  return '<div class="chat-wrap">' +
    '<div class="page-head"><button class="back" onclick="overlay=null;renderOverlay()">←</button><div class="page-title">' + esc(b.name) + '</div>' +
    '<button class="trash" title="' + T('sales.deleted') + '" onclick="deleteBuyer(\'' + sale.uid + '\',\'' + b.id + '\')">🗑</button>' +
    '<div class="market-hint">' + fmt(sale.ask) + '</div></div>' +
    '<div class="chat-meta"><div class="avatar" style="background:' + P.avatar + '">' + esc(b.name[0]) + '</div><div><b>' + esc(fullName(m)) + '</b> · ' + esc(T('persona.' + b.persona)) + '<br>' + esc(statusLine) + '</div></div>' +
    '<div class="msgs">' + msgs + '</div>' +
    '<div class="chat-suggest">' + sugg + '</div>' +
    '<div class="chat-input"><input id="chatInput" placeholder="' + T('chat.input_buyer') + '" onkeydown="if(event.key===\'Enter\')sendBuyerMsg()">' +
    '<button class="send-btn" onclick="sendBuyerMsg()">➤</button></div>' +
    '</div>';
}

function finalizeDeal(sale, buyer) {
  const price = buyer.dealPrice;
  sale.status = 'sold';
  sale.soldFor = price;
  sale.soldTo = buyer.name + ' (' + T('persona.' + buyer.persona) + ')';
  buyer.status = 'deal';
  state.money += price;
  state.sold = (state.sold || 0) + 1;
  state.earned = (state.earned || 0) + price;
  sale.buyers.forEach(b => {
    if (b !== buyer && b.status === 'active') {
      b.status = 'left';
      b.msgs.push({ from: 'sys', text: 'Товар уже продан.' });
    }
  });
  save();
  checkGoal();
}

function buyerPrompt(sale, buyer, kind) {
  const P = PERSONAS[buyer.persona];
  const m = PHONES[sale.model];
  return 'Ты играешь роль покупателя на барахолке. Персонаж: ' + P.label + ' по имени ' + buyer.name + '. Манера: ' + STYLE_HINT[buyer.persona] + '. ' +
    'Ты хочешь купить ' + fullName(m) + '. Продавец просит ' + sale.ask + ' ₽. Твой потолок ' + buyer.max + ' ₽, сейчас ты предлагаешь ' + buyer.offer + ' ₽. ' +
    (kind === 'deal' ? 'Сделка состоялась по цене ' + buyer.dealPrice + ' ₽ — подтверди и договорись о встрече.' :
      kind === 'max' ? 'Назови свой максимум ' + buyer.offer + ' ₽ и скажи, что выше не пойдёшь.' :
      kind === 'leave' ? 'Откажись от покупки, вежливо попрощайся.' :
      kind === 'push' ? 'Попроси ещё чуть-чуть скинуть и назови ' + buyer.offer + ' ₽.' :
      'Ответь коротко, предложи ' + buyer.offer + ' ₽.') +
    ' Правила: 1–2 коротких предложения, по-русски, в роли, разговорно. Обязательно назови цену числом. Не раскрывай, что ты ИИ. Верни ТОЛЬКО текст сообщения.';
}

function acceptBuyer(saleUid, buyerId) {
  const sale = state.sales.find(x => x.uid === saleUid);
  const b = sale && sale.buyers.find(y => y.id === buyerId);
  if (!sale || !b || sale.status !== 'active' || b.status !== 'active') return;
  b.dealPrice = b.offer;
  b.msgs.push({ from: 'them', text: choice(BUYER_DEAL) });
  finalizeDeal(sale, b);
  haptic('success');
  showToast(T('toast.sold', { v: fmt(b.dealPrice) }));
  render();
}

function buyerHold(saleUid, buyerId) {
  const sale = state.sales.find(x => x.uid === saleUid);
  if (!sale) return;
  sendBuyerMsgText(saleUid, buyerId, T('chat.hold_msg', { v: fmtN(sale.ask) }));
}

async function buyerSay(sale, b, text) {
  b.msgs.push({ from: 'me', text: text });
  haptic('light');
  const price = parseOffer(text);
  const res = buyerStep(b, sale, price);
  b.typing = true; save(); renderOverlay();
  let ai = null;
  if (AI.on) ai = await aiComplete(buyerPrompt(sale, b, res.kind), b.msgs.slice(-7, -1), text);
  if (ai && !/\d/.test(ai)) ai = null;
  if (ai) ai = ai.replace(/^["«]|["»]$/g, '').trim();
  b.typing = false;
  if (res.kind === 'deal') {
    b.dealPrice = b.dealPrice || res.price;
    b.msgs.push({ from: 'them', text: ai || choice(BUYER_DEAL) });
    finalizeDeal(sale, b);
    haptic('success');
    showToast(T('toast.sold', { v: fmt(b.dealPrice) }));
  } else {
    b.msgs.push({ from: 'them', text: ai || buyerLine(b, sale, res.kind) });
  }
  save();
  renderOverlay();
  if (sale.status === 'sold') render();
}

async function sendBuyerMsg() {
  const inp = document.getElementById('chatInput');
  if (!inp) return;
  const text = inp.value.trim();
  if (!text) return;
  inp.value = '';
  if (!overlay || overlay.type !== 'buyer') return;
  const sale = state.sales.find(x => x.uid === overlay.sale);
  const b = sale && sale.buyers.find(y => y.id === overlay.buyer);
  if (!sale || !b) return;
  if (sale.status !== 'active' || b.status !== 'active') return;
  await buyerSay(sale, b, text);
}

function sendBuyerMsgText(saleUid, buyerId, text) {
  const sale = state.sales.find(x => x.uid === saleUid);
  const b = sale && sale.buyers.find(y => y.id === buyerId);
  if (!sale || !b || sale.status !== 'active' || b.status !== 'active') return;
  buyerSay(sale, b, text);
}

// ---------- таймер: приход покупателей ----------
function tick() {
  const now = Date.now();
  let changed = false;
  state.sales.forEach(sale => {
    if (sale.status !== 'active') return;
    sale.buyers.forEach(b => {
      if (b.status === 'waiting' && b.arrival <= now) {
        b.status = 'active';
        b.msgs.push({ from: 'them', text: buyerLine(b, sale, 'intro') });
        changed = true;
        showToast(T('toast.newMsg', { n: b.name + ' (' + T('persona.' + b.persona) + ')' }));
      }
    });
  });
  if (changed) {
    save();
    if (overlay && overlay.type === 'buyer') renderOverlay();
    else if (overlay && overlay.type === 'settings') { /* не мешаем */ }
    if (tab === 'sales' && (!overlay || overlay.type !== 'buyer')) {
      const sc = document.getElementById('screen');
      if (sc) sc.innerHTML = salesHTML();
    }
  }
}

// ---------- настройки ----------
function openSettings() { overlay = { type: 'settings' }; renderOverlay(); }
function closeSettings() { overlay = null; renderOverlay(); }

function settingsHTML() {
  const s = state.settings;
  let langs = '';
  LANGS.forEach(l => {
    langs += '<button class="lang-btn' + (s.lang === l.id ? ' active' : '') + '" onclick="setLang(\'' + l.id + '\')">' + l.label + '</button>';
  });
  return '<div class="page-head"><button class="back" onclick="closeSettings()">←</button><div class="page-title">' + T('settings.title') + '</div></div>' +
    '<div class="page-body">' +
      '<div class="block"><h4>' + T('settings.lang') + '</h4><div class="lang-grid">' + langs + '</div></div>' +
      '<div class="block"><h4>' + T('settings.theme') + '</h4><div class="lang-grid">' +
        '<button class="lang-btn' + (s.theme === 'light' ? ' active' : '') + '" onclick="setTheme(\'light\')">☀️ ' + T('settings.light') + '</button>' +
        '<button class="lang-btn' + (s.theme === 'dark' ? ' active' : '') + '" onclick="setTheme(\'dark\')">🌙 ' + T('settings.dark') + '</button>' +
      '</div></div>' +
      '<div class="block"><h4>' + T('settings.stats') + '</h4><div class="contact">' + T('settings.bought') + ': <b>' + (state.bought || 0) + '</b> · ' + T('settings.sold') + ': <b>' + (state.sold || 0) + '</b> · ' + T('settings.earned') + ': <b>' + fmt(state.earned || 0) + '</b></div></div>' +
      '<div class="block"><div class="switch-row"><div>' + T('settings.haptics') + '</div><button class="switch' + (s.haptics ? ' on' : '') + '" onclick="toggleHaptics()"><span></span></button></div></div>' +
      '<div class="block"><h4>' + T('settings.about') + '</h4><p style="font-size:12px;color:#6b7280">' + T('settings.aboutTxt') + '</p></div>' +
      '<div class="block"><button class="btn red" style="width:100%" onclick="askReset()">' + T('settings.reset') + '</button></div>' +
      '<div class="action-row"><button class="btn primary" onclick="closeSettings()">' + T('settings.done') + '</button></div>' +
    '</div>';
}

function askReset() {
  showModal('<h3>' + T('settings.reset') + '</h3><p>' + T('settings.resetQ') + '</p><div class="modal-actions"><button class="btn" onclick="closeModal()">' + T('settings.no') + '</button><button class="btn red" onclick="doReset()">' + T('settings.yes') + '</button></div>');
}
function doReset() {
  closeModal();
  const keepSettings = state.settings;
  const keepPlayer = state.player;
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  state = newState();
  state.settings = keepSettings;
  state.player = keepPlayer;
  state.listings = genListings(state, 14);
  state.intro = true;
  save();
  overlay = null; tab = 'feed';
  render();
  showToast(T('settings.done'));
}

// ---------- Telegram WebApp ----------
function initTelegram() {
  try {
    tg = (window.Telegram && window.Telegram.WebApp) ? window.Telegram.WebApp : null;
    if (!tg || !tg.initData) return;
    document.body.classList.add('tg');
    tg.ready();
    tg.expand();
    try { if (tg.setHeaderColor) tg.setHeaderColor(state.settings.theme === 'dark' ? '#12161d' : '#f4f5f7'); } catch (e) {}
    const u = tg.initDataUnsafe && tg.initDataUnsafe.user;
    if (u) {
      state.player = { id: u.id, name: u.first_name || u.username || 'Игрок', username: u.username || '', photo: u.photo_url || '' };
    }
  } catch (e) {}
  applyPlayer();
}

function applyPlayer() {
  const p = state.player;
  const nameEl = document.getElementById('userName');
  const avEl = document.getElementById('userAvatar');
  if (p && p.name) {
    PLAYER_NAME = p.name;
    nameEl.textContent = p.name;
    if (p.photo) {
      avEl.innerHTML = '<img src="' + esc(p.photo) + '" alt="">';
    } else {
      avEl.textContent = p.name[0].toUpperCase();
      avEl.style.background = '#7b61ff';
    }
  } else {
    PLAYER_NAME = 'игрок';
    nameEl.textContent = T('app.name');
    avEl.textContent = '🛒';
    avEl.style.background = '#00aaff';
  }
}

// ---------- запуск ----------
function fitPhone() {
  if (document.body.classList.contains('tg')) return;
  const ph = document.querySelector('.phone');
  const s = Math.min(1, (window.innerHeight - 46) / 844, (window.innerWidth - 24) / 390);
  ph.style.transform = 'scale(' + s + ')';
}

function init() {
  state = loadState();
  if (!state) {
    state = newState();
    state.listings = genListings(state, 14);
    save();
  }
  applyLang();
  applyTheme();
  initTelegram();
  PLAYER_NAME = (state.player && state.player.name) || 'игрок';

  document.querySelectorAll('#nav button').forEach(b => {
    b.addEventListener('click', () => {
      tab = b.dataset.tab;
      overlay = null;
      haptic('light');
      render();
    });
  });
  document.getElementById('gearBtn').addEventListener('click', () => { haptic('light'); openSettings(); });

  fitPhone();
  window.addEventListener('resize', fitPhone);
  render();
  setInterval(tick, 1000);
  setInterval(() => {
    const d = new Date();
    document.getElementById('clock').textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }, 20000);

  if (!state.intro) {
    state.intro = true;
    save();
    showModal('<h3>' + T('welcome.title') + '</h3><p>' + T('welcome.text') + '</p><div class="modal-actions"><button class="btn primary" onclick="closeModal()">' + T('welcome.btn') + '</button></div>');
  }
}

document.addEventListener('DOMContentLoaded', init);

