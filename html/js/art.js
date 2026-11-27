const PEDAL_ROLES = ['clutch', 'brake', 'throttle']

function pct(pts, w, h) {
  return pts.map(([x, y]) => `${(x / w * 100).toFixed(2)}% ${(y / h * 100).toFixed(2)}%`).join(', ')
}

function pedalArt(el, id) {
  if (el.dataset.art === id) return
  el.dataset.art = id

  const art = PEDAL_ART[id]
  const url = `url(${art.src})`
  const layer = cls => {
    const d = document.createElement('div')
    d.className = 'art ' + cls
    d.style.backgroundImage = url
    return d
  }

  let holes = ''
  for (const role of PEDAL_ROLES) {
    const h = art.pedals[role].hole
    holes += `, ${pct(h.concat([h[0]]), art.w, art.h)}, 0 0`
  }

  const base = layer('base')
  base.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0${holes})`

  el.style.aspectRatio = `${art.w} / ${art.h}`
  el.replaceChildren(base)
  el.parts = {}

  for (const role of PEDAL_ROLES) {
    const p = art.pedals[role]
    const pedal = layer('pedal')
    const glow = document.createElement('i')

    pedal.style.clipPath = `polygon(${pct(p.poly, art.w, art.h)})`
    pedal.style.transformOrigin = `${(p.hinge[0] / art.w * 100).toFixed(2)}% ${(p.hinge[1] / art.h * 100).toFixed(2)}%`
    glow.style.clipPath = `polygon(${pct(p.plate, art.w, art.h)})`
    glow.style.webkitMaskImage = url
    glow.style.maskImage = url

    pedal.append(glow)
    el.append(pedal)
    el.parts[role] = pedal
  }
}

function setPedals(el, c, b, t) {
  const p = el.parts
  if (!p) return
  p.clutch.style.setProperty('--p', c.toFixed(3))
  p.brake.style.setProperty('--p', b.toFixed(3))
  p.throttle.style.setProperty('--p', t.toFixed(3))
}

function rimArt(el, id) {
  if (el.dataset.rim === id) return
  el.dataset.rim = id

  const rim = RIMS[id]
  const img = el.firstElementChild
  img.src = rim.src
  img.style.transformOrigin = `${rim.cx}% ${rim.cy}%`
  img.style.clipPath = rim.clip ? `circle(${rim.r}% at ${rim.cx}% ${rim.cy}%)` : 'none'
}

function setRim(el, deg) {
  el.firstElementChild.style.transform = `rotate(${deg.toFixed(2)}deg)`
}
