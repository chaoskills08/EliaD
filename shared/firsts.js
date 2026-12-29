// EliaD "Firsts": counts first discoveries, maps, footfalls and exobiology from journal events.
// Feed it every event from every journal; it sorts by timestamp itself.
const RELEVANT = new Set(["Scan", "SAAScanComplete", "FSDJump", "Location", "CarrierJump", "Statistics",
  "MultiSellExplorationData", "SellExplorationData", "SellOrganicData", "ScanOrganic"]);

function isRing(name) { return /\sRing$/i.test(String(name || "")) || /Belt Cluster/i.test(String(name || "")); }

function countFirsts(events) {
  const ev = events.filter(e => e && RELEVANT.has(e.event)).sort((a, b) => String(a.timestamp).localeCompare(String(b.timestamp)));
  const populated = new Set(), sysName = {}, bodies = new Map(), mapped = new Map();
  const soldAt = {}; // system name (lower case) -> list of sale times
  let stats = null, jumps = 0, lastOrganicSale = null; const analyses = [];
  for (const e of ev) {
    switch (e.event) {
      case "FSDJump": case "Location": case "CarrierJump":
        if (e.SystemAddress != null) { sysName[e.SystemAddress] = e.StarSystem; if (e.Population > 0) populated.add(e.SystemAddress); }
        if (e.event === "FSDJump") jumps++;
        break;
      case "Scan": {
        if (!e.StarType && !e.PlanetClass) break;          // belts, rings and the like
        if (isRing(e.BodyName)) break;
        const key = e.SystemAddress + ":" + e.BodyID;
        if (e.SystemAddress != null && e.StarSystem) sysName[e.SystemAddress] = e.StarSystem;
        if (!bodies.has(key)) bodies.set(key, e);          // events are sorted, so the first one kept is the earliest
        break;
      }
      case "SAAScanComplete": {
        if (isRing(e.BodyName)) break;
        const key = e.SystemAddress + ":" + e.BodyID;
        if (!mapped.has(key)) mapped.set(key, e);
        break;
      }
      case "Statistics": stats = e; break;
      case "MultiSellExplorationData":
        for (const d of e.Discovered || []) (soldAt[String(d.SystemName).toLowerCase()] = soldAt[String(d.SystemName).toLowerCase()] || []).push(e.timestamp);
        break;
      case "SellExplorationData":
        for (const s of e.Systems || []) (soldAt[String(s).toLowerCase()] = soldAt[String(s).toLowerCase()] || []).push(e.timestamp);
        break;
      case "SellOrganicData": lastOrganicSale = e.timestamp; break;
      case "ScanOrganic": if (e.ScanType === "Analyse") analyses.push(e); break;
    }
  }
  const soldAfter = (sys, t) => (soldAt[String(sys || "").toLowerCase()] || []).some(s => s > t);
  const lastExpSale = Object.values(soldAt).flat().sort().pop() || null;
  const out = { stars: 0, planets: 0, systems: 0, maps: 0, unsold: { bodies: 0, systems: 0, maps: 0 }, list: [],
    byType: { star: {}, planet: {} }, trip: { since: lastExpSale, bodies: 0, systems: 0, maps: 0, exobio: 0 } };
  const firstSys = new Set(), unsoldSys = new Set();
  for (const [key, s] of bodies) {
    if (populated.has(s.SystemAddress)) continue;
    if (s.WasDiscovered !== false) continue;
    const name = s.StarSystem || sysName[s.SystemAddress] || "";
    const sold = soldAfter(name, s.timestamp);
    if (s.StarType) out.stars++; else out.planets++;
    if (!sold) { out.unsold.bodies++; unsoldSys.add(s.SystemAddress); }
    if (s.StarType && s.DistanceFromArrivalLS === 0) { out.systems++; firstSys.add(s.SystemAddress); if (!lastExpSale || s.timestamp > lastExpSale) out.trip.systems++; }
    const group = s.StarType ? out.byType.star : out.byType.planet; const kind = s.StarType || s.PlanetClass;
    group[kind] = (group[kind] || 0) + 1;
    if (!lastExpSale || s.timestamp > lastExpSale) out.trip.bodies++;
    out.list.push({ t: s.timestamp, sys: name, body: s.BodyName, star: s.StarType || "", planet: s.PlanetClass || "", terra: s.TerraformState === "Terraformable", sold });
  }
  for (const [key, m] of mapped) {
    const s = bodies.get(key); if (!s || s.WasMapped !== false || populated.has(s.SystemAddress)) continue;
    out.maps++;
    const name = s.StarSystem || sysName[s.SystemAddress] || "";
    if (!soldAfter(name, m.timestamp)) out.unsold.maps++;
    if (!lastExpSale || m.timestamp > lastExpSale) out.trip.maps++;
  }
  out.unsold.systems = unsoldSys.size;
  const ex = stats && stats.Exploration || {}, bio = stats && stats.Exobiology || {};
  out.footfalls = ex.First_Footfalls ?? bio.First_Footfalls ?? null;
  out.exobio = bio.First_Logged ?? null;
  const unsoldBio = analyses.filter(a => !lastOrganicSale || a.timestamp > lastOrganicSale);
  out.unsold.exobio = unsoldBio.length;
  out.unsold.exobioSpecies = unsoldBio.map(a => a.Species);
  out.trip.exobio = unsoldBio.length;
  out.jumps = { journals: jumps, stats: ex.Total_Hyperspace_Jumps ?? null };
  out.minimum = out.jumps.stats != null && out.jumps.stats > jumps;
  out.statsAt = stats ? stats.timestamp : null;
  out.list.sort((a, b) => String(b.t).localeCompare(String(a.t)));
  out.list = out.list.slice(0, 40); // the window only needs the newest ones
  return out;
}
module.exports = { countFirsts, RELEVANT };
