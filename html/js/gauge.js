const TICKS = 61
const DASHES = 24
const SWEEP = 38 * Math.PI / 180

let accent = '#ffe600'

function fitCanvas(c) {
  const r = c.getBoundingClientRect()
  const d = window.devicePixelRatio || 1
  const w = Math.max(1, Math.round(r.width * d))
  const h = Math.max(1, Math.round(r.height * d))
  if (c.width !== w) c.width = w
  if (c.height !== h) c.height = h
}

function setAccent(c) {
  accent = c
  document.documentElement.style.setProperty('--accent', c)
}

function bump(d, width) {
  const x = d / width
  return Math.exp(-x * x)
}

function drawGauge(c, g, now, dt) {
  const arcWave = c.wave || (c.wave = new Float32Array(TICKS))
  const ctx = c.getContext('2d')
  const u = c.width / 44
  const R = 34 * u
  const cx = c.width / 2
  const cy = 3.5 * u + R
  const ease = 1 - Math.exp(-dt / 70)

  let hintAt = 0
  let hintGain = 0
  if (g.hint && Math.abs(g.p) < 0.04) {
    const ph = (now % 1700) / 1700
    hintAt = g.hint * ph
    hintGain = 0.6 * Math.sin(Math.PI * ph)
  }

  ctx.clearRect(0, 0, c.width, c.height)
  ctx.lineCap = 'butt'

  for (let i = 0; i < TICKS; i++) {
    const t = i / (TICKS - 1) * 2 - 1
    const want = Math.max(bump(t - g.p, 0.085), hintGain * bump(t - hintAt, 0.09))
    arcWave[i] += (want - arcWave[i]) * ease
    const w = arcWave[i]

    const covered = g.zone !== undefined ? Math.abs(t) <= g.zone + 0.001 : t < 0 ? -t <= g.left : t > 0 ? t <= g.right : g.left > 0 || g.right > 0
    const end = (i === 0 && g.endL) || (i === TICKS - 1 && g.endR)
    const floor = covered ? 0.6 : 0.2
    const len = (1.05 + 1.05 * w + (end ? 0.7 : 0)) * u
    const a = t * SWEEP
    const sx = Math.sin(a)
    const sy = -Math.cos(a)

    ctx.globalAlpha = end ? 1 : floor + (1 - floor) * w
    ctx.strokeStyle = end ? '#fff' : accent
    ctx.lineWidth = (0.17 + 0.13 * w) * u
    ctx.beginPath()
    ctx.moveTo(cx + sx * R, cy + sy * R)
    ctx.lineTo(cx + sx * (R + len), cy + sy * (R + len))
    ctx.stroke()
  }

  const a = clamp(g.p, -1, 1) * SWEEP
  const r = R + 2.75 * u
  ctx.save()
  ctx.translate(cx + Math.sin(a) * r, cy - Math.cos(a) * r)
  ctx.rotate(a)
  ctx.globalAlpha = g.zone === 0 ? 0.35 : 1
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.moveTo(-0.5 * u, -0.55 * u)
  ctx.lineTo(0.5 * u, -0.55 * u)
  ctx.lineTo(0, 0.1 * u)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawMeter(c, v, peak, dt) {
  const wave = c.wave || (c.wave = new Float32Array(DASHES))
  const ctx = c.getContext('2d')
  const u = c.width / 4
  const step = c.height / DASHES
  const ease = 1 - Math.exp(-dt / 70)

  ctx.clearRect(0, 0, c.width, c.height)
  ctx.lineCap = 'butt'

  for (let i = 0; i < DASHES; i++) {
    const t = (i + 0.5) / DASHES
    const want = v > 0.01 ? bump(t - v, 0.075) : 0
    wave[i] += (want - wave[i]) * ease
    const w = wave[i]

    const lit = t <= v
    const mark = peak > 0.02 && Math.abs(t - peak) <= 0.5 / DASHES
    const half = (0.9 + 0.85 * w) * u
    const y = c.height - (i + 0.5) * step
    const floor = lit ? 0.75 : 0.18

    ctx.globalAlpha = mark ? 1 : floor + (1 - floor) * w
    ctx.strokeStyle = mark ? '#fff' : accent
    ctx.lineWidth = (0.16 + 0.1 * w) * u
    ctx.beginPath()
    ctx.moveTo(c.width / 2 - half, y)
    ctx.lineTo(c.width / 2 + half, y)
    ctx.stroke()
  }
}
