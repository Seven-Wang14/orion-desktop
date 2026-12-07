const { app, BrowserWindow, Menu, shell, session, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

const SYS = process.env.SystemRoot || 'C:\\Windows';
const TASKKILL = path.join(SYS, 'System32', 'taskkill.exe');
const SAFE_PATH = [path.join(SYS, 'System32'), path.join(SYS, 'System32', 'WindowsPowerShell', 'v1.0'), SYS,
  path.join(SYS, 'System32', 'Wbem'), process.env.PATH || ''].join(';');
const BASE = app.isPackaged ? path.dirname(process.execPath) : __dirname;

const DATA = path.join(app.getPath('appData'), 'Orion');
const WORK_DEFAULT = path.join(DATA, 'workspace');
const WORK_FILE = path.join(DATA, 'workdir.txt');
let activeWork = WORK_DEFAULT;
try {
  const saved = fs.readFileSync(WORK_FILE, 'utf8').trim();
  if (saved && path.isAbsolute(saved)) activeWork = saved;
} catch (e) {}
const ICO = path.join(BASE, 'Orion.ico');
try { fs.mkdirSync(DATA, { recursive: true }); } catch (e) {}
try { fs.mkdirSync(activeWork, { recursive: true }); } catch (e) {}

try {
  const OLD = path.join(BASE, 'data');
  const flag = path.join(DATA, '.migrated');
  if (!fs.existsSync(flag) && fs.existsSync(OLD)) {
    fs.cpSync(OLD, DATA, { recursive: true, force: false, errorOnExist: false });
    fs.writeFileSync(flag, new Date().toISOString(), 'utf8');
  }
} catch (e) {}
app.setPath('userData', DATA);


const PWSH = (() => {
  const cands = [
    'C:\\Program Files\\PowerShell\\7\\pwsh.exe',
    path.join(process.env.ProgramFiles || 'C:\\Program Files', 'PowerShell', '7', 'pwsh.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'WindowsApps', 'pwsh.exe'),
    path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'),
  ];
  for (const c of cands) { try { if (c && fs.existsSync(c)) return c; } catch (e) {} }
  return 'powershell.exe';
})();
const children = new Map();
const aborted = new Set();

function track(runId, child) {
  if (!runId) return;
  if (!children.has(runId)) children.set(runId, new Set());
  children.get(runId).add(child);
  child.once('exit', () => { const s = children.get(runId); if (s) s.delete(child); });
}
function insideWork(p) {
  const abs = path.resolve(activeWork, p || '.');
  const rel = path.relative(activeWork, abs);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}
function decode(buf) {
  return buf.toString('utf8').replace(/\u0000/g, '');
}
function runPwsh(command, { cwd, timeoutMs = 30000, runId } = {}) {
  return new Promise((resolve) => {
    if (aborted.has(runId)) return resolve({ ok: false, output: '已停止' });
    const args = ['-NoProfile', '-NonInteractive', '-Command', '[Console]::OutputEncoding=[Text.Encoding]::UTF8;' + command];
    let child;
    try {
      child = spawn(PWSH, args, { cwd: cwd || activeWork, windowsHide: true, env: { ...process.env, PATH: SAFE_PATH, ORION_TASK: '1' } });
    } catch (e) {
      return resolve({ ok: false, output: '无法启动 PowerShell：' + e.message });
    }
    track(runId, child);
    let out = [], err = [], done = false;
    const kill = () => { try { spawn(TASKKILL, ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true }); } catch (e) {} };
    const timer = setTimeout(() => { kill(); finish({ ok: false, output: '超时（' + timeoutMs + 'ms）已终止' }); }, timeoutMs);
    function finish(res) {
      if (done) return;
      done = true; clearTimeout(timer); resolve(res);
    }
    child.stdout.on('data', (b) => out.push(b));
    child.stderr.on('data', (b) => err.push(b));
    child.on('error', (e) => finish({ ok: false, output: '执行失败：' + e.message }));
    child.on('close', (code) => {
      const text = decode(Buffer.concat(out)).trim();
      const errText = decode(Buffer.concat(err)).trim();
      const body = (text + (errText ? (text ? '\n' : '') + errText : '')) || '(无输出)';
      finish({ ok: code === 0, output: body.slice(0, 20000) + (code !== 0 ? '\n[exit code: ' + code + ']' : ''), code });
    });
  });
}

const DANGER = /(shutdown|Restart-Computer|Stop-Computer|Format-Volume|Clear-Disk|Initialize-Disk|reg\s+delete|Remove-Item[\s\S]*-Recurse|rmdir\s+\/s|rd\s+\/s|del\s+\/[fsq]|cipher\s+\/w|bcdedit|diskpart|New-Service|Set-MpPreference|Disable-WindowsOptionalFeature)/i;

/* ---------- 语音缓存：合成过就存一份，别再花钱 ---------- */
const TTS_DIR = path.join(DATA, 'tts');
const TTS_KEEP = 40;

function ttsPrune() {
  try {
    const files = fs.readdirSync(TTS_DIR).filter((f) => f.endsWith('.wav'));
    if (files.length <= TTS_KEEP) return;
    const st = files.map((f) => ({ f, m: fs.statSync(path.join(TTS_DIR, f)).mtimeMs }))
      .sort((a, b) => a.m - b.m);
    for (const x of st.slice(0, st.length - TTS_KEEP)) { try { fs.rmSync(path.join(TTS_DIR, x.f), { force: true }); } catch (e) {} }
  } catch (e) {}
}

ipcMain.handle('orion:ttsCache', (e, { key, data } = {}) => {
  const k = String(key || '').replace(/[^\w.-]/g, '');
  if (!k) return { ok: false, msg: '缺少缓存键' };
  const f = path.join(TTS_DIR, k + '.wav');
  try {
    if (data) {
      fs.mkdirSync(TTS_DIR, { recursive: true });
      fs.writeFileSync(f, Buffer.from(String(data), 'base64'));
      ttsPrune();
      return { ok: true, size: fs.statSync(f).size };
    }
    if (!fs.existsSync(f)) return { ok: false };
    return { ok: true, data: fs.readFileSync(f).toString('base64'), size: fs.statSync(f).size };
  } catch (er) { return { ok: false, msg: er.message }; }
});

/* ---------- 2.4.0 改动闸门：写文件前先给看 ---------- */
const UNDO_DIR = path.join(DATA, 'undo');
const pendingChg = new Map();
const autoApply = new Set();
let undoSeq = 0;

function relOf(abs) {
  const rel = path.relative(activeWork, abs);
  return rel && !path.isAbsolute(rel) ? rel.split(path.sep).join('\\') : abs;
}
function lineCount(t) { return t == null || t === '' ? 0 : String(t).split('\n').length; }

function diffCounts(before, after) {
  const a = before == null ? '' : String(before);
  const b = after == null ? '' : String(after);
  if (before == null) return { add: lineCount(b), del: 0 };
  const A = a.split('\n'), B = b.split('\n');
  const n = A.length, m = B.length;
  if (n * m > 2000000) return { add: Math.max(0, m - n), del: Math.max(0, n - m) };
  const w = m + 1;
  const dp = new Int32Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i * w + j] = A[i] === B[j] ? dp[(i + 1) * w + j + 1] + 1
        : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);
    }
  }
  const lcs = dp[0];
  return { add: m - lcs, del: n - lcs };
}

async function stageEdit(name, args) {
  const fp = args.file_path || '';
  if (!fp) return { ok: false, msg: '缺少 file_path' };
  const abs = path.resolve(activeWork, fp);
  let before = null;
  try {
    const st = await fs.promises.stat(abs);
    if (st.isFile()) before = await fs.promises.readFile(abs, 'utf8');
  } catch (e) { before = null; }
  let after = '';
  if (name === 'write') after = args.content || '';
  else {
    const oldS = args.old_string || '', newS = args.new_string || '';
    if (!oldS) return { ok: false, msg: 'old_string 不能为空' };
    const text = before == null ? '' : before;
    const cnt = text.split(oldS).length - 1;
    if (cnt === 0) return { ok: false, msg: '未找到待替换内容' };
    if (cnt > 1 && !args.replace_all) return { ok: false, msg: '匹配到 ' + cnt + ' 处，请提供更长的上下文或设 replace_all' };
    after = args.replace_all ? text.split(oldS).join(newS) : text.replace(oldS, newS);
  }
  if (before !== null && before === after) return { ok: true, noop: true };
  return { ok: true, item: { abs, rel: relOf(abs), before, after, kind: before === null ? '新建' : (name === 'write' ? '覆盖' : '编辑') } };
}

function commitItems(items, runId) {
  const seq = String(++undoSeq).padStart(3, '0') + '-' + Date.now().toString(36);
  const manifest = { seq, ts: Date.now(), runId: runId || '', work: activeWork, files: [] };
  try { fs.mkdirSync(UNDO_DIR, { recursive: true }); } catch (e) {}
  for (const it of items) {
    try { fs.mkdirSync(path.dirname(it.abs), { recursive: true }); } catch (e) {}
    const idx = manifest.files.length;
    let bak = '';
    if (it.before != null) {
      bak = path.join(UNDO_DIR, seq + '-' + idx + '.bak');
      try { fs.writeFileSync(bak, it.before, 'utf8'); } catch (e) { bak = ''; }
    }
    fs.writeFileSync(it.abs, it.after, 'utf8');
    manifest.files.push({ abs: it.abs, existed: it.before != null, bak });
  }
  try { fs.writeFileSync(path.join(UNDO_DIR, seq + '.json'), JSON.stringify(manifest), 'utf8'); } catch (e) {}
  return manifest;
}

function askDiff(sender, runId, card, batch) {
  return new Promise((resolve) => {
    const tmr = setTimeout(() => {
      if (!pendingChg.has(runId)) return;
      pendingChg.delete(runId);
      resolve('timeout');
    }, 120000);
    pendingChg.set(runId, { card, batch, resolve, timer: tmr });
    try { sender.send('orion:diff', { runId, card }); } catch (e) {}
  });
}

ipcMain.handle('orion:diffApply', (e, { runId, act }) => {
  const p = pendingChg.get(runId);
  if (!p) return { ok: false, msg: '没有待确认的改动' };
  pendingChg.delete(runId);
  clearTimeout(p.timer);
  if (act === 'cancel') p.resolve('cancel');
  else if (act === 'all') p.resolve('all');
  else p.resolve('apply');
  return { ok: true };
});

ipcMain.handle('orion:undo', (e, { seq }) => {
  let manifest = null;
  try {
    const files = fs.readdirSync(UNDO_DIR).filter((f) => /^\d{3}-.+\.json$/.test(f)).sort();
    const pick = seq ? files.find((f) => f.indexOf(String(seq)) === 0) : files[files.length - 1];
    if (pick) manifest = JSON.parse(fs.readFileSync(path.join(UNDO_DIR, pick), 'utf8'));
  } catch (er) {}
  if (!manifest) return { ok: false, msg: '没有可撤销的快照' };
  let n = 0, bad = [];
  for (const f of manifest.files || []) {
    try {
      if (!f.existed) { fs.rmSync(f.abs, { force: true }); n++; }
      else if (f.bak && fs.existsSync(f.bak)) { fs.writeFileSync(f.abs, fs.readFileSync(f.bak, 'utf8'), 'utf8'); n++; }
    } catch (er) { bad.push(path.basename(f.abs)); }
  }
  try { fs.renameSync(path.join(UNDO_DIR, manifest.seq + '.json'), path.join(UNDO_DIR, manifest.seq + '.undone')); } catch (er) {}
  return { ok: true, n, bad: bad.join('、'), msg: '已恢复 ' + n + ' 个文件' };
});

async function toolRead(args) {
  const p = path.resolve(activeWork, args.file_path || '');
  const st = await fs.promises.stat(p);
  if (!st.isFile()) return '不是文件：' + p;
  if (st.size > 2 * 1024 * 1024) return '文件过大（>2MB），请用 pwsh 分段读取';
  const text = await fs.promises.readFile(p, 'utf8');
  const lines = text.split('\n');
  const offset = Math.max(1, parseInt(args.offset, 10) || 1);
  const limit = Math.min(2000, parseInt(args.limit, 10) || 800);
  const slice = lines.slice(offset - 1, offset - 1 + limit);
  const body = slice.map((l, i) => String(offset + i).padStart(6) + '\t' + l.slice(0, 2000)).join('\n');
  return body + '\n(' + lines.length + ' 行，显示 ' + offset + '-' + (offset + slice.length - 1) + ')';
}
async function toolWrite(args) {
  const p = path.resolve(activeWork, args.file_path || '');
  if (!args.file_path) throw new Error('缺少 file_path');
  await fs.promises.mkdir(path.dirname(p), { recursive: true });
  await fs.promises.writeFile(p, args.content || '', 'utf8');
  return '已写入 ' + p + '（' + Buffer.byteLength(args.content || '') + ' 字节）';
}
async function toolEdit(args) {
  const p = path.resolve(activeWork, args.file_path || '');
  const oldS = args.old_string || '';
  const newS = args.new_string || '';
  if (!oldS) return 'old_string 不能为空';
  const text = await fs.promises.readFile(p, 'utf8');
  const count = text.split(oldS).length - 1;
  if (count === 0) return '未找到待替换内容';
  if (count > 1 && !args.replace_all) return '匹配到 ' + count + ' 处，请提供更长的上下文或设 replace_all';
  const next = args.replace_all ? text.split(oldS).join(newS) : text.replace(oldS, newS);
  await fs.promises.writeFile(p, next, 'utf8');
  return '已修改 ' + p + '（替换 ' + (args.replace_all ? count : 1) + ' 处）';
}
async function toolList(args) {
  const dir = path.resolve(activeWork, args.path || '.');
  const items = await fs.promises.readdir(dir, { withFileTypes: true });
  if (!items.length) return '(空目录)';
  return items.slice(0, 200).map((it) => {
    let size = '';
    try { if (it.isFile()) size = '  ' + fs.statSync(path.join(dir, it.name)).size + ' B'; } catch (e) {}
    return (it.isDirectory() ? '[D] ' : '[F] ') + it.name + size;
  }).join('\n') + (items.length > 200 ? '\n…共 ' + items.length + ' 项' : '');
}

const SHOT_PS = `
Add-Type -AssemblyName System.Windows.Forms,System.Drawing
$b = [System.Windows.Forms.SystemInformation]::VirtualScreen
$bmp = New-Object System.Drawing.Bitmap $b.Width, $b.Height
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.CopyFromScreen($b.Left, $b.Top, 0, 0, $bmp.Size)
$ms = New-Object System.IO.MemoryStream
$bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
[Convert]::ToBase64String($ms.ToArray())
`;

const MOUSE_PS = `
Add-Type @"
using System; using System.Runtime.InteropServices;
public class M {
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint dx, uint dy, int d, IntPtr e);
}
"@
[M]::SetCursorPos(__X__, __Y__)
Start-Sleep -Milliseconds 80
[M]::mouse_event(0x0002, 0, 0, 0, [IntPtr]::Zero)
Start-Sleep -Milliseconds 40
[M]::mouse_event(0x0004, 0, 0, 0, [IntPtr]::Zero)
`;

const PASTE_PS = `
Add-Type -AssemblyName System.Windows.Forms
Set-Clipboard -Value ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('__B64__')))
Start-Sleep -Milliseconds 120
[System.Windows.Forms.SendKeys]::SendWait('^v')
`;

const KEY_PS = `
Add-Type -AssemblyName System.Windows.Forms
[System.Windows.Forms.SendKeys]::SendWait('__KEY__')
`;

ipcMain.handle('orion:openExt', (e, url) => {
  try {
    const u = new URL(String(url || ''));
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    shell.openExternal(u.toString());
    return true;
  } catch (err) { return false; }
});

ipcMain.handle('orion:info', () => ({ work: activeWork, pwsh: PWSH, version: app.getVersion() }));
ipcMain.handle('orion:savezip', async (e, { name, b64 } = {}) => {
  try {
    const w = BrowserWindow.fromWebContents(e.sender);
    const r = await dialog.showSaveDialog(w, {
      title: '导出 Orion 备份',
      defaultPath: path.join(app.getPath('downloads'), name || 'orion-backup.zip'),
      filters: [{ name: 'ZIP 压缩包', extensions: ['zip'] }]
    });
    if (r.canceled || !r.filePath) return '';
    fs.writeFileSync(r.filePath, Buffer.from(b64 || '', 'base64'));
    return r.filePath;
  } catch (err) { return 'ERR:' + err.message; }
});

ipcMain.on('orion:win', (e, act) => {
  const w = BrowserWindow.fromWebContents(e.sender);
  if (!w) return;
  if (act === 'min') w.minimize();
  else if (act === 'max') { if (w.isMaximized()) w.unmaximize(); else w.maximize(); }
  else if (act === 'close') w.close();
});

ipcMain.handle('orion:pickWork', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: '选择工作区文件夹',
    properties: ['openDirectory', 'createDirectory'],
    defaultPath: activeWork,
  });
  if (r.canceled || !r.filePaths || !r.filePaths.length) return { ok: false };
  return { ok: true, path: r.filePaths[0] };
});

ipcMain.handle('orion:setWork', (e, { dir }) => {
  const p = String(dir || '');
  try {
    if (!p || !fs.existsSync(p) || !fs.statSync(p).isDirectory()) return { ok: false, msg: '目录不存在' };
    activeWork = p;
    try { fs.writeFileSync(WORK_FILE, p, 'utf8'); } catch (er) {}
    return { ok: true, path: activeWork };
  } catch (er) { return { ok: false, msg: er.message }; }
});

ipcMain.handle('orion:abort', async (e, { runId }) => {
  aborted.add(runId);
  const p = pendingChg.get(runId);
  if (p) { pendingChg.delete(runId); clearTimeout(p.timer); p.resolve('cancel'); }
  const set = children.get(runId);
  if (set) for (const c of set) { try { spawn(TASKKILL, ['/PID', String(c.pid), '/T', '/F'], { windowsHide: true }); } catch (er) {} }
  return { ok: true };
});

ipcMain.handle('orion:tool', async (e, { runId, name, args }) => {
  args = args || {};
  const perms = args.__perms || 'workspace';
  const out = (ok, output, extra) => Object.assign({ ok, output: String(output || '') }, extra || {});
  try {
    if (aborted.has(runId)) return out(false, '任务已停止');
    if (name === 'finish') return out(true, '任务已结束', { final: true });

    const jailed = (p) => perms !== 'full' && !insideWork(p || '.');

    if (name === 'read') {
      if (jailed(args.file_path)) return out(false, '[拒绝] 只读取工作区文件。');
      return out(true, await toolRead(args));
    }
    if (name === 'write' || name === 'edit') {
      if (jailed(args.file_path)) return out(false, '[拒绝] 只能写工作区文件。');
      const st = await stageEdit(name, args);
      if (!st.ok) return out(false, st.msg);
      if (st.noop) return out(true, '内容没有变化，未写入');
      const it = st.item;
      const dc = diffCounts(it.before, it.after);
      const card = { path: it.rel, kind: it.kind, add: dc.add, del: dc.del, lines: lineCount(it.after) };
      if (autoApply.has(runId)) {
        const mf = commitItems([it], runId);
        return out(true, '已写入 ' + it.abs + '（+' + dc.add + ' −' + dc.del + '）', { diff: [card], applied: true, undo: mf.seq });
      }
      const decision = await askDiff(e.sender, runId, card, [it]);
      if (decision === 'cancel' || decision === 'timeout') {
        return out(false, decision === 'timeout'
          ? '等待确认超过 120 秒，已放弃写入 ' + it.rel
          : '你取消了这次写入，' + it.rel + ' 没被改动', { diff: [card], applied: false });
      }
      if (decision === 'all') autoApply.add(runId);
      const mf = commitItems([it], runId);
      return out(true, '已写入 ' + it.abs + '（+' + dc.add + ' −' + dc.del + '，快照 ' + mf.seq + '，可撤销）',
        { diff: [card], applied: true, undo: mf.seq });
    }
    if (name === 'list_dir') {
      if (jailed(args.path)) return out(false, '[拒绝] 只能列工作区目录。');
      return out(true, await toolList(args));
    }
    if (name === 'pwsh') {
      if (!args.command) return out(false, '缺少 command');
      if (perms === 'read') return out(false, '[拒绝] 只读权限不能执行命令。');
      if (perms !== 'full' && ((args.workdir && !insideWork(args.workdir)) || DANGER.test(args.command))) {
        return out(false, '[拒绝] 当前权限只允许在工作区执行安全命令。请在任务面板切到“完全访问”后重试。');
      }
      const r = await runPwsh(args.command, {
        cwd: path.resolve(activeWork, args.workdir || '.'),
        timeoutMs: Math.min(300000, Math.max(2000, parseInt(args.timeoutMs, 10) || 30000)),
        runId,
      });
      return out(r.ok, r.output);
    }
    if (name === 'screenshot') {
      const r = await runPwsh(SHOT_PS, { timeoutMs: 20000, runId });
      if (!r.ok) return out(false, r.output);
      return out(true, '已截屏（' + Math.round(Buffer.byteLength(r.output, 'base64') / 1024) + ' KB）', { image: 'data:image/png;base64,' + r.output });
    }
    if (name === 'click') {
      if (perms !== 'full') return out(false, '[拒绝] 鼠标操作需要“完全访问”。');
      const x = Math.round(parseFloat(args.x)), y = Math.round(parseFloat(args.y));
      if (!isFinite(x) || !isFinite(y)) return out(false, '坐标无效');
      let script = MOUSE_PS.replace(/__X__/g, x).replace(/__Y__/g, y);
      if (args.double) {
        script += '\nStart-Sleep -Milliseconds 140\n[M]::mouse_event(0x0002,0,0,0,[IntPtr]::Zero)\nStart-Sleep -Milliseconds 40\n[M]::mouse_event(0x0004,0,0,0,[IntPtr]::Zero)';
      }
      const r = await runPwsh(script, { timeoutMs: 15000, runId });
      return out(r.ok, r.ok ? '已点击 (' + x + ',' + y + ')' + (args.double ? ' 双击' : '') : r.output);
    }
    if (name === 'type') {
      if (perms !== 'full') return out(false, '[拒绝] 键盘输入需要“完全访问”。');
      const text = String(args.text || '');
      if (!text) return out(false, 'text 为空');
      if (text.length > 20000) return out(false, '一次输入过长');
      const b64 = Buffer.from(text, 'utf8').toString('base64');
      const r = await runPwsh(PASTE_PS.replace('__B64__', b64), { timeoutMs: 20000, runId });
      return out(r.ok, r.ok ? '已输入 ' + text.length + ' 个字符' : r.output);
    }
    if (name === 'key') {
      if (perms !== 'full') return out(false, '[拒绝] 按键操作需要“完全访问”。');
      const keys = String(args.keys || '');
      if (!/^[A-Za-z0-9^%~+(){}[\]@\-_. ]{1,40}$/.test(keys)) return out(false, '按键序列不合法');
      const r = await runPwsh(KEY_PS.replace('__KEY__', keys.replace(/'/g, "''")), { timeoutMs: 15000, runId });
      return out(r.ok, r.ok ? '已按下 ' + keys : r.output);
    }
    if (name === 'launch') {
      if (perms !== 'full') return out(false, '[拒绝] 启动程序需要“完全访问”。');
      const target = String(args.target || '');
      if (!target || /["\r\n]/.test(target)) return out(false, 'target 无效');
      const r = await runPwsh('Start-Process -FilePath "' + target.replace(/"/g, '') + '"', { timeoutMs: 15000, runId });
      return out(r.ok, r.ok ? '已启动 ' + target : r.output);
    }
    return out(false, '未知工具：' + name);
  } catch (err) {
    return out(false, '工具出错：' + (err && err.message ? err.message : String(err)));
  }
});

let win = null;

// 单实例锁：重复双击图标时不再开新窗口，把已有窗口叫到前面
const SINGLE_LOCK = app.requestSingleInstanceLock();
if (!SINGLE_LOCK) app.quit();
else {
  app.on('second-instance', () => {
    try {
      if (!win || win.isDestroyed()) { createWindow(); return; }
      if (win.isMinimized()) win.restore();
      win.show();
      win.focus();
    } catch (e) { console.error(e); }
  });

  function createWindow() {
    if (win && !win.isDestroyed()) { win.show(); win.focus(); return; }
    win = new BrowserWindow({
      width: 1200, height: 820, minWidth: 900, minHeight: 600,
      backgroundColor: '#ffffff',
      title: 'Orion',
      frame: false,
      roundedCorners: true,
      hasShadow: true,
      icon: fs.existsSync(ICO) ? ICO : undefined,
      autoHideMenuBar: true,
      show: false,
      webPreferences: {
        preload: path.join(app.getAppPath(), 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        spellcheck: false,
        backgroundThrottling: false
      }
    });
    Menu.setApplicationMenu(null);
    const ext = path.join(BASE, 'index.html');
    const inside = path.join(app.getAppPath(), 'index.html');
    const target = fs.existsSync(ext) ? ext : inside;
    win.loadFile(target, process.env.ORION_PANE ? { hash: String(process.env.ORION_PANE) } : undefined);
    win.once('ready-to-show', () => { try { win.show(); } catch (e) {} });
    // 兜底：页面迟迟不 ready 也把窗口显示出来，避免用户以为没启动而反复双击
    setTimeout(() => { try { if (win && !win.isDestroyed() && !win.isVisible()) win.show(); } catch (e) {} }, 2500);
    win.on('closed', () => { win = null; });

    if (process.env.DS_SHOT) {
      win.webContents.once('did-finish-load', () => {
        if (process.env.ORION_MENU) {
          setTimeout(() => {
            win.webContents.executeJavaScript(
              "document.getElementById('" + process.env.ORION_MENU + "') && document.getElementById('" + process.env.ORION_MENU + "').click()"
            ).catch(() => {});
            if (process.env.ORION_EVAL2) setTimeout(() => { win.webContents.executeJavaScript(process.env.ORION_EVAL2).then((r) => console.log("EVAL:", r)).catch((e) => console.log("EVAL_ERR:", e.message)); }, 300);
          }, parseInt(process.env.DS_SHOT_DELAY || '1200', 10) - 600);
        }
        setTimeout(() => {
          win.webContents.capturePage().then((img) => {
            fs.writeFileSync(process.env.DS_SHOT, img.toPNG());
            app.quit();
          }).catch((er) => { console.error(er); app.quit(); });
        }, parseInt(process.env.DS_SHOT_DELAY || '1200', 10));
      });
    }

    win.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https?:/.test(url)) shell.openExternal(url);
      return { action: 'deny' };
    });
    win.webContents.on('will-navigate', (e, url) => {
      if (!url.startsWith('file:')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); }
    });
    win.webContents.on('before-input-event', (e, input) => {
      const k = (input.key || '').toLowerCase();
      if (k === 'f12' || (input.control && input.shift && k === 'i') || (input.control && k === 'r')) e.preventDefault();
    });
  }

  app.whenReady().then(() => {
    try {
      const allow = ['media', 'audioCapture', 'clipboard-read', 'clipboard-sanitized-write', 'notifications'];
      session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => cb(allow.indexOf(permission) >= 0));
      session.defaultSession.setPermissionCheckHandler((wc, permission) => allow.indexOf(permission) >= 0);
    } catch (er) { console.error(er); }
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}







/* ================= 本地模型 · 内置推理引擎 ================= */
const http = require('http');
const os = require('os');

const LOCAL_DIR = path.join(DATA, 'local');
const LSRV_DIR = path.join(LOCAL_DIR, 'srv');
const LMOD_DIR = path.join(LOCAL_DIR, 'models');
const LPORT = 47113;
const LSRV_URL = 'https://gh-proxy.com/https://github.com/ggml-org/llama.cpp/releases/download/b13044/llama-b13044-bin-win-cpu-x64.zip';
const LMODELS = {
  'qwen2.5-1.5b-instruct-q4_k_m.gguf': {
    name: 'Qwen2.5-1.5B', desc: '1.1 GB · 日常问答够用', url: 'https://modelscope.cn/models/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/master/qwen2.5-1.5b-instruct-q4_k_m.gguf',
  },
  'qwen2.5-0.5b-instruct-q4_k_m.gguf': {
    name: 'Qwen2.5-0.5B', desc: '0.4 GB · 最省内存，能力偏弱', url: 'https://modelscope.cn/models/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/master/qwen2.5-0.5b-instruct-q4_k_m.gguf',
  },
  'qwen2.5-3b-instruct-q4_k_m.gguf': {
    name: 'Qwen2.5-3B', desc: '2.0 GB · 质量更好，内存占用高', url: 'https://modelscope.cn/models/Qwen/Qwen2.5-3B-Instruct-GGUF/resolve/master/qwen2.5-3b-instruct-q4_k_m.gguf',
  },
};

let lproc = null, lready = false, ldown = '';

function lsend(p) {
  try { if (win && !win.isDestroyed()) win.webContents.send('orion:local:progress', p); } catch (e) {}
}

function dlFile(url, dest, tag, redirects) {
  if (redirects == null) redirects = 6;
  return new Promise((resolve, reject) => {
    let u;
    try { u = new URL(url); } catch (e) { return reject(new Error('地址无效')); }
    const mod = u.protocol === 'http:' ? http : require('https');
    const req = mod.get(u, { headers: { 'User-Agent': 'Mozilla/5.0 Orion' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirects > 0) {
        res.resume();
        return resolve(dlFile(new URL(res.headers.location, u).toString(), dest, tag, redirects - 1));
      }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error('HTTP ' + res.statusCode)); }
      const total = parseInt(res.headers['content-length'] || '0', 10);
      let got = 0, last = 0;
      const tmp = dest + '.part';
      try { fs.mkdirSync(path.dirname(dest), { recursive: true }); } catch (e) {}
      const ws = fs.createWriteStream(tmp);
      res.on('data', (b) => {
        got += b.length;
        const now = Date.now();
        if (now - last > 400) { last = now; lsend({ tag, cur: got, total }); }
      });
      res.on('error', (e) => { try { ws.destroy(); } catch (er) {} reject(e); });
      ws.on('error', reject);
      ws.on('finish', () => {
        try { fs.renameSync(tmp, dest); } catch (e) { return reject(e); }
        lsend({ tag, cur: got, total: got || got });
        resolve(dest);
      });
      res.pipe(ws);
    });
    req.on('error', reject);
    req.setTimeout(45000, () => { try { req.destroy(); } catch (e) {} reject(new Error('连接超时')); });
  });
}

function srvExe() { return path.join(LSRV_DIR, 'llama-server.exe'); }
function srvReady() { try { return fs.existsSync(srvExe()); } catch (e) { return false; } }
function listModels() {
  try {
    return fs.readdirSync(LMOD_DIR).filter((f) => /\.gguf$/i.test(f)).map((f) => {
      let size = 0;
      try { size = fs.statSync(path.join(LMOD_DIR, f)).size; } catch (e) {}
      return { file: f, size };
    });
  } catch (e) { return []; }
}

function lstop() {
  const p = lproc;
  lproc = null; lready = false;
  if (!p) return;
  try { spawn(TASKKILL, ['/PID', String(p.pid), '/T', '/F'], { windowsHide: true }); } catch (e) {}
}

function lhealth() {
  return new Promise((resolve) => {
    const req = http.get({ host: '127.0.0.1', port: LPORT, path: '/health', timeout: 1500 }, (res) => {
      res.resume(); resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { try { req.destroy(); } catch (e) {} resolve(false); });
  });
}

ipcMain.handle('orion:local:status', () => ({
  srv: srvReady(),
  models: listModels(),
  catalog: Object.keys(LMODELS).map((k) => ({ file: k, name: LMODELS[k].name, desc: LMODELS[k].desc })),
  running: !!lproc,
  ready: lready,
  downloading: ldown,
  port: LPORT,
  dir: LOCAL_DIR,
}));

ipcMain.handle('orion:local:srv', async () => {
  if (ldown) return { ok: false, msg: '已有下载正在进行' };
  if (srvReady()) return { ok: true, msg: '引擎已就绪' };
  ldown = 'srv';
  const zip = path.join(LOCAL_DIR, 'llama.zip');
  try {
    lsend({ tag: 'srv', msg: '正在下载推理引擎', cur: 0, total: 0 });
    await dlFile(LSRV_URL, zip, 'srv');
    lsend({ tag: 'srv', msg: '正在解压', cur: 1, total: 1 });
    const r = await runPwsh('Expand-Archive -LiteralPath "' + zip + '" -DestinationPath "' + LSRV_DIR + '" -Force', { timeoutMs: 180000 });
    if (!r.ok) throw new Error('解压失败：' + r.output.slice(0, 160));
    try { fs.rmSync(zip, { force: true }); } catch (e) {}
    ldown = '';
    lsend({ tag: 'srv', done: true, msg: '引擎就绪' });
    return { ok: true, msg: '引擎已安装' };
  } catch (e) {
    ldown = '';
    lsend({ tag: 'srv', err: e.message || String(e) });
    return { ok: false, msg: '下载失败：' + (e.message || e) };
  }
});

ipcMain.handle('orion:local:model', async (e, { file } = {}) => {
  if (ldown) return { ok: false, msg: '已有下载正在进行' };
  const meta = LMODELS[String(file || '')];
  if (!meta) return { ok: false, msg: '未知模型' };
  const dest = path.join(LMOD_DIR, file);
  if (fs.existsSync(dest)) return { ok: true, msg: '模型已存在' };
  ldown = file;
  try {
    lsend({ tag: file, msg: '正在下载 ' + meta.name, cur: 0, total: 0 });
    await dlFile(meta.url, dest, file);
    ldown = '';
    lsend({ tag: file, done: true, msg: meta.name + ' 下载完成' });
    return { ok: true, msg: '模型已下载' };
  } catch (er) {
    ldown = '';
    lsend({ tag: file, err: er.message || String(er) });
    return { ok: false, msg: '下载失败：' + (er.message || er) };
  }
});

ipcMain.handle('orion:local:del', (e, { file } = {}) => {
  try {
    const p = path.join(LMOD_DIR, String(file || ''));
    if (!fs.existsSync(p)) return { ok: false, msg: '文件不存在' };
    if (lproc) return { ok: false, msg: '请先停止本地模型' };
    fs.rmSync(p, { force: true });
    return { ok: true };
  } catch (er) { return { ok: false, msg: er.message }; }
});

ipcMain.handle('orion:local:start', async (e, { file } = {}) => {
  if (lproc) return { ok: true, port: LPORT };
  if (!srvReady()) return { ok: false, msg: '推理引擎还没安装' };
  const mp = path.join(LMOD_DIR, String(file || ''));
  if (!fs.existsSync(mp)) return { ok: false, msg: '模型文件不存在' };
  const cores = Math.max(2, Math.min(10, (os.cpus() || []).length - 1));
  try {
    lproc = spawn(srvExe(), ['--model', mp, '--host', '127.0.0.1', '--port', String(LPORT),
      '-c', '8192', '-t', String(cores)], { cwd: LSRV_DIR, windowsHide: true });
  } catch (er) { lproc = null; return { ok: false, msg: er.message }; }
  let tail = '';
  lproc.stdout.on('data', (b) => { tail = (tail + b.toString()).slice(-1500); });
  lproc.stderr.on('data', (b) => { tail = (tail + b.toString()).slice(-1500); });
  lproc.on('error', (er) => { lsend({ tag: 'run', err: er.message }); lproc = null; });
  lproc.on('exit', (code) => {
    lproc = null; lready = false;
    lsend({ tag: 'run', err: '本地模型已退出（code ' + code + '）' });
  });
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 500));
    if (!lproc) {
      const cm = (tail.match(/error[:\s].{0,140}/i) || [])[0] || tail.slice(-160);
      return { ok: false, msg: '启动失败：' + cm };
    }
    if (await lhealth()) { lready = true; lsend({ tag: 'run', done: true, msg: '本地模型已就绪' }); return { ok: true, port: LPORT }; }
  }
  lstop();
  return { ok: false, msg: '启动超时（30 秒）' };
});

ipcMain.handle('orion:local:stop', () => { lstop(); return { ok: true }; });

app.on('before-quit', lstop);
