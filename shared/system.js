// EliaD: the system you're in right now, built up as bodies are scanned, mapped and sampled.
const EVENTS = new Set(["FSDJump", "CarrierJump", "Location", "FSSDiscoveryScan", "FSSAllBodiesFound", "Scan",
  "SAAScanComplete", "FSSBodySignals", "SAASignalsFound", "ScanOrganic"]);
const isRing = n => /\sRing$|Belt Cluster/i.test(String(n || ""));

function createSystem() { return { address: null, name: "", population: 0, bodyCount: null, honk: null, allFound: false, bodies: {} }; }

function body(sys, id, name) {
  const b = sys.bodies[id] || (sys.bodies[id] = { id, name: name || "", bio: 0, geo: 0, genuses: [], organics: {} });
  if (name && !b.name) b.name = name;
  return b;
}

function applySystem(sys, e) {
  switch (e.event) {
    case "FSDJump": case "CarrierJump": case "Location":
      if (e.SystemAddress !== sys.address) Object.assign(sys, createSystem(), { address: e.SystemAddress });
      sys.name = e.StarSystem; sys.population = e.Population || 0; break;
    case "FSSDiscoveryScan":
      if (e.SystemAddress !== sys.address) break;
      sys.bodyCount = e.BodyCount; sys.honk = e.Progress; break;
    case "FSSAllBodiesFound": if (e.SystemAddress === sys.address) { sys.allFound = true; sys.bodyCount = e.Count; } break;
    case "Scan": {
      if (e.SystemAddress !== sys.address || (!e.StarType && !e.PlanetClass) || isRing(e.BodyName)) break;
      const b = body(sys, e.BodyID, e.BodyName);
      if (b.scanned) break; // keep the first scan: its discovered/mapped flags are the ones that count
      Object.assign(b, { scanned: e.timestamp, star: e.StarType || "", planet: e.PlanetClass || "", ls: e.DistanceFromArrivalLS,
        terra: e.TerraformState === "Terraformable", landable: !!e.Landable, atmo: e.Atmosphere || "", gravity: e.SurfaceGravity ? e.SurfaceGravity / 9.81 : null,
        temp: e.SurfaceTemperature, mass: e.StellarMass || e.MassEM || 0, wasDiscovered: e.WasDiscovered, wasMapped: e.WasMapped,
        wasFootfalled: e.WasFootfalled, subclass: e.Subclass, luminosity: e.Luminosity });
      break;
    }
    case "SAAScanComplete": {
      if (e.SystemAddress !== sys.address || isRing(e.BodyName)) break;
      const b = body(sys, e.BodyID, e.BodyName); b.mapped = true; b.efficient = e.ProbesUsed <= e.EfficiencyTarget; break;
    }
    case "FSSBodySignals": case "SAASignalsFound": {
      if (e.SystemAddress !== sys.address || isRing(e.BodyName)) break;
      const b = body(sys, e.BodyID, e.BodyName);
      for (const s of e.Signals || []) {
        if (/Biological/.test(s.Type)) b.bio = s.Count;
        if (/Geological/.test(s.Type)) b.geo = s.Count;
      }
      if (e.Genuses) b.genuses = e.Genuses.map(g => ({ code: g.Genus, name: g.Genus_Localised || g.Genus }));
      break;
    }
    case "ScanOrganic": {
      if (e.SystemAddress !== sys.address) break;
      const b = body(sys, e.Body);
      const o = b.organics[e.Species] || (b.organics[e.Species] = { species: e.Species, name: e.Species_Localised || e.Species, genus: e.Genus, variant: e.Variant_Localised || "", step: 0 });
      o.step = { Log: 1, Sample: 2, Analyse: 3 }[e.ScanType] || o.step;
      break;
    }
  }
}

module.exports = { EVENTS, createSystem, applySystem };
