// EliaD data: Guardian unlock recipes (Inara Technology Broker guides), materials, farming sites.
// a = names the journal may use for the item (internal and shown), matched loosely.
const MATS = {
  mbp:  { n: "Guardian Module Blueprint Fragment", t: "Encoded", a: ["guardian_moduleblueprint"], src: "Guardian structures: power the data terminal, then scan it" },
  wbp:  { n: "Guardian Weapon Blueprint Fragment", t: "Encoded", a: ["guardian_weaponblueprint"], src: "Weapon-layout Guardian structures: power the data terminal, then scan it" },
  vbp:  { n: "Guardian Vessel Blueprint Fragment", t: "Encoded", a: ["guardian_vesselblueprint", "guardianstarshipblueprintfragment", "guardianvesselblueprintsegment"], src: "Vessel-layout Guardian structures; needs an Ancient Key from a Guardian Beacon" },
  cell: { n: "Guardian Power Cell", t: "Manufactured", a: ["guardian_powercell"], src: "Destructible panels at Guardian structures" },
  cond: { n: "Guardian Power Conduit", t: "Manufactured", a: ["guardian_powerconduit"], src: "Panels and caches at Guardian structures" },
  tech: { n: "Guardian Technology Component", t: "Manufactured", a: ["guardian_techcomponent"], src: "Destructible panels at Guardian structures" },
  wreck:{ n: "Guardian Sentinel Wreckage Components", t: "Manufactured", a: ["guardian_sentinel_wreckagecomponents", "guardianwreckagecomponents"], src: "Destroyed Guardian Sentinels" },
  parts:{ n: "Guardian Sentinel Weapon Parts", t: "Manufactured", a: ["guardian_sentinel_weaponparts"], src: "Destroyed Guardian Sentinels" },
  alpha:{ n: "Pattern Alpha Obelisk Data", t: "Encoded", a: ["ancientbiologicaldata"], src: "Scan obelisks at Guardian ruins (SRV)" },
  beta: { n: "Pattern Beta Obelisk Data", t: "Encoded", a: ["ancientculturaldata"], src: "Scan obelisks at Guardian ruins (SRV)" },
  gamma:{ n: "Pattern Gamma Obelisk Data", t: "Encoded", a: ["ancienthistoricaldata"], src: "Scan obelisks at Guardian ruins (SRV)" },
  delta:{ n: "Pattern Delta Obelisk Data", t: "Encoded", a: ["ancientlanguagedata"], src: "Scan obelisks at Guardian ruins (SRV)" },
  eps:  { n: "Pattern Epsilon Obelisk Data", t: "Encoded", a: ["ancienttechnologicaldata"], src: "Scan obelisks at Guardian ruins (SRV)" },
  focus:{ n: "Focus Crystals", t: "Manufactured", a: ["focuscrystals"], src: "Signal sources, mission rewards, material traders" },
  phase:{ n: "Phase Alloys", t: "Manufactured", a: ["phasealloys"], src: "Signal sources, material traders" },
  hrc:  { n: "Heat Resistant Ceramics", t: "Manufactured", a: ["heatresistantceramics"], src: "Signal sources, material traders" },
  mn:   { n: "Manganese", t: "Raw", a: ["manganese"], src: "Surface prospecting, raw material traders" },
  cr:   { n: "Chromium", t: "Raw", a: ["chromium"], src: "Surface prospecting, raw material traders" },
  c:    { n: "Carbon", t: "Raw", a: ["carbon"], src: "Surface prospecting, raw material traders" },
  hn:   { n: "HN Shock Mount", t: "Commodity", a: ["hnshockmount"] },
  hsi:  { n: "Heatsink Interlink", t: "Commodity", a: ["heatsinkinterlink"] },
  ega:  { n: "Energy Grid Assembly", t: "Commodity", a: ["energygridassembly"] },
  rmp:  { n: "Reinforced Mounting Plate", t: "Commodity", a: ["reinforcedmountingplate"] },
  hds:  { n: "Hardware Diagnostic Sensor", t: "Commodity", a: ["diagnosticsensor", "hardwarediagnosticsensor"] },
  mec:  { n: "Magnetic Emitter Coil", t: "Commodity", a: ["magneticemittercoil"] },
  mwch: { n: "Micro-Weave Cooling Hoses", t: "Commodity", a: ["coolinghoses", "microweavecoolinghoses"] },
  artm: { n: "Articulation Motors", t: "Commodity", a: ["articulationmotors"] },
  ptb:  { n: "Power Transfer Bus", t: "Commodity", a: ["powertransferconduits", "powertransferbus"] },
  mctl: { n: "Micro Controllers", t: "Commodity", a: ["microcontrollers"] }
};
for (const m of Object.values(MATS)) if (m.t === "Commodity") m.src = "Buy at a market, carry it in your ship";

const GROUPS = [["mod", "Modules"], ["wpn", "Weapons"], ["ftr", "Fighters"]];
const UNLOCKS = [
  { id: "fsd",  g: "mod", n: "Guardian FSD Booster", use: "Exploration, +jump range", r: { mbp: 1, cell: 21, tech: 21, focus: 24, hn: 8 } },
  { id: "shld", g: "mod", n: "Guardian Shield Reinforcement", use: "Combat", r: { mbp: 1, cell: 17, tech: 20, delta: 24, hds: 8 } },
  { id: "modr", g: "mod", n: "Guardian Module Reinforcement", use: "Combat", r: { mbp: 1, wreck: 18, eps: 15, cond: 20, rmp: 9 } },
  { id: "hull", g: "mod", n: "Guardian Hull Reinforcement", use: "Combat", r: { mbp: 1, wreck: 21, beta: 16, gamma: 16, rmp: 12 } },
  { id: "pd",   g: "mod", n: "Guardian Hybrid Power Distributor", use: "Combat / mining power", r: { mbp: 1, alpha: 20, cell: 24, phase: 18, hsi: 6 } },
  { id: "pp",   g: "mod", n: "Guardian Hybrid Power Plant", use: "Combat", r: { mbp: 1, cond: 18, eps: 21, hrc: 15, ega: 10 } },
  { id: "gauss-f1",  g: "wpn", n: "Gauss Cannon, fixed, small",   use: "Anti-xeno", r: { wbp: 1, cond: 12, wreck: 12, parts: 15 } },
  { id: "gauss-f2",  g: "wpn", n: "Gauss Cannon, fixed, medium",  use: "Anti-xeno", r: { wbp: 1, cell: 18, tech: 20, mn: 15, mec: 6 } },
  { id: "plasma-f1", g: "wpn", n: "Plasma Charger, fixed, small", use: "Anti-xeno and combat", r: { wbp: 1, cell: 12, parts: 12, tech: 15 } },
  { id: "plasma-f2", g: "wpn", n: "Plasma Charger, fixed, medium", use: "Anti-xeno and combat", r: { wbp: 1, cond: 19, parts: 16, cr: 14, mwch: 8 } },
  { id: "plasma-f3", g: "wpn", n: "Plasma Charger, fixed, large", use: "Anti-xeno and combat", r: { wbp: 1, cond: 28, parts: 20, cr: 28, mwch: 10 } },
  { id: "plasma-t1", g: "wpn", n: "Plasma Charger, turreted, small", use: "Anti-xeno and combat", r: { wbp: 1, cell: 12, tech: 12, parts: 15 } },
  { id: "plasma-t2", g: "wpn", n: "Plasma Charger, turreted, medium", use: "Anti-xeno and combat", r: { wbp: 2, cond: 21, parts: 20, cr: 16, artm: 8 } },
  { id: "plasma-t3", g: "wpn", n: "Plasma Charger, turreted, large", use: "Anti-xeno and combat", r: { wbp: 2, cond: 26, parts: 24, cr: 26, artm: 10 } },
  { id: "shard-f1",  g: "wpn", n: "Shard Cannon, fixed, small",   use: "Anti-xeno and combat", r: { wbp: 1, cond: 12, tech: 12, parts: 15 } },
  { id: "shard-f2",  g: "wpn", n: "Shard Cannon, fixed, medium",  use: "Anti-xeno and combat", r: { wbp: 1, wreck: 20, tech: 18, c: 14, ptb: 12 } },
  { id: "shard-f3",  g: "wpn", n: "Shard Cannon, fixed, large",   use: "Anti-xeno and combat", r: { wbp: 1, wreck: 20, tech: 28, c: 20, mctl: 18 } },
  { id: "shard-t1",  g: "wpn", n: "Shard Cannon, turreted, small", use: "Anti-xeno and combat", r: { wbp: 1, cond: 12, tech: 15, parts: 12 } },
  { id: "shard-t2",  g: "wpn", n: "Shard Cannon, turreted, medium", use: "Anti-xeno and combat", r: { wbp: 2, wreck: 16, tech: 20, c: 15, mctl: 12 } },
  { id: "shard-t3",  g: "wpn", n: "Shard Cannon, turreted, large", use: "Anti-xeno and combat", r: { wbp: 2, wreck: 20, tech: 28, c: 28, mctl: 12 } },
  { id: "xg-trident", g: "ftr", n: "XG7 Trident", use: "Fighter with plasma repeaters", r: { vbp: 1, cell: 25, eps: 26, beta: 18, tech: 25 } },
  { id: "xg-javelin", g: "ftr", n: "XG8 Javelin", use: "Fighter with a shard cannon", r: { vbp: 1, cell: 25, eps: 26, wreck: 18, tech: 25 } },
  { id: "xg-lance",   g: "ftr", n: "XG9 Lance", use: "Fighter with a gauss cannon", r: { vbp: 1, cell: 25, eps: 26, parts: 18, tech: 25 } }
];

// Guardian sites. xyz from Spansh. "gives" = rough amount per visit (one pass plus a relog), not exact.
// sure = amounts a source backs up; the rest are guesses from similar sites.
const SITES = [
  { id: "pxj", sys: "Synuefe PX-J c25-8", body: "7 a", kind: "Guardian structure", bp: "Module", xyz: [649.69, -124.25, 32.44], min: 25, gives: { mbp: 3, tech: 8, cell: 12, cond: 8, wreck: 6, parts: 6 },
    sure: ["mbp", "tech"], note: "Closest module blueprint site from the bubble. Panels gave 4 Technology Components per pass in one player's log. HN Shock Mounts are sold 2 ly away at Knowbody Industries." },
  { id: "lqt", sys: "Synuefe LQ-T b50-1", body: "B 2", kind: "Guardian structure", bp: "Module", xyz: [728.5, -155.66, 19.31], min: 25, gives: { mbp: 3, tech: 6, cell: 12, cond: 8, wreck: 6, parts: 6 },
    sure: ["mbp"], note: "Anti-Xeno Initiative's pick for module blueprints." },
  { id: "gth", sys: "Synuefe GT-H b43-1", body: "C 4", kind: "Guardian structure", bp: "Module", xyz: [749, -163.09, -128.06], min: 25, gives: { mbp: 3, tech: 6, cell: 12, cond: 8, wreck: 6, parts: 6 },
    sure: ["mbp"], note: "Older, popular module site. Tight for large ships; fine for a DBX." },
  { id: "nln", sys: "Synuefe NL-N c23-4", body: "B 3", kind: "Structure and 3 ruins", bp: "Module", xyz: [860.13, -124.59, -61.06], min: 60, gives: { mbp: 3, tech: 12, cell: 12, cond: 12, wreck: 6, parts: 6, alpha: 10, beta: 10, gamma: 10, delta: 6, eps: 6 },
    sure: ["mbp", "tech", "alpha", "beta", "gamma", "delta", "eps"], note: "One-stop shop: module structure with the densest Technology Component panels, plus three ruins on the same planet with every obelisk pattern." },
  { id: "htf", sys: "Synuefe HT-F d12-29", body: "C 3", kind: "Guardian structure", bp: "", xyz: [665.78, -131.97, 38.66], min: 20, gives: { tech: 24, cell: 8, cond: 6 },
    sure: ["tech"], note: "Anti-Xeno Initiative's Technology Component farm: eight spawns, about 24 per run." },
  { id: "gvt", sys: "Synuefe GV-T b50-4", body: "B 1", kind: "Guardian structure", bp: "Weapon", xyz: [663.47, -127.56, 27.25], min: 25, gives: { wbp: 3, tech: 6, cell: 12, cond: 8, wreck: 6, parts: 8 },
    sure: ["wbp"], note: "Anti-Xeno Initiative's pick for weapon blueprints, next door to PX-J c25-8." },
  { id: "euq10", sys: "Synuefe EU-Q c21-10", body: "A 3", kind: "Guardian structure", bp: "Weapon", xyz: [758.66, -176.91, -133.22], min: 25, gives: { wbp: 3, tech: 6, cell: 12, cond: 8, wreck: 6, parts: 8 },
    sure: ["wbp"], note: "Weapon blueprint site that players call quick to run." },
  { id: "euq15", sys: "Synuefe EU-Q c21-15", body: "A 1", kind: "Guardian structure", bp: "Vessel", xyz: [754.16, -171.84, -138.09], min: 40, gives: { vbp: 1, cell: 10, cond: 8, tech: 6, wreck: 6, parts: 6 },
    sure: ["vbp"], note: "Fighter (vessel) blueprints. Bring an Ancient Key from the Guardian Beacon at Synuefe KU-F b44-4, about 47 ly away; one key per blueprint." },
  { id: "xrh", sys: "Synuefe XR-H d11-102", body: "1 B", kind: "Ancient ruins", bp: "", xyz: [357.34, -49.34, -74.75], min: 45, gives: { alpha: 12, beta: 12, gamma: 12, delta: 4, eps: 4 },
    sure: ["alpha", "beta", "gamma"], note: "Closest ruins to the bubble. Relog to reset the obelisks. Delta and Epsilon are rare here." },
  { id: "vkr", sys: "Vela Dark Region KR-W c1-24", body: "7 A", kind: "Ancient ruins", bp: "", xyz: [1036.88, -163.59, -85.97], min: 50, gives: { delta: 25, eps: 25, alpha: 6, beta: 6, gamma: 6 },
    sure: ["delta", "eps"], note: "Four active obelisks close together. One player reported 100+ Delta and Epsilon in under an hour." },
  { id: "tpf", sys: "Synuefe TP-F b44-0", body: "Beta ruin", kind: "Ancient ruins", bp: "", xyz: [838.75, -197.84, -111.84], min: 45, gives: { alpha: 8, beta: 12, gamma: 8, delta: 6, eps: 6 },
    sure: [], note: "Beta-layout ruin with seven or more obelisks in a line." }
];
// fallback markets when Spansh can't be reached (checked 24 Dec 2026)
const MARKETS = [
  { c: "hn", sys: "Kuma", st: "Elion Dock", ls: 363, large: true, xyz: [-82.16, 53.72, 10.06] },
  { c: "hn", sys: "Synuefe PX-J c25-6", st: "Knowbody Industries", ls: 641, large: true, xyz: [649.66, -121.94, 33.19] },
  { c: "hds", sys: "Xiripa", st: "Kanwar Gateway", ls: 27, large: true, xyz: [30.56, -1.09, -137.97] },
  { c: "hsi", sys: "LHS 3980", st: "Gresley Enterprise", ls: 2260, large: true, xyz: [-79.09, -28.13, -26.81] },
  { c: "ega", sys: "Imantana", st: "Brongniart Orbital", ls: 14, large: true, xyz: [-42.63, -85.38, -34.25] },
  { c: "rmp", sys: "Findalibila", st: "Grassmann Station", ls: 20, large: true, xyz: [39.5, -44.06, -30.28] }
];
const PLACES = { "Sol": [0, 0, 0], "Shinrarta Dezhra": [55.72, 17.59, 27.16] };
