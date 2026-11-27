const ROLES = ['steer', 'throttle', 'brake', 'clutch']
const PEDALS = { throttle: ['tdz', 'tsens'], brake: ['bdz', 'bsens'], clutch: ['cdz', 'csens'] }

let cfg = {
  accent: '#ffe600',
  presets: true,
  features: { buttonMapping: true, profiles: true, gearbox: true, directSteering: true },
  defaults: { rotation: 900, lock: 1, sensitivity: 1, deadzone: 0.02, smoothing: 0, pedalDeadzone: 0.03, pedalSensitivity: 1 },
  direct: { ratio: 12, min: 6, max: 24 },
  maxGear: 7,
  maxProfiles: 8,
  toggleKey: 'F7',
}

const store = { dev: {}, prof: {}, meta: { active: '' } }
let active = { known: {} }
let model = GENERIC
let detected = GENERIC
let work = null
let tune = null
let savedJson = ''

function kv(k, v) {
  post('store', { k, v: v == null ? null : JSON.stringify(v) })
}

function clone(o) {
  return JSON.parse(JSON.stringify(o))
}

function baseTune() {
  const d = cfg.defaults
  return {
    rot: d.rotation, range: d.lock, sens: d.sensitivity, dz: d.deadzone, smooth: d.smoothing,
    direct: false, ratio: cfg.direct.ratio,
    tdz: d.pedalDeadzone, tsens: d.pedalSensitivity,
    bdz: d.pedalDeadzone, bsens: d.pedalSensitivity,
    cdz: d.pedalDeadzone, csens: d.pedalSensitivity,
  }
}

function makeProfile(name) {
  return {
    v: 2,
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name,
    tune: baseTune(),
    binds: {},
    gear: { mode: 'auto', clutch: false },
    look: { base: 'auto', rim: 'auto', pedals: 'auto' },
  }
}

function fixProfile(p) {
  p.tune = Object.assign(baseTune(), p.tune)
  p.binds = p.binds || {}
  p.gear = Object.assign({ mode: 'auto', clutch: false }, p.gear)
  p.look = Object.assign({ base: 'auto', rim: 'auto', pedals: 'auto' }, p.look)
  return p
}

function parse(s) {
  try {
    const o = JSON.parse(s)
    return o && typeof o === 'object' ? o : null
  } catch (e) {
    return null
  }
}

function migrate(id, rec, legacy) {
  const t = rec.tune || {}
  const p = legacy.p || (legacy.p = makeProfile('Default'))
  for (const k of ['rot', 'range', 'sens', 'dz', 'smooth']) {
    if (typeof t[k] === 'number') p.tune[k] = t[k]
  }
  if (typeof t.pdz === 'number') p.tune.tdz = p.tune.bdz = p.tune.cdz = t.pdz
  if (typeof t.psens === 'number') p.tune.tsens = p.tune.bsens = p.tune.csens = t.psens
  for (const role of ['horn', 'handbrake']) {
    if (rec[role]) p.binds[role] = Object.assign({ id }, rec[role])
  }

  const cal = { v: 2, at: rec.at || Date.now() }
  for (const role of ROLES) {
    if (rec[role]) cal[role] = rec[role]
  }
  return cal
}

function loadStore(raw) {
  const legacy = {}
  store.dev = {}
  store.prof = {}

  for (const key in raw || {}) {
    const o = parse(raw[key])
    if (!o) continue

    if (key === 'meta') store.meta = Object.assign({ active: '' }, o)
    else if (key.startsWith('prof:') && o.id) store.prof[o.id] = fixProfile(o)
    else if (key.startsWith('dev:')) {
      const id = key.slice(4)
      if (o.v === 2) store.dev[id] = o
      else {
        store.dev[id] = migrate(id, o, legacy)
        kv(key, store.dev[id])
      }
    }
  }

  if (legacy.p) {
    store.prof[legacy.p.id] = legacy.p
    kv('prof:' + legacy.p.id, legacy.p)
    if (!store.prof[store.meta.active]) store.meta.active = legacy.p.id
  }

  if (!Object.keys(store.prof).length) {
    const p = makeProfile('Default')
    store.prof[p.id] = p
    kv('prof:' + p.id, p)
  }

  if (!store.prof[store.meta.active]) store.meta.active = profileList()[0].id
  loadWork()
}

function profileList() {
  return Object.values(store.prof).sort((a, b) => a.name.localeCompare(b.name))
}

function calibrated() {
  return Object.values(store.dev).some(d => d.steer)
}

function loadWork() {
  const p = store.prof[store.meta.active]
  savedJson = JSON.stringify(p)
  work = clone(p)
  tune = work.tune
  pickModel()
  pushState()
}

function isDirty() {
  return !!work && JSON.stringify(work) !== savedJson
}

function saveWork() {
  if (!work) return
  work.at = Date.now()
  store.prof[work.id] = clone(work)
  savedJson = JSON.stringify(store.prof[work.id])
  kv('prof:' + work.id, store.prof[work.id])
  pushState()
}

function revertWork() {
  loadWork()
}

function activate(id) {
  if (!store.prof[id]) return
  if (isDirty()) saveWork()
  store.meta.active = id
  kv('meta', store.meta)
  loadWork()
}

function addProfile(name, from) {
  if (Object.keys(store.prof).length >= cfg.maxProfiles) return null
  const p = from ? Object.assign(clone(from), { id: makeProfile('').id, name }) : makeProfile(name)
  fixProfile(p)
  store.prof[p.id] = p
  kv('prof:' + p.id, p)
  return p
}

function renameProfile(id, name) {
  const p = store.prof[id]
  if (!p) return
  p.name = name
  kv('prof:' + id, p)
  if (work && work.id === id) {
    work.name = name
    savedJson = JSON.stringify(Object.assign(parse(savedJson), { name }))
    pushState()
  }
}

function removeProfile(id) {
  if (!store.prof[id] || id === defaultProfile().id) return
  delete store.prof[id]
  kv('prof:' + id, null)
  if (store.meta.active === id) {
    store.meta.active = defaultProfile().id
    kv('meta', store.meta)
    loadWork()
  }
}

function defaultProfile() {
  const list = profileList()
  return list.find(p => p.name === 'Default') || list[0]
}

function shareCode(p) {
  const o = { n: p.name, t: p.tune, g: p.gear, l: p.look }
  return 'SL1.' + btoa(unescape(encodeURIComponent(JSON.stringify(o))))
}

function importCode(code) {
  const s = (code || '').trim()
  if (!s.startsWith('SL1.')) return null
  let o
  try {
    o = JSON.parse(decodeURIComponent(escape(atob(s.slice(4)))))
  } catch (e) {
    return null
  }
  if (!o || typeof o !== 'object') return null

  const p = addProfile(cleanName(o.n) || 'Imported')
  if (!p) return null
  const t = baseTune()
  for (const k in t) {
    if (o.t && typeof o.t[k] === typeof t[k]) t[k] = o.t[k]
  }
  p.tune = t
  if (o.g && ['auto', 'sequential', 'hpattern'].includes(o.g.mode)) p.gear = { mode: o.g.mode, clutch: !!o.g.clutch }
  if (o.l) p.look = { base: 'auto', rim: String(o.l.rim || 'auto'), pedals: String(o.l.pedals || 'auto') }
  kv('prof:' + p.id, p)
  return p
}

function cleanName(s) {
  return String(s || '').replace(/[^\w \-.'()]/g, '').trim().slice(0, 24)
}

function resolve() {
  const a = { known: {} }

  for (const id in store.dev) {
    const rec = store.dev[id]
    for (const role of ROLES) {
      if (!rec[role]) continue
      a.known[role] = true
      if (!pads[id] || (a[role] && a[role].at >= rec.at)) continue
      a[role] = Object.assign({ id, at: rec.at }, rec[role])
    }
  }

  active = a
  detected = detect(a.steer ? a.steer.id : wheelGuess())
  pickModel()
  pushState()
}

function pickModel() {
  model = chosen(detected)
}

function wheelGuess() {
  for (const id in store.dev) {
    if (store.dev[id].steer) return id
  }
  return ''
}

function commitCalibration(draft) {
  const at = Date.now()
  const next = {}

  for (const role of ROLES) {
    const m = draft[role]
    if (!m) continue
    const src = Object.assign({}, m)
    delete src.id
    delete src.at
    if (!next[m.id]) next[m.id] = { v: 2, at }
    next[m.id][role] = src
  }

  for (const id in pads) {
    if (next[id]) continue
    if (store.dev[id]) {
      delete store.dev[id]
      kv('dev:' + id, null)
    }
  }
  for (const id in next) {
    store.dev[id] = next[id]
    kv('dev:' + id, next[id])
  }

  let bound = false
  for (const role of ['horn', 'handbrake']) {
    if (!draft[role]) continue
    for (const k in work.binds) {
      if (same(work.binds[k], draft[role])) delete work.binds[k]
    }
    work.binds[role] = { id: draft[role].id, k: 'b', i: draft[role].i }
    bound = true
  }
  if (bound) saveWork()

  resolve()
}

function resetCalibration() {
  for (const id in store.dev) kv('dev:' + id, null)
  store.dev = {}
  resolve()
}

function look() {
  return lookFor(model, work ? work.look : null)
}

let stateSent = ''

function gearReady() {
  const b = work.binds
  if (work.gear.mode === 'hpattern') return Object.keys(b).some(k => /^gear\d$/.test(k))
  if (work.gear.mode === 'sequential') return !!(b.shiftUp && b.shiftDown)
  return false
}

function pushState() {
  if (!work) return
  const s = {
    linked: !!active.steer,
    device: active.steer ? devName(active.steer.id) : null,
    model: active.steer ? modelName(model, active.steer.id) : null,
    profile: work.name,
    direct: !!(cfg.features.directSteering && tune.direct),
    ratio: tune.ratio,
    gearMode: cfg.features.gearbox && gearReady() ? work.gear.mode : 'auto',
    clutchShift: !!(work.gear.clutch && active.clutch),
  }
  const sig = JSON.stringify(s)
  if (sig === stateSent) return
  stateSent = sig
  post('state', s)
}
