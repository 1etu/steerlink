const TRAVEL = 0.25
const SENSE = 0.06
const LIMIT = 0.985
const STEADY = 0.03
const OPTIONAL = ['throttle', 'brake', 'clutch', 'horn', 'handbrake', 'verify']

function nextStep(step) {
  const i = OPTIONAL.indexOf(step)
  if (i < 0 || step === 'verify') return ''
  for (let j = i + 1; j < OPTIONAL.length; j++) {
    const s = OPTIONAL[j]
    if ((s === 'horn' || s === 'handbrake') && !cfg.features.buttonMapping) continue
    return s
  }
  return ''
}

const wiz = { on: false, manual: false, step: '', prog: 0, draft: {}, rest: {}, last: {}, analog: {}, cur: null, live: null, model: null }
const hold = { key: '', v: 0, since: 0 }

function go(step) {
  wiz.step = step
  wiz.prog = 0
  hold.key = ''
}

function idle() {
  wiz.prog = 0
  hold.key = ''
}

function held(key, v, now, ms) {
  if (hold.key !== key || Math.abs(v - hold.v) > STEADY) {
    hold.key = key
    hold.v = v
    hold.since = now
  }
  return Math.min(1, (now - hold.since) / ms)
}

function base(s) {
  const k = srcKey(s)
  if (wiz.rest[k] === undefined) wiz.rest[k] = s.v
  if (s.k === 'a' && wiz.rest[k] === 0 && wiz.last[k] === 0 && Math.abs(s.v) > 0.5) wiz.rest[k] = s.v
  return wiz.rest[k]
}

function strongest(pool, min) {
  let best = null
  let most = min

  for (const s of pool) {
    const r = base(s)
    const d = Math.abs(s.v - r)
    if (Math.abs(r) > 1 || d <= most) continue
    most = d
    best = s
  }
  return best
}

function wizStart(manual) {
  wiz.on = true
  wiz.manual = manual
  wiz.draft = {}
  wiz.rest = {}
  wiz.last = {}
  wiz.analog = {}
  wiz.cur = null
  wiz.live = null
  wiz.model = null
  go('wake')
}

function wizSkip() {
  const next = nextStep(wiz.step)
  if (!next) return
  delete wiz.draft[wiz.step]
  wiz.cur = null
  wiz.live = null
  go(next)
}

function steerLive(c, v) {
  const spanL = c.side > 0 ? 1 - c.c : 1 + c.c
  const spanR = 2 - spanL
  const off = (v - c.c) * c.side

  return {
    p: off >= 0 ? -Math.min(1, off / spanL) : Math.min(1, -off / spanR),
    left: clamp((c.lp - c.c) * c.side / spanL, 0, 1),
    right: clamp((c.c - c.rp) * c.side / spanR, 0, 1),
    endL: !!c.ldone && Math.abs(c.lp) >= LIMIT,
    endR: !!c.rdone && Math.abs(c.rp) >= LIMIT,
    raw: v,
    src: c,
  }
}

function pedalLive(c, v) {
  const lim = c.dir > 0 ? 1 - c.rest : 1 + c.rest
  const scale = Math.max(lim, (c.peak - c.rest) * c.dir, 0.001)

  return {
    v: clamp((v - c.rest) * c.dir / scale, 0, 1),
    peak: clamp((c.peak - c.rest) * c.dir / scale, 0, 1),
    raw: v,
    src: c,
  }
}

function pedalStep(role, all, now) {
  let c = wiz.cur

  if (!c) {
    const d = wiz.draft
    const s = strongest(all.filter(s => {
      if (same(s, d.steer) || same(s, d.clutch)) return false
      if (s.k === 'b' && !wiz.analog[srcKey(s)]) return false
      if (same(s, d.brake)) return false
      if (same(s, d.throttle)) return role === 'brake' && (s.v - d.throttle.rest) * (d.throttle.full - d.throttle.rest) < 0
      return true
    }), SENSE)
    if (!s) {
      wiz.live = null
      return
    }

    const r = base(s)
    const t = { id: s.id, k: s.k, i: s.i, rest: r, dir: Math.sign(s.v - r), peak: s.v }
    wiz.live = pedalLive(t, s.v)
    if (Math.abs(s.v - r) < TRAVEL) return
    c = wiz.cur = t
  }

  const v = read(c)
  if (v === null) return
  if ((v - c.peak) * c.dir > 0) c.peak = v
  wiz.live = pedalLive(c, v)

  const dev = (c.peak - c.rest) * c.dir
  if ((c.peak - v) * c.dir < Math.max(dev * 0.7, 0.2)) return idle()

  wiz.prog = held('release', v, now, 300)
  if (wiz.prog < 1) return
  wiz.draft[role] = { id: c.id, k: c.k, i: c.i, full: v + (c.peak - v) * 0.98, rest: v }
  wiz.rest[srcKey(c)] = v
  wiz.cur = null
  wiz.live = null
  go(nextStep(role))
}

function bindStep(role, all) {
  const d = wiz.draft
  for (const s of all) {
    if (s.k !== 'b' || s.v <= 0.5 || wiz.last[srcKey(s)] > 0.5) continue
    if (same(s, d.throttle) || same(s, d.brake) || same(s, d.clutch) || same(s, d.horn)) continue
    d[role] = { id: s.id, k: 'b', i: s.i }
    return go(nextStep(role))
  }
}

const TICK = {
  wake(all) {
    const s = all.find(s => s.k === 'b' && s.v > 0.5)
    if (!s) return
    wiz.model = detect(s.id)
    go('rest')
  },

  rest(all, now) {
    let sum = 0
    let pressed = false
    for (const s of all) {
      if (s.k === 'a') sum += s.v
      else if (s.v > 0.5) pressed = true
    }
    if (!all.length || pressed) return idle()

    wiz.prog = held('rest', sum, now, 800)
    if (wiz.prog < 1) return
    for (const s of all) wiz.rest[srcKey(s)] = s.v
    go('left')
  },

  left(all) {
    let c = wiz.cur

    if (!c) {
      const s = strongest(all.filter(s => s.k === 'a'), SENSE)
      if (!s) {
        wiz.live = null
        return
      }

      const r = base(s)
      const t = { id: s.id, k: 'a', i: s.i, c: r, side: Math.sign(s.v - r), lp: s.v, rp: r }
      wiz.live = steerLive(t, s.v)
      if (Math.abs(s.v - r) < TRAVEL) return
      c = wiz.cur = t
    }

    const v = read(c)
    if (v === null) return
    if ((v - c.lp) * c.side > 0) c.lp = v
    wiz.live = steerLive(c, v)

    const dev = (c.lp - c.c) * c.side
    if (Math.abs(c.lp) < LIMIT && (c.lp - v) * c.side < dev * 0.2) return
    c.ldone = true
    wiz.live = steerLive(c, v)
    go('right')
  },

  right() {
    const c = wiz.cur
    const v = read(c)
    if (v === null) return
    if ((c.rp - v) * c.side > 0) c.rp = v
    wiz.live = steerLive(c, v)

    const dev = (c.c - c.rp) * c.side
    if (dev < TRAVEL) return
    if (Math.abs(c.rp) < LIMIT && (v - c.rp) * c.side < dev * 0.2) return
    c.rdone = true
    wiz.live = steerLive(c, v)
    go('centre')
  },

  centre(all, now) {
    const c = wiz.cur
    const v = read(c)
    if (v === null) return
    wiz.live = steerLive(c, v)
    if (Math.abs(v - c.c) > Math.abs(c.lp - c.rp) * 0.06) return idle()

    wiz.prog = held('centre', v, now, 500)
    if (wiz.prog < 1) return

    const mid = (c.lp + c.rp) / 2
    const exact = Math.abs(c.lp) >= LIMIT && Math.abs(c.rp) >= LIMIT && Math.abs(mid - v) < 0.1
    wiz.draft.steer = { id: c.id, k: 'a', i: c.i, left: c.lp, right: c.rp, center: exact ? mid : v }
    wiz.model = detect(c.id)
    wiz.cur = null
    wiz.live = null
    go('throttle')
  },

  throttle(all, now) {
    pedalStep('throttle', all, now)
  },

  brake(all, now) {
    pedalStep('brake', all, now)
  },

  clutch(all, now) {
    pedalStep('clutch', all, now)
  },

  horn(all) {
    bindStep('horn', all)
  },

  handbrake(all) {
    bindStep('handbrake', all)
  },
}

function wizTick(now) {
  const all = sources()
  for (const s of all) {
    if (s.k === 'b' && s.v > 0.05 && s.v < 0.95) wiz.analog[srcKey(s)] = true
  }

  const fn = TICK[wiz.step]
  if (fn) fn(all, now)
  for (const s of all) wiz.last[srcKey(s)] = s.v
}
