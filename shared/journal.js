// EliaD: turns Elite Dangerous journal lines into one live picture of the commander.
// Only the events below are parsed; every other line is skipped before JSON.parse,
// which is what keeps a full read of years of journals fast.
const norm = s => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const notShip = t => /suit|buggy|srv|fighter/i.test(String(t));

const EVENTS = new Set(["Commander", "LoadGame", "Materials", "MaterialCollected", "MaterialDiscarded", "MaterialTrade",
  "EngineerCraft", "Synthesis", "TechnologyBroker", "Cargo", "Location", "FSDJump", "CarrierJump", "Docked", "Undocked",
  "Loadout", "ApproachBody", "LeaveBody", "Touchdown", "Liftoff", "Shutdown", "MarketBuy", "MarketSell"]);

function createInv() {
  return { mat: {}, alias: {}, cargo: {}, cargoName: {}, unlocked: {}, brokers: {}, pos: null, body: null, landed: null,
           docked: null, cmdr: "", ship: null, jump: 0, sawMats: false, lastEvent: null };
}
function add(inv, name, loc, d) {
  const k = norm(name); if (!k) return;
  if (loc) inv.alias[norm(loc)] = k;
  inv.mat[k] = Math.max(0, (inv.mat[k] || 0) + d);
}

// what a Technology Broker unlock is called in the tracker
function unlockId(name, loc) {
  const n = String(name || "").toLowerCase(), l = String(loc || "").toLowerCase();
  if (/gdn|modified/.test(n + " " + l)) return null; // one-off "Modified" weapons are separate
  const mod = [["guardianfsdbooster", "fsd"], ["guardianshieldreinforcement", "shld"], ["guardianmodulereinforcement", "modr"],
    ["guardianhullreinforcement", "hull"], ["guardianpowerdistributor", "pd"], ["guardianpowerplant", "pp"]];
  for (const [k, id] of mod) if (n.includes(k)) return id;
  const w = n.match(/guardian(gausscannon|plasmalauncher|shardcannon)_(fixed|turret)_(small|medium|large)/);
  if (w) return { gausscannon: "gauss", plasmalauncher: "plasma", shardcannon: "shard" }[w[1]] + "-" + (w[2] === "fixed" ? "f" : "t") + { small: 1, medium: 2, large: 3 }[w[3]];
  const f = (l + " " + n).match(/trident|javelin|lance/); if (f) return "xg-" + f[0];
  return null;
}

function apply(inv, e) {
  if (!e || !e.event) return;
  inv.lastEvent = { event: e.event, t: e.timestamp };
  switch (e.event) {
    case "Commander": case "LoadGame": if (e.Commander || e.Name) inv.cmdr = e.Commander || e.Name;
      if (e.event === "LoadGame" && !notShip(e.Ship)) inv.ship = { type: String(e.Ship).toLowerCase(), name: e.ShipName || "", ident: e.ShipIdent || "" };
      break;
    case "Materials": inv.sawMats = true; inv.mat = {};
      for (const c of ["Raw", "Manufactured", "Encoded"]) for (const x of e[c] || []) add(inv, x.Name, x.Name_Localised, x.Count); break;
    case "MaterialCollected": add(inv, e.Name, e.Name_Localised, e.Count || 0); break;
    case "MaterialDiscarded": add(inv, e.Name, e.Name_Localised, -(e.Count || 0)); break;
    case "MaterialTrade":
      if (e.Paid) add(inv, e.Paid.Material, e.Paid.Material_Localised, -(e.Paid.Quantity || 0));
      if (e.Received) add(inv, e.Received.Material, e.Received.Material_Localised, e.Received.Quantity || 0); break;
    case "EngineerCraft": for (const x of e.Ingredients || []) add(inv, x.Name, x.Name_Localised, -(x.Count || 0)); break;
    case "Synthesis": for (const x of e.Materials || []) add(inv, x.Name, x.Name_Localised, -(x.Count || 0)); break;
    case "TechnologyBroker":
      for (const x of e.Materials || []) add(inv, x.Name, x.Name_Localised, -(x.Count || 0));
      if (String(e.BrokerType).toLowerCase() === "guardian") {
        for (const it of e.ItemsUnlocked || []) { const id = unlockId(it.Name, it.Name_Localised); if (id && !inv.unlocked[id]) inv.unlocked[id] = e.timestamp; }
        // remember this broker: the game doesn't say a station's broker type when you dock
        if (inv.docked && inv.docked.marketId === e.MarketID && inv.pos) inv.brokers[e.MarketID] = { st: inv.docked.station, sys: inv.docked.sys, xyz: inv.pos.xyz };
      }
      break;
    case "Cargo":
      if (e.Vessel === "Ship" && Array.isArray(e.Inventory)) {
        inv.cargo = {}; inv.cargoName = {};
        for (const x of e.Inventory) {
          // the game's internal name can differ from the shown one ("diagnosticsensor" is Hardware Diagnostic Sensor), so keep both
          for (const k of [norm(x.Name), norm(x.Name_Localised)]) if (k) inv.cargo[k] = (inv.cargo[k] || 0) + x.Count;
          if (x.Name_Localised) inv.cargoName[norm(x.Name)] = x.Name_Localised;
        }
      } break;
    case "MarketBuy": case "MarketSell": if (e.Type && e.Type_Localised) inv.cargoName[norm(e.Type)] = e.Type_Localised; break;
    case "Location": case "FSDJump": case "CarrierJump":
      if (Array.isArray(e.StarPos)) inv.pos = { sys: e.StarSystem, xyz: e.StarPos, t: e.timestamp };
      inv.docked = e.Docked ? { station: e.StationName, sys: e.StarSystem, marketId: e.MarketID } : null;
      inv.body = e.event === "Location" && e.Body && e.BodyType === "Planet" ? e.Body : null; inv.landed = null; break;
    case "Docked": inv.docked = { station: e.StationName, sys: e.StarSystem, marketId: e.MarketID }; break;
    case "Undocked": inv.docked = null; break;
    case "ApproachBody": inv.body = e.Body; break;
    case "LeaveBody": inv.body = null; inv.landed = null; break;
    case "Touchdown": inv.body = e.Body || inv.body; inv.landed = { body: e.Body || inv.body, near: e.NearestDestination_Localised || "" }; break;
    case "Liftoff": inv.landed = null; break;
    case "Loadout": inv.ship = { type: String(e.Ship).toLowerCase(), name: e.ShipName || "", ident: e.ShipIdent || "" }; inv.jump = e.MaxJumpRange || 0; break;
    case "Shutdown": break;
  }
}

// old names are Journal.YYMMDDhhmmss, new ones Journal.YYYY-MM-DDThhmmss
function journalKey(n) {
  let m = n.match(/^Journal\.(\d{4})-(\d\d)-(\d\d)T(\d{6})/i); if (m) return m[1] + m[2] + m[3] + m[4];
  m = n.match(/^Journal\.(\d{12})/i); return m ? "20" + m[1] : n;
}
// cheap check before parsing a line
function wanted(line) {
  const i = line.indexOf('"event":'); if (i < 0) return false;
  const a = line.indexOf('"', i + 8); const b = line.indexOf('"', a + 1);
  return EVENTS.has(line.slice(a + 1, b));
}
module.exports = { createInv, apply, journalKey, wanted, unlockId, norm };
