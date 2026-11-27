const win = {}
for (const id of ['win', 'titlebar', 'rail', 'plates', 'main', 'pbrand', 'pname', 'ptabs', 'page', 'inputSwitch', 'pActive', 'pSave', 'wClose', 'tRecal', 'tInput', 'sMode', 'sVer', 'sWheel', 'sPedals']) {
  win[id] = document.getElementById(id)
}

const RAIL = [
  ['home', 'home', 'Home'],
  ['tune', 'tune', 'Device settings'],
  ['profiles', 'profiles', 'Profiles'],
]

const PLATES = [
  ['base', 'Wheel base'],
  ['steering', 'Steering'],
  ['pedals', 'Pedals'],
  ['shifter', 'Shifter'],
  ['handbrake', 'Handbrake'],
]

const DEVICE_PAGES = PLATES.map(p => p[0])

const GROUPS = [
  ['driving', 'Driving'],
  ['lights', 'Lights'],
  ['camera', 'Camera and radio'],
  ['steerlink', 'Steerlink'],
  ['server', 'Server'],
]

const PEDAL_NAMES = { throttle: 'Throttle', brake: 'Brake', clutch: 'Clutch' }

let actions = []
let wheelOn = true
let page = 'home'
let lastDevice = 'steering'
const tabOf = { base: 'hardware', steering: 'tuning' }
let ticks = []
let rows = []
let listening = null
let navSig = ''
let statusSig = ''
let pos = null

function feature(f) {
  return !f || !!cfg.features[f]
}

function allowed(id) {
  if (id === 'profiles') return feature('profiles')
  if (id === 'shifter') return feature('gearbox')
  if (id === 'handbrake') return feature('buttonMapping') && actions.some(a => a.id === 'handbrake')
  return !!BUILD[id]
}

function touch() {
  syncMeta()
  pushState()
  for (const r of rows) if (r.sync) r.sync()
}

function syncMeta() {
  win.pSave.disabled = !isDirty()
  win.pActive.textContent = work.name
}

function wheelId() {
  return active.steer ? active.steer.id : ''
}

function buildNav() {
  win.rail.replaceChildren(...RAIL.filter(r => r[0] === 'tune' || allowed(r[0])).map(([id, ic, tip]) => h('button', {
    type: 'button', class: 'rbtn', 'data-nav': id, 'data-tip': tip,
    onclick: () => showPage(id === 'tune' ? lastDevice : id),
  }, icon(ic))))

  win.plates.replaceChildren(...PLATES.filter(p => allowed(p[0])).map(([id, label]) => {
    const img = h('img', { alt: '' })
    const usb = h('i', { class: 'usb', 'data-tip': 'Separate USB device', hidden: true }, icon('usb'))
    const el = h('button', { type: 'button', class: 'plate', 'data-page': id, onclick: () => showPage(id) },
      h('span', { class: 'floor' }), img, h('em', { text: label }), usb)
    el.img = img
    el.usb = usb
    return el
  }))
  if (!allowed(lastDevice)) lastDevice = 'steering'
  navSig = ''
}

function plateState(id) {
  if (id === 'base' || id === 'steering') return active.steer ? 'on' : 'off'
  if (id === 'pedals') return active.throttle || active.brake || active.clutch ? 'on' : 'off'
  if (id === 'shifter') return gearReady() ? 'on' : 'off'
  return work.binds.handbrake ? 'on' : 'off'
}

function plateImage(id) {
  const art = look()
  if (id === 'base') return thumbFor(model)
  if (id === 'steering') return RIMS[art.rim].src
  if (id === 'pedals') return PEDAL_ART[art.pedals].src
  if (id === 'shifter') return accFor(model, work.gear.mode === 'sequential' ? 'sequential' : 'hpattern')
  return accFor(model, 'handbrake')
}

function plateUsb(id) {
  const wheel = wheelId()
  const apart = b => !!b && !!wheel && b.id !== wheel
  if (id === 'pedals') return ['throttle', 'brake', 'clutch'].some(r => apart(active[r]))
  if (id === 'shifter') return Object.keys(work.binds).some(k => /^(gear\d|reverse|shiftUp|shiftDown)$/.test(k) && apart(work.binds[k]))
  if (id === 'handbrake') return apart(work.binds.handbrake)
  return false
}

function syncNav() {
  const plates = [...win.plates.children]
  const sig = page + plates.map(el => {
    const id = el.dataset.page
    return id + plateState(id) + plateImage(id) + plateUsb(id)
  }).join('|')
  if (sig === navSig) return
  navSig = sig

  const dev = DEVICE_PAGES.includes(page)
  for (const b of win.rail.children) b.classList.toggle('on', b.dataset.nav === page || (b.dataset.nav === 'tune' && dev))
  for (const el of plates) {
    const id = el.dataset.page
    el.classList.toggle('on', id === page)
    el.dataset.state = plateState(id)
    const src = plateImage(id)
    if (el.img.getAttribute('src') !== src) el.img.src = src
    el.usb.hidden = !plateUsb(id)
  }
}

function syncStatus() {
  const pedal = active.throttle || active.brake || active.clutch
  const s = [wheelOn, cfg.version, wheelId(), pedal ? pedal.id : ''].join('|')
  if (s === statusSig) return
  statusSig = s
  win.sMode.textContent = wheelOn ? 'Wheel mode' : 'Keyboard mode'
  win.sVer.textContent = cfg.version ? 'Steerlink v' + cfg.version : 'Steerlink'
  win.sWheel.textContent = 'Wheel: ' + (active.steer ? devName(active.steer.id) : '—')
  win.sPedals.textContent = 'Pedals: ' + (pedal ? devName(pedal.id) : '—')
}

function showPage(id) {
  if (!allowed(id)) id = 'home'
  page = id
  if (DEVICE_PAGES.includes(id)) lastDevice = id
  listening = null
  listen.on = false
  closeDrop()
  tipEl.hidden = true
  ticks = []
  rows = []

  const v = BUILD[id]()
  win.pbrand.textContent = v.brand || ''
  win.pbrand.hidden = !v.brand
  win.pname.textContent = v.title
  win.ptabs.replaceChildren(...(v.tabs ? [v.tabs] : []))
  win.ptabs.hidden = !v.tabs
  win.pSave.hidden = !v.save
  win.main.dataset.page = id
  win.page.dataset.page = id
  win.page.replaceChildren(v.body)
  for (const r of rows) if (r.sync) r.sync()
  syncMeta()
  syncNav()
  for (const c of win.page.querySelectorAll('canvas')) fitCanvas(c)
}

function toolbar() {
  const pick = h('div', { class: 'dropdown', hidden: !cfg.features.profiles })
  dropdown(pick, {
    items: () => profileList().map(p => ({ value: p.id, label: p.name })),
    get: () => store.meta.active,
    set: v => { activate(v); refreshAll() },
  })
  const revert = h('button', { type: 'button', class: 'btn line', onclick: () => { revertWork(); refreshAll() } }, 'Revert', icon('revert'))
  rows.push({ sync: () => { revert.disabled = !isDirty() } })
  return h('div', { class: 'toolbar' }, pick, revert)
}

function srcLabel(b) {
  if (!b) return 'Not set'
  const name = (b.k === 'a' ? 'Axis ' : 'Button ') + (b.i + 1)
  return b.id && b.id !== wheelId() ? name + ' · ' + devName(b.id) : name
}

function bindRow(a) {
  const chip = h('span', { class: 'chip' })
  const clear = h('button', {
    type: 'button', class: 'clear', 'aria-label': 'Clear',
    onclick: e => {
      e.stopPropagation()
      delete work.binds[a.id]
      touch()
    },
  }, icon('x'))

  const row = h('div', {
    class: 'bind',
    onclick: () => {
      listening = listening === a.id ? null : a.id
      if (listening) listenStart()
      else listen.on = false
      touch()
    },
  }, h('span', { class: 'name', text: a.label }), chip, clear)

  row.sync = () => {
    const b = work.binds[a.id]
    const on = listening === a.id
    row.classList.toggle('listening', on)
    chip.textContent = on ? 'Press a button' : srcLabel(b)
    chip.classList.toggle('empty', !b && !on)
    clear.hidden = !b || on
  }
  row.live = () => {
    const b = work.binds[a.id]
    row.classList.toggle('down', !!b && bindDown(b))
  }
  rows.push(row)
  row.sync()
  return row
}

function assign(hit) {
  for (const k in work.binds) {
    if (same(work.binds[k], hit)) delete work.binds[k]
  }
  work.binds[listening] = hit
  listening = null
  touch()
}

function deviceList() {
  const el = h('div', { class: 'devices' })
  let sig = null

  ticks.push(() => {
    const s = Object.keys(pads).join('|')
    if (s === sig) return
    sig = s
    const roles = id => ROLES.filter(r => active[r] && active[r].id === id).map(r => r === 'steer' ? 'Wheel' : PEDAL_NAMES[r])
    el.replaceChildren(...Object.keys(pads).map(id => h('div', { class: 'devrow' },
      h('strong', { text: devName(id) }),
      h('span', { text: `${pads[id].axes.length} axes · ${pads[id].buttons.length} buttons` }),
      h('em', { text: roles(id).join(', ') || 'Unused' }))))
    if (!s) el.append(h('p', { class: 'note', text: 'No device reported yet. Press any button on your wheel.' }))
  })
  return el
}

function liveRim() {
  const rim = h('div', { class: 'rim' }, h('img', { alt: '' }))
  ticks.push(io => {
    rimArt(rim, look().rim)
    setRim(rim, io.pos * tune.rot / 2)
  })
  return rim
}

function angleText(io) {
  return active.steer ? Math.round(io.pos * tune.rot / 2) + '°' : '—'
}

function sideButton(ic, label, fn) {
  return h('button', { type: 'button', class: 'sbtn', onclick: fn }, h('i', {}, icon(ic)), h('span', { text: label }))
}

function pageHome() {
  const deg = h('div', { class: 'deg' })
  const bars = {}
  const barBox = h('div', { class: 'box bars' }, ...[['c', 'Clutch'], ['b', 'Brake'], ['t', 'Throttle'], ['hb', 'Handbrake']].map(([k, label]) => {
    bars[k] = h('i')
    return h('div', { class: 'vbar' }, h('span', { text: label }), h('div', { class: 'vt' }, bars[k]))
  }))
  const down = h('i', { class: 'knob' })
  const up = h('i', { class: 'knob' })

  ticks.push(io => {
    deg.textContent = angleText(io)
    const v = { c: io.c, b: io.b, t: io.t, hb: bindLevel(work.binds.handbrake) }
    for (const k in bars) bars[k].style.height = (v[k] * 100).toFixed(1) + '%'
    down.classList.toggle('on', bindDown(work.binds.shiftDown))
    up.classList.toggle('on', bindDown(work.binds.shiftUp))
  })

  const feedback = h('div', { class: 'panel feedback' },
    h('h2', { text: 'Input feedback' }),
    h('div', { class: 'fb' },
      h('div', { class: 'box wheelbox' }, liveRim(), deg),
      barBox,
      h('div', { class: 'box shift' }, h('span', { text: 'Downshift' }), down, h('b'), up, h('span', { text: 'Upshift' }))))

  const promo = feature('profiles')
    ? h('button', { type: 'button', class: 'panel promo', onclick: () => showPage('profiles') },
      h('h2', { text: 'Profile management' }), h('img', { src: RIMS[look().rim].src, alt: '' }), icon('profiles'))
    : h('button', { type: 'button', class: 'panel promo', onclick: () => openWizard(true) },
      h('h2', { text: 'Wheel calibration' }), h('img', { src: thumbFor(model), alt: '' }), icon('calibrate'))

  const side = h('div', { class: 'side' },
    sideButton('calibrate', 'Calibrate', () => openWizard(true)),
    feature('buttonMapping') ? sideButton('buttons', 'Buttons', () => { tabOf.steering = 'buttons'; showPage('steering') }) : null,
    feature('profiles') ? sideButton('profiles', 'Profiles', () => showPage('profiles')) : null)

  const cards = feature('profiles')
    ? h('div', { class: 'cards' }, h('h3', { text: 'Profiles' }), h('div', { class: 'cardrow' }, ...profileList().map(p => {
      const on = p.id === store.meta.active
      return h('button', {
        type: 'button', class: 'gcard' + (on ? ' on' : ''), 'data-id': p.id,
        onclick: () => { if (!on) { activate(p.id); refreshAll() } },
      }, h('img', { src: RIMS[lookFor(model, p.look).rim].src, alt: '' }), h('strong', { text: p.name }), on ? h('span', { class: 'strip', text: 'Loaded' }) : null)
    })))
    : null

  return {
    title: 'Welcome home',
    body: h('div', { class: 'home' + (cards ? '' : ' solo') }, feedback, h('div', { class: 'col' }, panel('Connected devices', deviceList()), promo), side, cards),
  }
}

function setCentre() {
  const st = active.steer
  if (!st) return
  const v = read(st)
  const rec = store.dev[st.id]
  if (v === null || !rec || !rec.steer) return
  rec.steer.center = clamp(v, Math.min(rec.steer.left, rec.steer.right) + 0.05, Math.max(rec.steer.left, rec.steer.right) - 0.05)
  kv('dev:' + st.id, rec)
  resolve()
  note('Centre set')
}

function resetButton() {
  let armed = false
  const b = h('button', { type: 'button', class: 'btn line danger', text: 'Reset calibration' })
  b.addEventListener('click', () => {
    if (!armed) {
      armed = true
      b.textContent = 'Click again to reset'
      setTimeout(() => { armed = false; b.textContent = 'Reset calibration' }, 3000)
      return
    }
    resetCalibration()
    openWizard(false)
  })
  return b
}

function centreDial() {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', '0 0 200 200')
  svg.setAttribute('class', 'ringsvg')
  const ring = document.createElementNS(ns, 'circle')
  ring.setAttribute('cx', 100)
  ring.setAttribute('cy', 100)
  ring.setAttribute('r', 84)
  const marks = document.createElementNS(ns, 'path')
  marks.setAttribute('d', 'M100 10v9M100 181v9M10 100h9M181 100h9')
  svg.append(ring, marks)

  const needle = h('i', { class: 'needle' })
  const badge = h('span', { class: 'abadge' })
  const rim = liveRim()

  ticks.push(io => {
    const d = active.steer ? io.pos * tune.rot / 2 : 0
    needle.style.transform = `rotate(${d.toFixed(1)}deg)`
    badge.textContent = Math.round(d) + '°'
  })
  return h('div', { class: 'dial' }, h('div', { class: 'ring' }, svg, needle, rim, badge))
}

function pickTiles(kind, items, after) {
  const el = h('div', { class: 'tiles' })
  const sync = () => {
    for (const t of el.children) t.classList.toggle('on', t.dataset.v === (work.look[kind] || 'auto'))
  }
  for (const [v, label, src] of items) {
    el.append(h('button', {
      type: 'button', class: 'tile', 'data-v': v,
      onclick: () => { work.look[kind] = v; if (after) after(); sync(); touch() },
    }, src ? h('img', { src, alt: '' }) : h('span', { class: 'auto', text: 'Auto' }), h('em', { text: label })))
  }
  sync()
  return el
}

function pageBase() {
  const id = wheelId() || (active.known.steer ? wheelGuess() : '')
  const [brand, product] = splitName(id ? modelName(model, id) : '')
  const items = [['hardware', 'Hardware']]
  if (cfg.presets) items.push(['look', 'Look'])
  const t = items.some(i => i[0] === tabOf.base) ? tabOf.base : 'hardware'
  const head = {
    brand,
    title: product ? product + ' wheel base' : 'Wheel base',
    tabs: tabs({ items, get: () => t, set: v => { tabOf.base = v; showPage('base') } }),
    save: t === 'look',
  }

  if (t === 'look') {
    const bases = [['auto', 'Detected']].concat(MODELS.filter(m => m.match).map(m => [m.id, modelLabel(m), thumbFor(m)]))
    const rims = [['auto', 'Detected']].concat(Object.keys(RIMS).map(k => [k, RIMS[k].name, RIMS[k].src]))
    const sets = [['auto', 'Detected']].concat(Object.keys(PEDAL_ART).map(k => [k, PEDAL_ART[k].name, PEDAL_ART[k].src]))
    head.body = h('div', { class: 'tune' }, toolbar(), h('div', { class: 'panel scroll look' },
      h('h3', { text: 'Wheel base' }), pickTiles('base', bases, () => { pickModel(); showPage('base') }),
      h('h3', { text: 'Steering wheel' }), pickTiles('rim', rims),
      h('h3', { text: 'Pedals' }), pickTiles('pedals', sets)))
    return head
  }

  const centre = h('button', { type: 'button', class: 'btn line wide', text: 'Set wheel center', onclick: setCentre, disabled: !active.steer })
  head.body = h('div', { class: 'tgrid base' },
    panel('Devices', deviceList()),
    h('div', { class: 'panel centre' }, h('h2', { text: 'Wheel center calibration' }), centreDial(), centre),
    h('div', { class: 'panel wide strip-panel' },
      h('h2', { text: 'Calibration' }),
      h('div', { class: 'acts' },
        h('button', { type: 'button', class: 'btn line', text: 'Recalibrate', onclick: () => openWizard(true) }),
        resetButton())))
  return head
}

function pageSteering() {
  const [brand, product] = splitName(RIMS[look().rim].name)
  const items = [['tuning', 'Tuning']]
  if (feature('buttonMapping')) items.push(['buttons', 'Buttons'])
  const t = items.some(i => i[0] === tabOf.steering) ? tabOf.steering : 'tuning'
  return {
    brand,
    title: product + ' steering wheel',
    tabs: tabs({ items, get: () => t, set: v => { tabOf.steering = v; showPage('steering') } }),
    save: true,
    body: t === 'buttons' ? steerButtons() : steerTuning(),
  }
}

function steerTuning() {
  const max = model.maxRot || 1080
  const colA = [
    slider({
      code: 'ROT', label: 'Operating range', tip: 'Total rotation of the wheel from lock to lock. Match the setting in your wheel software.',
      min: 180, max, step: 10, get: () => tune.rot, set: v => { tune.rot = v }, fmt: v => v + '°',
    }),
    slider({
      code: 'LCK', label: 'In-game lock', tip: 'Wheel rotation that gives full steering in the game.',
      min: 0.1, max: 1, step: 0.01, get: () => tune.range, set: v => { tune.range = v }, fmt: v => Math.round(v * tune.rot) + '°',
    }),
    slider({
      code: 'SEN', label: 'Sensitivity', tip: 'Steering curve. 1.00 is linear; higher values are softer around the centre.',
      min: 0.5, max: 2, step: 0.05, get: () => tune.sens, set: v => { tune.sens = v }, fmt: v => v.toFixed(2),
    }),
  ]
  const colB = [
    slider({
      code: 'DZN', label: 'Deadzone', tip: 'Wheel travel around the centre that is ignored.',
      min: 0, max: 0.25, step: 0.005, get: () => tune.dz, set: v => { tune.dz = v }, fmt: v => v ? (v * 100).toFixed(1) + '%' : 'Off',
    }),
    slider({
      code: 'SMO', label: 'Smoothing', tip: 'Filters fast movements. Adds delay.',
      min: 0, max: 200, step: 5, get: () => tune.smooth, set: v => { tune.smooth = v }, fmt: v => v ? v + 'ms' : 'Off',
    }),
  ]

  if (feature('directSteering')) {
    colB.push(
      toggle({
        code: 'DIR', label: 'Direct steering', tip: 'Front wheels follow the rim at the ratio below at any speed, with no game smoothing and no speed reduction.',
        get: () => tune.direct, set: v => { tune.direct = v },
      }),
      slider({
        code: 'RAT', label: 'Steering ratio', tip: 'Degrees of wheel rotation per degree of front-wheel angle. Road cars are 12 to 16.',
        min: cfg.direct.min, max: cfg.direct.max, step: 0.5, get: () => tune.ratio, set: v => { tune.ratio = v }, fmt: v => v.toFixed(1) + ':1',
      }))
  }
  rows.push(...colA, ...colB)

  const gauge = h('canvas', { class: 'arc' })
  const deg = h('div', { class: 'big' })
  ticks.push((io, now, dt) => {
    drawGauge(gauge, { p: io.pos, zone: active.steer ? tune.range : 0 }, now, dt)
    deg.textContent = angleText(io)
  })

  return h('div', { class: 'tune' }, toolbar(), h('div', { class: 'tgrid' },
    h('div', { class: 'panel sliders' }, h('div', { class: 'col' }, ...colA), h('div', { class: 'col' }, ...colB)),
    h('div', { class: 'panel live' }, h('h2', { text: 'Steering input' }), gauge, deg, liveRim())))
}

function liveGrid() {
  const pick = h('div', { class: 'dropdown' })
  const grid = h('div', { class: 'dots' })
  let dev = wheelId() || Object.keys(pads)[0] || ''
  let count = -1

  dropdown(pick, {
    items: () => Object.keys(pads).map(id => ({ value: id, label: devName(id) })),
    get: () => dev,
    set: v => { dev = v; count = -1 },
  })

  ticks.push(() => {
    const gp = pads[dev] || pads[Object.keys(pads)[0]]
    if (!gp) {
      if (count !== 0) grid.replaceChildren(h('p', { class: 'note', text: 'Press any button on a device to show it here.' }))
      count = 0
      return
    }
    if (gp.id !== dev) {
      dev = gp.id
      pick.sync()
    }
    if (count !== gp.buttons.length) {
      count = gp.buttons.length
      grid.replaceChildren(...gp.buttons.map((_, i) => h('span', { text: i + 1 })))
    }
    for (let i = 0; i < count; i++) grid.children[i].classList.toggle('on', gp.buttons[i].value > 0.5)
  })

  return panel('Button inputs', pick, grid)
}

function steerButtons() {
  const groups = GROUPS.map(([id, label]) => {
    const list = actions.filter(a => a.group === id && a.id !== 'handbrake')
    if (!list.length) return null
    return h('div', { class: 'group' }, h('h3', { text: label }), ...list.map(bindRow))
  })

  return h('div', { class: 'tune' }, toolbar(), h('div', { class: 'tgrid' },
    h('div', { class: 'panel scroll' }, h('h2', { text: 'Button mapping' }), ...groups),
    liveGrid()))
}

function pagePedals() {
  const [brand, product] = splitName(PEDAL_ART[look().pedals].name)
  const art = h('div', { class: 'pedals' })
  const cols = []

  for (const role of ['throttle', 'brake', 'clutch']) {
    const [dz, sens] = PEDALS[role]
    const val = h('b')
    const head = h('div', { class: 'phead' }, h('h3', { text: PEDAL_NAMES[role] }), val)

    if (!active[role]) {
      cols.push(h('div', { class: 'pcol off' }, head, h('p', { class: 'note', text: active.known[role] ? 'Not connected. Press the pedal once.' : 'Not calibrated.' })))
      continue
    }

    const bar = h('div', { class: 'hbar' }, h('i'))
    const fields = [
      slider({ code: 'DZN', label: 'Deadzone', tip: 'Pedal travel at the top that is ignored.', min: 0, max: 0.3, step: 0.005, get: () => tune[dz], set: v => { tune[dz] = v }, fmt: v => v ? (v * 100).toFixed(1) + '%' : 'Off' }),
      slider({ code: 'SEN', label: 'Sensitivity', tip: 'Pedal curve. 1.00 is linear; higher values need more travel for the same input.', min: 0.5, max: 2, step: 0.05, get: () => tune[sens], set: v => { tune[sens] = v }, fmt: v => v.toFixed(2) }),
    ]
    rows.push(...fields)
    cols.push(h('div', { class: 'pcol' }, head, bar, ...fields))

    const key = role[0]
    ticks.push(io => {
      bar.firstChild.style.width = (io[key] * 100).toFixed(1) + '%'
      val.textContent = Math.round(io[key] * 100) + '%'
    })
  }

  ticks.push(io => {
    pedalArt(art, look().pedals)
    setPedals(art, io.c, io.b, io.t)
  })

  return {
    brand,
    title: product + ' pedals',
    tabs: tabs({ items: [['tuning', 'Tuning']], get: () => 'tuning', set: () => {} }),
    save: true,
    body: h('div', { class: 'tune' }, toolbar(), h('div', { class: 'tgrid' },
      h('div', { class: 'panel pcols' }, ...cols),
      h('div', { class: 'panel art-panel' }, h('h2', { text: 'Input feedback' }), art))),
  }
}

function gate(max) {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', '0 0 260 150')
  svg.setAttribute('class', 'gate')

  const slots = [['reverse', 'R', 0, -1]]
  for (let g = 1; g <= max; g++) slots.push(['gear' + g, String(g), Math.ceil(g / 2), g % 2 ? -1 : 1])
  const cols = Math.max(...slots.map(s => s[2])) + 1
  const x = c => 30 + c * (200 / Math.max(1, cols - 1))

  const line = (x1, y1, x2, y2) => {
    const l = document.createElementNS(ns, 'line')
    l.setAttribute('x1', x1)
    l.setAttribute('y1', y1)
    l.setAttribute('x2', x2)
    l.setAttribute('y2', y2)
    svg.append(l)
  }
  line(x(0), 75, x(cols - 1), 75)

  const knobs = {}
  for (const [id, label, c, side] of slots) {
    const y = 75 + side * 52
    line(x(c), 75, x(c), y)
    const g = document.createElementNS(ns, 'g')
    const circle = document.createElementNS(ns, 'circle')
    circle.setAttribute('cx', x(c))
    circle.setAttribute('cy', y)
    circle.setAttribute('r', 15)
    const text = document.createElementNS(ns, 'text')
    text.setAttribute('x', x(c))
    text.setAttribute('y', y + 5)
    text.textContent = label
    g.append(circle, text)
    svg.append(g)
    knobs[id] = g
  }

  ticks.push(() => {
    for (const id in knobs) knobs[id].classList.toggle('on', bindDown(work.binds[id]))
  })
  return svg
}

function paddles() {
  const down = h('i', { class: 'knob' })
  const up = h('i', { class: 'knob' })
  ticks.push(() => {
    down.classList.toggle('on', bindDown(work.binds.shiftDown))
    up.classList.toggle('on', bindDown(work.binds.shiftUp))
  })
  return h('div', { class: 'shift big' }, h('span', { text: 'Downshift' }), down, h('b'), up, h('span', { text: 'Upshift' }))
}

function pageShifter() {
  const m = work.gear.mode
  const mode = segmented({
    options: [['auto', 'Automatic'], ['sequential', 'Sequential'], ['hpattern', 'H-pattern']],
    get: () => work.gear.mode,
    set: v => { work.gear.mode = v; showPage('shifter') },
  })

  const clutch = active.clutch
    ? toggle({ code: 'CLU', label: 'Clutch to shift', tip: 'Gear changes only go in while the clutch pedal is pressed.', get: () => work.gear.clutch, set: v => { work.gear.clutch = v } })
    : h('p', { class: 'note', text: 'Calibrate a clutch pedal to require it for shifting.' })
  if (clutch.sync) rows.push(clutch)

  const pending = h('p', { class: 'note warn' })
  rows.push({
    sync: () => {
      pending.hidden = work.gear.mode === 'auto' || gearReady()
      pending.textContent = work.gear.mode === 'hpattern'
        ? 'Bind at least one gear. Until then the game shifts for you.'
        : 'Bind both paddles. Until then the game shifts for you.'
    },
  })

  const gearActions = actions.filter(a => a.group === 'gearbox')
  let binds = null
  let view
  if (m === 'sequential') {
    binds = gearActions.filter(a => a.id === 'shiftUp' || a.id === 'shiftDown').map(bindRow)
    view = paddles()
  } else if (m === 'hpattern') {
    binds = gearActions.filter(a => a.id === 'reverse' || /^gear\d$/.test(a.id)).map(bindRow)
    view = gate(cfg.maxGear)
  } else {
    view = h('p', { class: 'note', text: 'The game shifts for you. Pick Sequential for paddles or H-pattern for a shifter.' })
  }

  return {
    title: m === 'hpattern' ? 'H-pattern shifter' : m === 'sequential' ? 'Sequential shifter' : 'Shifter',
    tabs: tabs({ items: [['tuning', 'Tuning']], get: () => 'tuning', set: () => {} }),
    save: true,
    body: h('div', { class: 'tune' }, toolbar(), h('div', { class: 'tgrid' },
      h('div', { class: 'panel scroll' },
        h('h2', { text: 'Gearbox mode' }), mode, clutch, pending,
        binds ? h('div', { class: 'group' }, h('h3', { text: m === 'hpattern' ? 'Gears' : 'Paddles' }), ...binds) : null),
      h('div', { class: 'panel gate-panel' }, h('h2', { text: 'Shifter input' }), view))),
  }
}

function pageHandbrake() {
  const a = actions.find(x => x.id === 'handbrake')
  const fill = h('i')
  const val = h('b')
  ticks.push(() => {
    const v = bindLevel(work.binds.handbrake)
    fill.style.height = (v * 100).toFixed(1) + '%'
    val.textContent = Math.round(v * 100) + '%'
  })

  return {
    title: 'Handbrake',
    tabs: tabs({ items: [['tuning', 'Tuning']], get: () => 'tuning', set: () => {} }),
    save: true,
    body: h('div', { class: 'tune' }, toolbar(), h('div', { class: 'tgrid' },
      h('div', { class: 'panel' },
        h('h2', { text: 'Assignment' }),
        bindRow(a),
        h('p', { class: 'note', text: 'Bind a button or a lever. A lever engages past half travel.' })),
      h('div', { class: 'panel hb-panel' }, h('h2', { text: 'Input feedback' }), h('div', { class: 'vbar tall' }, h('div', { class: 'vt' }, fill)), val))),
  }
}

function pageProfiles() {
  const list = h('div', { class: 'plist' })
  const draw = () => list.replaceChildren(...profileList().map(profileRow))

  const name = h('input', { type: 'text', maxlength: 24, placeholder: 'Profile name' })
  const code = h('input', { type: 'text', placeholder: 'Paste a shared profile code' })
  const msg = h('p', { class: 'note' })

  const create = () => {
    const n = cleanName(name.value) || 'Profile ' + (profileList().length + 1)
    const p = addProfile(n, work)
    msg.textContent = p ? '' : `You can keep up to ${cfg.maxProfiles} profiles.`
    if (p) name.value = ''
    draw()
  }
  const take = () => {
    const p = importCode(code.value)
    msg.textContent = p ? `Imported "${p.name}".` : 'That code is not a valid profile.'
    if (p) code.value = ''
    draw()
  }

  draw()
  return {
    title: 'Profiles',
    body: h('div', { class: 'tgrid' },
      h('div', { class: 'panel scroll' }, h('h2', { text: 'Saved profiles' }), list),
      h('div', { class: 'stack' },
        panel('New profile', h('div', { class: 'inline' }, name, h('button', { type: 'button', class: 'btn line', text: 'Create', onclick: create })), h('p', { class: 'note', text: 'Starts as a copy of the loaded profile.' })),
        panel('Import', h('div', { class: 'inline' }, code, h('button', { type: 'button', class: 'btn line', text: 'Import', onclick: take })), msg))),
  }

  function profileRow(p) {
    const isActive = p.id === store.meta.active
    const isDefault = p.id === defaultProfile().id
    const shareBox = h('input', { type: 'text', readonly: true, class: 'share', hidden: true })
    const title = h('strong', { text: p.name })

    const rename = () => {
      const input = h('input', { type: 'text', maxlength: 24, value: p.name })
      let done = false
      const finish = () => {
        if (done) return
        done = true
        const n = cleanName(input.value)
        if (n) renameProfile(p.id, n)
        draw()
        syncMeta()
      }
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') finish()
        if (e.key === 'Escape') { e.stopPropagation(); done = true; draw() }
      })
      input.addEventListener('blur', finish)
      title.replaceWith(input)
      input.focus()
      input.select()
    }

    const btn = (text, fn, cls) => h('button', { type: 'button', class: 'btn line small ' + (cls || ''), text, onclick: fn })
    return h('div', { class: 'profile' + (isActive ? ' on' : '') },
      h('div', { class: 'p-name' }, title, isActive ? h('span', { class: 'badge', text: 'Loaded' }) : null),
      h('div', { class: 'p-btns' },
        isActive
          ? (isDefault ? null : btn('Unload', () => { activate(defaultProfile().id); refreshAll() }))
          : btn('Load', () => { activate(p.id); refreshAll() }),
        btn('Rename', rename),
        btn('Share', () => { shareBox.value = shareCode(p); shareBox.hidden = false; shareBox.focus(); shareBox.select() }),
        isDefault ? null : btn('Delete', () => { removeProfile(p.id); refreshAll() }, 'danger')),
      shareBox)
  }
}

const BUILD = {
  home: pageHome,
  base: pageBase,
  steering: pageSteering,
  pedals: pagePedals,
  shifter: pageShifter,
  handbrake: pageHandbrake,
  profiles: pageProfiles,
}

function refreshAll() {
  syncMeta()
  showPage(page)
}

function syncSwitch() {
  win.inputSwitch.textContent = wheelOn ? 'On' : 'Off'
  win.inputSwitch.classList.toggle('on', wheelOn)
  win.tInput.classList.toggle('on', wheelOn)
}

function appOpen() {
  win.win.hidden = false
  buildNav()
  showPage(page)
  syncSwitch()
  statusSig = ''
  syncStatus()
}

function appClose() {
  listening = null
  listen.on = false
  closeDrop()
  tipEl.hidden = true
  if (isDirty()) saveWork()
  win.win.hidden = true
}

function appFrame(io, now, dt) {
  syncNav()
  syncStatus()
  if (listening) {
    const hit = listenTick()
    if (hit) assign(hit)
  }
  for (const t of ticks) t(io, now, dt)
  for (const r of rows) if (r.live) r.live()
}

function appDevices() {
  if (page !== 'profiles') showPage(page)
}

function appRelist(list) {
  actions = list
  if (win.win.hidden) return
  buildNav()
  if (page === 'steering' || page === 'shifter' || page === 'handbrake') showPage(page)
}

function toggleInput() {
  post('toggle').then(r => {
    if (r && typeof r.enabled === 'boolean') wheelOn = r.enabled
    syncSwitch()
  })
}

win.wClose.addEventListener('click', () => post('close'))
win.tRecal.addEventListener('click', () => openWizard(true))
win.tInput.addEventListener('click', toggleInput)
win.inputSwitch.addEventListener('click', toggleInput)
win.pSave.addEventListener('click', () => { saveWork(); touch() })

win.titlebar.addEventListener('mousedown', e => {
  if (e.target.closest('button')) return
  const r = win.win.getBoundingClientRect()
  pos = { dx: e.clientX - r.left, dy: e.clientY - r.top }
})

window.addEventListener('mousemove', e => {
  if (!pos) return
  const w = win.win
  const x = clamp(e.clientX - pos.dx, 0, window.innerWidth - w.offsetWidth)
  const y = clamp(e.clientY - pos.dy, 0, window.innerHeight - w.offsetHeight)
  w.style.left = x + 'px'
  w.style.top = y + 'px'
  w.style.transform = 'none'
})

window.addEventListener('mouseup', () => {
  pos = null
})
