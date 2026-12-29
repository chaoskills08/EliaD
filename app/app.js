// EliaD window. Everything about the commander arrives in `snap` from the main process,
// which reads the journals on launch and follows them live. Choices live in `st`.
"use strict";
const api = window.eliad;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = s => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const fmt = n => Math.round(n).toLocaleString();
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const pl = (n, w) => n + " " + w + (n === 1 ? "" : "s");

let snap = { mat: {}, alias: {}, cargo: {}, unlocked: {}, brokers: {} }, st = null, first = true;
const DEFAULT = () => ({ v: 1, tab: "explore", want: [], done: [], hideDone: true, jr: 0, jrSet: false, origin: "journal", notified: {}, closed: {}, nFirst: true, nRare: true });
let saveT = null; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.saveState(st), 300); };

// ---------- counts ----------
function have(id) {
  const m = MATS[id]; let best = 0;
  for (const k of m.a.concat([m.n]).map(norm)) {
    if (m.t === "Commodity") best = Math.max(best, (snap.cargo || {})[k] || 0);
    else { best = Math.max(best, snap.mat[k] || 0); const a = snap.alias && snap.alias[k]; if (a) best = Math.max(best, snap.mat[a] || 0); }
  }
  return best;
}
const isUnlocked = u => !!(snap.unlocked && snap.unlocked[u.id]) || st.done.includes(u.id);
const isReady = u => Object.entries(u.r).every(([m, q]) => have(m) >= q);
const active = () => UNLOCKS.filter(u => st.want.includes(u.id) && !isUnlocked(u));
function needTotals(list) { const need = {}; for (const u of list) for (const [m, q] of Object.entries(u.r)) need[m] = (need[m] || 0) + q; return need; }

// ---------- render ----------
function render() {
  if (!st) return;
  const act = active(); const need = needTotals(act);
  let got = 0, tot = 0; for (const [m, q] of Object.entries(need)) { tot += q; got += Math.min(have(m), q); }
  const pct = tot ? Math.round(got / tot * 100) : (act.length ? 100 : 0);
  for (const k of ["explore", "guardian"]) { $("tab-" + k).hidden = st.tab !== k; $("t-" + k).setAttribute("aria-selected", st.tab === k); }
  renderLive();
  if (st.tab === "guardian") {
    $("pct").textContent = act.length ? pct + "%" : "–"; $("ring").style.setProperty("--p", act.length ? pct : 0);
    $("ringLabel").textContent = act.length ? "of chosen unlocks" : "Tick an unlock you want";
    renderHere(need); renderReady(act); renderGroups(); renderList(need); renderSites(act, need);
  } else renderExplore();
}
function renderLive() {
  const le = snap.lastEvent; const live = le && Date.now() - Date.parse(le.t) < 15 * 60 * 1000;
  const err = snap.stats && snap.stats.error;
  $("live").querySelector(".dot").className = "dot " + (err ? "warn" : live ? "on" : "");
  $("liveText").textContent = err ? "Journal folder not found" : !snap.stats ? "Reading your journals…" : live ? "Live" + (snap.cmdr ? ", CMDR " + snap.cmdr : "") : "Journals read" + (snap.cmdr ? " for CMDR " + snap.cmdr : "") + (le ? ", last entry " + new Date(le.t).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
  const where = snap.pos ? (snap.docked ? "Docked at " + snap.docked.station + ", " + snap.pos.sys : "In " + snap.pos.sys) : "";
  $("status").textContent = err ? err + ". Choose the folder with the button above." : where;
}
// banner when you're at a known Guardian site
function siteAt() {
  const b = norm(snap.body || (snap.landed && snap.landed.body)); if (!b) return null;
  return SITES.find(s => norm(s.sys + " " + s.body) === b) || null;
}
function renderHere(need) {
  const s = siteAt(); let h = "";
  if (s) {
    const left = leftOf(need); const g = gain(s, left);
    h = `<div class="banner"><h3>You're at ${esc(s.sys)} ${esc(s.body)}</h3><p>${esc(s.kind)}${s.bp ? ", " + s.bp.toLowerCase() + " blueprints" : ""}. ${esc(s.note)}</p>
      <p>${g.u ? "Still needed from here: " + gotText(g.got, s) + "." : "Nothing on your list comes from here."}</p></div>`;
  } else if (snap.landed && /guardian|ancient/i.test(snap.landed.near)) {
    h = `<div class="banner"><h3>You've landed near a ${esc(snap.landed.near)}</h3><p>${esc(snap.landed.body)} isn't one of the sites EliaD knows, so it can't say what drops here.</p></div>`;
  }
  $("here").innerHTML = h;
}
// ready to unlock + where to hand it in
let brokerCache = { sys: null, list: null, error: null, busy: false };
function renderReady(act) {
  const ready = act.filter(isReady);
  if (!ready.length) { $("ready").innerHTML = ""; return; }
  const sys = snap.pos && snap.pos.sys;
  if (sys && brokerCache.sys !== sys && !brokerCache.busy) {
    brokerCache.busy = true;
    api.brokers(sys).then(r => { brokerCache = { sys, list: r.ok ? r.list : null, error: r.ok ? null : r.error, busy: false }; render(); });
  }
  const here = snap.pos ? snap.pos.xyz : null;
  const mine = Object.values(snap.brokers || {}).map(b => ({ ...b, dist: here ? dist(here, b.xyz) : null })).sort((a, b) => (a.dist ?? 1e9) - (b.dist ?? 1e9));
  const row = b => `<div><b>${esc(b.st)}</b><span>${esc(b.sys)}</span><span class="why">${b.dist != null ? fmt(b.dist) + " ly" : ""}${b.ls != null ? ", " + fmt(b.ls) + " ls from the star" : ""}${b.large != null ? (b.large ? ", large pad" : ", no large pad") : ""}</span></div>`;
  let brokers = "";
  if (brokerCache.list && brokerCache.list.length) brokers = `<p>Nearest Guardian Technology Brokers:</p><div class="brokers">${brokerCache.list.slice(0, 3).map(row).join("")}</div>`;
  else if (brokerCache.busy || (sys && brokerCache.sys !== sys)) brokers = `<p class="why">Looking up the nearest Guardian Technology Brokers…</p>`;
  else if (brokerCache.error) brokers = `<p class="why">Couldn't reach Spansh to find brokers (${esc(brokerCache.error)}).</p>`;
  if (mine.length) brokers += `<p style="margin-top:10px">Brokers you've used before:</p><div class="brokers">${mine.slice(0, 2).map(row).join("")}</div>`;
  const cargoNote = ready.some(u => Object.keys(u.r).some(m => MATS[m].t === "Commodity")) ? `<p>Take the cargo in the ship you fly there: the broker only takes what's in your hold.</p>` : "";
  $("ready").innerHTML = `<div class="banner go"><h3>Ready to unlock: ${ready.map(u => esc(u.n)).join(", ")}</h3>${cargoNote}${brokers}</div>`;
}
function renderGroups() {
  let h = "";
  for (const [g, title] of GROUPS) {
    const list = UNLOCKS.filter(u => u.g === g); const done = list.filter(isUnlocked).length;
    const shown = st.hideDone ? list.filter(u => !isUnlocked(u)) : list;
    h += `<details class="group" data-group="${g}" ${st.closed[g] ? "" : "open"}><summary>${title}<small>${done} of ${list.length} unlocked</small></summary>`;
    if (!shown.length) h += `<p class="sub">All unlocked.</p>`;
    else h += `<div class="grid">${shown.map(card).join("")}</div>`;
    h += `</details>`;
  }
  $("groups").innerHTML = h;
}
function card(u) {
  const on = st.want.includes(u.id), journal = !!(snap.unlocked && snap.unlocked[u.id]), dn = isUnlocked(u);
  const rows = Object.entries(u.r).map(([m, q]) => { const hv = have(m), h = Math.min(hv, q);
    return `<div class="row ${hv >= q ? "full" : ""}"><span>${esc(MATS[m].n)}${MATS[m].t === "Commodity" ? '<span class="tag">cargo</span>' : ""}</span><span>${hv} / ${q}</span><div class="bar"><i style="width:${h / q * 100}%"></i></div></div>`; }).join("");
  return `<div class="card ${on && !dn ? "on" : ""} ${dn ? "done" : ""}"><div class="top"><div><h3>${esc(u.n)}</h3><small>${esc(u.use)}</small></div><div>
    <label class="chk"><input type="checkbox" data-w="${u.id}" ${on ? "checked" : ""} ${dn ? "disabled" : ""}>Want</label>
    <label class="chk"><input type="checkbox" data-d="${u.id}" ${dn ? "checked" : ""} ${journal ? "disabled" : ""}>Unlocked${journal ? '<span class="from">from journal</span>' : ""}</label></div></div>${rows}</div>`;
}
function renderList(need) {
  const rows = Object.entries(need).sort((a, b) => Math.max(0, b[1] - have(b[0])) - Math.max(0, a[1] - have(a[0])));
  $("list").innerHTML = rows.length ? rows.map(([m, q]) => { const hv = have(m), left = Math.max(0, q - hv);
    return `<tr><td>${esc(MATS[m].n)}</td><td>${MATS[m].t}</td><td class="n">${hv}${MATS[m].t === "Commodity" ? '<span class="why">in your hold</span>' : ""}</td><td class="n">${q}</td><td class="n ${left ? "miss" : "okc"}">${left || "Done"}</td><td>${esc(MATS[m].src)}</td></tr>`; }).join("")
    : `<tr><td colspan="6">Tick "Want" on an unlock above to build a list.</td></tr>`;
}

// ---------- farming route ----------
const GM = ["mbp", "wbp", "vbp", "cell", "cond", "tech", "wreck", "parts", "alpha", "beta", "gamma", "delta", "eps"];
function leftOf(need) { const left = {}; for (const m of GM) { const l = (need[m] || 0) - have(m); if (l > 0) left[m] = l; } return left; }
function originXYZ() {
  if (st.origin && st.origin !== "journal") { const s = SITES.find(x => x.id === st.origin); if (s) return { name: s.sys, xyz: s.xyz }; if (PLACES[st.origin]) return { name: st.origin, xyz: PLACES[st.origin] }; }
  if (snap.pos && snap.pos.xyz) return { name: snap.pos.sys, xyz: snap.pos.xyz }; return { name: "Sol", xyz: PLACES.Sol };
}
const jumpRange = () => (st.jrSet && st.jr) ? st.jr : (snap.jump ? Math.round(snap.jump) : 50);
const legMin = (a, b) => { const d = dist(a, b); return d < 1 ? 0 : Math.ceil(d / jumpRange()) * 55 / 60 + 4; };
const jumps = d => d < 1 ? 0 : Math.ceil(d / jumpRange());
const WT = { mbp: 8, wbp: 8, vbp: 8 }; // blueprints gate every unlock, so they count extra
function gain(s, left) { let u = 0; const got = {}; for (const [m, q] of Object.entries(s.gives)) { const g = Math.min(left[m] || 0, q); if (g > 0) { u += g * (WT[m] || 1); got[m] = g; } } return { u, got }; }
const short = m => MATS[m].n.replace("Guardian ", "").replace(" Obelisk Data", "");
const gotText = (got, s) => Object.entries(got).map(([m, q]) => q + " " + esc(short(m)) + (s && !s.sure.includes(m) ? "*" : "")).join(", ");
let marketCache = {};
function renderSites(act, need) {
  const o = originXYZ(); const left = leftOf(need);
  const opts = [["journal", snap.pos ? "Where you are: " + snap.pos.sys : "Where you are"], ...Object.keys(PLACES).map(k => [k, k]), ...SITES.map(s => [s.id, s.sys])];
  $("origin").innerHTML = opts.map(([v, l]) => `<option value="${esc(v)}" ${v === st.origin ? "selected" : ""}>${esc(l)}</option>`).join("");
  if (document.activeElement !== $("jr")) $("jr").value = jumpRange();
  $("posinfo").textContent = st.jrSet ? "Jump range set by you." : snap.jump ? "Jump range from the ship you're flying." : "";
  // greedy route that relogs at a site when that beats flying on
  let cur = o.xyz, here = null; const L = { ...left }, stops = []; let total = 0;
  for (let i = 0; i < 24; i++) {
    let best = null;
    for (const s of SITES) { const { u, got } = gain(s, L); const again = s === here; if (!u || (!again && u < 3)) continue;
      const t = again ? Math.max(10, s.min * 0.5) : legMin(cur, s.xyz) + s.min; const sc = u / t; if (!best || sc > best.sc) best = { s, u, got, t, sc, again, d: again ? 0 : dist(cur, s.xyz) }; }
    if (!best) break; total += best.t; for (const [m, q] of Object.entries(best.got)) L[m] -= q;
    if (best.again) { const x = stops[stops.length - 1]; x.passes++; x.t += best.t; for (const [m, q] of Object.entries(best.got)) x.got[m] = (x.got[m] || 0) + q; }
    else { stops.push({ ...best, passes: 1, got: { ...best.got } }); if (stops.length > 6) break; }
    cur = best.s.xyz; here = best.s;
  }
  const still = Object.entries(L).filter(([, q]) => q > 0);
  $("route").innerHTML = !act.length ? `<h3>Suggested route</h3><p class="why">Tick "Want" on an unlock to plan a route.</p>`
    : !Object.keys(left).length ? `<h3>Suggested route</h3><p class="okc">You have every Guardian material for your chosen unlocks. Only regular materials and cargo are left.</p>`
    : `<h3>Suggested route from ${esc(o.name)}</h3><ol>${stops.map((x, i) => `<li><b>${esc(x.s.sys)} ${esc(x.s.body)}</b> <span class="m">${fmt(x.d)} ly ${i ? "from the last stop" : "away"}, ${pl(jumps(x.d), "jump")}, about ${fmt(x.t)} min with time on site${x.passes > 1 ? ", " + x.passes + " passes with a relog between" : ""}</span><br>Collect: ${gotText(x.got, x.s)}</li>`).join("")}</ol>
       <p class="why">About ${Math.round(total / 6) / 10} hours in all at ${jumpRange()} ly per jump.${still.length ? " Still short after this route: " + still.map(([m, q]) => q + " " + esc(MATS[m].n)).join(", ") + "." : ""} <span class="est">*</span> amount not confirmed by a source.</p>`;
  const rows = SITES.map(s => { const d = dist(o.xyz, s.xyz), { u, got } = gain(s, left), t = legMin(o.xyz, s.xyz) + s.min; return { s, d, u, got, t, rate: u / t * 60 }; }).sort((a, b) => b.rate - a.rate || a.d - b.d);
  $("sites").innerHTML = rows.map(r => `<tr><td><b>${esc(r.s.sys)}</b> ${esc(r.s.body)}<div class="why">${esc(r.s.note)}</div></td><td>${esc(r.s.kind)}${r.s.bp ? '<br><span class="why">' + r.s.bp + " blueprints</span>" : ""}</td><td class="n">${fmt(r.d)} ly<br><span class="why">${pl(jumps(r.d), "jump")}</span></td><td>${r.u ? gotText(r.got, r.s) : '<span class="why">Nothing on your list</span>'}</td><td class="n">${fmt(r.t)} min</td><td class="n ${r.u ? "miss" : ""}">${r.u ? fmt(r.rate) : "–"}</td></tr>`).join("");
  // cargo to buy, looked up live
  const com = Object.entries(need).filter(([m]) => MATS[m].t === "Commodity").map(([m, q]) => [m, Math.max(0, q - have(m))]);
  const sys = st.origin === "journal" && snap.pos ? snap.pos.sys : o.name;
  $("mk").innerHTML = com.length ? com.map(([m, l]) => {
    let cell = "";
    if (l) {
      const key = sys + "|" + m + "|" + l; const c = marketCache[key];
      if (!c) { marketCache[key] = { busy: true }; api.market(sys, MATS[m].n, l).then(r => { marketCache[key] = r; render(); }); cell = '<span class="why">Looking up…</span>'; }
      else if (c.busy) cell = '<span class="why">Looking up…</span>';
      else if (c.ok && c.list.length) { const k = c.list[0]; cell = `${esc(k.st)}, ${esc(k.sys)}<br><span class="why">${fmt(k.dist)} ly, ${fmt(k.ls)} ls from the star, ${k.large ? "large pad" : "no large pad"}${k.supply ? ", " + fmt(k.supply) + " in stock" : ""}${k.updated ? ", checked " + esc(String(k.updated).slice(0, 10)) : ""}</span>`; }
      else { const f = MARKETS.filter(k => k.c === m).map(k => ({ k, d: dist(o.xyz, k.xyz) })).sort((a, b) => a.d - b.d)[0];
        cell = f ? `${esc(f.k.st)}, ${esc(f.k.sys)}<br><span class="why">${fmt(f.d)} ly. Spansh couldn't be reached, so this is from a list saved on 24 Dec 2026.</span>` : '<span class="why">No market found</span>'; }
    }
    return `<tr><td>${esc(MATS[m].n)}</td><td class="n ${l ? "miss" : "okc"}">${l || "Done"}</td><td>${cell}</td></tr>`; }).join("")
    : `<tr><td colspan="3">No cargo needed for your chosen unlocks.</td></tr>`;
}

// ---------- exploration ----------
const STARS = { O: "O class", B: "B class", A: "A class", F: "F class", G: "G class", K: "K class", M: "M class", L: "L brown dwarf", T: "T brown dwarf", Y: "Y brown dwarf",
  TTS: "T Tauri", AeBe: "Herbig Ae/Be", W: "Wolf-Rayet", WN: "Wolf-Rayet", WNC: "Wolf-Rayet", WC: "Wolf-Rayet", WO: "Wolf-Rayet", C: "Carbon star", CN: "Carbon star", CJ: "Carbon star",
  MS: "MS class", S: "S class", N: "Neutron star", H: "Black hole", SupermassiveBlackHole: "Supermassive black hole" };
const starName = c => STARS[c] || (/^D/.test(c) ? "White dwarf" : /_Giant|_SuperGiant/.test(c) ? c.replace(/_/g, " ").replace("SuperGiant", "supergiant").replace("Giant", "giant") : c + " class");
const planetName = p => String(p || "").replace("Sudarsky class", "Class").replace("Earthlike body", "Earth-like world").replace(" body", "");
const RARE = /^(Earthlike body|Water world|Ammonia world)$/;
function bodyValue(b, populated) {
  if (!b.scanned) return 0; const first = b.wasDiscovered === false && !populated;
  if (b.star) { let k = /^(N|H|SupermassiveBlackHole)$/.test(b.star) ? 22628 : /^D/.test(b.star) ? 14057 : 1200; let v = k + (b.mass || 0) * k / 66.25; return Math.round(first ? v * 2.6 : v); }
  const p = b.planet; let k = 300, tb = 93328;
  if (p === "Metal rich body") { k = 21790; tb = 65631; } else if (p === "Ammonia world") { k = 96932; tb = 0; } else if (p === "Sudarsky class I gas giant") { k = 1656; tb = 0; }
  else if (p === "High metal content body" || p === "Sudarsky class II gas giant") { k = 9654; tb = p === "High metal content body" ? 100677 : 0; }
  else if (p === "Earthlike body") { k = 181126; tb = 0; } else if (p === "Water world") { k = 64831; tb = 116295; }
  if (b.terra) k += tb;
  const base = k + k * 0.56591828 * Math.pow(b.mass || 0, 0.2); let v = base;
  if (b.mapped) { const fm = b.wasMapped === false && !populated; let m = first && fm ? 3.699622554 : fm ? 8.0956 : 3.3333333333; if (b.efficient) m *= 1.25; v = base * m; v += Math.max(v * 0.3, 555); }
  v = Math.max(500, v); return Math.round(first ? v * 2.6 : v);
}
const cr = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + "M cr" : n >= 1e3 ? Math.round(n / 1e3) + "k cr" : n + " cr";
function organicValue(code) { const s = SPECIES[code]; return s ? s[1] : 0; }
function renderExplore() {
  const S = snap.sys || { bodies: {} }, F = snap.firsts;
  const bodies = Object.values(S.bodies).filter(b => b.scanned || b.bio || Object.keys(b.organics || {}).length).sort((a, b) => (a.ls ?? 1e12) - (b.ls ?? 1e12));
  const scanned = bodies.filter(b => b.scanned).length, total = S.bodyCount;
  const pop = S.population > 0;
  // ring: how much of this system you've scanned
  const p = total ? Math.round(scanned / total * 100) : 0;
  $("pct").textContent = total ? scanned + "/" + total : scanned || "–"; $("ring").style.setProperty("--p", p);
  $("ringLabel").textContent = total ? "bodies scanned here" : "Honk the system to count bodies";
  // this system
  let sysValue = 0, bioValue = 0;
  for (const b of bodies) { sysValue += bodyValue(b, pop); for (const o of Object.values(b.organics || {})) if (o.step >= 3) bioValue += organicValue(o.species); }
  $("sysHead").innerHTML = S.name ? `<b>${esc(S.name)}</b>${pop ? " (populated, so first-discovery flags don't count here)" : ""}. ${total ? `${scanned} of ${total} bodies scanned${S.allFound ? ", all found" : ""}.` : "Use the discovery scanner to find out how many bodies there are."} Estimated scan value ${cr(sysValue)}${bioValue ? `, plus ${cr(bioValue)} of analysed exobiology` : ""}.`
    : "Jump somewhere and EliaD will list its bodies as you scan them.";
  $("sysBodies").innerHTML = bodies.length ? `<table class="stack"><thead><tr><th>Body</th><th>Type</th><th>Distance</th><th>Status</th><th>Value</th><th>Life</th></tr></thead><tbody>${bodies.map(b => {
    const short = S.name && b.name.startsWith(S.name) ? b.name.slice(S.name.length).trim() || "Star" : b.name;
    const type = !b.scanned ? '<span class="why">Not scanned yet</span>' : b.star ? esc(starName(b.star)) : esc(planetName(b.planet)) + (b.terra ? ' <span class="flag">terraformable</span>' : "") + (RARE.test(b.planet) ? ' <span class="flag acc">rare</span>' : "");
    const flags = [];
    if (b.scanned && b.wasDiscovered === false && !pop) flags.push('<span class="flag">first discovery</span>');
    if (b.mapped) flags.push(b.wasMapped === false && !pop ? '<span class="flag">first map</span>' : '<span class="flag mut">mapped</span>');
    else if (b.scanned && !b.star && b.wasMapped === false && !pop) flags.push('<span class="flag acc">map it first</span>');
    if (b.landable && b.wasFootfalled === false && !pop) flags.push('<span class="flag acc">no footfall yet</span>');
    const orgs = Object.values(b.organics || {});
    const seen = new Set(orgs.map(o => o.genus));
    const left = (b.genuses || []).filter(g => !seen.has(g.code));
    let life = "";
    if (b.bio || orgs.length) {
      life = `${b.bio ? b.bio + " biological" : ""}${b.geo ? (b.bio ? ", " : "") + b.geo + " geological" : ""}<ul class="bio">${orgs.map(o => `<li><span>${esc(o.name)}${o.variant ? ' <span class="why">' + esc(o.variant.replace(o.name, "").replace(/^\s*-\s*/, "")) + "</span>" : ""}</span><span class="steps">${["", "1 of 3 samples", "2 of 3 samples", "analysed"][o.step]}, ${cr(organicValue(o.species))}</span></li>`).join("")}${left.map(g => { const r = GENUS_RANGE[g.code]; return `<li><span>${esc(g.name)}</span><span class="steps">not sampled${r ? ", " + (r[0] === r[1] ? cr(r[0]) : cr(r[0]) + " to " + cr(r[1])) : ""}</span></li>`; }).join("")}${b.bio && !b.genuses.length && !orgs.length ? '<li><span class="why">Map the body to see which genera are here</span></li>' : ""}</ul>`;
    }
    return `<tr><td><b>${esc(short)}</b></td><td>${type}</td><td class="n">${b.ls != null ? fmt(b.ls) + " ls" : ""}</td><td>${flags.join(" ") || '<span class="why">–</span>'}</td><td class="n">${b.scanned ? cr(bodyValue(b, pop)) : ""}</td><td>${life}</td></tr>`; }).join("")}</tbody></table>`
    : `<p class="sub">No bodies scanned in this system yet.</p>`;
  if (!F) { $("tiles").innerHTML = '<p class="sub">Counting your firsts…</p>'; return; }
  const tile = (n, l) => `<div class="tile"><b>${n == null ? "–" : fmt(n)}</b><span>${l}</span></div>`;
  $("tiles").innerHTML = tile(F.stars + F.planets, `first discoveries<br>${fmt(F.planets)} planets, ${fmt(F.stars)} stars`) + tile(F.systems, "first systems") + tile(F.maps, "first maps") + tile(F.footfalls, "first footfalls") + tile(F.exobio, "exobiology firsts");
  $("minimum").innerHTML = F.minimum ? `<p class="why" style="margin-top:8px">Your game stats show ${fmt(F.jumps.stats)} jumps but your journals only hold ${fmt(F.jumps.journals)}, so some older journals are missing. Treat these totals as a minimum. Footfalls and exobiology come from the game's own stats, so they're complete.</p>` : "";
  const T = F.trip;
  $("trip").innerHTML = `<div class="banner"><h3>This trip</h3><p>${T.since ? "Since you last sold exploration data on " + new Date(T.since).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) : "Since your journals began"}: ${fmt(T.bodies)} first discoveries, ${fmt(T.systems)} first systems, ${fmt(T.maps)} first maps and ${fmt(T.exobio)} exobiology ${T.exobio === 1 ? "analysis" : "analyses"}.</p></div>`;
  const U = F.unsold, ub = (U.exobioSpecies || []).reduce((a, c) => a + organicValue(c), 0);
  $("unsold").innerHTML = (U.bodies || U.maps || U.exobio) ? `<div class="banner" style="border-color:var(--acc)"><h3>Unsold data</h3><p>If you die before selling, you lose ${[U.bodies ? fmt(U.bodies) + " first discoveries in " + fmt(U.systems) + " systems" : "", U.maps ? fmt(U.maps) + " first maps" : "", U.exobio ? fmt(U.exobio) + (U.exobio === 1 ? " exobiology analysis" : " exobiology analyses") + " (about " + cr(ub) + " at base price)" : ""].filter(Boolean).join(", ")}.</p></div>` : "";
  const bars = (o, nm) => { const e = Object.entries(o).sort((a, b) => b[1] - a[1]); const max = e.length ? e[0][1] : 1;
    return `<div class="bars">${e.map(([k, v]) => `<div><span>${esc(nm(k))}</span><i style="width:${Math.max(2, v / max * 100)}%"></i><em>${fmt(v)}</em></div>`).join("")}</div>`; };
  $("byType").innerHTML = `<p class="why">Stars</p>${bars(F.byType.star, starName)}<p class="why" style="margin-top:10px">Planets</p>${bars(F.byType.planet, planetName)}`;
  $("recent").innerHTML = `<table class="stack"><thead><tr><th>Body</th><th>Type</th><th>When</th></tr></thead><tbody>${F.list.slice(0, 25).map(x => `<tr><td>${esc(x.body)}${x.sold ? "" : ' <span class="flag acc">unsold</span>'}</td><td>${x.star ? esc(starName(x.star)) : esc(planetName(x.planet)) + (x.terra ? " (terraformable)" : "")}</td><td class="n">${new Date(x.t).toLocaleDateString([], { month: "short", day: "numeric" })}</td></tr>`).join("")}</tbody></table>`;
}

// ---------- alerts ----------
function alerts() {
  for (const u of UNLOCKS) {
    if (!st.want.includes(u.id) || isUnlocked(u)) continue;
    const key = "ready:" + u.id;
    if (isReady(u)) { if (!st.notified[key]) { st.notified[key] = 1; if (!first) api.notify("Ready to unlock", u.n + " can be unlocked at a Guardian Technology Broker."); save(); } }
    else if (st.notified[key]) { delete st.notified[key]; save(); }
  }
}

// ---------- events ----------
document.addEventListener("change", e => {
  const t = e.target;
  if (t.dataset.w) { const i = t.dataset.w; st.want = t.checked ? [...new Set([...st.want, i])] : st.want.filter(x => x !== i); }
  else if (t.dataset.d) { const i = t.dataset.d; st.done = t.checked ? [...new Set([...st.done, i])] : st.done.filter(x => x !== i); }
  else if (t.id === "hideDone") st.hideDone = t.checked;
  else if (t.id === "nFirst") st.nFirst = t.checked;
  else if (t.id === "nRare") st.nRare = t.checked;
  else if (t.id === "origin") st.origin = t.value;
  else if (t.id === "jr") { st.jrSet = true; st.jr = Math.min(120, Math.max(5, parseFloat(t.value) || 50)); }
  else return;
  save(); render();
});
document.addEventListener("toggle", e => { const g = e.target.dataset && e.target.dataset.group; if (g && st) { st.closed[g] = !e.target.open; save(); } }, true);
$("pick").addEventListener("click", async () => { await api.chooseFolder(); });
for (const b of document.querySelectorAll(".tabs button")) b.addEventListener("click", () => { st.tab = b.dataset.tab; save(); render(); });

// ---------- start: journals are read as soon as the app opens ----------
(async () => {
  st = Object.assign(DEFAULT(), await api.loadState() || {});
  $("hideDone").checked = st.hideDone; $("nFirst").checked = st.nFirst; $("nRare").checked = st.nRare;
  api.onNotable(n => {
    if (!(st.nFirst || (st.nRare && n.rare))) return;
    const what = n.star ? starName(n.star) : (n.terra ? "terraformable " : "") + (n.planet || "body").toLowerCase();
    api.notify(n.kind === "map" ? "First map" : n.rare ? "Rare first discovery" : "First discovery", n.body + (n.kind === "map" ? " mapped first" : ": " + what));
  });
  let pending = false;
  api.onSnapshot(s => { snap = s; alerts(); first = false;
    // draw at most once per frame, however fast the journal is written
    if (!pending) { pending = true; requestAnimationFrame(() => { pending = false; render(); }); } });
  api.requestSnapshot(); render();
})();
