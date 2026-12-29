(() => {
  const HOVER_MS = 600;
  const CACHE_KEY = 'skip-kit';
  const CACHE_MAX = 500;

  // --- continuation: protobuf em base64url ---
  const utf8 = new TextEncoder();
  const concat = (...parts) => Uint8Array.from(parts.flatMap((p) => [...p]));
  const varint = (n) => {
    const out = [];
    while (n > 127) {
      out.push((n & 127) | 128);
      n = Math.floor(n / 128);
    }
    return [...out, n];
  };
  const field = (id, bytes) => concat(varint(id * 8 + 2), varint(bytes.length), bytes);
  const encode = (bytes) =>
    encodeURIComponent(btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_'));

  function continuationFor(videoId) {
    const params = encode(field(162, concat([8, 1], field(2, utf8.encode(videoId)))));
    const panel = concat(field(2, utf8.encode('PAyouchat')), field(3, utf8.encode(params)));
    return encode(concat([0x92, 0xd6, 0xbe, 0x9e, 0x0b], varint(panel.length), panel));
  }

  // --- API ---
  // Mesmo header que o site monta. O cookie não sai daqui, só o hash, e só para o youtube.com.
  async function authHeaders() {
    const cookie = (name) =>
      document.cookie.split('; ').find((c) => c.startsWith(name + '='))?.slice(name.length + 1);
    const sid = cookie('SAPISID') || cookie('__Secure-3PAPISID');
    if (!sid) throw new Error('Entre na sua conta do YouTube para ver resumos');
    const ts = Math.floor(Date.now() / 1000);
    const digest = await crypto.subtle.digest('SHA-1', utf8.encode(`${ts} ${sid} ${location.origin}`));
    const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
    const headers = {
      authorization: `SAPISIDHASH ${ts}_${hex}`,
      'x-goog-authuser': String(ytcfg.get('SESSION_INDEX') || 0),
      'x-origin': location.origin,
    };
    const pageId = ytcfg.get('DELEGATED_SESSION_ID');
    if (pageId) headers['x-goog-pageid'] = pageId;
    return headers;
  }

  function chatItems(node, found = []) {
    if (node && typeof node === 'object') {
      if (node.youChatItemViewModel) found.push(node.youChatItemViewModel);
      Object.values(node).forEach((child) => chatItems(child, found));
    }
    return found;
  }

  async function fetchSummary(videoId, prompt) {
    const res = await fetch('/youtubei/v1/get_panel', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(await authHeaders()) },
      body: JSON.stringify({
        context: ytcfg.get('INNERTUBE_CONTEXT'),
        continuation: continuationFor(videoId),
        formData: {
          inputComposerFormData: {
            clientMessageId: `youchat-${Date.now()}`,
            playerOffsetMs: '0',
            userInputText: prompt,
          },
        },
      }),
    });
    if (!res.ok) throw new Error(`Resumo indisponível (HTTP ${res.status})`);
    const items = chatItems(await res.json());
    const text = items.find((i) => i.text?.content)?.text.content;
    // Erros também voltam com HTTP 200; só respostas de verdade trazem chips de sugestão.
    if (!text || !items.some((i) => i.chipsData)) throw new Error('Resumo indisponível para este vídeo');
    return text
      .replace(/\s*\(\d+:\d\d[\d:,\s–-]*\)/g, '') // timestamps: "(0:15-0:23, 3:31)"
      .replace(/[*\\]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // --- cache ---
  const cache = new Map();
  try {
    JSON.parse(localStorage.getItem(CACHE_KEY) || '[]').forEach(([k, v]) => cache.set(k, v));
  } catch {}
  const pending = new Map();

  // O bridge.js publica aqui o prompt configurado. A chave inclui o prompt: mudou o prompt, resume de novo.
  const currentPrompt = () => document.documentElement.dataset.skipKitPrompt;
  const cacheKey = (videoId, prompt) => `${videoId} ${prompt}`;

  // Um pedido por vez: em paralelo, o YouTube responde "Não posso ajudar você com isso" para parte deles.
  let queue = Promise.resolve();
  function enqueue(videoId, prompt) {
    const request = queue.then(() => {
      if (current !== videoId) throw new Error('O mouse já saiu deste vídeo');
      return fetchSummary(videoId, prompt);
    });
    queue = request.catch(() => {});
    return request;
  }

  function summarize(videoId, prompt) {
    const key = cacheKey(videoId, prompt);
    if (cache.has(key)) return Promise.resolve(cache.get(key));
    if (!pending.has(key)) {
      pending.set(
        key,
        enqueue(videoId, prompt)
          .then((text) => {
            cache.set(key, text);
            try {
              localStorage.setItem(CACHE_KEY, JSON.stringify([...cache].slice(-CACHE_MAX)));
            } catch {}
            return text;
          })
          .finally(() => pending.delete(key)),
      );
    }
    return pending.get(key);
  }

  // --- tooltip ---
  const tip = document.createElement('div');
  tip.id = 'skip-kit';
  tip.style.cssText =
    'position:fixed;z-index:99999;display:none;box-sizing:border-box;padding:10px 12px;border-radius:10px;' +
    'background:#212121;color:#fff;font:500 14px/1.4 Roboto,Arial,sans-serif;' +
    'box-shadow:0 4px 20px rgba(0,0,0,.5);pointer-events:none';
  document.body.append(tip);

  function show(text, rect) {
    tip.textContent = text;
    tip.style.display = 'block';
    tip.style.width = `${Math.max(rect.width, 280)}px`;
    const above = rect.top - tip.offsetHeight - 6;
    tip.style.top = `${above >= 8 ? above : rect.bottom + 6}px`;
    tip.style.left = `${Math.max(8, Math.min(rect.left, innerWidth - tip.offsetWidth - 8))}px`;
  }

  // --- hover ---
  let current = null;
  let timer;

  function leave() {
    clearTimeout(timer);
    current = null;
    tip.style.display = 'none';
  }

  document.addEventListener('mouseover', ({ target }) => {
    // O preview que toca no hover cobre a thumbnail; enquanto o mouse está nele, nada muda.
    if (current && target.closest('ytd-video-preview')) return;
    const link = target.closest('a[href*="/watch?v="]');
    const isThumbnail = link?.querySelector('img, yt-thumbnail-view-model');
    if (!isThumbnail) return leave();
    const videoId = new URL(link.href).searchParams.get('v');
    if (videoId === current) return;
    leave();
    current = videoId;
    const rect = link.getBoundingClientRect();
    timer = setTimeout(async () => {
      const prompt = currentPrompt();
      if (!cache.has(cacheKey(videoId, prompt))) show('Resumindo…', rect);
      const text = await summarize(videoId, prompt).catch((e) => e.message);
      if (current === videoId) show(text, rect);
    }, HOVER_MS);
  });
  document.addEventListener('scroll', leave, { passive: true, capture: true });
  document.addEventListener('click', leave, true);
  document.documentElement.addEventListener('mouseleave', leave);
})();
