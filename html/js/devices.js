let pads = {}
let padSig = ''
const armed = {}

function scan() {
  const list = navigator.getGamepads ? navigator.getGamepads() : []
  const next = {}
  let sig = ''

  for (let i = 0; i < list.length; i++) {
    const gp = list[i]
    if (!gp || !gp.connected || next[gp.id]) continue
    next[gp.id] = gp
    sig += gp.id + '\n'
  }

  pads = next
  if (sig === padSig) return false
  padSig = sig

  for (const k in armed) {
    if (!next[k.slice(0, k.lastIndexOf('|'))]) delete armed[k]
  }
  return true
}

function read(src) {
  const gp = pads[src.id]
  if (!gp) return null
  if (src.k === 'b') return gp.buttons[src.i] ? gp.buttons[src.i].value : null
  return src.i < gp.axes.length ? gp.axes[src.i] : null
}

function readPedal(src) {
  const v = read(src)
  if (v === null || src.k !== 'a' || Math.abs(src.rest) < 0.1) return v

  const k = src.id + '|' + src.i
  if (armed[k]) return v
  if (v === 0) return src.rest
  armed[k] = true
  return v
}

function down(src) {
  const v = read(src)
  return v !== null && v > 0.5
}

function sources() {
  const out = []
  for (const id in pads) {
    const gp = pads[id]
    for (let i = 0; i < gp.axes.length; i++) out.push({ id, k: 'a', i, v: gp.axes[i] })
    for (let i = 0; i < gp.buttons.length; i++) out.push({ id, k: 'b', i, v: gp.buttons[i].value })
  }
  return out
}

function srcKey(s) {
  return s.id + '|' + s.k + s.i
}

function same(a, b) {
  return !!a && !!b && a.id === b.id && a.k === b.k && a.i === b.i
}

function bindLevel(b) {
  const v = b ? read(b) : null
  if (v === null) return 0
  if (b.k === 'b') return v
  return clamp((v - b.rest) / (b.full - b.rest), 0, 1)
}

function bindDown(b) {
  return bindLevel(b) > 0.5
}

const listen = { on: false, base: {}, last: {} }

function listenStart() {
  listen.on = true
  listen.base = {}
  listen.last = {}
  for (const s of sources()) {
    listen.base[srcKey(s)] = s.v
    listen.last[srcKey(s)] = s.v
  }
}

function listenTick() {
  if (!listen.on) return null
  let hit = null

  for (const s of sources()) {
    const k = srcKey(s)
    if (listen.base[k] === undefined) listen.base[k] = s.v
    const was = listen.last[k]
    listen.last[k] = s.v
    if (hit) continue

    if (s.k === 'b' && s.v > 0.5 && !(was > 0.5)) hit = { id: s.id, k: 'b', i: s.i }
    else if (s.k === 'a' && Math.abs(listen.base[k]) <= 1 && Math.abs(s.v - listen.base[k]) > 0.6) {
      hit = { id: s.id, k: 'a', i: s.i, rest: listen.base[k], full: s.v > listen.base[k] ? 1 : -1 }
    }
  }

  if (hit) listen.on = false
  return hit
}
