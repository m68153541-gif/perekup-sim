// Обёртка над OpenAI. Ключ НЕ хранится в коде (репозиторий публичный):
// его можно положить в localStorage вручную: localStorage.setItem('perekup_openai_key', 'sk-...')
// Если ключа нет или сеть недоступна — игра использует локальный движок диалогов персонажей.
const AI = {
  get key() { try { return localStorage.getItem('perekup_openai_key') || ''; } catch (e) { return ''; } },
  model: 'gpt-4o-mini',
  url: 'https://api.openai.com/v1/chat/completions',
  fails: 0,
  get on() { return !!this.key && this.fails < 2; }
};

async function aiComplete(system, history, userText, timeoutMs) {
  if (!AI.on) return null;
  timeoutMs = timeoutMs || 7000;
  const ctrl = new AbortController();
  const tm = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const messages = [{ role: 'system', content: system }]
      .concat((history || []).map(m => ({ role: m.from === 'me' ? 'user' : 'assistant', content: m.text })))
      .concat([{ role: 'user', content: userText }]);
    const res = await fetch(AI.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + AI.key },
      body: JSON.stringify({
        model: AI.model,
        messages: messages,
        max_tokens: 120,
        temperature: 0.95
      }),
      signal: ctrl.signal
    });
    clearTimeout(tm);
    if (!res.ok) { AI.fails++; return null; }
    const j = await res.json();
    const t = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
    return t ? String(t).trim() : null;
  } catch (e) {
    clearTimeout(tm);
    AI.fails++;
    return null;
  }
}
