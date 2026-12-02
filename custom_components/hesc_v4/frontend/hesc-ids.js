/* HESC's own entities under another id than the default one.
 *
 * HESC's cards are written with the ids a fresh install gets (sensor.hesc_v4_setup). Home Assistant can give an entity
 * another id: the area of the device in front of it (sensor.washok_hesc_v4_setup), or a name the user chose. HESC asks
 * the integration which ids differ (websocket hesc_v4/ids, from the entity registry; ids.py) and every HESC card looks
 * them up through window.hescHass(hass):
 *  - hass.states finds the real entity under the default id too (the list of ids keeps only the real ones);
 *  - a service or history call that names a default id goes to the real one.
 * Without differences the hass object is passed on unchanged. Loaded by the integration on every page. */
(() => {
  if (window.hescHass) return;
  const RETRY_MS = 30000;
  let map = {}, back = {}, version = 0, registry, asked = 0, asking = false, answered = false;
  const cache = new WeakMap(), ours = new WeakSet(); // ours: the states objects made here
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const to = (id) => (typeof id === "string" && has(map, id) ? map[id] : id);
  const all = (v) => (Array.isArray(v) ? v.map(to) : to(v));
  const data = (d) => (d && d.entity_id !== undefined ? { ...d, entity_id: all(d.entity_id) } : d);

  // Asked once per page, again when the entity registry changed, and again later after a failure.
  function ask(h) {
    if (asking || !h.callWS) return;
    const changed = h.entities !== registry;
    if (answered && !changed) return;
    if (!answered && !changed && Date.now() - asked < RETRY_MS) return;
    registry = h.entities; asked = Date.now(); asking = true;
    const done = (r) => {
      asking = false;
      if (!r || typeof r.ids !== "object" || !r.ids) { answered = false; return; }
      answered = true;
      if (JSON.stringify(r.ids) === JSON.stringify(map)) return;
      map = { ...r.ids }; back = {};
      for (const [d, real] of Object.entries(map)) if (!has(back, real)) back[real] = d;
      version += 1;
      window.dispatchEvent(new CustomEvent("hesc-ids"));
    };
    let call;
    try { call = h.callWS({ type: "hesc_v4/ids" }); } catch (e) { call = null; }
    Promise.resolve(call).then(done, () => done(null));
  }

  window.hescHass = function (h) {
    if (!h || !h.states || ours.has(h.states)) return h;
    ask(h);
    if (!version || !Object.keys(map).length) return h;
    const c = cache.get(h);
    if (c && c.version === version) return c.out;
    const states = new Proxy(h.states, {
      get: (o, k) => (k in o ? o[k] : o[to(k)]),
      has: (o, k) => k in o || to(k) in o,
    });
    ours.add(states);
    const out = { ...h, states };
    if (h.callService) out.callService = (domain, service, d, target, ...rest) => h.callService(domain, service, data(d), data(target), ...rest);
    if (h.callWS) out.callWS = (msg) => {
      const wanted = msg && Array.isArray(msg.entity_ids) ? msg.entity_ids : null;
      if (!wanted) return h.callWS(data(msg));
      return h.callWS({ ...msg, entity_ids: wanted.map(to) }).then((r) => {
        const extra = {};
        for (const id of wanted) if (to(id) !== id && r && r[to(id)] !== undefined) extra[id] = r[to(id)];
        return Object.keys(extra).length ? { ...r, ...extra } : r;
      });
    };
    cache.set(h, { version, out });
    return out;
  };
  /* The default id of a real id of HESC (any other id is returned as it is). */
  window.hescDefaultId = (id) => (typeof id === "string" && has(back, id) ? back[id] : id);
  /* Is this one of HESC's own entities, whatever its id looks like? */
  window.hescOwn = (id) => typeof id === "string" && (has(back, id) || /^[a-z_]+\.hesc_|hesc_(v4|ems|contract)_/.test(id));
})();
