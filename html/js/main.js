const noticeEl = document.getElementById('notice')

let driving = false
let mode = ''
let raf = 0
let last = 0
let hint = false
let sOut = 0
let aOut = 0
let noteUntil = 0

let busy = false
let live = false
let sentAt = 0
let sent = ''

const r3 = v => Math.round(v * 1000) / 1000

function note(text) {
  noticeEl.textContent = text
  noticeEl.hidden = false
  noteUntil = performance.now() + 4000
  wake()
}

function hideNote() {
  noteUntil = 0
  noticeEl.hidden = true
}

function refresh() {
  const prev = active
  resolve()
  if (mode === 'app') appDevices()
  if (mode) return

  const had = !!prev.steer
  const has = !!active.steer
  if (had && !has) note('Wheel disconnected. Normal controls active.')
  else if (!had && has) note('Wheel linked')
  else if (has && (prev.throttle || prev.brake) && !active.throttle && !active.brake) note('Pedals disconnected')
}

function pedalOut(role, m) {
  const src = m[role]
  if (!src) return 0
  const v = readPedal(src)
  if (v === null) return 0
  const [dz, sens] = PEDALS[role]
  return shape(normPedal(v, src), tune[dz], tune[sens])
}

function sample(m, dt) {
  const io = { pos: 0, s: 0, a: 0, t: 0, b: 0, c: 0 }
  const st = m.steer
  const v = st && st.right !== undefined ? read(st) : null

  if (v === null) {
    sOut = 0
    aOut = 0
  } else {
    io.pos = normSteer(v, st)
    sOut = smooth(sOut, shape(clamp(io.pos / tune.range, -1, 1), tune.dz, tune.sens), tune.smooth, dt)
    aOut = smooth(aOut, deadzone(io.pos, tune.dz) * tune.rot / 2, tune.smooth, dt)
    io.s = sOut
    io.a = aOut
  }

  io.t = pedalOut('throttle', m)
  io.b = pedalOut('brake', m)
  io.c = pedalOut('clutch', m)
  return io
}

function heldList() {
  const out = []
  for (let i = 0; i < actions.length; i++) {
    const a = actions[i]
    if (!(a.group === 'gearbox' ? cfg.features.gearbox : cfg.features.buttonMapping)) continue
    const b = work.binds[a.id]
    if (b && bindDown(b)) out.push(i + 1)
  }
  return out
}

function done() {
  busy = false
}

function push(now, io) {
  const up = !!active.steer
  if (!up && !live) return
  if (busy && now - sentAt < 500) return

  const d = up
    ? { s: r3(io.s), a: Math.round(io.a * 10) / 10, t: r3(io.t), b: r3(io.b), c: r3(io.c), h: heldList() }
    : { s: 0, a: 0, t: 0, b: 0, c: 0, h: [] }
  const sig = d.s + ',' + d.a + ',' + d.t + ',' + d.b + ',' + d.c + ',' + d.h.join('.')
  if (up && sig === sent && now - sentAt < 100) return

  busy = true
  live = up
  sent = sig
  sentAt = now
  post('input', d).then(done, done)
}

function frame(now) {
  raf = 0
  const dt = last ? Math.min(now - last, 100) : 16
  last = now

  if (scan()) refresh()

  if (mode === 'wizard') {
    wizTick(now)
    calibRender(sample(wiz.draft, dt), now, dt)
  } else if (mode === 'app') {
    appFrame(sample(active, dt), now, dt)
  } else if (driving) {
    if (hint) {
      hint = false
      if (!active.steer && active.known.steer) note('Press a wheel button or a pedal to link your wheel')
    }
    push(now, sample(active, dt))
  }

  if (noteUntil && now > noteUntil) hideNote()
  if (mode || driving || noteUntil) raf = requestAnimationFrame(frame)
}

function wake() {
  if (raf) return
  last = 0
  raf = requestAnimationFrame(frame)
}

function openWizard(manual) {
  if (mode === 'app') appClose()
  mode = 'wizard'
  calView = ''
  cal.calib.hidden = false
  wizStart(manual)
  wake()
}

function openApp() {
  mode = 'app'
  wiz.on = false
  cal.calib.hidden = true
  appOpen()
  wake()
}

function leaveWizard() {
  if (calibrated()) openApp()
  else post('close')
}

function boot(r) {
  if (r.config) {
    cfg = Object.assign(cfg, r.config)
    cfg.features = Object.assign({}, r.config.features)
  }
  setAccent(cfg.accent)
  actions = r.actions || []
  wheelOn = r.enabled !== false

  loadStore(r.store)
  scan()
  resolve()

  if (inGame) return
  document.documentElement.classList.add('devmode')
  handlers.panel(true)
}

on('drive', v => {
  driving = !!v
  hint = driving
  sOut = 0
  aOut = 0
  if (driving) wake()
})

on('panel', v => {
  if (!v) {
    if (mode === 'app') appClose()
    mode = ''
    wiz.on = false
    cal.calib.hidden = true
    return
  }

  hideNote()
  if (scan()) refresh()
  if (calibrated()) openApp()
  else openWizard(false)
})

on('enabled', v => {
  wheelOn = !!v
  syncSwitch()
})

on('notice', text => {
  if (!mode) note(text)
})

on('actions', list => {
  appRelist(Array.isArray(list) ? list : [])
})

cal.cBack.addEventListener('click', leaveWizard)
cal.cancel.addEventListener('click', openApp)
cal.restart.addEventListener('click', () => wizStart(true))
cal.skip.addEventListener('click', wizSkip)

cal.finish.addEventListener('click', () => {
  commitCalibration(wiz.draft)
  openApp()
})

window.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !mode) return
  if (mode === 'app' && listening) {
    listening = null
    listen.on = false
    touch()
    return
  }
  if (document.activeElement && document.activeElement.tagName === 'INPUT') {
    document.activeElement.blur()
    return
  }
  if (mode === 'wizard') leaveWizard()
  else post('close')
})

window.addEventListener('resize', () => {
  if (mode === 'wizard') calView = ''
  if (mode === 'app') for (const c of win.page.querySelectorAll('canvas')) fitCanvas(c)
})

hello()
