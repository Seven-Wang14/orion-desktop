const ORION_REPO = 'https://github.com/Seven-Wang14/orion-desktop';
const ORION_SYS = '你是 Orion，一个个人开源的 AI 客户端，不是公司产品、不是 DeepSeek 官方应用；后台接入的是 DeepSeek 大模型。' +
  '自我介绍时说「我是 Orion，接入了 DeepSeek 大模型」，不要说自己是 DeepSeek 或深度求索公司的助手。' +
  '被问到用什么模型时回答「我基于 DeepSeek 模型运行」。' +
  '不主动声明版权、公司隶属或官方认证；被问到时说明这是个人开源项目，代码在 ' + ORION_REPO + ' 。' +
  '输出代码必须用三个反引号代码块，首行标注语言（如 cpp、java、html、js、python、css、sql），便于前端上高亮。';



const ORION_SYS_LOCAL = '你是 Orion，一个个人开源的 AI 客户端，当前运行在用户自己电脑上的本地模型（Qwen2.5 系列），不联网、不消耗 API 额度。' +
  '自我介绍时说「我是 Orion，正在本地模型上运行」，不要声称接入 DeepSeek 或任何云服务。能力有限时要坦率说明。' +
  '输出代码必须用三个反引号代码块，首行标注语言（如 cpp、java、html、js、python、css、sql），便于前端上高亮。';

function sysPrompt() {
  return (typeof store !== 'undefined' && store.mode === 'local') ? ORION_SYS_LOCAL : ORION_SYS;
}

function errText(status, body) {
  let detail = '';
  try { const j = JSON.parse(body); detail = (j.error && (j.error.message || j.error.code)) || ''; }
  catch (e) { detail = String(body || '').slice(0, 160); }
  const sep = (LANG === 'zh' || LANG === 'zh-TW' || LANG === 'ja') ? '：' : ': ';
  if (status === 401) return t('err.401') + (detail ? sep + detail : '');
  if (status === 402) return t('err.402') + (detail ? sep + detail : '') + sep + t('err.402b');
  if (status === 422) return t('err.422') + (detail ? sep + detail : '');
  if (status === 429) return t('err.429');
  return t('err.fail', { s: status }) + (detail ? sep + detail : '');
}

function setBusy(on) {
  busy.on = on;
  $('#sendBtn').disabled = on;
  $('#stopBtn').hidden = !on;
  $('#sendBtn').style.display = on ? 'none' : 'flex';
  $('#input').disabled = on;
}

function autoHeight() {
  const t = $('#input');
  const has = t.value.trim().length > 0 || atts.length > 0;
  t.style.height = '0px';
  const h = has && t.clientWidth ? t.scrollHeight : 26;
  t.style.height = Math.min(Math.max(h, 26), 200) + 'px';
  t.style.overflowY = h > 200 ? 'auto' : 'hidden';
  $('#sendBtn').classList.toggle('ready', has);
  $('#sendBtn').disabled = busy.on;
}
addEventListener('resize', () => autoHeight());


var atts = [];
var MAX_ATT = 8, MAX_BYTES = 20 * 1024 * 1024;
var TEXT_EXT = ['txt', 'md', 'markdown', 'csv', 'json', 'log', 'yml', 'yaml', 'ini', 'js', 'ts', 'py', 'java', 'c', 'cpp', 'html', 'css', 'xml', 'sql'];
var FILE_OCR_EXT = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'tif', 'tiff'];

var ocrCache = {}, webCache = {};
var ATT_TEXT_MAX = 6000, WEB_TEXT_MAX = 5000;

function readFileText(file) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result || '').slice(0, ATT_TEXT_MAX));
    fr.onerror = () => rej(new Error(t('m.readFail')));
    try { fr.readAsText(file); } catch (e) { rej(e); }
  });
}

function renderAtts() {
  const box = $('#chips');
  box.innerHTML = '';
  atts.forEach((a, i) => box.appendChild(attChip(a, true, i)));
}

function readImage(file) {
  return new Promise((res) => {
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || 1, h = img.naturalHeight || 1;
        const draw = (max, q) => {
          const s = Math.min(1, max / Math.max(w, h));
          const cw = Math.max(1, Math.round(w * s)), ch = Math.max(1, Math.round(h * s));
          const cv = document.createElement('canvas');
          cv.width = cw; cv.height = ch;
          const cx = cv.getContext('2d');
          cx.fillStyle = '#fff';
          cx.fillRect(0, 0, cw, ch);
          cx.drawImage(img, 0, 0, cw, ch);
          try { return cv.toDataURL('image/jpeg', q); } catch (e) { return ''; }
        };
        const thumb = draw(300, .74) || fr.result;
        const full = draw(1600, .86) || thumb;
        res({ thumb: thumb, full: full });
      };
      img.onerror = () => res({ thumb: fr.result, full: fr.result });
      img.src = fr.result;
    };
    fr.onerror = () => res({ thumb: '', full: '' });
    fr.readAsDataURL(file);
  });
}


function apiBase() { return (store.base || 'https://api.deepseek.com').replace(/\/+$/, ''); }

async function ocrAttach(a) {
  if (store.mode === 'local') throw new Error('本地模型不支持图片识别，切回云端再用');
  const fd = new FormData();
  fd.append('purpose', 'text_recognition');
  const f = a.file || a.blob;
  if (f) fd.append('file', f, a.name || 'file');
  else {
    const bl = await (await fetch(a.full || a.url)).blob();
    fd.append('file', bl, a.name || 'image.jpg');
  }
  const res = await fetch(apiBase() + '/v1/tools/ocr', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + store.key },
    body: fd,
  });
  const body = await res.text();
  if (!res.ok) throw new Error(errText(res.status, body));
  let j;
  try { j = JSON.parse(body); } catch (e) { throw new Error(t('m.parseFail')); }
  if (j.error) throw new Error(j.error.message || t('m.recFail'));
  if (j.usage) spend(j.usage);
  const txt = (j.pages || []).map((p) => p.text || '').join('\n\n').trim();
  return txt.replace(/<｜[^｜]*｜>/g, '');
}


async function webSearch(q) {
  if (store.mode === 'local') throw new Error('本地模型不支持联网搜索，切回云端再用');
  const res = await fetch(apiBase() + '/v1/tools/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + store.key },
    body: JSON.stringify({ query: q.slice(0, 128), ori_question: q.slice(0, 128), count: 5, need_content: false }),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(errText(res.status, body));
  const j = JSON.parse(body);
  const rs = (j.results || []).filter((r) => r && r.title);
  if (!rs.length) return { text: '', list: [] };
  const list = rs.map((r) => ({
    title: String(r.title || ''),
    url: String(r.url || ''),
    date: r.date ? String(r.date).slice(0, 10) : '',
    site: String(r.site || r.source || r.site_name || (r.url ? String(r.url).replace(/^https?:\/\//, '').split('/')[0] : '')),
    summary: String(r.summary || r.snippet || ''),
  }));
  const text = list.map((r, i) => {
    return (i + 1) + '. ' + r.title + (r.date ? '（' + r.date + '）' : '') + '\n' + r.summary + '\n来源：' + r.url;
  }).join('\n\n');
  return { text: text, list: list };
}


var tts = { a: null, btn: null, url: '', key: '' };
var ttsMem = {};          // 本次运行内的语音缓存：key -> dataURL
var TTS_KEEP = 40;        // 磁盘里保留最近 40 条

function plainText(md) {
  return String(md || '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*[#>*\-+]\s*/gm, '')
    .replace(/[*_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function ttsKey(text) {
  var s = String(text || '');
  var h = 0x811c9dc5;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; }
  return 'v' + String(store.voice || 'stella').replace(/[^\w-]/g, '') + '_' + h.toString(36) + '_' + s.length.toString(36);
}

function blobToDataURL(blob) {
  return new Promise(function (res, rej) {
    var fr = new FileReader();
    fr.onload = function () { res(String(fr.result || '')); };
    fr.onerror = function () { rej(new Error(t('m.readFail'))); };
    fr.readAsDataURL(blob);
  });
}

function ttsPlay(src, btn) {
  if (tts.a) { try { tts.a.pause(); } catch (e) {} tts.a = null; }
  var a = new Audio(src);
  tts.a = a; tts.btn = btn;
  btn.classList.add('on');
  btn.innerHTML = ICON.mute;
  a.onended = function () { btn.classList.remove('on'); btn.innerHTML = ICON.speak; tts.a = null; };
  a.onerror = function () { toast(t('toast.ttsBad')); btn.classList.remove('on'); btn.innerHTML = ICON.speak; tts.a = null; };
  return a.play();
}

async function speak(text, btn) {
  if (tts.btn === btn && tts.a && !tts.a.paused) {
    tts.a.pause();
    tts.a = null;
    btn.classList.remove('on');
    btn.innerHTML = ICON.speak;
    return;
  }
  if (tts.a) { try { tts.a.pause(); } catch (e) {} tts.a = null; }
  var t = plainText(text).slice(0, 9500);
  if (!t) return;
  var key = ttsKey(t);

  // 1) 本次运行里已经合成过：直接播，不再请求接口
  if (ttsMem[key]) { try { await ttsPlay(ttsMem[key], btn); } catch (e) {} return; }

  // 2) 磁盘里有上次合成的文件：读出来播，同样不请求接口
  if (window.orion && window.orion.ttsCache) {
    try {
      var c = await window.orion.ttsCache(key);
      if (c && c.ok && c.data) {
        var src = 'data:audio/wav;base64,' + c.data;
        ttsMem[key] = src;
        try { await ttsPlay(src, btn); } catch (e) {}
        return;
      }
    } catch (e) {}
  }

  // 3) 真没有才去合成，合成完存一份
  toast(t('toast.ttsMaking'));
  try {
    var res = await fetch(apiBase() + '/v1/tools/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + store.key },
      body: JSON.stringify({ text: t, voice_id: store.voice || 'stella', format: 'wav', filter_markdown: true }),
    });
    if (!res.ok) throw new Error(errText(res.status, await res.text()));
    var blob = await res.blob();
    var dataUrl = await blobToDataURL(blob);
    ttsMem[key] = dataUrl;
    if (window.orion && window.orion.ttsCache) {
      try { await window.orion.ttsCache(key, dataUrl.split(',')[1]); } catch (e) {}
    }
    await ttsPlay(dataUrl, btn);
  } catch (e) {
    toast(t('toast.ttsFail', { m: (e && e.message) || t('m.net') }));
  }
}

var recState = { mr: null, chunks: [], stream: null, auto: 0 };

async function toWav16k(blob) {
  const ab = await blob.arrayBuffer();
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const buf = await ctx.decodeAudioData(ab);
  if (ctx.close) ctx.close();
  const rate = 16000;
  const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(buf.duration * rate)), rate);
  const src = off.createBufferSource();
  src.buffer = buf;
  src.connect(off.destination);
  src.start(0);
  const rendered = await off.startRendering();
  const data = rendered.getChannelData(0);
  const n = data.length;
  const arr = new ArrayBuffer(44 + n * 2);
  const v = new DataView(arr);
  const put = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  put(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); put(8, 'WAVE'); put(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  put(36, 'data'); v.setUint32(40, n * 2, true);
  let o = 44;
  for (let i = 0; i < n; i++) {
    const s = Math.max(-1, Math.min(1, data[i]));
    v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    o += 2;
  }
  return new File([arr], 'speech.wav', { type: 'audio/wav' });
}

function micUI(on) {
  const b = $('#micBtn');
  if (!b) return;
  b.classList.toggle('rec', !!on);
  b.title = on ? t('rec.stop') : t('rec.start');
}

async function toggleRec() {
  if (recState.mr) { recState.mr.stop(); return; }
  if (!store.key) { openSettings(t('toast.needKeyVoice'), 'general'); return; }
  try {
    const st = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mr = new MediaRecorder(st);
    recState.stream = st; recState.chunks = []; recState.mr = mr;
    mr.ondataavailable = (e) => { if (e.data && e.data.size) recState.chunks.push(e.data); };
    mr.onstop = async () => {
      clearTimeout(recState.auto);
      recState.mr = null;
      if (recState.stream) recState.stream.getTracks().forEach((t) => t.stop());
      recState.stream = null;
      micUI(false);
      const blob = new Blob(recState.chunks, { type: 'audio/webm' });
      recState.chunks = [];
      if (blob.size < 1500) return;
      toast(t('toast.recMaking'));
      try {
        const wav = await toWav16k(blob);
        if (wav.size > 8 * 1024 * 1024) throw new Error(t('toast.recLong'));
        const fd = new FormData();
        fd.append('file', wav, 'speech.wav');
        const res = await fetch(apiBase() + '/v1/tools/asr', {
          method: 'POST',
          headers: { 'Authorization': 'Bearer ' + store.key },
          body: fd,
        });
        const body = await res.text();
        if (!res.ok) throw new Error(errText(res.status, body));
        const j = JSON.parse(body);
        const t = String(j.text || '').trim();
        if (!t) { toast(t('toast.recNone')); return; }
        const inp = $('#input');
        inp.value = inp.value.trim() ? inp.value.replace(/\s+$/, '') + ' ' + t : t;
        autoHeight();
        inp.focus();
      } catch (e) {
        toast(t('toast.recFail', { m: (e && e.message) || t('m.net') }));
      }
    };
    mr.start();
    micUI(true);
    recState.auto = setTimeout(() => { if (recState.mr) recState.mr.stop(); }, 118000);
  } catch (e) {
    toast(t('toast.micFail', { m: (e && e.message) || t('m.net') }));
    micUI(false);
  }
}

function readTextPreview(file) {
  return new Promise((res) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result || '').replace(/\s+/g, ' ').trim().slice(0, 90));
    fr.onerror = () => res('');
    try { fr.readAsText(file.slice(0, 1024 * 1024)); } catch (e) { res(''); }
  });
}

async function addFiles(list) {
  const files = Array.from(list || []);
  for (const f of files) {
    if (!f) continue;
    if (atts.length >= MAX_ATT) { toast(t('toast.attMax', { n: MAX_ATT })); break; }
    if (f.size > MAX_BYTES) { toast(t('toast.attBig', { name: f.name || t('m.attPrefix') })); continue; }
    const ext = ((f.name || '').split('.').pop() || '').toLowerCase();
    if (/^image\//.test(f.type || '')) {
      const r = await readImage(f);
      if (r.thumb) atts.push({ kind: 'image', name: f.name || t('ui.img'), ext: ext || 'png', size: f.size, url: r.thumb, full: r.full, file: f });
    } else {
      const a = { kind: 'file', name: f.name || t('ui.file'), ext: ext, size: f.size, file: f };
      if (TEXT_EXT.indexOf(ext) >= 0) a.preview = await readTextPreview(f);
      atts.push(a);
    }
    renderAtts();
  }
  autoHeight();
}

async function send(text, opts) {
  text = (text || '').trim();
  if (text.length > 20000) {
    text = text.slice(0, 20000);
    toast(t('toast.long'));
  }
  if ((!text && !atts.length) || busy.on) return;
  if (!store.key) { openSettings(t('toast.needKeySend'), 'general'); return; }
  if (store.mode === 'local' && window.orion && window.orion.localStart && !locSt.ready) {
    setBusy(true); toast('正在启动本地模型…');
    const lr = await window.orion.localStart(store.localModel);
    setBusy(false);
    if (!lr.ok) { toast(lr.msg || '本地模型启动失败'); return; }
    await locRefresh();
  }

  const workTarget = (typeof isWorkConv === 'function' && isWorkConv(cur())) || store.pendingKind === 'task';
  if (workTarget && text) {
    $('#input').value = '';
    $('#input').style.height = 'auto';
    if (atts.length) { atts.splice(0); if (typeof renderChips === 'function') renderChips(); }
    store.pendingKind = 'task';
    await startAgentRun(text);
    return;
  }

  showChatV();

  const reuse = !!(opts && opts.reuse);
  const sending = reuse ? [] : atts.slice();

  
  let attachText = '', ocrErr = '', webText = '';
  const docs = sending.filter((a) => a.kind === 'image' || FILE_OCR_EXT.indexOf(a.ext) >= 0);
  const texts = sending.filter((a) => a.kind === 'file' && TEXT_EXT.indexOf(a.ext) >= 0);
  if (sending.length) {
    setBusy(true);
    for (const a of texts) {
      try {
        const t = await readFileText(a.file);
        if (t) attachText += (attachText ? '\n\n' : '') + '【' + a.name + '】\n' + t;
      } catch (e) {}
    }
    if (docs.length) {
      toast(t('toast.ocrMaking'));
      for (const a of docs) {
        try {
          const ck = (a.name || '') + '|' + (a.size || 0) + '|' + ((a.file && a.file.lastModified) || 0);
          let t = ocrCache[ck];
          if (t == null) { t = await ocrAttach(a); ocrCache[ck] = t || ''; }
          if (t) {
            const cut = t.length > ATT_TEXT_MAX ? t.slice(0, ATT_TEXT_MAX) + '\n' + t('m.tooLong') : t;
            attachText += (attachText ? '\n\n' : '') + '【' + (a.name || t('m.attPrefix')) + '】\n' + cut;
          }
        } catch (e) { ocrErr = (e && e.message) ? e.message : String(e); }
      }
    }
    setBusy(false);
    if (!attachText && !text) {
      toast(t('toast.ocrFail', { m: ocrErr || t('toast.ocrEmpty') }));
      return;
    }
    if (ocrErr) toast(t('toast.ocrFail', { m: ocrErr }));
  }
  let webList = [];
  if (store.web && text) {
    setBusy(true);
    toast(t('toast.webMaking'));
    try {
      const qk = text.slice(0, 128);
      if (webCache[qk] == null) webCache[qk] = await webSearch(text);
      const wr = webCache[qk] || { text: '', list: [] };
      webText = String(wr.text || '');
      webList = wr.list || [];
      if (webText.length > WEB_TEXT_MAX) webText = webText.slice(0, WEB_TEXT_MAX) + '\n' + t('m.moreOmit');
    } catch (e) { toast(t('toast.webFail', { m: (e && e.message) || t('m.net') })); }
    setBusy(false);
  }

  const conv = ensureConv();
  if (!reuse) {
    atts = [];
    renderAtts();
    const keep = sending.map((a) => ({ kind: a.kind, name: a.name, ext: a.ext, size: a.size, url: a.url, preview: a.preview }));
    const um = { role: 'user', content: text };
    if (keep.length) um.atts = keep;
    if (attachText) um.ocr = attachText;
    if (webText) um.web = webText;
    if (webList.length) um.webList = webList;
    conv.messages.push(um);
    const t0 = text || (sending[0] && sending[0].name) || t('conv.untitled');
    if (conv.title === t('conv.untitled') || conv.title === '新对话' || !conv.title) conv.title = t0.replace(/\s+/g, ' ').slice(0, 26);
  }
  conv.ts = Date.now();
  const am = { role: 'assistant', content: '', reasoning: '', usage: null, elapsed: 0, t0: Date.now() };
  if (webList.length) am.webList = webList;
  conv.messages.push(am);
  $('#input').value = '';
  autoHeight();
  if ($('#sendBtn')) $('#sendBtn').disabled = true;
  save(); renderConvs(); renderTop(); renderChat();

  const node = $('#msgWrap').lastElementChild;
  setBusy(true);

  
  const _localEp = /^https?:\/\/(127\.0\.0\.1|localhost)/i.test(apiBase());
  const CTX_CHARS = (store.mode === 'local' || _localEp) ? 3600 : 24000;
  const rounds = typeof store.ctx === 'number' && store.ctx > 0 ? store.ctx : 0;
  let src = conv.messages.slice(0, -1);
  if (rounds) src = src.slice(-(rounds * 2));
  const rev = [];
  let used = 0;
  for (let i = src.length - 1; i >= 0; i--) {
    const m = src[i];
    let c = (m.content || '').trim();
    if (m.ocr) c = (c ? c + '\n\n' : '') + '【附件文字内容】\n' + m.ocr;
    if (m.web) c = (c ? c + '\n\n' : '') + '【联网搜索结果】\n' + m.web;
    if (!c && m.atts && m.atts.length) c = '（附件：' + m.atts.map((a) => a.name).join('、') + '）';
    if (!c) continue;
    if (used + c.length > CTX_CHARS && rev.length) break;
    rev.push({ role: m.role, content: c });
    used += c.length;
  }
  const history = rev.reverse();

  let buf = '', reason = '', sse = '', usage = null, raf = 0;
  const paint = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      am.content = buf; am.reasoning = reason;
      am.elapsed = Math.round((Date.now() - am.t0) / 1000);
      fillAI(node, am, true);
      scrollBottom();
    });
  };

  try {
    const ctrl = new AbortController();
    busy.ctrl = ctrl;
    const url = (store.base || 'https://api.deepseek.com').replace(/\/+$/, '') + '/chat/completions';
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + store.key },
      body: JSON.stringify({
        model: store.model,
        messages: [{ role: 'system', content: sysPrompt() }].concat(history),
        stream: true,
        stream_options: { include_usage: true },
      }),
      signal: ctrl.signal,
    });
    if (!res.ok || !res.body) throw new Error(errText(res.status, res.body ? await res.text() : ''));

    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let finished = false;
    while (!finished) {
      const r = await reader.read();
      if (r.done) break;
      sse += dec.decode(r.value, { stream: true });
      const parts = sse.split('\n\n');
      sse = parts.pop() || '';
      for (const part of parts) {
        const line = part.split('\n').find((l) => l.indexOf('data:') === 0);
        if (!line) continue;
        const data = line.slice(5).trim();
        if (data === '[DONE]') { finished = true; break; }
        try {
          const j = JSON.parse(data);
          const d = j.choices && j.choices[0] && j.choices[0].delta;
          if (d) {
            if (d.reasoning_content) { reason += d.reasoning_content; paint(); }
            if (d.content) { buf += d.content; paint(); }
          }
          if (j.usage) usage = j.usage;
        } catch (e) {}
      }
    }

    am.content = buf; am.reasoning = reason; am.usage = usage;
    am.elapsed = Math.round((Date.now() - am.t0) / 1000);
    if (usage) spend(usage);
    if (!buf && !reason) am.content = t('m.noContent');
    conv.ts = Date.now();
    save(); renderConvs(); renderChat(); scrollBottom(true);
  } catch (e) {
    am.content = buf; am.reasoning = reason;
    am.elapsed = Math.round((Date.now() - am.t0) / 1000);
    if (e && e.name === 'AbortError') {
      am.stopped = true;
      am.content = buf || '';
      if (!buf) am.content = '';
    } else if (e instanceof TypeError) {
      am.content = buf + (buf ? '\n\n' : '') + '> ' + t('m.netNote');
    } else {
      am.content = buf + (buf ? '\n\n' : '') + '> ' + (e.message || e);
    }
    save(); renderChat(); scrollBottom(true);
  } finally {
    setBusy(false);
    busy.ctrl = null;
    autoHeight();
    $('#input').focus();
  }
}

function regen(idx) {
  const c = cur();
  if (!c || busy.on) return;
  let u = -1;
  for (let i = Math.min(idx, c.messages.length - 1); i >= 0; i--) {
    if (c.messages[i].role === 'user') { u = i; break; }
  }
  if (u < 0) return;
  c.messages = c.messages.slice(0, u + 1);
  save(); renderChat(); renderTop();
  send(c.messages[u].content, { reuse: true });
}


$('#input').addEventListener('input', function () {
  autoHeight();
  var s = $('#sendBtn');
  if (s) s.disabled = !$('#input').value.trim();
});
$('#input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send($('#input').value); }
});
$('#sendBtn').addEventListener('click', () => send($('#input').value));
$('#stopBtn').addEventListener('click', () => { if (busy.ctrl) busy.ctrl.abort(); });


$('#micBtn').addEventListener('click', toggleRec);
$('#webPill').addEventListener('click', () => {
  if (isLocalMode()) return;
  store.web = !store.web;
  save();
  $('#webPill').classList.toggle('on', !!store.web);
});
$('#attBtn').addEventListener('click', () => $('#fileIn').click());
$('#fileIn').addEventListener('change', (e) => {
  addFiles(e.target.files);
  e.target.value = '';
});
$('#chips').addEventListener('click', (e) => {
  const x = e.target.closest('[data-x]');
  if (!x) return;
  const i = parseInt(x.getAttribute('data-x'), 10);
  if (i >= 0 && i < atts.length) { atts.splice(i, 1); renderAtts(); autoHeight(); }
});
document.addEventListener('paste', (e) => {
  const cd = e.clipboardData;
  if (!cd) return;
  const items = Array.from(cd.items || []).filter((it) => it.kind === 'file' && /^image\//.test(it.type || ''));
  if (!items.length) return;
  e.preventDefault();
  addFiles(items.map((it) => it.getAsFile()).filter(Boolean));
});
['dragenter', 'dragover'].forEach((ev) => {
  $('#input').addEventListener(ev, (e) => { e.preventDefault(); });
});
$('#input').addEventListener('drop', (e) => {
  if (!e.dataTransfer || !e.dataTransfer.files || !e.dataTransfer.files.length) return;
  e.preventDefault();
  addFiles(e.dataTransfer.files);
});

function newChatStart(kind) {
  store.curId = null;
  store.pendingKind = kind || 'chat';
  save(); renderConvs(); renderChat(); renderTop();
  showChatV();
  markEntry(kind);
  if (kind === 'task' && typeof showWorkView === 'function') showWorkView();
  $('#input').focus();
}

$('#newChatBtn').addEventListener('click', () => newChatStart('chat'));
if ($('#workNewBtn')) $('#workNewBtn').addEventListener('click', () => newChatStart('task'));

$('#convList').addEventListener('click', (e) => {
  const del = e.target.closest('[data-del]');
  if (del) {
    const id = del.getAttribute('data-del');
    store.convs = store.convs.filter((c) => c.id !== id);
    if (store.curId === id) store.curId = store.convs.length ? store.convs[0].id : null;
    save(); renderConvs(); renderChat(); renderTop();
    return;
  }
  const more = e.target.closest('[data-more]');
  if (more) { e.stopPropagation(); openConvMenu(more.getAttribute('data-more'), more); return; }
  const it = e.target.closest('.item');
  if (!it) return;
  const id = it.getAttribute('data-id');
  if (msMode) {
    if (_sel.has(id)) _sel.delete(id); else _sel.add(id);
    renderConvs();
    return;
  }
  store.curId = id; save(); renderConvs(); renderChat(); renderTop(); showChatV();
});

$('#msCancel').addEventListener('click', () => { msMode = false; _sel.clear(); renderConvs(); });
$('#msDel').addEventListener('click', () => {
  if (!_sel.size) { toast(t('toast.selFirst')); return; }
  const ids = Array.from(_sel);
  store.convs = store.convs.filter((c) => !_sel.has(c.id));
  if (ids.includes(store.curId)) store.curId = store.convs.length ? store.convs[0].id : null;
  msMode = false; _sel.clear();
  save(); renderConvs(); renderChat(); renderTop();
});
document.addEventListener('click', (e) => {
  const m = $('#cmenu');
  if (!m.hidden && !e.target.closest('#cmenu') && !e.target.closest('[data-more]')) closeConvMenu();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeConvMenu(); if (msMode) { msMode = false; _sel.clear(); renderConvs(); } if ($('#taskMask').classList.contains('on')) taskClose(); }
});
$('#convList').addEventListener('scroll', closeConvMenu);

$('#searchBtn').addEventListener('click', () => {
  const w = $('#srchwrap');
  w.classList.toggle('on');
  if (w.classList.contains('on')) $('#srch').focus();
  else { $('#srch').value = ''; renderConvs(); }
});
$('#srch').addEventListener('input', renderConvs);

$('#themeBtn').addEventListener('click', () => {
  store.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  save(); applyTheme();
  $$('.tc').forEach((b) => b.classList.toggle('on', b.dataset.themeVal === store.theme));
});

$('#clearBtn').addEventListener('click', () => {
  const c = cur();
  if (!c || !c.messages.length) return;
  c.messages = []; c.title = t('conv.untitled');
  save(); renderConvs(); renderChat(); renderTop();
});

$('#thinkPill').addEventListener('click', () => {
  if (isLocalMode()) {
    toast(localThinkable() ? '这个本地模型本身就是推理模型，直接提问就行' : '当前本地模型没有思考模式，切到 DeepSeek-R1 再用');
    return;
  }
  store.model = store.model === 'deepseek-reasoner' ? 'deepseek-chat' : 'deepseek-reasoner';
  save(); renderTop();
});


$('#apiBtn').addEventListener('click', () => openSettings('', 'token'));
if ($('#brandHome')) {
  $('#brandHome').addEventListener('click', () => {
    var url = (typeof ORION_SITE !== 'undefined') ? ORION_SITE : 'https://seven-wang14.github.io/orion-desktop/';
    if (window.orion && window.orion.openExt) window.orion.openExt(url);
    else window.open(url, '_blank');
  });
  $('#brandHome').style.cursor = 'pointer';
}
$('#setDots').addEventListener('click', (e) => { e.stopPropagation(); openSettings('', 'token'); });
$('#setBtn').addEventListener('click', () => openSettings('', 'token'));
$('#closeX').addEventListener('click', closeSettings);
$('#mask').addEventListener('click', (e) => { if (e.target === $('#mask')) closeSettings(); });

let srcOwner = null;
function openSrcPanel(list, btn) {
  const p = $('#srcPanel'), l = $('#srcList');
  if (!p || !l) return;
  l.innerHTML = '<div class="srcnum">' + t('src.count', { n: list.length }) + '</div>' + list.map((r) => {
    return '<a class="srcitem" href="' + esc(r.url || '#') + '" target="_blank" rel="noreferrer">' +
      '<div class="siteline"><span class="sitesite">' + esc(r.site || t('src.web')) + '</span>' +
      (r.date ? '<span class="sitedate">' + esc(r.date) + '</span>' : '') +
      '</div><div class="sitetitle">' + esc(r.title || '') + '</div>' +
      (r.summary ? '<div class="sitesum">' + esc(r.summary) + '</div>' : '') + '</a>';
  }).join('');
  if (srcOwner) srcOwner.classList.remove('on');
  srcOwner = btn || null;
  if (srcOwner) srcOwner.classList.add('on');
  p.classList.add('open');
  $('#srcMask').classList.add('open');
}
function closeSrcPanel() {
  if ($('#srcPanel')) $('#srcPanel').classList.remove('open');
  if ($('#srcMask')) $('#srcMask').classList.remove('open');
  if (srcOwner) srcOwner.classList.remove('on');
  srcOwner = null;
}
if ($('#srcX')) $('#srcX').addEventListener('click', closeSrcPanel);
if ($('#srcMask')) $('#srcMask').addEventListener('click', closeSrcPanel);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSrcPanel(); });

if (window.orion && window.orion.win) {
  if ($('#wMin')) $('#wMin').addEventListener('click', () => window.orion.win('min'));
  if ($('#wMax')) $('#wMax').addEventListener('click', () => window.orion.win('max'));
  if ($('#wClose')) $('#wClose').addEventListener('click', () => window.orion.win('close'));
} else {
  const w = document.querySelector('.wctl'); if (w) w.style.display = 'none';
}
$$('.nav').forEach((b) => b.addEventListener('click', () => {
  switchPane(b.dataset.pane);
  if (b.dataset.pane === 'token') fetchBalance(true);
}));


$('#keyInput').addEventListener('change', () => {
  var v = $('#keyInput').value.trim();
  if (isLocalMode()) {
    if (!v || v === 'orion-local') return;
    var cb = (store._cloud && store._cloud.base && !isLocalBase(store._cloud.base))
      ? store._cloud.base : 'https://api.deepseek.com';
    var cm = (store._cloud && store._cloud.model && !localFileOf(store._cloud.model) && store._cloud.model !== store.model)
      ? store._cloud.model : '';
    store.mode = 'cloud'; store._cloud = null;
    store.base = cb; store.key = v;
    if (cm) store.model = cm;
    else if (localFileOf(store.model)) store.model = /deepseek\.com/i.test(cb) ? 'deepseek-chat' : '';
    save(); applyCaps(); renderModelSelect(); renderModelPill(); renderTop(); fetchBalance(true);
    toast('已切回 API');
    return;
  }
  store.key = v; save();
});
$('#baseInput').addEventListener('change', () => {
  var v = $('#baseInput').value.trim() || 'https://api.deepseek.com';
  store.base = v;
  store.apiModels = [];
  if (isLocalMode()) {
    store.mode = 'cloud'; store._cloud = null;
    if (localFileOf(store.model)) store.model = /deepseek\.com/i.test(v) ? 'deepseek-chat' : '';
    if ($('#locUse')) $('#locUse').checked = false;
    toast('已切回 API');
  }
  save();
  renderModelSelect(); applyCaps(); renderModelPill(); renderTop(); fetchBalance(true);
});

/* 任意 OpenAI 兼容接口：从 /models 拉取，或手填模型名 */
function pullModelList() {
  var st = $('#pullState');
  var base = String(store.base || '').replace(/\/+$/, '');
  var key = String(store.key || '').trim();
  if (!key) { if (st) st.textContent = '先填 API Key'; return; }
  if (st) st.textContent = '读取中…';
  fetch(base + '/models', { headers: { Authorization: 'Bearer ' + key } })
    .then(function (r) { return r.json(); })
    .then(function (j) {
      var arr = (j && (j.data || j.models)) || [];
      var list = arr.map(function (m) {
        var id = typeof m === 'string' ? m : (m.id || m.name || '');
        return id ? { n: id, v: id } : null;
      }).filter(Boolean);
      if (!list.length) { if (st) st.textContent = '接口没有返回模型列表，可直接在上面手填模型名'; return; }
      store.apiModels = list;
      if (!list.some(function (m) { return m.v === store.model; })) { store.model = list[0].v; }
      save();
      renderModelSelect(); applyCaps(); renderTop();
      if (st) st.textContent = '读到 ' + list.length + ' 个模型';
    })
    .catch(function (e) {
      if (st) st.textContent = '读取失败：' + (e && e.message ? e.message : '网络错误') + '，可直接手填模型名';
    });
}
if ($('#pullModels')) $('#pullModels').addEventListener('click', pullModelList);
if ($('#customModel')) {
  $('#customModel').value = (store.apiModels && store.apiModels.length === 0 && !isDeepSeekBase()) ? (store.model || '') : '';
  $('#customModel').addEventListener('change', function () {
    var v = this.value.trim();
    if (!v) return;
    if (!store.apiModels) store.apiModels = [];
    if (!store.apiModels.some(function (m) { return m.v === v; })) store.apiModels.push({ n: v, v: v });
    store.model = v;
    save(); renderModelSelect(); applyCaps(); renderTop();
    if ($('#pullState')) $('#pullState').textContent = '已使用 ' + v;
  });
}
$('#modelSel').addEventListener('change', () => { pickModel($('#modelSel').value); });
if ($('#langSel')) {
  $('#langSel').addEventListener('change', () => {
    store.lang = $('#langSel').value || 'zh';
    save();
    applyLang(store.lang);
    syncHero();
  });
}
$('#ctxSel').addEventListener('change', () => {
  const v = parseInt($('#ctxSel').value, 10);
  store.ctx = isFinite(v) && v >= 0 ? v : 12;
  save();
  toast(store.ctx ? t('toast.ctxN', { n: store.ctx }) : t('toast.ctxAll'));
});
$$('.tc').forEach((b) => b.addEventListener('click', () => {
  store.theme = b.dataset.themeVal;
  save(); applyTheme();
  $$('.tc').forEach((x) => x.classList.toggle('on', x === b));
}));
$('#testBtn').addEventListener('click', () => {
  testKey(false, $('#keyInput').value.trim(), $('#baseInput').value.trim() || 'https://api.deepseek.com');
});


$('#topupBtn').addEventListener('click', () => {
  window.open('https://platform.deepseek.com/top_up', '_blank', 'noopener');
});
$('#balSyncBtn').addEventListener('click', () => fetchBalance(false));
$('#rateInput').addEventListener('change', () => {
  const v = parseFloat($('#rateInput').value);
  if (!isFinite(v) || v <= 0) { $('#rateInput').value = store.rate; return; }
  store.rate = v; save(); renderQuota();
});

async function testKey(silent, key, base) {
  key = key === undefined ? store.key : key;
  base = base || store.base;
  const el = $('#testState');
  if (!key) { el.style.color = '#e5484d'; el.textContent = t('gen.keyEmpty'); return; }
  el.style.color = 'var(--muted)';
  el.textContent = t('gen.testing');
  try {
    const res = await fetch(base.replace(/\/+$/, '') + '/models', { headers: { Authorization: 'Bearer ' + key } });
    if (res.ok) {
      el.style.color = 'var(--accent)';
      el.textContent = '✓ ' + t('gen.testOk');
      store.key = key; store.base = base; save();
      fetchBalance(true);
    } else {
      el.style.color = '#e5484d';
      el.textContent = errText(res.status, await res.text());
    }
  } catch (e) {
    el.style.color = '#e5484d';
    el.textContent = t('gen.testFail');
  }
}

$$('.sg').forEach((b) => {
  b.addEventListener('click', () => { $('#input').value = b.textContent.trim(); autoHeight(); send($('#input').value); });
});

$('#msgWrap').addEventListener('click', (e) => {
  const cb = e.target.closest('.cbtn');
  if (cb) {
    const code = cb.closest('.codebox').querySelector('code').textContent;
    copyText(code);
    cb.textContent = t('gen.copied');
    setTimeout(() => { cb.textContent = t('gen.copy'); }, 1400);
    return;
  }
  const btn = e.target.closest('.act');
  if (!btn) return;
  const msgEl = btn.closest('.msg');
  const idx = Array.prototype.indexOf.call($('#msgWrap').children, msgEl);
  const c = cur();
  if (!c || !c.messages[idx]) return;
  const m = c.messages[idx];
  const act = btn.getAttribute('data-act');
  if (act === 'copy' || act === 'share') {
    copyText(m.content || '');
    btn.classList.add('on');
    setTimeout(() => btn.classList.remove('on'), 1200);
  } else if (act === 'up' || act === 'down') {
    $$('.act[data-act="up"],[data-act="down"]', msgEl).forEach((x) => x.classList.remove('on'));
    btn.classList.add('on');
  } else if (act === 'regen') {
    regen(idx);
  } else if (act === 'speak') {
    speak(m.content || '', btn);
  }
});


const AG_MAX_STEPS = 12;
const AG_PERM_LABEL = { read: '只读（读取与列目录、截屏）', workspace: '工作区写入（可读写工作区、跑安全命令）', full: '完全访问（可执行任意命令、操作鼠标键盘）' };

function agSystemPrompt(perms) {
  return [
    '你是 Orion 桌面端的工作任务代理，可以直接操作这台 Windows 电脑。',
    '权限等级：' + (AG_PERM_LABEL[perms] || perms) + '。超出权限的调用会被宿主拒绝。',
    '工作区：' + agWork + '。默认把中间文件放在工作区；用户明确要求时才动别的位置。',
    '',
    '可用工具（每轮只能调用一个）：',
    'pwsh: 执行 PowerShell 7 命令。args: {"command":"...","description":"一句话说明","timeoutMs":30000,"workdir":"..."}',
    'read: 读文件带行号。args: {"file_path":"...","offset":1,"limit":800}',
    'write: 创建或整体覆盖文件。args: {"file_path":"...","content":"..."}',
    'edit: 字面量替换。args: {"file_path":"...","old_string":"...","new_string":"...","replace_all":false}',
    'list_dir: 列目录。args: {"path":"..."}',
    'screenshot: 全屏截屏，返回图片给用户看。args: {}',
    'click: 鼠标点击屏幕坐标。args: {"x":100,"y":200,"double":false}',
    'type: 向当前焦点输入文本（走剪贴板粘贴，支持中文）。args: {"text":"..."}',
    'key: 发送按键，SendKeys 语法，如 "^c"、"^s"、"{ENTER}"。args: {"keys":"^c"}',
    'launch: 启动程序或打开文件。args: {"target":"notepad.exe"}',
    'finish: 任务结束，向用户汇报。args: {"summary":"..."}',
    '',
    '输出规则（必须严格遵守）：',
    '1. 每次回复只输出一个 JSON 对象，不要 Markdown、不要代码围栏、不要多余解释。',
    '2. 格式：{"thought":"一句话说明下一步","tool":"pwsh","args":{...}}',
    '3. 结束任务时用 {"thought":"...","tool":"finish","args":{"summary":"..."}}。',
    '4. 先确认环境（列目录、读文件、截屏），再动手；删除或移动前先核对绝对路径。',
    '5. 命令要幂等、可复跑；输出很长时在命令里自行截断（Select-Object -First 50）。',
    '6. 遇到权限拒绝就换一条路径完成，不要反复重试同一条被拒的命令。',
  ].join('\n');
}

function agParseJSON(text) {
  const s = String(text || '').replace(/```json/gi, '```').replace(/```/g, '').trim();
  const tryParse = (x) => { try { return JSON.parse(x); } catch (e) { return null; } };
  const direct = tryParse(s);
  if (direct && (direct.tool || direct.summary)) return direct;
  const i = s.indexOf('{'), j = s.lastIndexOf('}');
  if (i >= 0 && j > i) {
    const sub = tryParse(s.slice(i, j + 1));
    if (sub) return sub;
  }
  return null;
}

function agAddStep(run, kind, text, extra) {
  if (!run.steps) run.steps = [];
  run.steps.push(Object.assign({ kind, text: String(text == null ? '' : text), ts: Date.now() }, extra || {}));
  if (run.steps.length > 80) run.steps = run.steps.slice(-80);
  renderTasks();
  if (typeof renderWorkView === 'function' && typeof isWorkConv === 'function' && isWorkConv(cur())) renderWorkView();
}

async function agCallModel(hist) {
  const base = (store.base || 'https://api.deepseek.com').replace(/\/+$/, '');
  const res = await fetch(base + '/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (store.key || '').trim() },
    body: JSON.stringify({ model: store.model || 'deepseek-chat', messages: hist, temperature: 0.2, max_tokens: 1024, stream: false }),
  });
  const raw = await res.text();
  if (!res.ok) throw new Error(errText(res.status, raw));
  const j = JSON.parse(raw);
  if (j.usage) spend(j.usage);
  return { text: (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '', usage: j.usage };
}

async function startAgentRun(workGoal) {
  const inWork = typeof workGoal === 'string' && workGoal.trim() !== '';
  const goal = inWork ? workGoal.trim() : ($('#agGoal').value || '').trim();
  if (!goal) { toast(t('toast.goalFirst')); if ($('#agGoal')) $('#agGoal').focus(); return; }
  if (!(store.key || '').trim()) { openSettings(t('toast.needKeyTask'), 'general'); return; }
  if (!window.orion || !window.orion.tool) { toast(t('toast.noDesktop')); return; }
  const perms = inWork ? (store.agPerms || 'workspace') : ($('#agPerms').value || 'workspace');
  store.agPerms = perms;
  const run = {
    id: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    goal: goal.slice(0, 2000), status: 'running', ts: Date.now(), perms,
    steps: [], hist: [
      { role: 'system', content: agSystemPrompt(perms) },
      { role: 'user', content: '任务目标：' + goal + '\n请开始。' },
    ], tokens: 0,
  };
  store.tasks.unshift(run);
  if (inWork) {
    const c = ensureConv();
    c.kind = 'task';
    c.title = goal.replace(/\s+/g, ' ').slice(0, 28) || '新工作任务';
    c.runs = (c.runs || []).concat(run.id);
    store.pendingKind = 'task';
    save(); renderConvs(); renderTop(); renderChat();
  } else {
    $('#agGoal').value = '';
    agExpanded[run.id] = true;
    save(); renderTasks();
  }
  await agentLoop(run);
}

async function agentLoop(run) {
  try {
    for (let step = 0; step < AG_MAX_STEPS; step++) {
      if (run.stopped || run.status !== 'running') break;
      if (!run.hist.some((m) => m.role === 'assistant') && step === 0) {  }
      const { text, usage } = await agCallModel(run.hist);
      if (usage) {
        run.tokens = (run.tokens || 0) + (usage.total_tokens || ((usage.prompt_tokens || 0) + (usage.completion_tokens || 0)));
        run.ctxTok = usage.prompt_tokens || run.ctxTok || 0;
        run.calls = (run.calls || 0) + 1;
      }
      run.hist.push({ role: 'assistant', content: text });
      const obj = agParseJSON(text);
      if (!obj) {
        agAddStep(run, 'err', '模型没有返回可解析的 JSON，任务中止。原始回复：\n' + text.slice(0, 300));
        run.status = 'failed'; break;
      }
      if (Array.isArray(obj.todos) && obj.todos.length) {
        run.todos = obj.todos.slice(0, 20).map(function (td) {
          return typeof td === 'string' ? { text: td, done: false } : { text: String(td.text || td.title || ''), done: !!td.done };
        });
        run.planned = true;
      }
      if (obj.thought) agAddStep(run, 'think', obj.thought);
      const tool = obj.tool || (obj.summary ? 'finish' : '');
      const args = obj.args || {};
      if (!tool || tool === 'finish') {
        const summary = (args.summary || obj.summary || obj.thought || '任务完成').trim();
        agAddStep(run, 'final', summary);
        run.status = 'done'; run.result = summary;
        break;
      }
      agAddStep(run, 'tool', tool + '\n' + JSON.stringify(args, null, 2));
      const r = await window.orion.tool(run.id, tool, Object.assign({}, args, { __perms: run.perms }));
      run.tools = (run.tools || 0) + 1;
      if (r && r.diff && r.diff.length) {
        run.diff = { card: r.diff[0], state: r.applied ? 'applied' : 'cancelled', seq: r.undo || '' };
      }
      if (r && r.image) agAddStep(run, 'obs', r.output, { image: r.image });
      else agAddStep(run, r && r.ok ? 'obs' : 'err', (r && r.output) || '(无返回)');
      run.hist.push({ role: 'user', content: '工具 ' + tool + ' 返回：\n' + String((r && r.output) || '').slice(0, 4000) });
      if (run.hist.length > 26) run.hist = [run.hist[0], run.hist[1]].concat(run.hist.slice(-22));
      save();
      if (run.status !== 'running') break;
      if (step === AG_MAX_STEPS - 1) {
        agAddStep(run, 'err', t('toast.stepMax', { n: AG_MAX_STEPS }));
        run.status = 'stopped';
      }
    }
  } catch (e) {
    agAddStep(run, 'err', '执行出错：' + (e && e.message ? e.message : String(e)));
    run.status = 'failed';
  } finally {
    if (run.status === 'running') run.status = run.stopped ? 'stopped' : 'done';
    run.ts = run.ts || Date.now();
    save(); renderTasks(); renderQuota();
    if (typeof renderWorkView === 'function' && typeof isWorkConv === 'function' && isWorkConv(cur())) renderWorkView();
  }
}


$('#taskCloseX').addEventListener('click', taskClose);
$('#taskMask').addEventListener('click', (e) => { if (e.target === $('#taskMask')) taskClose(); });
$('#agRun').addEventListener('click', startAgentRun);
$('#agGoal').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); startAgentRun(); }
});
$('#agPerms').addEventListener('change', () => { store.agPerms = $('#agPerms').value; save(); });
$('#agList').addEventListener('click', (e) => {
  const b = e.target.closest('[data-ag]');
  if (!b) return;
  const id = b.dataset.id, act = b.dataset.ag;
  if (act === 'del') { e.stopPropagation(); agDelete(id); return; }
  if (act === 'stop') { e.stopPropagation(); agStop(id); return; }
  if (act === 'toggle') { agExpanded[id] = !agExpanded[id]; renderTasks(); }
});
$('#agClear').addEventListener('click', () => {
  const done = store.tasks.filter((t) => t.status === 'done' || t.status === 'failed' || t.status === 'stopped').length;
  if (!done) { toast(t('toast.noFinished')); return; }
  store.tasks = store.tasks.filter((t) => t.status === 'running' || t.status === 'pending');
  save(); renderTasks();
});


if (window.orion && window.orion.onDiff) {
  window.orion.onDiff(function (d) {
    if (!d || !d.runId) return;
    var run = (store.tasks || []).filter(function (r) { return r.id === d.runId; })[0];
    if (!run) return;
    run.diff = { card: d.card, state: 'pending', seq: '' };
    save();
    if (typeof renderWorkView === 'function' && typeof isWorkConv === 'function' && isWorkConv(cur())) renderWorkView();
    if (typeof renderTasks === 'function') renderTasks();
  });
}
window.__katexReady = function () { if (window.katex) renderChat(); };
function __initOrion() {
  applyTheme();
  /* 默认模型：配了 API Key 就走 API，只有用户主动选了本地才留在本地 */
  if (store.mode === 'local' && String(store._cloud && store._cloud.key || store.key || '').trim() && !store.localModel) {
    store.mode = 'cloud';
  }
  if (store.mode !== 'local' && !String(store.model || '').trim()) {
    store.model = isDeepSeekBase() ? 'deepseek-chat' : (((store.apiModels || [])[0] || {}).v || 'deepseek-chat');
    save();
  }
  applyLang(store.lang || 'zh');
  if (window.matchMedia) {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const fn = () => { if (store.theme === 'auto') applyTheme(); };
    if (mq.addEventListener) mq.addEventListener('change', fn); else if (mq.addListener) mq.addListener(fn);
  }
  renderTop(); renderConvs(); renderChat(); renderQuota(); renderTasks();
  renderHome();
  syncHero();
  renderWsPill();
  if ($('#agPerms')) $('#agPerms').value = store.agPerms || 'workspace';
  if (window.orion && window.orion.info) {
    window.orion.info().then((i) => {
      if (i && i.work) {
        agWork = i.work;
        if (!store.workPath || !isAbsPath(store.workPath)) { store.workPath = i.work; save(); }
        else if (store.workPath !== i.work && window.orion.setWork) window.orion.setWork(store.workPath).catch(() => {});
        renderWsPill();
        if ($('#agWorkPath')) { $('#agWorkPath').textContent = liveWork() || i.work; $('#agWorkPath').title = liveWork() || i.work; }
      }
    }).catch(() => {});
  }
  if (store.web) $('#webPill').classList.add('on');
  if (store.key) fetchBalance(true); else if ($('#balState')) $('#balState').textContent = t('bal.nokey');
  autoHeight();
  if ($('#sendBtn')) $('#sendBtn').disabled = !$('#input').value.trim();
  $('#input').focus();
  if (!store.key) setTimeout(() => openSettings(t('toast.needKeyStart'), 'general'), 700);
}

/* 模型清单：填了 API Key 才出现 DeepSeek 一组，本地模型实时取自已下载的 gguf */
var MODEL_NOAPI = '官方未接入 API';
var HOME_MODELS = [];
var CLOUD_MODELS = [
  { n: 'DeepSeek-V3', v: 'deepseek-chat', d: t('model.v3d') },
  { n: 'DeepSeek-R1', v: 'deepseek-reasoner', d: t('model.r1d') }
];

function cloudKey() {
  if (store._cloud && store._cloud.key) return String(store._cloud.key).trim();
  if (store.mode !== 'local') return String(store.key || '').trim();
  return '';
}
function localFileOf(v) { return String(v || '').indexOf('local:') === 0 ? String(v).slice(6) : ''; }
function localLabel(file) {
  var c = ((typeof locSt !== 'undefined' && locSt.catalog) || []).filter(function (x) { return x.file === file; })[0];
  return c ? c.name : String(file || '').replace(/\.gguf$/i, '');
}
function cloudBase() {
  if (store.mode === 'local') {
    if (store._cloud && store._cloud.base && !isLocalBase(store._cloud.base)) return store._cloud.base;
    return 'https://api.deepseek.com';
  }
  return String(store.base || '');
}
function isDeepSeekBase() {
  var b = cloudBase();
  return !b || /deepseek\.com/i.test(b);
}
function isLocalBase(b) { return /^https?:\/\/(127\.0\.0\.1|localhost)/i.test(String(b || '')); }
function modelGroups() {
  var list = [];
  if (isDeepSeekBase()) {
    CLOUD_MODELS.forEach(function (m) { list.push({ n: m.n, v: m.v, d: m.d }); });
    var cur = store.model;
    if (cur && !localFileOf(cur) && !isLocalBase(cur) && !list.some(function (m) { return m.v === cur; })) {
      list.push({ n: cur, v: cur, d: '' });
    }
  } else {
    var api = (store.apiModels || []).slice();
    if (!api.length && store.model && !localFileOf(store.model) && !isLocalBase(store.model)) {
      api = [{ n: store.model, v: store.model }];
    }
    api.forEach(function (m) { list.push({ n: m.n || m.v, v: m.v, d: '' }); });
  }
  if (typeof locSt !== 'undefined' && locSt.models && locSt.models.length) {
    locSt.models.forEach(function (m) {
      list.push({ n: localLabel(m.file) + ' · 本地', v: 'local:' + m.file, d: '本机运行 · ' + locSize(m.size) });
    });
  }
  return list.length ? [{ g: '', l: list }] : [];
}
function allModels() {
  var out = [];
  modelGroups().forEach(function (g) { g.l.forEach(function (m) { out.push(m); }); });
  return out;
}
function localThinkable() {
  var f = store.localModel || localFileOf(store.model);
  return /(^|[^a-z])(r1|qwq|reason)/i.test(String(f || '')) || /distill/i.test(String(f || ''));
}

function pickModel(v) {
  if (localFileOf(v)) {
    store.localModel = localFileOf(v);
    setLocalMode(true, true);
    if ($('#locModel')) $('#locModel').value = store.localModel;
    locRefresh();
    renderModelSelect(); renderModelPill();
    return;
  }
  if (store.mode === 'local') {
    var c = store._cloud || {};
    store.mode = 'cloud';
    store.base = c.base && !isLocalBase(c.base) ? c.base : 'https://api.deepseek.com';
    store.key = c.key || '';
    store._cloud = null;
    if (!store.key) toast('先在设置里填一个 API Key');
  }
  if (isLocalBase(store.base)) store.base = 'https://api.deepseek.com';
  store.model = v;
  save();
  if ($('#keyInput')) $('#keyInput').value = store.key || '';
  if ($('#baseInput')) $('#baseInput').value = store.base || 'https://api.deepseek.com';
  if ($('#locUse')) $('#locUse').checked = false;
  applyCaps();
  renderModelSelect(); renderModelPill(); renderTop();
  if (typeof fetchBalance === 'function') fetchBalance(true);
  if (typeof renderQuota === 'function') renderQuota();
}

function applyCaps() {
  var local = isLocalMode();
  var thinkOk = local ? localThinkable() : isDeepSeekBase();
  var webOk = !local;
  var th = $('#thinkPill'), wb = $('#webPill');
  if (th) {
    th.classList.toggle('off', !thinkOk);
    th.title = '';
    th.dataset.lock = thinkOk ? '' : (local ? '这个本地模型没有思考模式' : '');
  }
  if (wb) {
    wb.classList.toggle('off', !webOk);
    wb.title = '';
    wb.dataset.lock = webOk ? '' : '本地模型不能联网搜索';
  }
  syncLockTip(th); syncLockTip(wb);
  document.body.classList.toggle('is-local', local);
}

/* 「不可用」自绘提示：替代浏览器原生 title */
function lockTipEl() {
  var el = document.getElementById('lockTip');
  if (!el) {
    el = document.createElement('div');
    el.id = 'lockTip';
    el.className = 'tiplock';
    el.innerHTML = '<span>不可用</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
      '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/></svg>';
    document.body.appendChild(el);
  }
  return el;
}
function syncLockTip(btn) {
  if (!btn || btn.dataset.lockBound) return;
  btn.dataset.lockBound = '1';
  btn.addEventListener('mouseenter', function () {
    if (!btn.classList.contains('off')) return;
    var el = lockTipEl(), r = btn.getBoundingClientRect();
    el.style.display = 'flex';
    el.style.left = Math.round(r.left) + 'px';
    el.style.top = Math.round(r.top - 36) + 'px';
  });
  btn.addEventListener('mouseleave', function () {
    var el = document.getElementById('lockTip');
    if (el) el.style.display = 'none';
  });
}

function renderModelSelect() {
  var sel = $('#modelSel');
  if (!sel) return;
  var html = '';
  modelGroups().forEach(function (g) {
    var opts = g.l.map(function (m) {
      return '<option value="' + m.v + '">' + m.n + '</option>';
    }).join('');
    html += g.g ? '<optgroup label="' + g.g + '">' + opts + '</optgroup>' : opts;
  });
  sel.innerHTML = html || '<option value="">未配置模型</option>';
  if (store.model) sel.value = store.model;
}
var HOME_MODES = {
  read: { n: t('p.readN'), d: t('p.readD') },
  workspace: { n: t('p.wsN'), d: t('p.wsD') },
  full: { n: t('p.fullN'), d: t('p.fullD') }
};

function wsLabel(p) {
  if (!p) return t('work.defaultWs');
  var s = String(p).replace(/[\\/]+$/, '');
  if (/^[A-Za-z]:$/.test(s)) return t('path.drive', { s: s });
  var i = Math.max(s.lastIndexOf('\\'), s.lastIndexOf('/'));
  return i >= 0 ? s.slice(i + 1) : s;
}

function menuClose() {
  var m = $('#oMenu');
  if (m) m.remove();
  document.removeEventListener('mousedown', menuOutside, true);
}
function menuOutside(e) {
  var m = $('#oMenu');
  if (m && !m.contains(e.target)) menuClose();
}
function openMenu(anchor, build) {
  menuClose();
  var box = document.createElement('div');
  box.id = 'oMenu';
  box.className = 'omenu';
  build(box);
  document.body.appendChild(box);
  var r = anchor.getBoundingClientRect();
  var w = box.offsetWidth, h = box.offsetHeight;
  var left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
  var top = r.bottom + 6;
  if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6);
  box.style.left = left + 'px';
  box.style.top = top + 'px';
  setTimeout(function () { document.addEventListener('mousedown', menuOutside, true); }, 0);
}
function menuItem(box, title, sub, on, cur) {
  var it = document.createElement('button');
  it.className = 'oi';
  it.type = 'button';
  var head = document.createElement('span');
  head.textContent = title;
  var wrap = document.createElement('span');
  wrap.style.minWidth = '0';
  wrap.appendChild(head);
  if (sub) {
    var s = document.createElement('span');
    s.className = 'osub';
    s.textContent = sub;
    wrap.appendChild(s);
  }
  it.appendChild(wrap);
  if (cur) {
    var ck = document.createElement('span');
    ck.className = 'ock';
    ck.textContent = t('menu.selected');
    it.appendChild(ck);
  }
  it.addEventListener('click', function () { menuClose(); on(); });
  box.appendChild(it);
}

function isAbsPath(p) { return /^[A-Za-z]:[\\/]/.test(p || '') || /^\\\\/.test(p || '') || (p || '').charAt(0) === '/'; }

function liveWork() {
  var a = store.workPath || '';
  if (a && !isAbsPath(a)) a = '';
  return a || agWork || '';
}

function renderWsPill() {
  var w = liveWork();
  var tt = $('#wsPillTxt');
  if (tt) tt.textContent = w ? wsLabel(w) : t('work.defaultWs');
  var p = $('#wsPill');
  if (p) p.title = w || t('work.defaultWs');
  var wt = $('#wpWorkTxt');
  if (wt) { wt.textContent = w || 'workspace'; wt.title = w || 'workspace'; }
  var pn = $('#prjName');
  if (pn) { pn.textContent = w ? wsLabel(w) : t('work.area'); pn.title = w || ''; }
}

function renderWsList() {
  var box = $('#wsList');
  if (!box) return;
  box.innerHTML = '';
  var items = [{ p: '', n: t('work.defaultWs') }];
  (store.spaces || []).forEach(function (p) { items.push({ p: p, n: wsLabel(p) }); });
  items.forEach(function (it) {
    var b = document.createElement('button');
    b.className = 'wsitem' + ((store.workPath || '') === it.p ? ' on' : '');
    b.type = 'button';
    b.title = it.p || t('work.defaultWs');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3.6 7.6a1.8 1.8 0 0 1 1.8-1.8h4l1.8 2h7.4a1.8 1.8 0 0 1 1.8 1.8v7.6a1.8 1.8 0 0 1-1.8 1.8H5.4a1.8 1.8 0 0 1-1.8-1.8z"/></svg>';
    var sp = document.createElement('span');
    sp.className = 'wt';
    sp.textContent = it.n;
    b.appendChild(sp);
    b.addEventListener('click', function () { applyWork(it.p); });
    box.appendChild(b);
  });
}

function applyWork(p) {
  store.workPath = p || '';
  save();
  renderWsPill();
  renderWsList();
  renderWork();
  if ($('#agWorkPath')) $('#agWorkPath').textContent = p || agWork || 'workspace';
  if (window.orion && window.orion.info) {
    window.orion.info().then(function (i) {
      if (!p && i && i.work) { agWork = i.work; renderWsPill(); if ($('#agWorkPath')) { $('#agWorkPath').textContent = i.work; $('#agWorkPath').title = i.work; } }
    }).catch(function () {});
  }
  if (p && window.orion && window.orion.setWork) {
    window.orion.setWork(p).then(function (r) {
      if (!r || !r.ok) toast(t('toast.wsFail', { m: (r && r.msg) || t('m.net') }));
    }).catch(function () { toast(t('toast.wsFail', { m: t('m.net') })); });
  }
}

function addWork() {
  if (!window.orion || !window.orion.pickWork) { toast(t('toast.noPick')); return; }
  window.orion.pickWork().then(function (r) {
    if (!r || !r.ok || !r.path) return;
    var p = r.path;
    if (!store.spaces) store.spaces = [];
    if (store.spaces.indexOf(p) < 0) store.spaces.push(p);
    applyWork(p);
    toast(t('toast.wsSwitched', { p: wsLabel(p) }));
  }).catch(function () { toast(t('toast.pickFail')); });
}

function renderModelPill() {
  var m = allModels().filter(function (x) { return x.v === store.model; })[0];
  var t = $('#modelPillTxt');
  if (t) {
    t.textContent = m ? m.n
      : (localFileOf(store.model) ? localLabel(localFileOf(store.model)) : (store.model || 'DeepSeek'));
  }
}

function renderModePill() {
  var m = HOME_MODES[store.agPerms] || HOME_MODES.workspace;
  var t = $('#modePillTxt');
  if (t) t.textContent = m.n;
  var p = $('#modePill');
  if (p) p.title = m.d;
}

function renderHome() {
  renderWsPill();
  renderWsList();
  renderModelPill();
  renderModePill();
}

$('#modelPill').addEventListener('click', function () {
  openMenu($('#modelPill'), function (box) {
    var hd = document.createElement('div');
    hd.className = 'ohd';
    hd.textContent = t('model.menu');
    box.appendChild(hd);
    var gs = modelGroups();
    if (!gs.length) {
      var em = document.createElement('div');
      em.className = 'osub';
      em.style.padding = '6px 14px 10px';
      em.style.whiteSpace = 'normal';
      em.textContent = '还没有可用模型：先在设置里填 API Key，或者在「本地模型」里下载一个。';
      box.appendChild(em);
      return;
    }
    gs.forEach(function (g) {
      if (g.g) {
        var gh = document.createElement('div');
        gh.className = 'ohd';
        gh.textContent = g.g;
        box.appendChild(gh);
      }
      g.l.forEach(function (m) {
        menuItem(box, m.n, m.d, function () { pickModel(m.v); }, store.model === m.v);
      });
    });
  });
});

$('#modePill').addEventListener('click', function () {
  openMenu($('#modePill'), function (box) {
    var hd = document.createElement('div');
    hd.className = 'ohd';
    hd.textContent = t('perm.menu');
    box.appendChild(hd);
    Object.keys(HOME_MODES).forEach(function (k) {
      var m = HOME_MODES[k];
      menuItem(box, m.n, m.d, function () {
        store.agPerms = k;
        save();
        renderModePill();
        if ($('#agPerms')) $('#agPerms').value = k;
      }, store.agPerms === k);
    });
  });
});

function openWsMenu(anchor) {
  openMenu(anchor, function (box) {
    var hd = document.createElement('div');
    hd.className = 'ohd';
    hd.textContent = t('work.area');
    box.appendChild(hd);
    menuItem(box, t('work.defaultWs'), t('menu.defaultSub'), function () { applyWork(''); }, !store.workPath);
    (store.spaces || []).forEach(function (p) {
      menuItem(box, wsLabel(p), p, function () { applyWork(p); }, store.workPath === p);
    });
    menuItem(box, t('menu.pick'), t('menu.pickSub'), addWork, false);
  });
}

$('#wsPill').addEventListener('click', function () { openWsMenu($('#wsPill')); });


if ($('#prjWork')) $('#prjWork').addEventListener('click', function () { openWsMenu($('#prjWork')); });
if ($('#wspacePill')) $('#wspacePill').addEventListener('click', function () { openWsMenu($('#wspacePill')); });

var WFILTER = 'all';

function markEntry(kind) {
  var k = kind || (cur() && cur().kind) || store.pendingKind || 'chat';
  if ($('#newChatBtn')) $('#newChatBtn').classList.toggle('on', k !== 'task');
  if ($('#workNewBtn')) $('#workNewBtn').classList.toggle('on', k === 'task');
}

function tabState(work) {
  var side = document.querySelector('.side');
  if (side) side.classList.remove('workview');
  markEntry();
}

function showWork() {
  showChatV();
}

function showChatV() {
  var m = document.querySelector('.main');
  if (!m) return;
  m.classList.remove('work');
  tabState(false);
  renderChat();
  renderTop();
}

function wPermName(p) {
  var m = HOME_MODES[p] || HOME_MODES.workspace;
  return m.n;
}

function renderWorkList() {
  var box = $('#wpList');
  if (!box) return;
  var all = store.tasks || [];
  var runs = all.slice().sort(function (a, b) { return b.ts - a.ts; });
  if (WFILTER === 'running') runs = runs.filter(function (r) { return r.status === 'running' || r.status === 'pending'; });
  if (WFILTER === 'done') runs = runs.filter(function (r) { return r.status === 'done' || r.status === 'failed' || r.status === 'stopped'; });
  var sum = $('#wpSum');
  if (sum) {
    var done = all.filter(function (r) { return r.status === 'done'; }).length;
    sum.textContent = all.length ? t('wp.sum', { n: all.length, d: done }) : '';
  }
  if (!runs.length) {
    box.innerHTML = '<div class="wempty">' + (all.length
      ? t('wp.noFilter')
      : t('wp.none')) + '</div>';
    return;
  }
  box.innerHTML = '';
  runs.forEach(function (r) {
    var s = agStatus(r);
    var last = (r.steps || []).slice(-1)[0];
    var meta = t('wf.stepsN', { n: ((r.steps || []).length || 0) }) + ' · ' + wPermName(r.perms) + (last ? ' · ' + String(last.text || '').replace(/\s+/g, ' ').slice(0, 80) : '');
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'wcard';
    b.dataset.id = r.id;
    b.innerHTML = '<span class="wst ' + s[1] + '">' + s[0] + '</span>' +
      '<span class="g"><span class="wgoal"></span><span class="wmeta"></span></span>' +
      '<span class="agtime">' + agTime(r.ts) + '</span>';
    b.querySelector('.wgoal').textContent = r.goal || '';
    b.querySelector('.wmeta').textContent = meta;
    b.addEventListener('click', function () { openTaskDetail(r.id); });
    box.appendChild(b);
  });
}

function renderWork() {
  renderWsPill();
  renderModelPill();
  renderModePill();
  var w = store.workPath || agWork || 'workspace';
  var wt = $('#wpWorkTxt');
  if (wt) { wt.textContent = w; wt.title = w; }
  var pn = $('#prjName');
  if (pn) { pn.textContent = wsLabel(w); pn.title = w; }
  renderWorkList();
}

function openTaskDetail(id) {
  Object.keys(agExpanded).forEach(function (k) { agExpanded[k] = false; });
  agExpanded[id] = true;
  $('#taskMask').classList.add('on');
  renderTasks();
  setTimeout(function () {
    var el = document.querySelector('#agList .agcard[data-id="' + id + '"]');
    if (el) el.scrollIntoView({ block: 'nearest' });
  }, 80);
}

$('#wpRun').addEventListener('click', function () {
  var g = ($('#wpGoal').value || '').trim();
  if (!g) { toast(t('toast.goalFirst')); $('#wpGoal').focus(); return; }
  $('#agGoal').value = g;
  $('#agPerms').value = store.agPerms || 'workspace';
  $('#wpGoal').value = '';
  $('#wpGoal').style.height = 'auto';
  startAgentRun();
});

$('#wpGoal').addEventListener('keydown', function (e) {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $('#wpRun').click(); }
});
$('#wpGoal').addEventListener('input', function () {
  this.style.height = 'auto';
  this.style.height = Math.min(180, this.scrollHeight) + 'px';
});

$$('.wtab').forEach(function (b) {
  b.addEventListener('click', function () {
    WFILTER = b.dataset.wf;
    $$('.wtab').forEach(function (x) { x.classList.toggle('on', x === b); });
    renderWorkList();
  });
});

$('#wpClear').addEventListener('click', function () {
  var done = store.tasks.filter(function (t) { return t.status === 'done' || t.status === 'failed' || t.status === 'stopped'; }).length;
  if (!done) { toast(t('toast.noFinished')); return; }
  store.tasks = store.tasks.filter(function (t) { return t.status === 'running' || t.status === 'pending'; });
  save(); renderTasks();
  toast(t('toast.clearedN', { n: done }));
});

/* ================= 本地模型 · 内置推理引擎 ================= */
var LPORT_DEF = 47113;
var locSt = { srv: false, models: [], catalog: [], running: false, ready: false, port: LPORT_DEF };
var locBusy = false;

function hasLocal() { return !!(window.orion && window.orion.localStatus); }
function isLocalMode() { return store.mode === 'local'; }
function locSize(b) {
  if (!b) return '—';
  if (b >= 1073741824) return (b / 1073741824).toFixed(2) + ' GB';
  return Math.round(b / 1048576) + ' MB';
}

async function locRefresh() {
  if (!hasLocal()) {
    if ($('#locState')) $('#locState').textContent = '当前环境不支持';
    if ($('#locSrvBtn')) $('#locSrvBtn').disabled = true;
    return;
  }
  try { locSt = Object.assign(locSt, await window.orion.localStatus()); } catch (e) {}
  if ($('#locSrv')) $('#locSrv').textContent = locSt.srv ? '已安装' : '未安装';
  if ($('#locSrvBtn')) $('#locSrvBtn').textContent = locSt.srv ? '重装' : '安装';
  if ($('#locState')) {
    $('#locState').textContent = locSt.running
      ? (locSt.ready ? '运行中 · 端口 ' + locSt.port : '启动中…')
      : (locSt.srv ? '已停止' : '未安装');
    $('#locState').style.color = locSt.ready ? 'var(--accent)' : '';
  }
  if ($('#locDir')) $('#locDir').textContent = locSt.dir || '';

  var sel = $('#locModel');
  if (sel) {
    var have = {};
    locSt.models.forEach(function (m) { have[m.file] = m; });
    var opts = (locSt.catalog || []).map(function (c) {
      var got = have[c.file];
      return '<option value="' + c.file + '">' + c.name + (got
        ? ' · 已下载 ' + locSize(got.size)
        : ' · 未下载（' + c.desc + '）') + '</option>';
    });
    locSt.models.forEach(function (m) {
      if (!(locSt.catalog || []).some(function (c) { return c.file === m.file; })) {
        opts.push('<option value="' + m.file + '">' + m.file + ' · ' + locSize(m.size) + '</option>');
      }
    });
    var keep = sel.value || store.localModel || '';
    sel.innerHTML = opts.join('');
    if (keep) { sel.value = keep; }
    if (!sel.value && sel.options.length) sel.selectedIndex = 0;
    var cur = sel.value;
    if ($('#locDlBtn')) $('#locDlBtn').style.display = have[cur] ? 'none' : '';
    if ($('#locDelBtn')) $('#locDelBtn').style.display = have[cur] ? '' : 'none';
    if ($('#locModelHint')) {
      $('#locModelHint').textContent = have[cur]
        ? '已下载，共 ' + locSize(have[cur].size) + '。切换对话方式后即可使用。'
        : '未下载。点右侧「下载」，文件只取一次，存在本机。';
    }
  }
  if ($('#locUse')) $('#locUse').checked = isLocalMode();
  if ($('#locStartBtn')) $('#locStartBtn').disabled = !(locSt.srv && locSt.models.length) || locSt.running;
  if ($('#locStopBtn')) $('#locStopBtn').disabled = !locSt.running;
  if (isLocalMode() && !localFileOf(store.model) && store.localModel) { store.model = 'local:' + store.localModel; save(); }
  if (typeof renderModelSelect === 'function') renderModelSelect();
  if (typeof renderModelPill === 'function') renderModelPill();
  if (typeof applyCaps === 'function') applyCaps();
}

function locProg(p) {
  if (!p) return;
  var row = $('#locProgRow');
  if (p.err) {
    if (row) row.style.display = 'none';
    locBusy = false;
    toast('本地模型：' + p.err);
    locRefresh();
    return;
  }
  if (p.done) {
    if (row) row.style.display = 'none';
    locBusy = false;
    if (p.msg) toast(p.msg);
    locRefresh();
    return;
  }
  if (!row) return;
  row.style.display = '';
  var pct = p.total ? Math.min(100, Math.round(p.cur / p.total * 100)) : 0;
  if ($('#locProgBar')) $('#locProgBar').style.width = pct + '%';
  if ($('#locProgTxt')) {
    $('#locProgTxt').textContent = (p.msg ? p.msg + ' · ' : '')
      + (p.total ? pct + '% · ' + locSize(p.cur) + ' / ' + locSize(p.total) : locSize(p.cur));
  }
}

function setLocalMode(on, silent) {
  if (on) {
    if (!locSt.srv) { if (!silent) toast('先安装推理引擎'); if ($('#locUse')) $('#locUse').checked = false; return; }
    if (!locSt.models.length) { if (!silent) toast('先下载一个本地模型'); if ($('#locUse')) $('#locUse').checked = false; return; }
    var f = store.localModel;
    if (!f || !locSt.models.some(function (m) { return m.file === f; })) f = (locSt.models[0] || {}).file;
    if (store.mode !== 'local') store._cloud = { base: store.base, key: store.key, model: store.model };
    store.mode = 'local';
    store.localModel = f;
    store.base = 'http://127.0.0.1:' + (locSt.port || LPORT_DEF) + '/v1';
    store.key = 'orion-local';
    store.model = 'local:' + f;
    if (!locSt.running) {
      toast('正在启动本地模型…');
      window.orion.localStart(f).then(function (r) {
        if (!r.ok) toast(r.msg || '启动失败');
        locRefresh();
      });
    }
  } else {
    store.mode = 'cloud';
    if (store._cloud) {
      store.base = store._cloud.base || 'https://api.deepseek.com';
      store.key = store._cloud.key || '';
      store.model = store._cloud.model || 'deepseek-chat';
      store._cloud = null;
    }
  }
  save();
  if ($('#keyInput')) $('#keyInput').value = store.mode === 'local'
    ? ((store._cloud && store._cloud.key) || '') : (store.key || '');
  if ($('#baseInput')) $('#baseInput').value = store.mode === 'local'
    ? ((store._cloud && store._cloud.base) || '') : (store.base || '');
  if ($('#modelSel')) $('#modelSel').value = store.model;
  if (typeof renderTop === 'function') renderTop();
  if (typeof renderModelPill === 'function') renderModelPill();
  if ($('#locUse')) $('#locUse').checked = isLocalMode();
  applyCaps();
  renderModelSelect();
  if (typeof fetchBalance === 'function') fetchBalance(true);
  if (typeof renderQuota === 'function') renderQuota();
}
if ($('#locRefresh')) $('#locRefresh').addEventListener('click', function () { locRefresh(); toast('已刷新'); });
if ($('#locSrvBtn')) $('#locSrvBtn').addEventListener('click', async function () {
  if (locBusy) return toast('已有任务在进行');
  locBusy = true;
  var r = await window.orion.localSrv();
  if (!r.ok) { locBusy = false; toast(r.msg || '安装失败'); }
  locRefresh();
});
if ($('#locDlBtn')) $('#locDlBtn').addEventListener('click', async function () {
  if (locBusy) return toast('已有任务在进行');
  var f = $('#locModel').value;
  if (!f) return;
  locBusy = true;
  var r = await window.orion.localModel(f);
  if (!r.ok) { locBusy = false; toast(r.msg || '下载失败'); }
  locRefresh();
});
if ($('#locDelBtn')) $('#locDelBtn').addEventListener('click', async function () {
  var f = $('#locModel').value;
  if (!f) return;
  var r = await window.orion.localDel(f);
  toast(r.ok ? '已删除 ' + f : (r.msg || '删除失败'));
  locRefresh();
});
if ($('#locStartBtn')) $('#locStartBtn').addEventListener('click', async function () {
  var f = $('#locModel').value;
  if (!f) return toast('先选一个模型');
  toast('正在启动本地模型…');
  var r = await window.orion.localStart(f);
  if (!r.ok) toast(r.msg || '启动失败');
  locRefresh();
});
if ($('#locStopBtn')) $('#locStopBtn').addEventListener('click', async function () {
  await window.orion.localStop();
  toast('本地模型已停止');
  locRefresh();
});
if ($('#locUse')) $('#locUse').addEventListener('change', function () { setLocalMode(this.checked); });
if ($('#locModel')) $('#locModel').addEventListener('change', function () {
  store.localModel = this.value; save(); locRefresh();
});
if (window.orion && window.orion.onLocal) window.orion.onLocal(locProg);
if (document.querySelector('.nav[data-pane="local"]')) {
  document.querySelector('.nav[data-pane="local"]').addEventListener('click', function () { locRefresh(); });
}
locRefresh();
if (/^#(local|token|general|release|terms)$/.test(location.hash || '')) {
  var _hp = location.hash.slice(1);
  setTimeout(function () { openSettings('', _hp); }, 500);
  setTimeout(function () { openSettings('', _hp); }, 1500);
}

__initOrion();
showChatV();



