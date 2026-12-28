// EliaD: main process. Reads the Elite Dangerous journal folder, keeps a live
// picture of the commander, and feeds it to the windows.
const { app, BrowserWindow, ipcMain, dialog, Notification, shell, nativeTheme, net } = require("electron");
const path = require("path");
const fs = require("fs");
const os = require("os");
const { execFile } = require("child_process");
const J = require("./shared/journal.js");

let win = null;
const userDir = () => app.getPath("userData");
const statePath = () => path.join(userDir(), "state.json");
const settingsPath = () => path.join(userDir(), "settings.json");

function readJSON(p, fallback) { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (e) { return fallback; } }
function writeJSON(p, v) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p + ".tmp", JSON.stringify(v)); fs.renameSync(p + ".tmp", p); }
let settings = {};

// ---------- finding the journal folder ----------
// Windows lets people move "Saved Games"; the real place is in the registry.
function savedGamesFromRegistry() {
  return new Promise(res => {
    if (process.platform !== "win32") return res(null);
    execFile("reg", ["query", "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders", "/v", "{4C5C32FF-BB9D-43b0-B5B4-2D72E54EAAA4}"], { windowsHide: true }, (err, out) => {
      if (err) return res(null);
      const m = String(out).match(/REG_(?:EXPAND_)?SZ\s+(.+)/);
      if (!m) return res(null);
      res(m[1].trim().replace(/%([^%]+)%/g, (_, v) => process.env[v] || ""));
    });
  });
}
async function findJournalDir() {
  const cands = [];
  if (settings.journalDir) cands.push(settings.journalDir);
  const sg = await savedGamesFromRegistry();
  if (sg) cands.push(path.join(sg, "Frontier Developments", "Elite Dangerous"));
  cands.push(path.join(os.homedir(), "Saved Games", "Frontier Developments", "Elite Dangerous"));
  for (const c of cands) { try { if (fs.readdirSync(c).some(f => /^Journal\..*\.log$/i.test(f))) return c; } catch (e) {} }
  return settings.journalDir || cands[1] || cands[0];
}

// ---------- journal reading and live tail ----------
let inv = J.createInv(), dir = null, watcher = null, offsets = {}, pending = "", stats = { files: 0, events: 0, error: "" };
let sendTimer = null, extras = {};
function scheduleSend() { clearTimeout(sendTimer); sendTimer = setTimeout(sendSnapshot, 250); }
function sendSnapshot() {
  const snap = Object.assign({}, inv, { status: extras.status || null, dir, stats });
  if (win && !win.isDestroyed()) win.webContents.send("journal:snapshot", snap);
}
function journalFiles() {
  return fs.readdirSync(dir).filter(f => /^Journal\..*\.log$/i.test(f)).sort((a, b) => J.journalKey(a).localeCompare(J.journalKey(b)));
}
function readFrom(file) {
  const p = path.join(dir, file); let st;
  try { st = fs.statSync(p); } catch (e) { return; }
  const from = offsets[file] || 0; if (st.size <= from) { offsets[file] = st.size; return; }
  const fd = fs.openSync(p, "r"); const buf = Buffer.alloc(st.size - from); fs.readSync(fd, buf, 0, buf.length, from); fs.closeSync(fd);
  offsets[file] = st.size;
  const text = buf.toString("utf8"); const lines = text.split(/\r?\n/);
  // keep a half-written last line for the next read
  const last = lines.pop(); if (last) offsets[file] -= Buffer.byteLength(last, "utf8");
  for (const l of lines) { if (!J.wanted(l)) continue; try { J.apply(inv, JSON.parse(l)); stats.events++; } catch (e) {} }
}
function readSide(name) {
  try {
    const o = JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));
    if (name === "Cargo.json") J.apply(inv, o);
    if (name === "Status.json") extras.status = o;
  } catch (e) {}
}
async function loadAll() {
  inv = J.createInv(); offsets = {}; stats = { files: 0, events: 0, error: "" }; extras = {};
  dir = await findJournalDir();
  try {
    const files = journalFiles(); stats.files = files.length;
    for (const f of files) readFrom(f);
    for (const s of ["Cargo.json", "Status.json"]) readSide(s);
  } catch (e) { stats.error = "Can't read " + dir + ": " + e.message; }
  startWatch(); sendSnapshot();
}
function startWatch() {
  if (watcher) { try { watcher.close(); } catch (e) {} watcher = null; }
  try {
    watcher = fs.watch(dir, (ev, name) => {
      if (!name) return;
      if (/^Journal\..*\.log$/i.test(name)) { if (!(name in offsets)) stats.files++; readFrom(name); scheduleSend(); }
      else if (/^(Cargo|Status)\.json$/i.test(name)) { readSide(name); scheduleSend(); }
    });
  } catch (e) { stats.error = "Live updates are off: " + e.message; }
  // fs.watch can miss writes on some drives; a slow poll of the newest file covers that
  clearInterval(startWatch.poll);
  startWatch.poll = setInterval(() => {
    try { const f = journalFiles(); const n = f[f.length - 1]; if (n) { const before = stats.events; readFrom(n); if (stats.events !== before) scheduleSend(); } } catch (e) {}
  }, 3000);
}

// ---------- windows ----------
function createWindow() {
  const b = settings.bounds || { width: 1280, height: 860 };
  win = new BrowserWindow({ ...b, minWidth: 760, minHeight: 560, backgroundColor: "#07121a", title: "EliaD",
    icon: path.join(__dirname, "build", "icon.png"), autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: true } });
  win.loadFile(path.join(__dirname, "app", "index.html"));
  win.on("close", () => { settings.bounds = win.getBounds(); writeJSON(settingsPath(), settings); });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: "deny" }; });
}
// ---------- IPC ----------
ipcMain.handle("state:load", () => readJSON(statePath(), null));
ipcMain.on("state:save", (e, st) => { try { writeJSON(statePath(), st); } catch (err) {} });
ipcMain.on("journal:request", () => sendSnapshot());
ipcMain.handle("info", () => ({ dir, stats, version: app.getVersion() }));
ipcMain.handle("folder:choose", async () => {
  const r = await dialog.showOpenDialog(win, { title: "Choose your Elite Dangerous journal folder", properties: ["openDirectory"], defaultPath: dir || undefined });
  if (r.canceled || !r.filePaths[0]) return null;
  settings.journalDir = r.filePaths[0]; writeJSON(settingsPath(), settings); await loadAll(); return dir;
});
ipcMain.handle("folder:auto", async () => { delete settings.journalDir; writeJSON(settingsPath(), settings); await loadAll(); return dir; });
ipcMain.on("settings:set", (e, kv) => { Object.assign(settings, kv); writeJSON(settingsPath(), settings); });
ipcMain.on("notify", (e, { title, body }) => { if (Notification.isSupported()) new Notification({ title, body, icon: path.join(__dirname, "build", "icon.png") }).show(); });
ipcMain.on("open:external", (e, url) => { if (/^https:\/\//.test(url)) shell.openExternal(url); });

// ---------- live lookups (Spansh) ----------
// Nearest Guardian Technology Brokers and markets for a commodity, from the system you're in.
const lookCache = new Map();
async function spansh(body) {
  const key = JSON.stringify(body); const hit = lookCache.get(key);
  if (hit && Date.now() - hit.t < 30 * 60 * 1000) return hit.v;
  const r = await net.fetch("https://spansh.co.uk/api/stations/search", { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": "EliaD/" + app.getVersion() }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error("Spansh answered " + r.status);
  const j = await r.json();
  const v = (j.results || []).map(s => ({ st: s.name, sys: s.system_name, xyz: [s.system_x, s.system_y, s.system_z], ls: Math.round(s.distance_to_arrival || 0),
    large: !!s.has_large_pad, type: s.type, dist: s.distance, updated: s.market_updated_at || s.updated_at || "",
    supply: body.filters.market ? ((s.market || []).find(m => norm(m.commodity) === norm(body.filters.market[0].name)) || {}).supply : undefined }));
  lookCache.set(key, { t: Date.now(), v }); return v;
}
const norm = s => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
ipcMain.handle("lookup:brokers", async (e, sys) => { try { return { ok: true, list: await spansh({ filters: { technology_broker: { value: ["Guardian"] } }, sort: [{ distance: { direction: "asc" } }], size: 5, page: 0, reference_system: sys }) }; } catch (err) { return { ok: false, error: err.message }; } });
ipcMain.handle("lookup:market", async (e, sys, commodity, need) => { try { return { ok: true, list: await spansh({ filters: { market: [{ name: commodity, supply: { value: [Math.max(1, need || 1), 999999999], comparison: "<=>" } }] }, sort: [{ distance: { direction: "asc" } }], size: 3, page: 0, reference_system: sys }) }; } catch (err) { return { ok: false, error: err.message }; } });

if (!app.requestSingleInstanceLock()) { app.quit(); }
app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.setAppUserModelId("EliaD");
app.whenReady().then(async () => {
  settings = readJSON(settingsPath(), {});
  nativeTheme.themeSource = "dark";
  createWindow();
  await loadAll();
});
app.on("window-all-closed", () => app.quit());
