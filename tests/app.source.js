(() => {
  'use strict';

  /* =========================================================
     图标
  ========================================================= */
  const ICONS = {
    sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/><path d="M19 16v4M17 18h4"/>',
    refresh: '<path d="M20 7v5h-5"/><path d="M4.5 17v-5h5"/><path d="M6.1 8.6A7.4 7.4 0 0 1 19.8 12"/><path d="M17.9 15.4A7.4 7.4 0 0 1 4.2 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    alert: '<path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 2.2 18a2 2 0 0 0 1.7 3h16.2a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
    upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 20h16"/>',
    download: '<path d="M12 4v12"/><path d="m7 11 5 5 5-5"/><path d="M4 20h16"/>',
    trash: '<path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13"/><path d="M9 7V4h6v3"/>',
    reuse: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m4 17 5.2-5.2 3.6 3.6 2.5-2.5L20 17.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    eye: '<path d="M2.5 12s3.6-6.5 9.5-6.5S21.5 12 21.5 12s-3.6 6.5-9.5 6.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.6"/>',
    eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 6.1A10.8 10.8 0 0 1 12 6c5.9 0 9.5 6 9.5 6a16.7 16.7 0 0 1-3.2 4"/><path d="M6.2 7.7A16.4 16.4 0 0 0 2.5 12s3.6 6 9.5 6c1.2 0 2.3-.2 3.3-.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    zoom: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M11 8v6M8 11h6"/>',
  };
  function icon(name, size = 16, cls = '') {
    return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  }

  /* =========================================================
     基础工具
  ========================================================= */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const uid = () => (window.crypto && crypto.randomUUID
    ? crypto.randomUUID()
    : 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10));

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }
  function escapeAttr(value) { return escapeHtml(value); }
  function truncate(str, max = 72) {
    const s = String(str || '').replace(/\s+/g, ' ').trim();
    return s.length > max ? s.slice(0, max - 1) + '…' : s;
  }
  function shortModel(str, max = 26) {
    let s = String(str || '').replace(/\\/g, '/').split('/').pop() || '';
    s = s.replace(/\s*\[[a-f0-9]{6,}\]\s*$/i, '').trim() || String(str || '');
    return s.length > max ? s.slice(0, max - 1) + '…' : s;
  }
  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1024 / 1024).toFixed(2) + ' MB';
  }
  function formatDuration(ms) {
    const s = Math.max(0, Number(ms || 0) / 1000);
    if (s < 60) return (s < 10 ? s.toFixed(1) : Math.round(s)) + ' 秒';
    const m = Math.floor(s / 60);
    return `${m} 分 ${Math.round(s % 60)} 秒`;
  }
  function shortTime(ts) {
    const d = new Date(ts || Date.now());
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    if (d.toDateString() === now.toDateString()) return `今天 ${hm}`;
    const y = new Date(now); y.setDate(now.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return `昨天 ${hm}`;
    return `${d.getMonth() + 1}月${d.getDate()}日 ${hm}`;
  }
  function sleepAbort(ms, signal) {
    return new Promise((resolve, reject) => {
      if (signal && signal.aborted) {
        reject(new DOMException('Aborted', 'AbortError'));
        return;
      }
      let timer = null;
      const cleanup = () => {
        if (timer) clearTimeout(timer);
        if (signal) signal.removeEventListener('abort', onAbort);
      };
      const onAbort = () => {
        cleanup();
        reject(new DOMException('Aborted', 'AbortError'));
      };
      timer = setTimeout(() => {
        cleanup();
        resolve();
      }, ms);
      if (signal) signal.addEventListener('abort', onAbort, { once: true });
    });
  }

  /* =========================================================
     配置与缓存
  ========================================================= */
  const CONFIG_KEY = 'pixcraft.config.v1';
  const CACHE_KEY = 'pixcraft.cache.v1';
  const DRAFT_KEY = 'pixcraft.draft.v1';
  const DEFAULT_CONFIG = {
    endpoint: '',
    apiKey: '',
    protocol: 'auto',
    loader: '',
    generator: '',
    sizePreset: '1024x1024',
    width: 1024,
    height: 1024,
    steps: 24,
    cfg: 7,
    seed: '',
  };
  let config = { ...DEFAULT_CONFIG };
  let cache = null;
  let draftTimer = null;

  let state = {
    pulling: false,
    configError: false,
    protocolResolved: '',
    apiMeta: {},
    models: [],
    generators: [],
    connectedKey: '',
    history: [],
    current: null,
    result: null,
    lastError: '',
    lastErrorHint: '',
    lastPlan: null,
    initImage: null,
    lightboxId: null,
    objectUrls: new Map(),
    ticker: null,
    resumeNote: '',
  };

  function loadConfig() {
    try {
      const raw = localStorage.getItem(CONFIG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') config = { ...DEFAULT_CONFIG, ...parsed };
      }
    } catch (e) { console.warn('读取配置失败', e); }
    config.steps = clamp(Number(config.steps) || 24, 4, 80);
    config.cfg = clamp(Number(config.cfg) || 7, 1, 20);
    config.width = clamp(Number(config.width) || 1024, 64, 4096);
    config.height = clamp(Number(config.height) || 1024, 64, 4096);
    if (!['auto', 'openai', 'sdwebui', 'comfyui'].includes(config.protocol)) config.protocol = 'auto';
  }
  function saveConfig() {
    try { localStorage.setItem(CONFIG_KEY, JSON.stringify(config)); } catch (e) { /* 忽略配额错误 */ }
  }
  function loadCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      cache = raw ? JSON.parse(raw) : null;
    } catch (e) { cache = null; }
    if (!cache || typeof cache !== 'object') cache = null;
  }
  function saveCache() {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(cache)); } catch (e) { /* 忽略 */ }
  }
  function saveDraft() {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({
        prompt: $('#promptInput').value,
        negativePrompt: $('#negativePromptInput').value,
      }));
    } catch (e) { /* 忽略 */ }
  }
  function scheduleDraft() {
    if (draftTimer) clearTimeout(draftTimer);
    draftTimer = setTimeout(saveDraft, 250);
  }
  function loadDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d && typeof d === 'object') {
        if (typeof d.prompt === 'string') $('#promptInput').value = d.prompt;
        if (typeof d.negativePrompt === 'string') $('#negativePromptInput').value = d.negativePrompt;
      }
    } catch (e) { /* 忽略 */ }
  }

  function normalizeBase(raw) {
    let s = String(raw || '').trim();
    if (!s) return '';
    if (!/^https?:\/\//i.test(s)) {
      s = /^(localhost|127\.|0\.0\.0\.0|\[::1\])/i.test(s) ? 'http://' + s : 'https://' + s;
    }
    s = s.replace(/[?#].*$/, '').replace(/\/+$/, '');
    const strip = [
      '/chat/completions', '/completions',
      '/images/generations', '/images/edits',
      '/sdapi/v1/txt2img', '/sdapi/v1/img2img', '/sdapi/v1',
      '/models', '/prompt',
    ];
    let changed = true;
    let guard = 0;
    while (changed && guard++ < 5) {
      changed = false;
      for (const suffix of strip) {
        if (s.toLowerCase().endsWith(suffix)) {
          s = s.slice(0, -suffix.length).replace(/\/+$/, '');
          changed = true;
          break;
        }
      }
    }
    return s;
  }
  function cacheKey(endpoint, protocol) {
    return normalizeBase(endpoint) + '|' + (protocol || 'auto');
  }
  function protocolLabel(p) {
    return p === 'openai' ? 'OpenAI 兼容' : p === 'sdwebui' ? 'SD WebUI' : p === 'comfyui' ? 'ComfyUI' : '自动识别';
  }
  function generatorSubLabel(p) {
    if (p === 'openai') return '质量档位 / Quality';
    if (p === 'comfyui' || p === 'sdwebui') return '采样器 / Sampler';
    return '采样器 / 质量';
  }

  /* =========================================================
     IndexedDB
  ========================================================= */
  let dbPromise = null;
  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('浏览器不支持 IndexedDB'));
        return;
      }
      const req = indexedDB.open('pixcraft-studio', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('history')) db.createObjectStore('history', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('pending')) db.createObjectStore('pending', { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('打开本地数据库失败'));
    });
    return dbPromise;
  }
  function idbTx(store, mode, fn) {
    return openDB().then((db) => new Promise((resolve, reject) => {
      let request = null;
      let result;
      const tx = db.transaction(store, mode);
      const objectStore = tx.objectStore(store);
      try { request = fn(objectStore); } catch (e) { reject(e); return; }
      if (request && 'result' in request) {
        request.onsuccess = () => { result = request.result; };
      }
      tx.oncomplete = () => resolve(result !== undefined ? result : (request ? request.result : undefined));
      tx.onerror = () => reject(tx.error || (request && request.error) || new Error('本地数据库事务失败'));
      tx.onabort = () => reject(tx.error || new Error('本地数据库事务被中止'));
    }));
  }
  const idb = {
    put: (store, value) => idbTx(store, 'readwrite', (s) => s.put(value)),
    del: (store, key) => idbTx(store, 'readwrite', (s) => s.delete(key)),
    all: (store) => idbTx(store, 'readonly', (s) => s.getAll()),
    clear: (store) => idbTx(store, 'readwrite', (s) => s.clear()),
  };

  /* =========================================================
     图片与 Blob 工具
  ========================================================= */
  function guessMime(bytes) {
    if (!bytes || bytes.length < 4) return 'image/png';
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
    if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
        bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp';
    if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return 'image/gif';
    return 'image/png';
  }
  function dataUrlToBlob(dataUrl) {
    const str = String(dataUrl || '');
    const idx = str.indexOf(',');
    if (idx < 0) throw new Error('无效的 data URL');
    const head = str.slice(0, idx);
    const body = str.slice(idx + 1);
    const mimeMatch = head.match(/data:([^;]+)/i);
    const mime = (mimeMatch && mimeMatch[1]) || 'image/png';
    const isBase64 = /;base64/i.test(head);
    let bytes;
    if (isBase64) {
      const bin = atob(body.replace(/\s/g, ''));
      bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    } else {
      const decoded = decodeURIComponent(body);
      bytes = new TextEncoder().encode(decoded);
    }
    return new Blob([bytes], { type: mime });
  }
  function base64ToBlob(b64) {
    try {
      let s = String(b64 || '').trim();
      if (!s) return null;
      if (s.startsWith('data:')) return dataUrlToBlob(s);
      if (/^https?:\/\//i.test(s)) return null;
      s = s.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/');
      const pad = s.length % 4;
      if (pad) s += '='.repeat(4 - pad);
      const bin = atob(s);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Blob([bytes], { type: guessMime(bytes) });
    } catch (e) {
      return null;
    }
  }
  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const idx = result.indexOf(',');
        resolve(idx >= 0 ? result.slice(idx + 1) : result);
      };
      reader.onerror = () => reject(new Error('读取图片失败'));
      reader.readAsDataURL(blob);
    });
  }
  async function urlToImage(url) {
    try {
      const res = await fetch(url, { mode: 'cors', cache: 'no-store', credentials: 'omit' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const blob = await res.blob();
      if (!blob.size) throw new Error('empty blob');
      if (blob.type && !blob.type.startsWith('image/')) throw new Error('not image');
      return { blob: null, remoteUrl: url, fetchedBlob: blob };
    } catch (e) {
      return { blob: null, remoteUrl: url };
    }
  }
  async function toAssetFromString(str) {
    const s = String(str || '').trim();
    if (!s) throw new AppError('接口返回了空的图片数据。', { kind: 'empty' });
    if (s.startsWith('data:image/')) return { blob: dataUrlToBlob(s) };
    if (/^https?:\/\//i.test(s)) {
      const r = await urlToImage(s);
      return r.fetchedBlob ? { blob: r.fetchedBlob } : { remoteUrl: r.remoteUrl };
    }
    const blob = base64ToBlob(s);
    if (blob) return { blob };
    throw new AppError('接口返回的图片数据无法解析。', { kind: 'parse' });
  }
  async function makeThumb(blob, maxSize = 720) {
    if (!blob) return null;
    try {
      if (!('createImageBitmap' in window)) return blob;
      const bitmap = await createImageBitmap(blob);
      const ratio = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
      const w = Math.max(1, Math.round(bitmap.width * ratio));
      const h = Math.max(1, Math.round(bitmap.height * ratio));
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#f2f0ea';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(bitmap, 0, 0, w, h);
      if (bitmap.close) bitmap.close();
      const out = await new Promise((resolve) => {
        canvas.toBlob((b) => resolve(b), 'image/webp', 0.86);
      });
      return out || blob;
    } catch (e) {
      return blob;
    }
  }
  function extFromBlob(blob, url) {
    const type = (blob && blob.type) || '';
    if (type.includes('jpeg') || type.includes('jpg')) return 'jpg';
    if (type.includes('webp')) return 'webp';
    if (type.includes('gif')) return 'gif';
    if (type.includes('png')) return 'png';
    const m = String(url || '').match(/\.(png|jpe?g|webp|gif)(?:[?#]|$)/i);
    return m ? m[1].toLowerCase().replace('jpeg', 'jpg') : 'png';
  }
  function getItemUrl(item, thumb = false) {
    if (!item) return '';
    const key = item.id + (thumb ? ':thumb' : ':full');
    if (state.objectUrls.has(key)) return state.objectUrls.get(key);
    const blob = thumb ? (item.thumbBlob || item.imageBlob) : item.imageBlob;
    if (blob) {
      const url = URL.createObjectURL(blob);
      state.objectUrls.set(key, url);
      return url;
    }
    return item.remoteUrl || '';
  }
  function revokeItemUrls(id) {
    for (const [key, url] of Array.from(state.objectUrls.entries())) {
      if (key.startsWith(id + ':')) {
        try { URL.revokeObjectURL(url); } catch (e) { /* 忽略 */ }
        state.objectUrls.delete(key);
      }
    }
  }
  function revokeAllUrls() {
    for (const url of state.objectUrls.values()) {
      try { URL.revokeObjectURL(url); } catch (e) { /* 忽略 */ }
    }
    state.objectUrls.clear();
  }

  /* =========================================================
     网络请求
  ========================================================= */
  class AppError extends Error {
    constructor(message, meta = {}) {
      super(message);
      this.name = 'AppError';
      this.meta = meta;
    }
  }
  function authHeaders(extra = {}) {
    const headers = { ...extra };
    const key = String(config.apiKey || '').trim();
    if (key) headers.Authorization = 'Bearer ' + key;
    return headers;
  }
  async function request(url, options = {}) {
    const { method = 'GET', headers = {}, body, timeout = 30000, signal } = options;
    const ctrl = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      try { ctrl.abort(); } catch (e) { /* 忽略 */ }
    }, timeout);
    const onAbort = () => {
      try { ctrl.abort(signal.reason); } catch (e) { try { ctrl.abort(); } catch (_) { /* 忽略 */ } }
    };
    if (signal) {
      if (signal.aborted) onAbort();
      else signal.addEventListener('abort', onAbort, { once: true });
    }
    try {
      return await fetch(url, {
        method,
        headers,
        body,
        signal: ctrl.signal,
        mode: 'cors',
        cache: 'no-store',
        credentials: 'omit',
      });
    } catch (e) {
      if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError');
      if (timedOut) throw new AppError('请求超时，接口暂时没有响应。', { kind: 'timeout', cause: e });
      throw new AppError('无法连接到接口。请检查地址、网络，并确认接口允许跨域访问（CORS）。', { kind: 'network', cause: e });
    } finally {
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onAbort);
    }
  }
  function extractApiMessage(j) {
    if (!j) return '';
    if (typeof j === 'string') return j;
    const err = j.error ?? j;
    if (typeof err === 'string') return err;
    if (err && typeof err === 'object') {
      if (typeof err.message === 'string') return err.message;
      if (typeof err.msg === 'string') return err.msg;
      if (typeof err.detail === 'string') return err.detail;
      if (Array.isArray(err.detail)) {
        return err.detail.map((x) => typeof x === 'string' ? x : [...(x.loc || []), x.msg || x.message || JSON.stringify(x)].join(' ')).join('；');
      }
    }
    if (typeof j.message === 'string') return j.message;
    if (typeof j.detail === 'string') return j.detail;
    if (Array.isArray(j.detail)) {
      return j.detail.map((x) => typeof x === 'string' ? x : [...(x.loc || []), x.msg || x.message || JSON.stringify(x)].join(' ')).join('；');
    }
    if (Array.isArray(j.errors)) {
      return j.errors.map((x) => typeof x === 'string' ? x : (x.message || JSON.stringify(x))).join('；');
    }
    return '';
  }
  async function parseError(res) {
    let text = '';
    try { text = await res.text(); } catch (e) { /* 忽略 */ }
    let detail = text;
    try {
      const j = JSON.parse(text);
      detail = extractApiMessage(j) || text;
    } catch (e) { /* 非 JSON */ }
    detail = String(detail || '').replace(/\s+/g, ' ').trim().slice(0, 420);
    return detail || ('HTTP ' + res.status);
  }
  function httpError(status, detail, kind = 'http') {
    let prefix = '接口返回 ' + status;
    if (status === 401 || status === 403) prefix = '鉴权失败（' + status + '）';
    else if (status === 404) prefix = '接口不存在（404）';
    else if (status === 429) prefix = '请求过于频繁或额度不足（429）';
    else if (status >= 500) prefix = '接口服务异常（' + status + '）';
    return new AppError(detail ? `${prefix}：${detail}` : prefix, { status, kind, detail });
  }
  async function fetchJson(url, { headers = {}, timeout = 12000, signal } = {}) {
    const res = await request(url, {
      method: 'GET',
      headers: { Accept: 'application/json', ...authHeaders(), ...headers },
      timeout,
      signal,
    });
    if (!res.ok) throw httpError(res.status, await parseError(res));
    try { return await res.json(); } catch (e) { throw new AppError('接口返回的不是有效 JSON。', { kind: 'parse' }); }
  }

  /* =========================================================
     协议探测与模型拉取
  ========================================================= */
  const IMAGE_HINTS = /(image|dall.?e|gpt-image|flux|stable|sdxl|sd3|sd-?xl|dream|seedream|kolors|recraft|ideogram|imagen|midjourney|nano.?banana|jimeng|wanx|wan2|photo|paint|art|canvas|diffusion)/i;
  const OPENAI_GENERATORS = [
    { value: 'auto', label: '自动 · 接口默认' },
    { value: 'standard', label: '标准 · Standard' },
    { value: 'hd', label: '高清 · HD' },
    { value: 'low', label: '极速 · Low' },
    { value: 'medium', label: '均衡 · Medium' },
    { value: 'high', label: '精细 · High' },
  ];
  function prioritizeModels(models) {
    // 保持接口返回的原始顺序，只把更可能是图像模型的条目稳定地提到前面。
    return [...models].sort((a, b) => (IMAGE_HINTS.test(b.value) ? 1 : 0) - (IMAGE_HINTS.test(a.value) ? 1 : 0));
  }
  function dedupeByValue(list) {
    const seen = new Set();
    return list.filter((item) => {
      const key = item.value;
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  async function probeOpenAI(base, signal) {
    const roots = base.toLowerCase().endsWith('/v1') ? [base] : [base + '/v1', base];
    let bestErr = null;
    for (const root of roots) {
      try {
        const data = await fetchJson(root + '/models', { timeout: 9000, signal });
        const arr = Array.isArray(data?.data) ? data.data
          : Array.isArray(data?.models) ? data.models
          : Array.isArray(data) ? data : null;
        if (!arr) {
          if (!bestErr) bestErr = new AppError('接口返回格式不是 OpenAI 模型列表。', { kind: 'parse' });
          continue;
        }
        const models = prioritizeModels(arr.map((m) => {
          const id = String(m?.id ?? m?.name ?? m?.model ?? '').trim();
          return id ? { value: id, label: id, meta: m } : null;
        }).filter(Boolean));
        if (!models.length) throw new AppError('接口已连接，但模型列表为空。', { kind: 'empty' });
        const preferred = models.find((m) => IMAGE_HINTS.test(m.value))?.value || models[0].value;
        return {
          protocol: 'openai',
          models,
          generators: OPENAI_GENERATORS.map((g) => ({ ...g })),
          defaultLoader: preferred,
          defaultGenerator: 'auto',
          apiMeta: { openaiRoot: root },
        };
      } catch (e) {
        if (e.name === 'AbortError') throw e;
        if (e instanceof AppError && e.meta?.status && e.meta.status !== 404 && e.meta.status !== 405) bestErr = e;
        else if (!bestErr) bestErr = e;
      }
    }
    throw bestErr || new AppError('未识别到 OpenAI 兼容接口。', { kind: 'detect' });
  }

  async function probeSD(base, { signal } = {}) {
    const api = base.replace(/\/+$/, '');
    const modelsRaw = await fetchJson(api + '/sdapi/v1/sd-models', { timeout: 9000, signal });
    if (!Array.isArray(modelsRaw)) throw new AppError('SD WebUI 模型列表格式不正确。', { kind: 'parse' });
    const models = dedupeByValue(modelsRaw.map((m) => {
      const value = String(m?.title || m?.model_name || m?.filename || '').trim();
      return value ? { value, label: String(m.title || m.model_name || m.filename || value), meta: m } : null;
    }).filter(Boolean));
    if (!models.length) throw new AppError('SD WebUI 已连接，但没有可用模型。', { kind: 'empty' });

    let samplersRaw = null;
    try {
      samplersRaw = await fetchJson(api + '/sdapi/v1/samplers', { timeout: 9000, signal });
    } catch (e) {
      if (e.name === 'AbortError') throw e;
    }
    let generators = Array.isArray(samplersRaw)
      ? dedupeByValue(samplersRaw.map((s) => {
          const name = String(typeof s === 'string' ? s : (s?.name || '')).trim();
          return name ? { value: name, label: name } : null;
        }).filter(Boolean))
      : [];
    if (!generators.length) {
      generators = [{ value: 'auto', label: '自动 · 由接口决定' }];
    }

    let current = '';
    try {
      const opts = await fetchJson(api + '/sdapi/v1/options', { timeout: 6000, signal });
      current = opts?.sd_model_checkpoint ? String(opts.sd_model_checkpoint) : '';
    } catch (e) {
      if (e.name === 'AbortError') throw e;
    }
    let defaultLoader = '';
    if (current) {
      const c = current.split(/\s*\[[a-f0-9]+\]\s*$/i)[0].trim().toLowerCase();
      defaultLoader = models.find((m) => {
        const v = m.value.toLowerCase();
        return m.value === current || v.startsWith(current.toLowerCase()) ||
          m.label === current || v.split(/\s*\[/)[0] === c || v === c;
      })?.value || '';
    }
    defaultLoader = defaultLoader || models[0].value;
    const preferredSamplers = ['DPM++ 2M Karras', 'DPM++ 2M', 'Euler a', 'Euler'];
    let defaultGenerator = generators[0].value;
    for (const name of preferredSamplers) {
      if (generators.some((g) => g.value === name)) { defaultGenerator = name; break; }
    }
    return {
      protocol: 'sdwebui',
      models,
      generators,
      defaultLoader,
      defaultGenerator,
      apiMeta: { sdApiBase: api },
    };
  }

  async function probeComfy(base, { signal } = {}) {
    const api = base.replace(/\/+$/, '');
    const ckptInfo = await fetchJson(api + '/object_info/CheckpointLoaderSimple', { timeout: 9000, signal });
    const ckptNode = ckptInfo?.CheckpointLoaderSimple;
    if (!ckptNode) throw new AppError('未识别到 ComfyUI 节点信息。', { kind: 'parse' });
    const ckptList = ckptNode?.input?.required?.ckpt_name?.[0];
    if (!Array.isArray(ckptList) || !ckptList.length) {
      throw new AppError('ComfyUI 没有返回可用 Checkpoint。', { kind: 'empty' });
    }
    const models = dedupeByValue(ckptList.map((v) => {
      const s = String(v || '').trim();
      return s ? { value: s, label: s } : null;
    }).filter(Boolean));

    let samplerList = [];
    let schedulerList = [];
    try {
      const ks = await fetchJson(api + '/object_info/KSampler', { timeout: 9000, signal });
      const req = ks?.KSampler?.input?.required;
      samplerList = Array.isArray(req?.sampler_name?.[0]) ? req.sampler_name[0] : [];
      schedulerList = Array.isArray(req?.scheduler?.[0]) ? req.scheduler[0] : [];
    } catch (e) {
      if (e.name === 'AbortError') throw e;
    }
    if (!samplerList.length) {
      throw new AppError('ComfyUI 已连接，但未能读取 KSampler 的采样器列表。', { kind: 'parse' });
    }
    const generators = dedupeByValue(samplerList.map((v) => {
      const s = String(v || '').trim();
      return s ? { value: s, label: s } : null;
    }).filter(Boolean));
    const schedulerNames = schedulerList.map((v) => String(v));
    const scheduler = schedulerNames.includes('normal') ? 'normal' : (schedulerNames[0] || 'normal');
    const defaultGenerator = generators.find((g) => g.value === 'euler')?.value || generators[0].value;
    return {
      protocol: 'comfyui',
      models,
      generators,
      defaultLoader: models[0].value,
      defaultGenerator,
      apiMeta: {
        comfyBase: api,
        comfyScheduler: scheduler,
        comfyClientId: uid(),
      },
    };
  }

  async function discoverProtocol(base, protocol, signal) {
    const lower = base.toLowerCase();
    let order;
    if (protocol === 'openai') order = ['openai'];
    else if (protocol === 'sdwebui') order = ['sdwebui'];
    else if (protocol === 'comfyui') order = ['comfyui'];
    else {
      if (/:7860|\/sdapi|automatic1111|forge/.test(lower)) order = ['sdwebui', 'openai', 'comfyui'];
      else if (/:8188|comfy/.test(lower)) order = ['comfyui', 'openai', 'sdwebui'];
      else order = ['openai', 'sdwebui', 'comfyui'];
    }
    const errors = [];
    for (const p of order) {
      try {
        if (p === 'openai') return await probeOpenAI(base, signal);
        if (p === 'sdwebui') return await probeSD(base, { signal });
        return await probeComfy(base, { signal });
      } catch (e) {
        if (e.name === 'AbortError') throw e;
        errors.push({ p, e });
      }
    }
    const score = (e) => {
      const st = e?.meta?.status;
      if (st === 401 || st === 403 || st === 429) return 5;
      if (st && st >= 500) return 4;
      if (e?.meta?.kind === 'timeout') return 3;
      if (e?.meta?.kind === 'network') return 2;
      if (e?.meta?.kind === 'empty') return 2;
      return 1;
    };
    errors.sort((a, b) => score(b.e) - score(a.e));
    const best = errors[0]?.e;
    let message = best?.message || '未能识别接口类型，请手动选择协议后重试。';
    if (best?.meta?.kind === 'network') {
      message = '未能连接到接口。请检查接口地址与网络；如果地址正确，请确认接口已允许 CORS 跨域。本机 SD WebUI 可用 --cors-allow-origins=* 启动，ComfyUI 请启用 --enable-cors-header，并通过 HTTPS 反向代理访问本机 HTTP 服务。';
    }
    throw new AppError(message, { kind: 'detect', cause: best });
  }

  /* =========================================================
     连接状态与模型 UI
  ========================================================= */
  function setConnBadge(text, cls) {
    const badge = $('#connBadge');
    badge.classList.remove('is-connected', 'is-loading', 'is-error');
    if (cls) badge.classList.add(cls);
    $('#connBadgeText').textContent = text;
  }
  function updateConnectionUI() {
    if (state.pulling) {
      setConnBadge('正在连接接口…', 'is-loading');
      return;
    }
    const endpoint = String(config.endpoint || '').trim();
    if (!endpoint) {
      setConnBadge('未连接接口', '');
      return;
    }
    const key = cacheKey(endpoint, config.protocol);
    if (state.protocolResolved && state.connectedKey === key && state.models.length) {
      setConnBadge('已连接 · ' + protocolLabel(state.protocolResolved), 'is-connected');
    } else if (state.configError) {
      setConnBadge('连接失败', 'is-error');
    } else if (state.models.length || state.connectedKey) {
      setConnBadge('配置已变更 · 请重新拉取', '');
    } else {
      setConnBadge('尚未拉取模型', '');
    }
  }
  function showConfigStatus(type, message) {
    const el = $('#configStatus');
    el.className = 'config-status' + (type ? ' ' + type : '');
    const iconName = type === 'ok' ? 'check' : type === 'error' ? 'alert' : type === 'loading' ? 'refresh' : 'info';
    el.innerHTML = `${icon(iconName, 14)}<span id="configStatusText">${escapeHtml(message)}</span>`;
  }
  function updatePullButton() {
    const btn = $('#pullModelsBtn');
    btn.disabled = !!state.pulling;
    btn.innerHTML = state.pulling
      ? `<span class="spinner"></span><span id="pullModelsBtnText">正在连接并拉取模型…</span>`
      : `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 7v5h-5"/><path d="M4.5 17v-5h5"/><path d="M6.1 8.6A7.4 7.4 0 0 1 19.8 12"/><path d="M17.9 15.4A7.4 7.4 0 0 1 4.2 12"/></svg><span id="pullModelsBtnText">拉取模型</span>`;
  }
  function renderModelSelects() {
    const loaderSel = $('#loaderSelect');
    const genSel = $('#generatorSelect');
    const hint = $('#modelCountHint');
    $('#generatorSub').textContent = generatorSubLabel(state.protocolResolved);
    if (!state.models.length) {
      loaderSel.innerHTML = '<option value="">请先拉取模型</option>';
      genSel.innerHTML = '<option value="">请先拉取模型</option>';
      loaderSel.disabled = true;
      genSel.disabled = true;
      hint.textContent = '尚未拉取模型';
      return;
    }
    loaderSel.disabled = false;
    genSel.disabled = false;
    loaderSel.innerHTML = state.models.map((m) =>
      `<option value="${escapeAttr(m.value)}">${escapeHtml(m.label)}</option>`).join('');
    genSel.innerHTML = state.generators.map((g) =>
      `<option value="${escapeAttr(g.value)}">${escapeHtml(g.label)}</option>`).join('');
    loaderSel.value = state.models.some((m) => m.value === config.loader) ? config.loader : state.models[0].value;
    genSel.value = state.generators.some((g) => g.value === config.generator) ? config.generator : state.generators[0].value;
    config.loader = loaderSel.value;
    config.generator = genSel.value;
    hint.textContent = `已拉取 ${state.models.length} 个加载器 · ${state.generators.length} 个生成器`;
  }
  function restoreCache() {
    if (!cache || !config.endpoint) return;
    const key = cacheKey(config.endpoint, config.protocol);
    if (cache.key !== key || !Array.isArray(cache.models) || !cache.models.length) return;
    state.protocolResolved = cache.protocolResolved || '';
    state.apiMeta = cache.apiMeta && typeof cache.apiMeta === 'object' ? cache.apiMeta : {};
    state.models = cache.models;
    state.generators = Array.isArray(cache.generators) ? cache.generators : [];
    state.connectedKey = key;
    if (!state.models.some((m) => m.value === config.loader)) config.loader = state.models[0].value;
    if (!state.generators.some((g) => g.value === config.generator)) {
      config.generator = state.generators[0] ? state.generators[0].value : '';
    }
  }
  function isReady() {
    return !!(config.endpoint.trim() && state.connectedKey === cacheKey(config.endpoint, config.protocol) &&
      state.protocolResolved && state.models.length && state.generators.length &&
      config.loader && config.generator);
  }
  function updateGenerateAvailability() {
    const btn = $('#generateBtn');
    const busy = !!state.current;
    btn.disabled = busy || !isReady();
    if (busy) {
      btn.innerHTML = `<span class="spinner"></span><span>正在生成…</span>`;
      btn.removeAttribute('title');
    } else {
      btn.innerHTML = `${icon('sparkles', 18)}<span>生成图片</span><kbd>Ctrl ↵</kbd>`;
      if (!isReady()) btn.title = '请先连接接口并拉取模型';
      else btn.removeAttribute('title');
    }
    $('#cancelTaskBtn').hidden = !busy;
  }

  async function pullModels() {
    if (state.pulling) return;
    const endpoint = $('#endpointInput').value.trim();
    if (!endpoint) {
      state.configError = false;
      showConfigStatus('error', '请先填写接口地址。');
      updateConnectionUI();
      $('#endpointInput').focus();
      return;
    }
    config.endpoint = endpoint;
    saveConfig();
    state.pulling = true;
    state.configError = false;
    updateConnectionUI();
    updatePullButton();
    showConfigStatus('loading', '正在连接接口并真实拉取模型，请稍候…');
    try {
      const base = normalizeBase(endpoint);
      const found = await discoverProtocol(base, config.protocol, null);
      state.protocolResolved = found.protocol;
      state.apiMeta = found.apiMeta || {};
      state.models = found.models || [];
      state.generators = found.generators || [];
      const loaderStill = state.models.some((m) => m.value === config.loader);
      const genStill = state.generators.some((g) => g.value === config.generator);
      config.loader = loaderStill ? config.loader : found.defaultLoader;
      config.generator = genStill ? config.generator : found.defaultGenerator;
      state.connectedKey = cacheKey(endpoint, config.protocol);
      state.configError = false;
      cache = {
        key: state.connectedKey,
        protocolResolved: found.protocol,
        apiMeta: state.apiMeta,
        models: state.models.slice(0, 500),
        generators: state.generators.slice(0, 200),
        fetchedAt: Date.now(),
      };
      saveCache();
      saveConfig();
      renderModelSelects();
      updateConnectionUI();
      updateGenerateAvailability();
      showConfigStatus('ok', `已连接 ${protocolLabel(found.protocol)} · 真实拉取 ${state.models.length} 个加载器、${state.generators.length} 个生成器`);
      updateIdleEta();
      toast(`已拉取 ${state.models.length} 个模型、${state.generators.length} 个生成器`, 'success');
    } catch (e) {
      state.protocolResolved = '';
      state.apiMeta = {};
      state.models = [];
      state.generators = [];
      state.connectedKey = '';
      state.configError = true;
      cache = null;
      saveCache();
      renderModelSelects();
      updateConnectionUI();
      updateGenerateAvailability();
      const msg = e.message || '拉取模型失败，请检查接口地址与协议。';
      showConfigStatus('error', msg);
      updateIdleEta();
      toast(msg, 'error', 5200);
    } finally {
      state.pulling = false;
      updatePullButton();
      updateConnectionUI();
    }
  }

  /* =========================================================
     尺寸、图片输入与草稿
  ========================================================= */
  function syncSizeUI() {
    const preset = $('#sizePreset').value;
    const custom = preset === 'custom';
    $('#customSizeRow').hidden = !custom;
    if (!custom) {
      const parts = preset.split('x').map(Number);
      if (parts.length === 2 && parts.every((n) => Number.isFinite(n) && n > 0)) {
        config.width = parts[0];
        config.height = parts[1];
        $('#widthInput').value = config.width;
        $('#heightInput').value = config.height;
      }
    } else {
      $('#widthInput').value = config.width || 1024;
      $('#heightInput').value = config.height || 1024;
    }
  }
  function syncRangeUI() {
    $('#stepsRange').value = config.steps;
    $('#stepsValue').textContent = String(config.steps);
    $('#cfgRange').value = config.cfg;
    $('#cfgValue').textContent = String(config.cfg);
  }
  function setInitImage(file) {
    if (!file) return;
    if (!file.type || !file.type.startsWith('image/')) {
      toast('请选择图片文件（PNG / JPG / WebP 等）', 'error');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      toast('参考图不能超过 25 MB', 'error');
      return;
    }
    if (state.initImage && state.initImage.url) {
      try { URL.revokeObjectURL(state.initImage.url); } catch (e) { /* 忽略 */ }
    }
    state.initImage = { file, url: URL.createObjectURL(file), strength: 0.55 };
    $('#imgStrength').value = '0.55';
    $('#imgStrengthValue').textContent = '55%';
    renderInitImage();
    updateIdleEta();
  }
  function clearInitImage() {
    if (state.initImage && state.initImage.url) {
      try { URL.revokeObjectURL(state.initImage.url); } catch (e) { /* 忽略 */ }
    }
    state.initImage = null;
    $('#img2imgInput').value = '';
    renderInitImage();
    updateIdleEta();
  }
  function renderInitImage() {
    const box = $('#img2imgBox');
    const empty = $('#imgDropEmpty');
    const filled = $('#imgPreviewRow');
    if (!state.initImage) {
      box.classList.remove('has-image');
      empty.hidden = false;
      filled.hidden = true;
      return;
    }
    box.classList.add('has-image');
    empty.hidden = true;
    filled.hidden = false;
    $('#imgPreview').src = state.initImage.url;
    $('#imgName').textContent = state.initImage.file.name || '参考图';
    $('#imgSize').textContent = formatBytes(state.initImage.file.size);
    $('#imgStrength').value = String(state.initImage.strength ?? 0.55);
    $('#imgStrengthValue').textContent = Math.round((state.initImage.strength ?? 0.55) * 100) + '%';
  }

  /* =========================================================
     预计时间
  ========================================================= */
  function collectPlan() {
    const preset = $('#sizePreset').value;
    let width = config.width;
    let height = config.height;
    if (preset !== 'custom') {
      const parts = preset.split('x').map(Number);
      if (parts.length === 2) { width = parts[0]; height = parts[1]; }
    } else {
      width = parseInt($('#widthInput').value, 10);
      height = parseInt($('#heightInput').value, 10);
    }
    const steps = parseInt($('#stepsRange').value, 10);
    const cfg = parseFloat($('#cfgRange').value);
    return {
      prompt: $('#promptInput').value.trim(),
      negativePrompt: $('#negativePromptInput').value.trim(),
      width,
      height,
      steps,
      cfg,
      seedInput: $('#seedInput').value.trim(),
      mode: state.initImage ? 'img2img' : 'txt2img',
      strength: state.initImage ? Number($('#imgStrength').value) : null,
      loader: config.loader,
      generator: config.generator,
      provider: state.protocolResolved,
      endpoint: config.endpoint.trim(),
      initImage: state.initImage ? state.initImage.file : null,
      initImageName: state.initImage ? state.initImage.file.name : null,
    };
  }
  function estimateSeconds(plan) {
    if (!plan) return 15;
    const matches = state.history
      .filter((h) => h && h.status === 'done' && h.mode === plan.mode && h.width === plan.width && h.height === plan.height && h.provider === state.protocolResolved)
      .slice(0, 6);
    if (matches.length >= 2) {
      const avg = matches.reduce((sum, h) => sum + (Number(h.durationMs) || 0), 0) / matches.length / 1000;
      if (avg > 0) return clamp(Math.round(avg), 3, 300);
    }
    const pixels = Math.max(1, (plan.width || 1024) * (plan.height || 1024));
    if (state.protocolResolved === 'openai') {
      let base = plan.mode === 'img2img' ? 16 : 12;
      if (/gpt-image|dall-e-3/i.test(plan.loader || '')) base += 5;
      if (pixels > 1024 * 1024) base += 4;
      return base;
    }
    if (state.protocolResolved === 'sdwebui') {
      let base = 7 + (plan.steps || 24) * 0.28 + pixels / 350000;
      if (plan.mode === 'img2img') base *= 0.72;
      return clamp(Math.round(base), 6, 240);
    }
    if (state.protocolResolved === 'comfyui') {
      let base = 8 + (plan.steps || 24) * 0.26 + pixels / 400000;
      if (plan.mode === 'img2img') base *= 0.75;
      return clamp(Math.round(base), 6, 240);
    }
    return 15;
  }
  function updateIdleEta() {
    if (state.current) return;
    const el = $('#etaLine');
    if (!el) return;
    if (state.result) {
      const est = estimateSeconds(collectPlan());
      el.innerHTML = `<span class="eta-dot ok"></span><span>本次用时 ${escapeHtml(formatDuration(state.result.durationMs))} · 下一张预计约 ${est} 秒</span>`;
      return;
    }
    if (!isReady()) {
      el.innerHTML = `<span class="eta-dot"></span><span>连接接口并拉取模型后，这里会显示预计完成时间</span>`;
      return;
    }
    const est = estimateSeconds(collectPlan());
    el.innerHTML = `<span class="eta-dot"></span><span>预计约 ${est} 秒后完成生成</span>`;
  }

  /* =========================================================
     渲染：舞台
  ========================================================= */
  function setStageState(text, cls = '') {
    const el = $('#stageState');
    el.className = 'stage-state' + (cls ? ' ' + cls : '');
    el.textContent = text;
  }
  function renderStage() {
    const body = $('#stageBody');
    if (state.current) {
      const t = state.current;
      setStageState('生成中', 'live');
      const plan = t.plan || {};
      const percentText = t.progress != null ? Math.round(clamp(t.progress, 0, 1) * 100) + '%' : '···';
      body.innerHTML = `
        <div class="stage-running">
          <div class="run-top">
            <span class="live-pill"><i aria-hidden="true"></i>${escapeHtml(t.phase || '正在生成')}</span>
            <span class="run-time" id="stageElapsed">已用 0.0 秒</span>
          </div>
          ${state.resumeNote ? `<div class="resume-note">${icon('refresh', 14)}<span>${escapeHtml(state.resumeNote)}</span></div>` : ''}
          <div class="canvas-skeleton" aria-label="正在生成图片">
            <div class="run-center">
              <div class="run-ring"><span class="spinner accent"></span></div>
              <div class="run-percent" id="stagePercent">${percentText}</div>
              <div class="run-phase" id="stagePhase">${escapeHtml(t.phase || '正在生成')}</div>
              <div class="run-remain" id="stageRemain">预计 ${Math.max(0, Math.ceil(t.etaSec || t.estimateSec || 15))} 秒后完成</div>
            </div>
          </div>
          <div class="run-bar" role="progressbar" aria-label="生成进度"><div class="run-bar-fill" id="stageBarFill"></div></div>
          <div class="run-meta">
            <span class="pill">${escapeHtml(shortModel(plan.loader, 34))}</span>
            <span class="pill">${escapeHtml(plan.generator || '自动')}</span>
            <span class="pill">${plan.width || 1024} × ${plan.height || 1024}</span>
            <span class="pill">${plan.mode === 'img2img' ? '图生图 · ' + Math.round((plan.strength || 0.55) * 100) + '%' : '文生图'}</span>
          </div>
          ${plan.prompt ? `<p class="run-prompt">${escapeHtml(plan.prompt)}</p>` : ''}
        </div>`;
      tick();
      return;
    }
    if (state.result) {
      const item = state.result;
      setStageState('已完成', 'done');
      const fullUrl = getItemUrl(item, false);
      const notesHtml = Array.isArray(item.notes) && item.notes.length
        ? `<div class="detail-note">${escapeHtml(item.notes.join(' · '))}</div>` : '';
      body.innerHTML = `
        <div class="result-wrap">
          <div class="result-head">
            <div>
              <span class="eyebrow-sm">${icon('check', 12)} 生成完成</span>
              <h3>${escapeHtml(truncate(item.prompt, 58))}</h3>
            </div>
            <span class="time-badge">${icon('clock', 13)} ${escapeHtml(formatDuration(item.durationMs))}</span>
          </div>
          <div class="result-image-frame">
            <span class="frame-badge">${item.mode === 'img2img' ? '图生图' : '文生图'}</span>
            <img id="resultImage" src="${escapeAttr(fullUrl)}" alt="${escapeAttr(truncate(item.prompt, 80))}">
          </div>
          <div class="result-actions">
            <button type="button" class="btn btn-dark" data-stage-action="download">${icon('download', 15)} 下载原图</button>
            <button type="button" class="btn btn-outline" data-stage-action="use-ref">${icon('image', 15)} 作为参考图</button>
            <button type="button" class="btn btn-outline" data-stage-action="reuse">${icon('reuse', 15)} 复用参数</button>
          </div>
          <div class="meta-grid">
            <div class="meta-cell"><span>加载器</span><strong title="${escapeAttr(item.loader)}">${escapeHtml(shortModel(item.loader))}</strong></div>
            <div class="meta-cell"><span>生成器</span><strong title="${escapeAttr(item.generator)}">${escapeHtml(item.generator || '自动')}</strong></div>
            <div class="meta-cell"><span>尺寸</span><strong>${item.width} × ${item.height}</strong></div>
            <div class="meta-cell"><span>种子</span><strong title="${escapeAttr(item.seed)}">${escapeHtml(String(item.seed))}</strong></div>
          </div>
          <details class="result-details">
            <summary>查看提示词与完整参数</summary>
            <div class="result-details-body">
              <div class="detail-block"><span>正向提示词</span><p>${escapeHtml(item.prompt || '（无）')}</p></div>
              <div class="detail-block"><span>反向提示词</span><p>${escapeHtml(item.negativePrompt || '（未填写）')}</p></div>
              <div class="detail-block"><span>参数</span><p>${item.steps} 步 · CFG ${item.cfg}${item.mode === 'img2img' ? ' · 重绘 ' + Math.round((item.strength || 0) * 100) + '%' : ''} · ${escapeHtml(shortTime(item.createdAt))}</p></div>
              ${notesHtml}
            </div>
          </details>
        </div>`;
      const img = $('#resultImage');
      if (img) {
        img.addEventListener('click', () => openLightbox(item.id));
        img.addEventListener('error', () => {
          img.alt = '图片链接已失效或无法加载';
          img.style.display = 'none';
          const frame = img.closest('.result-image-frame');
          if (frame && !frame.querySelector('.broken-note')) {
            const note = document.createElement('div');
            note.className = 'broken-note';
            note.style.cssText = 'padding:36px 20px;text-align:center;color:var(--muted);font-size:12px;';
            note.textContent = '图片链接已无法访问，请重新生成。';
            frame.appendChild(note);
          }
        });
      }
      return;
    }
    if (state.lastError) {
      setStageState('未完成', 'error');
      const hintHtml = state.lastErrorHint
        ? `<div class="error-hint">${icon('info', 13)} ${escapeHtml(state.lastErrorHint)}</div>` : '';
      body.innerHTML = `
        <div class="stage-error">
          <div class="error-icon">${icon('alert', 24)}</div>
          <h3>生成没有完成</h3>
          <p class="error-msg">${escapeHtml(state.lastError)}</p>
          ${hintHtml}
          <div class="error-actions">
            <button type="button" class="btn btn-dark" data-stage-action="retry">${icon('refresh', 15)} 重新生成</button>
            <button type="button" class="btn btn-outline" data-stage-action="dismiss">返回编辑</button>
          </div>
        </div>`;
      return;
    }
    setStageState('等待生成', '');
    body.innerHTML = `
      <div class="stage-empty">
        <div class="empty-art" aria-hidden="true">
          <div class="sheet sheet-a"></div>
          <div class="sheet sheet-b"></div>
          <div class="sheet sheet-c"><div class="orb"><svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.6c.4 4.9 2.5 7 7.4 7.4-4.9.4-7 2.5-7.4 7.4-.4-4.9-2.5-7-7.4-7.4 4.9-.4 7-2.5 7.4-7.4Z"/></svg></div></div>
          <span class="float-pill"><i></i>本地保存</span>
        </div>
        <h3>你的下一张作品，就在这里</h3>
        <p>先连接你的图像接口并真实拉取模型，写下提示词，剩下的交给 PixCraft。</p>
        <div class="empty-steps">
          <span><b>01</b>连接接口</span>
          <span><b>02</b>拉取模型</span>
          <span><b>03</b>写下提示词</span>
          <span><b>04</b>开始生成</span>
        </div>
      </div>`;
  }
  function renderActiveStageIfSame(task) {
    if (!state.current || state.current.id !== task.id) return;
    const phaseEl = $('#stagePhase');
    if (phaseEl) phaseEl.textContent = task.phase || '正在生成';
    const livePill = $('.live-pill');
    if (livePill) {
      const keep = livePill.querySelector('i')?.outerHTML || '<i aria-hidden="true"></i>';
      livePill.innerHTML = `${keep}${escapeHtml(task.phase || '正在生成')}`;
    }
    tick();
  }

  /* =========================================================
     倒计时 / 进度 Tick
  ========================================================= */
  function startTicker() {
    stopTicker();
    state.ticker = setInterval(tick, 250);
    tick();
  }
  function stopTicker() {
    if (state.ticker) {
      clearInterval(state.ticker);
      state.ticker = null;
    }
  }
  function tick() {
    const task = state.current;
    if (!task) return;
    const elapsed = (Date.now() - task.createdAt) / 1000;
    const est = Number(task.estimateSec) || 15;
    let remain;
    if (task.etaSec != null && Number.isFinite(Number(task.etaSec))) remain = Math.max(0, Number(task.etaSec));
    else remain = Math.max(0, est - elapsed);
    task.elapsedSec = elapsed;
    task.remainSec = remain;
    let etaText;
    if (remain > 0.5) etaText = `预计 ${Math.max(1, Math.ceil(remain))} 秒后完成生成`;
    else etaText = `已用 ${Math.floor(elapsed)} 秒，即将完成…`;
    const etaLine = $('#etaLine');
    if (etaLine) {
      etaLine.innerHTML = `<span class="eta-dot live"></span><span>${escapeHtml(etaText)}</span>`;
    }
    const elapsedEl = $('#stageElapsed');
    if (elapsedEl) elapsedEl.textContent = `已用 ${formatDuration(elapsed * 1000)}`;
    const remainEl = $('#stageRemain');
    if (remainEl) remainEl.textContent = remain > 0.5 ? `预计 ${Math.max(1, Math.ceil(remain))} 秒后完成` : '正在收取结果…';
    const percentEl = $('#stagePercent');
    if (percentEl) {
      percentEl.textContent = task.progress != null ? Math.round(clamp(task.progress, 0, 1) * 100) + '%' : '···';
    }
    const bar = $('#stageBarFill');
    if (bar) {
      const pct = task.progress != null
        ? clamp(task.progress * 100, 3, 100)
        : clamp((elapsed / est) * 88, 4, 92);
      bar.style.width = pct.toFixed(1) + '%';
    }
  }

  /* =========================================================
     任务持久化
  ========================================================= */
  function stripPlan(plan) {
    const out = { ...plan };
    delete out.initImage;
    delete out.initImageName;
    return out;
  }
  function serializePending(task) {
    return {
      id: task.id,
      kind: task.kind || '',
      status: 'processing',
      createdAt: task.createdAt,
      updatedAt: Date.now(),
      protocol: task.protocol,
      estimateSec: task.estimateSec,
      plan: stripPlan(task.plan || {}),
      initImageBlob: task.initImageBlob || null,
      apiMeta: task.apiMeta || {},
      remoteTaskId: task.remoteTaskId || null,
      pollUrls: task.pollUrls || null,
      promptId: task.promptId || null,
      phase: task.phase || '',
    };
  }
  async function persistPending(task) {
    try {
      if (task.controller && task.controller.signal.aborted) return;
      await idb.put('pending', serializePending(task));
    } catch (e) {
      console.warn('保存任务进度失败', e);
    }
  }
  async function cleanupPending(id) {
    try { await idb.del('pending', id); } catch (e) { /* 忽略 */ }
  }
  function pendingToTask(p) {
    const controller = new AbortController();
    const plan = { ...(p.plan || {}), initImage: p.initImageBlob || null };
    return {
      id: p.id,
      createdAt: p.createdAt || Date.now(),
      updatedAt: p.updatedAt || Date.now(),
      estimateSec: Number(p.estimateSec) || estimateSeconds(plan),
      etaSec: null,
      progress: null,
      phase: '正在恢复任务',
      plan,
      initImageBlob: p.initImageBlob || null,
      controller,
      protocol: p.protocol || state.protocolResolved,
      apiMeta: p.apiMeta || {},
      kind: p.kind || '',
      remoteTaskId: p.remoteTaskId || null,
      pollUrls: p.pollUrls || null,
      promptId: p.promptId || null,
      resumes: 1,
    };
  }

  /* =========================================================
     生成：入口、完成、取消、错误
  ========================================================= */
  function validatePlan(plan) {
    if (!isReady()) return '请先连接接口并拉取模型。';
    if (!plan.prompt) return '请先输入正向提示词。';
    if (!Number.isFinite(plan.width) || !Number.isFinite(plan.height) ||
        plan.width < 64 || plan.height < 64 || plan.width > 4096 || plan.height > 4096) {
      return '画面尺寸需为 64–4096 之间的整数。';
    }
    if (!Number.isFinite(plan.steps) || plan.steps < 1 || plan.steps > 150) return '采样步数需在 1–150 之间。';
    if (!Number.isFinite(plan.cfg) || plan.cfg < 0 || plan.cfg > 30) return '引导强度需在 0–30 之间。';
    if (plan.seedInput && !/^\d+$/.test(plan.seedInput)) return '随机种子需为非负整数，或留空自动随机。';
    return '';
  }
  function resolveSeed(plan) {
    if (plan.seedInput) return Math.min(4294967295, Number(plan.seedInput));
    return Math.floor(Math.random() * 4294967295);
  }
  function buildErrorHint(err) {
    const st = err?.meta?.status;
    if (!st) {
      if (err?.meta?.kind === 'network') {
        return '请检查接口地址是否可访问；浏览器跨域（CORS）被拦截时也会出现此提示。SD WebUI 可用 --cors-allow-origins=* 启动，ComfyUI 请启用 --enable-cors-header；HTTPS 页面访问本机 HTTP 接口时，请通过 HTTPS 反向代理暴露接口。';
      }
      if (err?.meta?.kind === 'timeout') return '接口暂时没有响应。任务可能仍在服务端生成，稍后重试或先调小尺寸。';
      if (err?.meta?.kind === 'poll') return '接口返回了任务编号，但没有可查询的状态地址；请确认该接口支持异步任务查询，或改用 SD WebUI / ComfyUI。';
      return '';
    }
    if (st === 401 || st === 403) return '请检查 API Key 是否正确，以及该密钥是否有调用所选模型的权限。';
    if (st === 404) return '请确认接口地址、协议类型，以及当前模型是否支持图像生成 / 图生图接口。';
    if (st === 429) return '账户额度或请求频率受限，请稍后再试。';
    return '';
  }
  function updateEtaAfterSuccess(item) {
    const est = estimateSeconds(collectPlan());
    const el = $('#etaLine');
    if (el) el.innerHTML = `<span class="eta-dot ok"></span><span>本次生成用时 ${escapeHtml(formatDuration(item.durationMs))} · 下一张预计约 ${est} 秒</span>`;
  }

  async function startGeneration(opts = {}) {
    if (state.current) return;
    if (!isReady()) {
      toast('请先连接接口并拉取模型', 'error');
      return;
    }
    let plan;
    if (opts.plan) {
      plan = { ...opts.plan };
      if (plan.mode === 'img2img' && !plan.initImage && state.initImage) {
        plan.initImage = state.initImage.file;
        plan.strength = Number($('#imgStrength').value) || 0.55;
      }
    } else {
      plan = collectPlan();
    }
    const validation = validatePlan(plan);
    if (validation) {
      toast(validation, 'error');
      if (!plan.prompt) $('#promptInput').focus();
      return;
    }
    if (plan.mode === 'img2img' && !plan.initImage) {
      plan.mode = 'txt2img';
      plan.strength = null;
    }
    plan.seed = resolveSeed(plan);
    plan.estimateSec = estimateSeconds(plan);
    const id = uid();
    const task = {
      id,
      kind: state.protocolResolved === 'sdwebui' ? 'sdwebui'
        : state.protocolResolved === 'comfyui' ? 'comfyui' : 'openai',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      estimateSec: plan.estimateSec,
      etaSec: plan.estimateSec,
      progress: null,
      phase: '正在准备任务',
      plan: stripPlan(plan),
      initImageBlob: plan.initImage || null,
      controller: new AbortController(),
      protocol: state.protocolResolved,
      apiMeta: { ...state.apiMeta },
    };
    state.current = task;
    state.result = null;
    state.lastError = '';
    state.lastErrorHint = '';
    state.lastPlan = null;
    state.resumeNote = '';
    renderStage();
    updateGenerateAvailability();
    startTicker();
    await persistPending(task);
    try {
      let outcome;
      if (task.protocol === 'sdwebui') outcome = await runSDWebUI(task, plan);
      else if (task.protocol === 'comfyui') outcome = await runComfyUI(task, plan);
      else outcome = await runOpenAI(task, plan);
      await completeTask(task, plan, outcome);
    } catch (e) {
      if (e && (e.name === 'AbortError' || task.cancelled)) {
        await cleanupPending(task.id);
        if (state.current && state.current.id === task.id) {
          state.current = null;
          stopTicker();
          renderStage();
          updateGenerateAvailability();
          updateIdleEta();
        }
        return;
      }
      await cleanupPending(task.id);
      if (state.current && state.current.id === task.id) {
        state.current = null;
        state.lastError = (e instanceof AppError) ? e.message : (e && e.message ? e.message : '生成失败，请稍后重试。');
        state.lastErrorHint = buildErrorHint(e);
        state.lastPlan = plan;
        stopTicker();
        renderStage();
        updateGenerateAvailability();
        updateIdleEta();
        toast('生成失败：' + state.lastError, 'error', 5200);
      }
    }
  }

  async function completeTask(task, plan, outcome) {
    if (!task || task.cancelled) return;
    const durationMs = Math.max(0, Date.now() - task.createdAt);
    const blob = outcome?.blob || null;
    const remoteUrl = outcome?.remoteUrl || null;
    if (!blob && !remoteUrl) throw new AppError('接口没有返回可用图片。', { kind: 'empty' });
    const thumbBlob = blob ? await makeThumb(blob) : null;
    const seed = outcome?.meta?.seed != null ? outcome.meta.seed : plan.seed;
    const item = {
      id: task.id,
      createdAt: task.createdAt,
      completedAt: Date.now(),
      status: 'done',
      prompt: plan.prompt || '',
      negativePrompt: plan.negativePrompt || '',
      provider: task.protocol,
      loader: plan.loader || '',
      generator: plan.generator || '',
      width: plan.width,
      height: plan.height,
      steps: plan.steps,
      cfg: plan.cfg,
      seed,
      mode: plan.mode === 'img2img' ? 'img2img' : 'txt2img',
      strength: plan.strength ?? null,
      durationMs,
      imageBlob: blob,
      thumbBlob,
      remoteUrl,
      sourceBlob: plan.initImage || task.initImageBlob || null,
      notes: Array.isArray(outcome.notes) ? outcome.notes : [],
      meta: outcome.meta || {},
    };
    try { await idb.put('history', item); } catch (e) { console.warn('保存历史失败', e); }
    await cleanupPending(task.id);
    state.history.unshift(item);
    if (state.current && state.current.id === task.id) state.current = null;
    state.result = item;
    state.lastError = '';
    state.lastErrorHint = '';
    state.lastPlan = null;
    state.resumeNote = '';
    stopTicker();
    renderStage();
    renderHistory();
    updateGenerateAvailability();
    updateEtaAfterSuccess(item);
    toast(`生成完成 · 用时 ${formatDuration(durationMs)}`, 'success');
  }

  async function cancelCurrentTask() {
    const task = state.current;
    if (!task) return;
    task.cancelled = true;
    task.phase = '正在取消…';
    try { task.controller.abort(); } catch (e) { /* 忽略 */ }
    await cleanupPending(task.id);
    try {
      if (task.protocol === 'sdwebui') {
        const base = task.apiMeta?.sdApiBase || normalizeBase(config.endpoint);
        request(base + '/sdapi/v1/interrupt', {
          method: 'POST', headers: authHeaders(), timeout: 4000,
        }).catch(() => {});
      } else if (task.protocol === 'comfyui') {
        const base = task.apiMeta?.comfyBase || normalizeBase(config.endpoint);
        request(base + '/interrupt', {
          method: 'POST', headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: '{}', timeout: 4000,
        }).catch(() => {});
      }
    } catch (e) { /* 忽略 */ }
    if (state.current && state.current.id === task.id) {
      state.current = null;
      stopTicker();
      renderStage();
      updateGenerateAvailability();
      updateIdleEta();
    }
    toast('已取消本次生成');
  }

  function retryLastPlan() {
    if (state.current) return;
    if (state.lastPlan) {
      const plan = { ...state.lastPlan };
      startGeneration({ plan });
    } else {
      startGeneration();
    }
  }

  /* =========================================================
     OpenAI 兼容
  ========================================================= */
  function openaiOfficial(root) {
    try { return /(^|\.)api\.openai\.com$/i.test(new URL(root).hostname); } catch (e) { return false; }
  }
  function extractImagesFromPayload(payload, { topLevelUrl = true } = {}) {
    const out = [];
    const push = (v) => {
      if (typeof v !== 'string') return;
      const s = v.trim();
      if (s) out.push(s);
    };
    const visit = (node, depth = 0, trusted = false) => {
      if (node == null || depth > 5) return;
      if (typeof node === 'string') {
        if (node.startsWith('data:image/') || node.length > 120) push(node);
        else if (node.startsWith('http') && trusted) push(node);
        return;
      }
      if (Array.isArray(node)) {
        node.forEach((item) => visit(item, depth + 1, true));
        return;
      }
      if (typeof node !== 'object') return;
      push(node.b64_json);
      push(node.base64);
      push(node.image_base64);
      push(node.image_base64_str);
      if (typeof node.url === 'string' && /^(https?:|data:image\/)/.test(node.url)) {
        if (trusted || depth > 0 || topLevelUrl) push(node.url);
      }
      if (typeof node.image_url === 'string') push(node.image_url);
      if (node.image_url && typeof node.image_url === 'object') push(node.image_url.url);
      if (typeof node.image === 'string' && (node.image.startsWith('data:image/') || /^https?:/.test(node.image))) push(node.image);
      if (node.image && typeof node.image === 'object') visit(node.image, depth + 1, true);
      for (const key of ['data', 'images', 'output', 'results', 'result', 'response']) {
        if (node[key] != null) visit(node[key], depth + 1, true);
      }
    };
    visit(payload, 0, false);
    return Array.from(new Set(out.filter(Boolean)));
  }
  function preferImageCandidate(list) {
    if (!Array.isArray(list) || !list.length) return '';
    return list.find((x) => String(x).startsWith('data:image/')) ||
      list.find((x) => !/^https?:/i.test(String(x))) || list[0];
  }
  function resolveMaybeRelative(url, base) {
    if (!url) return '';
    try { return new URL(url, base.replace(/\/+$/, '') + '/').href; } catch (e) { return String(url); }
  }
  function buildOpenAIPollUrls(root, id, data) {
    const direct = data?.poll_url || data?.status_url || data?.urls?.get || data?.urls?.status ||
      data?.links?.self || data?.task_url || '';
    const urls = [];
    if (typeof direct === 'string' && direct) urls.push(resolveMaybeRelative(direct, root));
    const enc = encodeURIComponent(id);
    urls.push(`${root}/tasks/${enc}`, `${root}/images/generations/${enc}`, `${root}/images/tasks/${enc}`);
    return Array.from(new Set(urls));
  }
  async function waitOpenAIAsync(task, root, remoteId, pollUrls) {
    let missRounds = 0;
    let pollRounds = 0;
    while (true) {
      await sleepAbort(1600, task.controller.signal);
      if (task.controller.signal.aborted) throw new DOMException('Aborted', 'AbortError');
      pollRounds++;
      let found = null;
      for (const url of pollUrls) {
        let res;
        try {
          res = await request(url, {
            method: 'GET',
            headers: { Accept: 'application/json', ...authHeaders() },
            timeout: 15000,
            signal: task.controller.signal,
          });
        } catch (e) {
          if (e.name === 'AbortError') throw e;
          continue;
        }
        if (res.status === 404 || res.status === 405) continue;
        if (!res.ok) throw httpError(res.status, await parseError(res));
        try { found = await res.json(); break; } catch (e) { /* 尝试下一个地址 */ }
      }
      if (!found) {
        missRounds++;
        if (missRounds >= 4) {
          throw new AppError('接口返回了任务 ID，但未找到可查询的结果地址。', { kind: 'poll' });
        }
        continue;
      }
      missRounds = 0;
      const status = String(found.status ?? found.state ?? found.task_status ?? found.data?.status ?? found.result?.status ?? '').toLowerCase();
      let prog = found.progress ?? found.percent ?? found.data?.progress ?? found.result?.progress;
      if (typeof prog === 'number') {
        if (prog > 1) prog = prog / 100;
        task.progress = clamp(prog, 0, 1);
      }
      const eta = found.eta ?? found.eta_seconds ?? found.etaSeconds ?? found.data?.eta;
      if (typeof eta === 'number' && Number.isFinite(eta)) task.etaSec = Math.max(0, eta);
      task.phase = /queue|pending|wait/.test(status) ? '后台排队中' : '后台生成中';
      renderActiveStageIfSame(task);

      const imgs = extractImagesFromPayload(found, {
        topLevelUrl: ['succeeded', 'success', 'completed', 'complete', 'done', 'finished', ''].includes(status),
      });
      if (imgs.length) {
        const asset = await toAssetFromString(preferImageCandidate(imgs));
        return asset;
      }
      if (['failed', 'error', 'canceled', 'cancelled', 'expired'].includes(status)) {
        throw new AppError('后台任务失败：' + (extractApiMessage(found) || status), { kind: 'task' });
      }
      if (['succeeded', 'success', 'completed', 'complete', 'done', 'finished'].includes(status)) {
        throw new AppError('后台任务已完成，但没有返回图片。', { kind: 'empty' });
      }
      if (pollRounds > 900) throw new AppError('等待后台任务超时，请稍后重试。', { kind: 'timeout' });
    }
  }

  async function runOpenAI(task, plan) {
    const root = task.apiMeta?.openaiRoot || state.apiMeta?.openaiRoot || normalizeBase(config.endpoint);
    const official = openaiOfficial(root);
    const isI2I = plan.mode === 'img2img';
    const url = root + (isI2I ? '/images/edits' : '/images/generations');
    const useResponseFormat = !/gpt-image/i.test(plan.loader || '');
    const useSeed = !official;
    const useQuality = plan.generator && plan.generator !== 'auto';
    const omitted = new Set();
    const notes = [];
    const cleanedPrompt = plan.prompt;
    const officialPrompt = official && plan.negativePrompt
      ? `${cleanedPrompt}\n\nAvoid or exclude: ${plan.negativePrompt}`
      : cleanedPrompt;
    if (official && plan.negativePrompt) notes.push('官方 OpenAI 不支持独立反向提示词，已合并为 Avoid 指令');
    if (official && plan.seedInput) notes.push('官方 OpenAI 图像接口不接受随机种子，已由接口自行随机');

    const buildBody = () => {
      if (!isI2I) {
        const body = {
          model: plan.loader,
          prompt: officialPrompt,
          n: 1,
          size: `${plan.width}x${plan.height}`,
        };
        if (plan.negativePrompt && !official && !omitted.has('negative_prompt')) body.negative_prompt = plan.negativePrompt;
        if (useQuality && !omitted.has('quality')) body.quality = plan.generator;
        if (useSeed && !omitted.has('seed')) body.seed = plan.seed;
        if (useResponseFormat && !omitted.has('response_format')) body.response_format = 'b64_json';
        return body;
      }
      const fd = new FormData();
      fd.append('model', plan.loader);
      fd.append('prompt', officialPrompt);
      fd.append('n', '1');
      fd.append('size', `${plan.width}x${plan.height}`);
      const imageBlob = plan.initImage || task.initImageBlob;
      fd.append('image', imageBlob, (plan.initImage && plan.initImage.name) || 'reference.png');
      if (plan.negativePrompt && !official && !omitted.has('negative_prompt')) fd.append('negative_prompt', plan.negativePrompt);
      if (useQuality && !omitted.has('quality')) fd.append('quality', plan.generator);
      if (useSeed && !omitted.has('seed')) fd.append('seed', String(plan.seed));
      if (useResponseFormat && !omitted.has('response_format')) fd.append('response_format', 'b64_json');
      return fd;
    };

    task.phase = '正在提交生成任务';
    renderActiveStageIfSame(task);

    for (let attempt = 0; attempt < 6; attempt++) {
      const body = buildBody();
      const isForm = body instanceof FormData;
      const headers = authHeaders(isForm ? {} : { 'Content-Type': 'application/json' });
      headers.Accept = 'application/json';
      const res = await request(url, {
        method: 'POST',
        headers,
        body: isForm ? body : JSON.stringify(body),
        timeout: 360000,
        signal: task.controller.signal,
      });
      if (res.ok) {
        let data;
        try { data = await res.json(); } catch (e) { throw new AppError('接口返回内容不是有效 JSON。', { kind: 'parse' }); }
        const status = String(data?.status ?? data?.state ?? data?.task_status ?? '').toLowerCase();
        const remoteId = data?.task_id || data?.id || data?.request_id || data?.data?.task_id || data?.data?.id;
        const topLevelUrl = !(data?.status || data?.task_id || data?.id || data?.request_id);
        const imgs = extractImagesFromPayload(data, { topLevelUrl });
        if (imgs.length) {
          const asset = await toAssetFromString(preferImageCandidate(imgs));
          return { ...asset, notes, meta: { responseStatus: status || 'succeeded' } };
        }
        if (remoteId && !['failed', 'error', 'canceled', 'cancelled', 'expired'].includes(status)) {
          const pollUrls = buildOpenAIPollUrls(root, remoteId, data);
          task.remoteTaskId = remoteId;
          task.pollUrls = pollUrls;
          task.kind = 'openai-async';
          task.phase = '已进入后台队列';
          await persistPending(task);
          const asset = await waitOpenAIAsync(task, root, remoteId, pollUrls);
          return { ...asset, notes };
        }
        throw new AppError('接口返回成功，但响应中没有图片数据。', { kind: 'empty' });
      }
      const detail = await parseError(res);
      const retryable = res.status === 400 || res.status === 422;
      if (retryable) {
        const lower = detail.toLowerCase();
        let dropped = '';
        if (!omitted.has('negative_prompt') && plan.negativePrompt && !official && lower.includes('negative_prompt')) dropped = 'negative_prompt';
        else if (useQuality && !omitted.has('quality') && lower.includes('quality')) dropped = 'quality';
        else if (useSeed && !omitted.has('seed') && lower.includes('seed')) dropped = 'seed';
        else if (useResponseFormat && !omitted.has('response_format') && (lower.includes('response_format') || lower.includes('response format'))) dropped = 'response_format';
        if (dropped) {
          omitted.add(dropped);
          notes.push(`接口不支持 ${dropped}，已自动省略`);
          continue;
        }
      }
      throw httpError(res.status, detail);
    }
    throw new AppError('接口连续拒绝了可选参数，请检查模型与参数设置。', { kind: 'http' });
  }

  /* =========================================================
     SD WebUI
  ========================================================= */
  async function runSDWebUI(task, plan) {
    const base = task.apiMeta?.sdApiBase || state.apiMeta?.sdApiBase || normalizeBase(config.endpoint);
    const isI2I = plan.mode === 'img2img';
    task.phase = isI2I ? '正在上传参考图并生成' : '模型加载中';
    renderActiveStageIfSame(task);
    const body = {
      prompt: plan.prompt,
      negative_prompt: plan.negativePrompt || '',
      width: plan.width,
      height: plan.height,
      steps: plan.steps,
      cfg_scale: plan.cfg,
      seed: plan.seed,
      batch_size: 1,
      n_iter: 1,
      override_settings: { sd_model_checkpoint: plan.loader },
      override_settings_restore_afterwards: true,
    };
    if (plan.generator && plan.generator !== 'auto') body.sampler_name = plan.generator;
    if (isI2I) {
      const imgBlob = plan.initImage || task.initImageBlob;
      body.init_images = [await blobToBase64(imgBlob)];
      body.denoising_strength = plan.strength ?? 0.55;
    }
    const pollCtrl = new AbortController();
    const linkAbort = () => { try { pollCtrl.abort(); } catch (e) { /* 忽略 */ } };
    task.controller.signal.addEventListener('abort', linkAbort, { once: true });
    let polling = true;
    const pollPromise = (async () => {
      try {
        await sleepAbort(700, pollCtrl.signal);
        while (polling && !pollCtrl.signal.aborted && !task.controller.signal.aborted) {
          try {
            const p = await fetchJson(base + '/sdapi/v1/progress?skip_current_image=false', {
              timeout: 5000, signal: pollCtrl.signal,
            });
            const active = p?.state && Number(p.state.job_count) > 0;
            if (active) {
              if (typeof p.progress === 'number') task.progress = clamp(p.progress, 0, 1);
              if (typeof p.eta_relative === 'number' && p.eta_relative >= 0) {
                task.etaSec = task.etaSec == null ? p.eta_relative : Math.min(Number(task.etaSec), p.eta_relative);
              }
              task.phase = '正在生成图像';
              renderActiveStageIfSame(task);
            }
          } catch (e) {
            if (e.name === 'AbortError') break;
          }
          await sleepAbort(800, pollCtrl.signal);
        }
      } catch (e) { /* 轮询被取消是正常情况 */ }
    })();

    let data;
    try {
      const res = await request(base + (isI2I ? '/sdapi/v1/img2img' : '/sdapi/v1/txt2img'), {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
        body: JSON.stringify(body),
        timeout: 900000,
        signal: task.controller.signal,
      });
      if (!res.ok) throw httpError(res.status, await parseError(res));
      data = await res.json();
    } finally {
      polling = false;
      try { pollCtrl.abort(); } catch (e) { /* 忽略 */ }
      task.controller.signal.removeEventListener('abort', linkAbort);
      pollPromise.catch(() => {});
    }
    const first = data?.images?.[0];
    if (!first) throw new AppError('SD WebUI 没有返回图片数据。', { kind: 'empty' });
    const asset = await toAssetFromString(first);
    let seed = plan.seed;
    try {
      const info = typeof data.info === 'string' ? JSON.parse(data.info) : data.info;
      if (info && info.seed != null && Number.isFinite(Number(info.seed))) seed = Number(info.seed);
    } catch (e) { /* 忽略 */ }
    return { ...asset, meta: { seed } };
  }

  async function resumeSDWebUI(pending) {
    if (state.current) return;
    const task = pendingToTask(pending);
    task.kind = 'sdwebui';
    task.phase = '正在恢复上次的 SD WebUI 任务';
    state.current = task;
    state.result = null;
    state.lastError = '';
    state.lastErrorHint = '';
    state.lastPlan = null;
    state.resumeNote = '检测到未完成的生成任务，已自动恢复进度';
    renderStage();
    updateGenerateAvailability();
    startTicker();
    const base = task.apiMeta?.sdApiBase || normalizeBase(config.endpoint);
    let idleTicks = 0;
    let sawActive = false;
    try {
      while (!task.controller.signal.aborted) {
        let p;
        try {
          p = await fetchJson(base + '/sdapi/v1/progress?skip_current_image=false', {
            timeout: 7000, signal: task.controller.signal,
          });
        } catch (e) {
          if (e.name === 'AbortError') throw e;
          idleTicks++;
          if (idleTicks >= 8) throw e;
          await sleepAbort(1200, task.controller.signal);
          continue;
        }
        const jobCount = Number(p?.state?.job_count || 0);
        const progress = typeof p?.progress === 'number' ? p.progress : 0;
        const currentImage = p?.current_image;
        if (typeof p?.progress === 'number') task.progress = clamp(progress, 0, 1);
        if (typeof p?.eta_relative === 'number' && jobCount > 0) task.etaSec = Math.max(0, p.eta_relative);
        if (jobCount > 0 || (progress > 0.001 && progress < 0.995)) {
          sawActive = true;
          idleTicks = 0;
          task.phase = '正在生成图像（已恢复）';
          renderActiveStageIfSame(task);
          await sleepAbort(1100, task.controller.signal);
          continue;
        }
        // 未观察到运行态时先等几轮，避免误拿上一次任务遗留的 current_image。
        if (currentImage && (sawActive || idleTicks >= 6) && (progress >= 0.995 || jobCount === 0)) {
          task.progress = 1;
          const asset = await toAssetFromString(currentImage);
          await completeTask(task, task.plan, asset);
          return;
        }
        idleTicks++;
        if (idleTicks >= 8) {
          await cleanupPending(task.id);
          if (state.current && state.current.id === task.id) {
            state.current = null;
            stopTicker();
            state.lastError = '上次的 SD WebUI 任务目前不在运行，接口也没有保留结果图。请重新生成。';
            state.lastErrorHint = '若你刚关闭页面，服务端可能已完成任务；SD WebUI 通常会在 /progress 的 current_image 中保留最后一张结果，未保留时只能重新生成。';
            state.lastPlan = task.plan;
            renderStage();
            updateGenerateAvailability();
            updateIdleEta();
          }
          toast('上次任务已中断，请重新生成', 'error');
          return;
        }
        task.phase = '正在等待接口返回结果';
        renderActiveStageIfSame(task);
        await sleepAbort(1200, task.controller.signal);
      }
    } catch (e) {
      if (e.name === 'AbortError' || task.cancelled) return;
      await handleResumeFailure(task, e);
    }
  }

  /* =========================================================
     ComfyUI
  ========================================================= */
  function extractComfyErrors(nodeErrors) {
    try {
      const messages = [];
      for (const nodeId of Object.keys(nodeErrors || {})) {
        const node = nodeErrors[nodeId];
        const errs = node?.errors || [];
        for (const err of errs) {
          const text = [err.message, err.details].filter(Boolean).join('：');
          if (text) messages.push(`节点 ${nodeId}：${text}`);
        }
      }
      return messages.join('；').slice(0, 420);
    } catch (e) { return ''; }
  }
  function buildComfyWorkflow(p) {
    const wf = {
      '1': { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: p.loader } },
      '6': { class_type: 'CLIPTextEncode', inputs: { text: p.prompt, clip: ['1', 1] } },
      '7': { class_type: 'CLIPTextEncode', inputs: { text: p.negativePrompt || '', clip: ['1', 0] } },
      '3': {
        class_type: 'KSampler',
        inputs: {
          seed: p.seed,
          steps: p.steps,
          cfg: p.cfg,
          sampler_name: p.generator,
          scheduler: p.scheduler || 'normal',
          denoise: p.mode === 'img2img' ? (p.strength ?? 0.55) : 1,
          model: ['1', 0],
          positive: ['6', 0],
          negative: ['7', 0],
        },
      },
      '8': { class_type: 'VAEDecode', inputs: { samples: ['3', 0], vae: ['1', 2] } },
      '9': { class_type: 'SaveImage', inputs: { filename_prefix: 'pixcraft', images: ['8', 0] } },
    };
    if (p.mode === 'img2img') {
      wf['10'] = { class_type: 'LoadImage', inputs: { image: p.imageName } };
      wf['11'] = { class_type: 'VAEEncode', inputs: { pixels: ['10', 0], vae: ['1', 2] } };
      wf['3'].inputs.latent_image = ['11', 0];
    } else {
      wf['5'] = { class_type: 'EmptyLatentImage', inputs: { width: p.width, height: p.height, batch_size: 1 } };
      wf['3'].inputs.latent_image = ['5', 0];
    }
    return wf;
  }
  async function runComfyUI(task, plan) {
    const base = task.apiMeta?.comfyBase || state.apiMeta?.comfyBase || normalizeBase(config.endpoint);
    const scheduler = task.apiMeta?.comfyScheduler || state.apiMeta?.comfyScheduler || 'normal';
    let imageName = null;
    if (plan.mode === 'img2img') {
      task.phase = '正在上传参考图';
      renderActiveStageIfSame(task);
      const fd = new FormData();
      const blob = plan.initImage || task.initImageBlob;
      fd.append('image', blob, (plan.initImage && plan.initImage.name) || 'reference.png');
      fd.append('overwrite', 'true');
      fd.append('type', 'input');
      const upRes = await request(base + '/upload/image', {
        method: 'POST', headers: authHeaders(), body: fd, timeout: 120000, signal: task.controller.signal,
      });
      if (!upRes.ok) throw httpError(upRes.status, await parseError(upRes));
      const up = await upRes.json();
      imageName = up.subfolder ? `${up.subfolder}/${up.name}` : up.name;
      if (!imageName) throw new AppError('ComfyUI 上传参考图失败，没有返回文件名。', { kind: 'upload' });
    }
    const workflow = buildComfyWorkflow({
      prompt: plan.prompt,
      negativePrompt: plan.negativePrompt,
      width: plan.width,
      height: plan.height,
      steps: plan.steps,
      cfg: plan.cfg,
      seed: plan.seed,
      loader: plan.loader,
      generator: plan.generator,
      scheduler,
      mode: plan.mode,
      strength: plan.strength ?? 0.55,
      imageName,
    });
    const clientId = task.apiMeta?.comfyClientId || state.apiMeta?.comfyClientId || uid();
    task.phase = '正在提交到 ComfyUI 队列';
    renderActiveStageIfSame(task);
    const res = await request(base + '/prompt', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify({ prompt: workflow, client_id: clientId }),
      timeout: 60000,
      signal: task.controller.signal,
    });
    if (!res.ok) throw httpError(res.status, await parseError(res));
    const data = await res.json();
    if (data?.node_errors && Object.keys(data.node_errors).length) {
      const msg = extractComfyErrors(data.node_errors);
      throw new AppError(msg ? 'ComfyUI 工作流校验失败：' + msg : 'ComfyUI 工作流校验失败。', { kind: 'workflow' });
    }
    const promptId = data?.prompt_id;
    if (!promptId) throw new AppError('ComfyUI 没有返回任务编号。', { kind: 'empty' });
    task.promptId = promptId;
    task.remoteTaskId = promptId;
    task.kind = 'comfyui';
    task.phase = '已加入 ComfyUI 队列';
    await persistPending(task);
    return await waitComfyUI(task, base, promptId);
  }
  async function waitComfyUI(task, base, promptId) {
    let notFoundPolls = 0;
    let transientErrors = 0;
    let totalPolls = 0;
    while (true) {
      if (task.controller.signal.aborted) throw new DOMException('Aborted', 'AbortError');
      await sleepAbort(1200, task.controller.signal);
      totalPolls++;
      if (totalPolls > 1500) throw new AppError('等待 ComfyUI 任务超时，请稍后重试。', { kind: 'timeout' });
      let hist = null;
      try {
        const res = await request(`${base}/history/${encodeURIComponent(promptId)}`, {
          method: 'GET', headers: { Accept: 'application/json', ...authHeaders() },
          timeout: 15000, signal: task.controller.signal,
        });
        if (res.ok) {
          const json = await res.json();
          hist = json?.[promptId] || null;
        } else if (res.status !== 404) {
          throw httpError(res.status, await parseError(res));
        }
      } catch (e) {
        if (e.name === 'AbortError') throw e;
        transientErrors++;
        if (transientErrors > 15) throw e;
        continue;
      }
      transientErrors = 0;
      if (hist) {
        notFoundPolls = 0;
        const st = hist.status || {};
        const errorMsg = (st.messages || []).find((m) => Array.isArray(m) && m[0] === 'execution_error');
        if (st.status_str === 'error' || errorMsg) {
          let msg = 'ComfyUI 执行失败';
          if (errorMsg && errorMsg[1]) {
            msg += '：' + (errorMsg[1].exception_message || errorMsg[1].message || JSON.stringify(errorMsg[1]));
          }
          throw new AppError(msg.slice(0, 460), { kind: 'task' });
        }
        if (st.completed === false) {
          task.phase = '正在生成图像';
          task.progress = null;
          task.etaSec = null;
          renderActiveStageIfSame(task);
          continue;
        }
        const outputs = hist.outputs || {};
        const outputImages = [];
        if (outputs['9'] && Array.isArray(outputs['9'].images)) outputImages.push(...outputs['9'].images);
        for (const val of Object.values(outputs)) {
          if (val && Array.isArray(val.images)) outputImages.push(...val.images);
        }
        const imgInfo = outputImages.find((x) => x && (x.filename || x.name));
        if (imgInfo) {
          const params = new URLSearchParams();
          params.set('filename', imgInfo.filename || imgInfo.name);
          if (imgInfo.subfolder) params.set('subfolder', imgInfo.subfolder);
          params.set('type', imgInfo.type || 'output');
          const imgRes = await request(`${base}/view?${params.toString()}`, {
            method: 'GET', headers: authHeaders(), timeout: 120000, signal: task.controller.signal,
          });
          if (!imgRes.ok) throw httpError(imgRes.status, await parseError(imgRes));
          const blob = await imgRes.blob();
          if (!blob || !blob.size) throw new AppError('ComfyUI 返回的图片为空。', { kind: 'empty' });
          return { blob };
        }
        if (st.completed === true) throw new AppError('ComfyUI 任务完成，但没有输出图片。', { kind: 'empty' });
        continue;
      }
      // 历史里还没有结果：读取队列判断状态
      try {
        const qRes = await request(`${base}/queue`, {
          method: 'GET', headers: { Accept: 'application/json', ...authHeaders() },
          timeout: 8000, signal: task.controller.signal,
        });
        if (qRes.ok) {
          const q = await qRes.json();
          const running = Array.isArray(q.queue_running) &&
            q.queue_running.some((item) => Array.isArray(item) && item[1] === promptId);
          const pendingIdx = Array.isArray(q.queue_pending)
            ? q.queue_pending.findIndex((item) => Array.isArray(item) && item[1] === promptId) : -1;
          if (running) {
            notFoundPolls = 0;
            task.phase = '正在生成图像';
            task.progress = null;
            task.etaSec = null;
            renderActiveStageIfSame(task);
          } else if (pendingIdx >= 0) {
            notFoundPolls = 0;
            task.phase = pendingIdx === 0 ? '排队中 · 下一个就是我' : `排队中 · 前面还有 ${pendingIdx} 个任务`;
            task.etaSec = null;
            renderActiveStageIfSame(task);
          } else {
            notFoundPolls++;
            if (notFoundPolls >= 5) {
              // 再查一次 history，避免刚好在两次请求之间完成
              const recheck = await request(`${base}/history/${encodeURIComponent(promptId)}`, {
                method: 'GET', headers: { Accept: 'application/json', ...authHeaders() },
                timeout: 12000, signal: task.controller.signal,
              }).catch(() => null);
              if (recheck && recheck.ok) {
                try {
                  const j = await recheck.json();
                  if (j?.[promptId]) continue;
                } catch (e) { /* 忽略 */ }
              }
              throw new AppError('ComfyUI 任务已不在队列中，且没有返回结果（可能服务重启或被中断）。请重新生成。', { kind: 'missing' });
            }
          }
        }
      } catch (e) {
        if (e.name === 'AbortError') throw e;
        if (e instanceof AppError && e.meta?.kind === 'missing') throw e;
      }
    }
  }

  async function handleResumeFailure(task, e) {
    if (e && e.name === 'AbortError') return;
    await cleanupPending(task.id);
    if (state.current && state.current.id === task.id) {
      state.current = null;
      stopTicker();
      state.lastError = '上次任务恢复失败：' + ((e && e.message) || '未知错误');
      state.lastErrorHint = buildErrorHint(e);
      state.lastPlan = task.plan;
      state.resumeNote = '';
      renderStage();
      updateGenerateAvailability();
      updateIdleEta();
    }
    toast('任务恢复失败，请重新生成', 'error');
  }

  /* =========================================================
     恢复未完成任务
  ========================================================= */
  async function restorePendingTasks() {
    let pendingList = [];
    try { pendingList = await idb.all('pending'); } catch (e) { return; }
    if (!Array.isArray(pendingList) || !pendingList.length) return;
    pendingList.sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
    const fresh = [];
    for (const p of pendingList) {
      const age = Date.now() - (p.updatedAt || p.createdAt || 0);
      if (age > 12 * 3600 * 1000) {
        await cleanupPending(p.id);
      } else {
        fresh.push(p);
      }
    }
    if (!fresh.length) return;
    const p = fresh[0];
    for (let i = 1; i < fresh.length; i++) await cleanupPending(fresh[i].id);

    const recoverable =
      p.kind === 'sdwebui' ||
      (p.kind === 'comfyui' && (p.promptId || p.remoteTaskId)) ||
      (p.kind === 'openai-async' && p.remoteTaskId && Array.isArray(p.pollUrls) && p.pollUrls.length);
    if (!recoverable) {
      await cleanupPending(p.id);
      state.result = null;
      state.lastError = '上次生成在提交阶段被中断，接口没有返回可恢复的任务编号。';
      state.lastErrorHint = '请点击重新生成。提示：SD WebUI、ComfyUI，以及返回任务编号的异步接口支持在关闭页面后自动恢复任务。';
      state.lastPlan = { ...(p.plan || {}), initImage: p.initImageBlob || null };
      renderStage();
      updateGenerateAvailability();
      updateIdleEta();
      return;
    }

    toast('发现未完成的生成任务，正在自动恢复…', 'info', 3600);
    if (p.kind === 'sdwebui') {
      await resumeSDWebUI(p);
      return;
    }
    const task = pendingToTask(p);
    state.current = task;
    state.result = null;
    state.lastError = '';
    state.lastErrorHint = '';
    state.lastPlan = null;
    state.resumeNote = '检测到未完成的生成任务，已自动恢复进度';
    renderStage();
    updateGenerateAvailability();
    startTicker();
    try {
      if (p.kind === 'comfyui') {
        const base = p.apiMeta?.comfyBase || normalizeBase(config.endpoint);
        const outcome = await waitComfyUI(task, base, p.promptId || p.remoteTaskId);
        await completeTask(task, task.plan, outcome);
      } else if (p.kind === 'openai-async') {
        const root = p.apiMeta?.openaiRoot || normalizeBase(config.endpoint);
        const outcome = await waitOpenAIAsync(task, root, p.remoteTaskId, p.pollUrls || []);
        await completeTask(task, task.plan, outcome);
      }
    } catch (e) {
      await handleResumeFailure(task, e);
    }
  }

  /* =========================================================
     历史记录与灯箱
  ========================================================= */
  function renderHistory() {
    const count = state.history.length;
    $('#historyCount').textContent = String(count);
    $('#navHistoryCount').textContent = String(count);
    const clearBtn = $('#clearHistoryBtn');
    clearBtn.hidden = count === 0;
    const empty = $('#historyEmpty');
    const grid = $('#historyGrid');
    if (!count) {
      empty.hidden = false;
      grid.innerHTML = '';
      return;
    }
    empty.hidden = true;
    grid.innerHTML = state.history.map((item) => {
      const thumbUrl = getItemUrl(item, true);
      return `
        <article class="history-card" data-id="${escapeAttr(item.id)}">
          <button type="button" class="history-thumb" data-history-action="open" aria-label="查看作品详情">
            <img src="${escapeAttr(thumbUrl)}" alt="${escapeAttr(truncate(item.prompt, 76))}" loading="lazy">
            <span class="history-mode">${item.mode === 'img2img' ? '图生图' : '文生图'}</span>
          </button>
          <div class="history-info">
            <button type="button" class="history-prompt" data-history-action="open">${escapeHtml(item.prompt || '无提示词')}</button>
            <div class="history-meta">
              <span>${escapeHtml(shortModel(item.loader, 18))}</span>
              <span class="sep" aria-hidden="true"></span>
              <span>${escapeHtml(formatDuration(item.durationMs))}</span>
              <span class="sep" aria-hidden="true"></span>
              <span>${escapeHtml(shortTime(item.createdAt))}</span>
            </div>
            <div class="history-actions">
              <button type="button" data-history-action="download">${icon('download', 12)} 下载</button>
              <button type="button" data-history-action="reuse">${icon('reuse', 12)} 复用</button>
              <button type="button" class="danger" data-history-action="delete" aria-label="删除作品" title="删除">${icon('trash', 13)}</button>
            </div>
          </div>
        </article>`;
    }).join('');
    $$('#historyGrid img').forEach((img) => {
      img.addEventListener('error', () => img.closest('.history-thumb')?.classList.add('is-broken'));
    });
  }
  function findHistoryItem(id) {
    return state.history.find((h) => h.id === id) || null;
  }
  function downloadItem(item) {
    if (!item) return;
    if (!item.imageBlob && item.remoteUrl) {
      window.open(item.remoteUrl, '_blank', 'noopener');
      toast('已在新窗口打开原图，可右键或长按保存');
      return;
    }
    const url = getItemUrl(item, false) || getItemUrl(item, true);
    if (!url) { toast('图片数据不可用', 'error'); return; }
    const a = document.createElement('a');
    a.href = url;
    a.download = `pixcraft-${String(item.id).slice(0, 8)}.${extFromBlob(item.imageBlob, item.remoteUrl)}`;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('已开始下载', 'success');
  }
  function applyPlanToForm(plan) {
    if (!plan) return;
    $('#promptInput').value = plan.prompt || '';
    $('#negativePromptInput').value = plan.negativePrompt || '';
    const presetValue = `${plan.width}x${plan.height}`;
    const preset = $('#sizePreset');
    const hasPreset = Array.from(preset.options).some((o) => o.value === presetValue && presetValue !== 'custom');
    preset.value = hasPreset ? presetValue : 'custom';
    if (!hasPreset) {
      config.width = plan.width || 1024;
      config.height = plan.height || 1024;
      $('#widthInput').value = config.width;
      $('#heightInput').value = config.height;
    }
    syncSizeUI();
    config.steps = clamp(Number(plan.steps) || 24, 4, 80);
    config.cfg = clamp(Number(plan.cfg) || 7, 1, 20);
    config.seed = plan.seedInput != null ? String(plan.seedInput) : (plan.seed != null ? String(plan.seed) : '');
    if (plan.loader && state.models.some((m) => m.value === plan.loader)) config.loader = plan.loader;
    if (plan.generator && state.generators.some((g) => g.value === plan.generator)) config.generator = plan.generator;
    renderModelSelects();
    syncRangeUI();
    $('#seedInput').value = config.seed;
    if (plan.mode === 'img2img' && plan.sourceBlob instanceof Blob) {
      const name = plan.initImageName || 'reference.png';
      const file = new File([plan.sourceBlob], name, { type: plan.sourceBlob.type || 'image/png' });
      setInitImage(file);
      if (plan.strength != null && Number.isFinite(Number(plan.strength))) {
        const strength = clamp(Number(plan.strength), 0.1, 0.95);
        state.initImage.strength = strength;
        $('#imgStrength').value = String(strength);
        $('#imgStrengthValue').textContent = Math.round(strength * 100) + '%';
      }
    } else if (plan.mode !== 'img2img') {
      clearInitImage();
    }
    saveConfig();
    saveDraft();
    updatePromptCount();
    updateIdleEta();
  }
  function reuseItem(item) {
    if (!item) return;
    const plan = {
      prompt: item.prompt,
      negativePrompt: item.negativePrompt,
      width: item.width,
      height: item.height,
      steps: item.steps,
      cfg: item.cfg,
      seedInput: item.seed != null ? String(item.seed) : '',
      loader: item.loader,
      generator: item.generator,
      mode: item.mode,
      strength: item.strength,
      sourceBlob: item.sourceBlob || null,
      initImageName: item.initImageName || null,
    };
    applyPlanToForm(plan);
    closeLightbox();
    $('#create').scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast('已把这组参数填回创作区', 'success');
  }
  async function useResultAsReference() {
    const item = state.result;
    if (!item) return;
    let blob = item.imageBlob;
    if (!blob && item.remoteUrl) {
      const r = await urlToImage(item.remoteUrl);
      blob = r.fetchedBlob || null;
    }
    if (!blob) { toast('无法读取这张图片作为参考图', 'error'); return; }
    const file = new File([blob], `pixcraft-ref-${String(item.id).slice(0, 6)}.${extFromBlob(blob, item.remoteUrl)}`, { type: blob.type || 'image/png' });
    setInitImage(file);
    $('#create').scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast('已设为参考图，可继续调整后生成', 'success');
  }
  async function deleteHistoryItem(id) {
    const item = findHistoryItem(id);
    if (!item) return;
    try { await idb.del('history', id); } catch (e) { console.warn('删除历史失败', e); }
    revokeItemUrls(id);
    state.history = state.history.filter((h) => h.id !== id);
    if (state.result && state.result.id === id) state.result = null;
    if (state.lightboxId === id) closeLightbox();
    renderHistory();
    renderStage();
    updateEtaPreviewAfterHistoryChange();
    toast('已删除');
  }
  async function clearHistory() {
    if (!state.history.length) return;
    try { await idb.clear('history'); } catch (e) { console.warn('清空历史失败', e); }
    revokeAllUrls();
    state.history = [];
    if (state.result) state.result = null;
    if (state.lightboxId) closeLightbox();
    renderHistory();
    renderStage();
    updateEtaPreviewAfterHistoryChange();
    toast('历史已清空');
  }
  function resetArmedButton(btn) {
    if (!btn || btn.dataset.armed !== '1') return;
    btn.dataset.armed = '';
    if (btn.id === 'clearHistoryBtn') {
      btn.textContent = '清空历史';
      return;
    }
    if (btn.dataset.historyAction === 'delete') {
      btn.innerHTML = icon('trash', 13);
      btn.setAttribute('aria-label', '删除作品');
      btn.title = '删除';
    }
  }
  function armButton(btn, armedLabel) {
    if (!btn) return;
    btn.dataset.armed = '1';
    if (btn.dataset.historyAction === 'delete') {
      btn.textContent = armedLabel || '确认删除？';
    } else {
      btn.textContent = armedLabel || '再点一次确认';
    }
    if (btn._armTimer) clearTimeout(btn._armTimer);
    btn._armTimer = setTimeout(() => resetArmedButton(btn), 3200);
  }
  function updateEtaPreviewAfterHistoryChange() {
    if (!state.current) updateIdleEta();
  }

  function openLightbox(id) {
    const item = findHistoryItem(id);
    if (!item) return;
    state.lightboxId = id;
    const url = getItemUrl(item, false) || getItemUrl(item, true);
    const img = $('#lightboxImage');
    img.src = url;
    img.alt = truncate(item.prompt, 80) || '生成作品大图';
    $('#lightboxInfo').innerHTML = `
      <button type="button" class="lightbox-close" id="lightboxCloseBtn" aria-label="关闭作品详情">${icon('x', 17)}</button>
      <div class="eyebrow">${item.mode === 'img2img' ? 'IMAGE TO IMAGE' : 'TEXT TO IMAGE'} · ${escapeHtml(shortTime(item.createdAt))}</div>
      <h3>${escapeHtml(truncate(item.prompt, 90) || '未填写提示词')}</h3>
      <div class="lb-block"><span>正向提示词</span><p>${escapeHtml(item.prompt || '（无）')}</p></div>
      ${item.negativePrompt ? `<div class="lb-block"><span>反向提示词</span><p>${escapeHtml(item.negativePrompt)}</p></div>` : ''}
      <div class="lb-meta">
        <div><span>加载器</span><strong title="${escapeAttr(item.loader)}">${escapeHtml(shortModel(item.loader, 24))}</strong></div>
        <div><span>生成器</span><strong title="${escapeAttr(item.generator)}">${escapeHtml(item.generator || '自动')}</strong></div>
        <div><span>尺寸</span><strong>${item.width} × ${item.height}</strong></div>
        <div><span>用时</span><strong>${escapeHtml(formatDuration(item.durationMs))}</strong></div>
        <div><span>步数 / CFG</span><strong>${item.steps} 步 · ${item.cfg}</strong></div>
        <div><span>种子</span><strong title="${escapeAttr(item.seed)}">${escapeHtml(String(item.seed))}</strong></div>
      </div>
      ${item.mode === 'img2img' ? `<div class="lb-meta"><div><span>重绘幅度</span><strong>${Math.round((item.strength || 0) * 100)}%</strong></div><div><span>模式</span><strong>图生图</strong></div></div>` : ''}
      ${Array.isArray(item.notes) && item.notes.length ? `<div class="detail-note">${escapeHtml(item.notes.join(' · '))}</div>` : ''}
      <div class="lb-actions">
        <button type="button" class="btn btn-dark" data-lightbox-action="download">${icon('download', 15)} 下载原图</button>
        <button type="button" class="btn btn-outline" data-lightbox-action="reuse">${icon('reuse', 15)} 复用参数</button>
      </div>`;
    const box = $('#lightbox');
    box.hidden = false;
    document.body.classList.add('modal-open');
    requestAnimationFrame(() => box.classList.add('open'));
  }
  function closeLightbox() {
    const box = $('#lightbox');
    if (box.hidden) return;
    box.classList.remove('open');
    document.body.classList.remove('modal-open');
    state.lightboxId = null;
    setTimeout(() => {
      if (!box.classList.contains('open')) {
        box.hidden = true;
        $('#lightboxImage').removeAttribute('src');
        $('#lightboxInfo').innerHTML = '';
      }
    }, 230);
  }

  /* =========================================================
     Toast
  ========================================================= */
  function toast(message, type = 'info', ms = 3200) {
    const stack = $('#toastStack');
    if (!stack) return;
    // 成功提示出现时，清掉可能残留的旧错误提示，避免遮挡操作区。
    if (type === 'success') stack.querySelectorAll('.toast-error').forEach(node => node.remove());
    const el = document.createElement('div');
    el.className = 'toast' + (type === 'error' ? ' toast-error' : type === 'success' ? ' toast-success' : '');
    el.innerHTML = `${icon(type === 'error' ? 'alert' : type === 'success' ? 'check' : 'sparkles', 15)}<span>${escapeHtml(message)}</span>`;
    stack.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 260);
    }, ms);
  }

  /* =========================================================
     表单与事件
  ========================================================= */
  function updatePromptCount() {
    const len = $('#promptInput').value.length;
    $('#promptCount').textContent = `${len} 字`;
  }
  function readConfigToDom() {
    $('#endpointInput').value = config.endpoint;
    $('#apiKeyInput').value = config.apiKey;
    $('#protocolSelect').value = config.protocol;
    $('#sizePreset').value = ['1024x1024', '1024x1536', '1536x1024', '1024x1792', '1792x1024', '768x768', '512x512', 'custom'].includes(config.sizePreset)
      ? config.sizePreset : '1024x1024';
    $('#seedInput').value = config.seed || '';
    syncSizeUI();
    syncRangeUI();
    loadDraft();
    updatePromptCount();
  }
  function handleConfigInputChanged() {
    config.endpoint = $('#endpointInput').value.trim();
    config.apiKey = $('#apiKeyInput').value;
    config.protocol = $('#protocolSelect').value;
    state.configError = false;
    saveConfig();
    updateConnectionUI();
    updateGenerateAvailability();
    updateIdleEta();
  }

  function bindEvents() {
    $('#endpointInput').addEventListener('input', handleConfigInputChanged);
    $('#apiKeyInput').addEventListener('input', handleConfigInputChanged);
    $('#protocolSelect').addEventListener('change', handleConfigInputChanged);
    $('#toggleKeyBtn').addEventListener('click', () => {
      const input = $('#apiKeyInput');
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      $('#toggleKeyBtn').innerHTML = icon(show ? 'eyeOff' : 'eye', 17);
      $('#toggleKeyBtn').setAttribute('aria-label', show ? '隐藏 API Key' : '显示 API Key');
    });
    $('#pullModelsBtn').addEventListener('click', pullModels);
    $('#endpointInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); pullModels(); }
    });
    $('#loaderSelect').addEventListener('change', (e) => {
      config.loader = e.target.value;
      saveConfig();
      updateGenerateAvailability();
      updateIdleEta();
    });
    $('#generatorSelect').addEventListener('change', (e) => {
      config.generator = e.target.value;
      saveConfig();
      updateGenerateAvailability();
      updateIdleEta();
    });

    $('#promptInput').addEventListener('input', () => {
      updatePromptCount();
      scheduleDraft();
      if (!state.current) updateIdleEta();
    });
    $('#negativePromptInput').addEventListener('input', scheduleDraft);
    $('#clearPromptBtn').addEventListener('click', () => {
      $('#promptInput').value = '';
      updatePromptCount();
      saveDraft();
      if (!state.current) updateIdleEta();
      $('#promptInput').focus();
    });
    $$('.chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const text = chip.dataset.chip || '';
        const input = $('#promptInput');
        const current = input.value.trim();
        if (!text) return;
        if (current.includes(text)) {
          toast('这条灵感已经在提示词里了');
          return;
        }
        input.value = current ? `${current.replace(/[，,\s]+$/, '')}, ${text}` : text;
        updatePromptCount();
        saveDraft();
        if (!state.current) updateIdleEta();
        input.focus();
      });
    });

    $('#sizePreset').addEventListener('change', () => {
      config.sizePreset = $('#sizePreset').value;
      syncSizeUI();
      saveConfig();
      if (!state.current) updateIdleEta();
    });
    ['widthInput', 'heightInput'].forEach((id) => {
      $(`#${id}`).addEventListener('input', () => {
        const v = parseInt($(`#${id}`).value, 10);
        if (Number.isFinite(v)) {
          const safe = clamp(v, 64, 4096);
          if (id === 'widthInput') config.width = safe;
          else config.height = safe;
          saveConfig();
          if (!state.current) updateIdleEta();
        }
      });
      $(`#${id}`).addEventListener('blur', () => {
        const v = parseInt($(`#${id}`).value, 10);
        const safe = Number.isFinite(v) ? clamp(v, 64, 4096) : 1024;
        $(`#${id}`).value = safe;
        if (id === 'widthInput') config.width = safe;
        else config.height = safe;
        saveConfig();
        if (!state.current) updateIdleEta();
      });
    });
    $('#stepsRange').addEventListener('input', (e) => {
      config.steps = Number(e.target.value);
      $('#stepsValue').textContent = String(config.steps);
      saveConfig();
      if (!state.current) updateIdleEta();
    });
    $('#cfgRange').addEventListener('input', (e) => {
      config.cfg = Number(e.target.value);
      $('#cfgValue').textContent = String(config.cfg);
      saveConfig();
      if (!state.current) updateIdleEta();
    });
    $('#seedInput').addEventListener('input', (e) => {
      config.seed = e.target.value.trim();
      saveConfig();
    });
    $('#randomSeedBtn').addEventListener('click', () => {
      const value = Math.floor(Math.random() * 4294967295);
      $('#seedInput').value = String(value);
      config.seed = String(value);
      saveConfig();
      toast('已生成新的随机种子');
    });

    $('#imgDropEmpty').addEventListener('click', () => $('#img2imgInput').click());
    $('#img2imgInput').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) setInitImage(file);
    });
    $('#removeImageBtn').addEventListener('click', clearInitImage);
    $('#imgStrength').addEventListener('input', (e) => {
      const v = Number(e.target.value);
      $('#imgStrengthValue').textContent = Math.round(v * 100) + '%';
      if (state.initImage) state.initImage.strength = v;
    });
    const box = $('#img2imgBox');
    ['dragenter', 'dragover'].forEach((evt) => {
      box.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        box.classList.add('dragover');
      });
    });
    ['dragleave', 'dragend'].forEach((evt) => {
      box.addEventListener(evt, (e) => {
        if (evt === 'dragleave' && e.relatedTarget && box.contains(e.relatedTarget)) return;
        box.classList.remove('dragover');
      });
    });
    box.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      box.classList.remove('dragover');
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) setInitImage(file);
    });

    $('#generateBtn').addEventListener('click', () => startGeneration());
    $('#cancelTaskBtn').addEventListener('click', cancelCurrentTask);

    $('#stageBody').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-stage-action]');
      if (!btn) return;
      const action = btn.dataset.stageAction;
      if (action === 'cancel') cancelCurrentTask();
      else if (action === 'retry') retryLastPlan();
      else if (action === 'dismiss') {
        state.lastError = '';
        state.lastErrorHint = '';
        state.lastPlan = null;
        renderStage();
        updateIdleEta();
      } else if (action === 'download') downloadItem(state.result);
      else if (action === 'reuse') reuseItem(state.result);
      else if (action === 'use-ref') useResultAsReference();
    });

    $('#historyGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-history-action]');
      if (!btn) return;
      const card = btn.closest('.history-card');
      const id = card && card.dataset.id;
      if (!id) return;
      const action = btn.dataset.historyAction;
      const item = findHistoryItem(id);
      if (!item) return;
      if (action === 'open') openLightbox(id);
      else if (action === 'download') downloadItem(item);
      else if (action === 'reuse') reuseItem(item);
      else if (action === 'delete') {
        if (btn.dataset.armed === '1') {
          btn.dataset.armed = '';
          deleteHistoryItem(id);
        } else {
          armButton(btn, '确认删除？');
        }
      }
    });
    $('#clearHistoryBtn').addEventListener('click', (e) => {
      const btn = e.currentTarget;
      if (!state.history.length) return;
      if (btn.dataset.armed === '1') {
        btn.dataset.armed = '';
        btn.textContent = '清空历史';
        clearHistory();
      } else {
        armButton(btn, '确认清空？再点一次');
      }
    });

    $('#lightbox').addEventListener('click', (e) => {
      if (e.target === $('#lightbox')) { closeLightbox(); return; }
      if (e.target.closest('#lightboxCloseBtn')) { closeLightbox(); return; }
      const btn = e.target.closest('[data-lightbox-action]');
      if (!btn) return;
      const item = findHistoryItem(state.lightboxId);
      if (!item) return;
      if (btn.dataset.lightboxAction === 'download') downloadItem(item);
      else if (btn.dataset.lightboxAction === 'reuse') reuseItem(item);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !$('#lightbox').hidden) closeLightbox();
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        if (!state.current) startGeneration();
      }
    });
    window.addEventListener('beforeunload', () => {
      // 任务状态已实时写入 IndexedDB；这里只做草稿落盘。
      saveDraft();
    });
  }

  /* =========================================================
     启动
  ========================================================= */
  async function init() {
    loadConfig();
    loadCache();
    readConfigToDom();
    bindEvents();
    updatePullButton();

    restoreCache();
    if (state.models.length) {
      if (!state.models.some((m) => m.value === config.loader)) config.loader = state.models[0].value;
      if (!state.generators.some((g) => g.value === config.generator)) {
        config.generator = state.generators[0] ? state.generators[0].value : '';
      }
      renderModelSelects();
      saveConfig();
      showConfigStatus('ok', `已从本机缓存恢复 ${state.models.length} 个模型与 ${state.generators.length} 个生成器，点击“拉取模型”可刷新`);
    } else {
      renderModelSelects();
      showConfigStatus('', '填写接口地址后点击“拉取模型”，我们会真实请求接口并读取可用模型。');
    }
    updateConnectionUI();
    updateGenerateAvailability();
    updateIdleEta();

    try {
      const history = await idb.all('history');
      state.history = (Array.isArray(history) ? history : [])
        .filter((h) => h && h.id && h.status === 'done')
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    } catch (e) {
      console.warn('读取历史失败', e);
    }
    renderHistory();
    renderStage();
    updateGenerateAvailability();
    updateIdleEta();

    await restorePendingTasks();
  }

  init().catch((e) => {
    console.error('PixCraft 初始化失败', e);
    try {
      toast('页面初始化遇到问题：' + (e.message || e), 'error', 5000);
    } catch (_) { /* 忽略 */ }
  });
})();