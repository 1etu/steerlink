const cal = {}
for (const id of ['calib', 'cBack', 'title', 'body', 'bar', 'fill', 'value', 'gauge', 'caption', 'wheel', 'cPedals', 'cClutch', 'cBrake', 'cThrottle', 'skip', 'restart', 'cancel', 'finish']) {
  cal[id] = document.getElementById(id)
}

const STEPS = {
  wake: { vis: 'wheel', title: 'Press any button on the wheel', body: '' },
  rest: { vis: 'wheel', hold: true, title: 'Centre the wheel, feet off the pedals', body: 'Hold still.' },
  left: { vis: 'wheel', turn: true, title: 'Turn counter-clockwise to the stop', body: 'No need to hold it there.' },
  right: { vis: 'wheel', turn: true, title: 'Turn clockwise to the stop', body: '' },
  centre: { vis: 'wheel', turn: true, hold: true, title: 'Return to centre and let go', body: '' },
  throttle: { vis: 'pedals', pedal: true, title: 'Press the throttle to the floor, then release', body: '' },
  brake: { vis: 'pedals', pedal: true, title: 'Press the brake as hard as you want 100% to be, then release', body: '' },
  clutch: { vis: 'pedals', pedal: true, title: 'Press the clutch to the floor, then release', body: 'Skip if you have no clutch pedal.' },
  horn: { vis: 'wheel', title: 'Press the button for the horn', body: 'Optional.' },
  handbrake: { vis: 'wheel', title: 'Press the button for the handbrake', body: 'Optional.' },
  verify: { vis: 'both', title: 'Check the response', body: 'The wheel and pedals on screen should follow your inputs.' },
}

const meters = { clutch: cal.cClutch, brake: cal.cBrake, throttle: cal.cThrottle }
let calView = ''

function calibLayout() {
  const step = STEPS[wiz.step]
  cal.calib.dataset.vis = step.vis
  cal.title.textContent = step.title

  const name = wiz.model && wiz.model !== GENERIC ? wiz.model.name + ' detected. ' : ''
  cal.body.textContent = wiz.step === 'rest' ? name + step.body : step.body

  cal.bar.style.visibility = step.hold ? 'visible' : 'hidden'
  cal.skip.hidden = !nextStep(wiz.step)
  cal.finish.hidden = wiz.step !== 'verify'
  cal.restart.hidden = wiz.step !== 'verify'
  cal.cancel.hidden = !calibrated()

  const showClutch = wiz.step === 'clutch' || (wiz.step === 'verify' && !!wiz.draft.clutch)
  cal.cClutch.hidden = !showClutch

  fitCanvas(cal.gauge)
  for (const k in meters) fitCanvas(meters[k].firstElementChild)
}

function calibRender(io, now, dt) {
  const key = wiz.step + (wiz.model ? wiz.model.id : '') + (wiz.draft.clutch ? 1 : 0)
  if (key !== calView) {
    calView = key
    calibLayout()
  }

  const step = STEPS[wiz.step]
  const live = wiz.live
  const art = lookFor(chosen(wiz.model || model), work.look)
  rimArt(cal.wheel, art.rim)
  pedalArt(cal.cPedals, art.pedals)

  if (step.vis !== 'pedals') {
    const half = tune.rot / 2
    const p = step.turn ? (live ? live.p : 0) : io.pos
    setRim(cal.wheel, p * half)

    if (step.turn) {
      cal.value.textContent = Math.round(Math.abs(p) * 100) + '%'
      cal.caption.textContent = 'AXIS TRAVEL'
      drawGauge(cal.gauge, {
        p,
        left: live ? live.left : 0,
        right: live ? live.right : 0,
        endL: !!live && live.endL,
        endR: !!live && live.endR,
        hint: wiz.step === 'left' ? -1 : wiz.step === 'right' ? 1 : 0,
      }, now, dt)
    } else {
      const has = !!wiz.draft.steer
      cal.value.textContent = has ? Math.round(p * half) + '°' : ''
      cal.caption.textContent = tune.rot + '\nOPERATING RANGE'
      drawGauge(cal.gauge, { p, zone: has ? tune.range : 0 }, now, dt)
    }
  }

  if (step.vis !== 'wheel') {
    const role = step.pedal ? wiz.step : ''
    const v = { clutch: io.c, brake: io.b, throttle: io.t }
    if (role) v[role] = live ? live.v : 0

    setPedals(cal.cPedals, v.clutch, v.brake, v.throttle)
    for (const k in meters) {
      const m = meters[k]
      if (m.hidden) continue
      m.children[1].textContent = Math.round(v[k] * 100) + '%'
      drawMeter(m.firstElementChild, v[k], role === k && live ? live.peak : 0, dt)
    }
  }

  cal.fill.style.width = (wiz.prog * 100).toFixed(1) + '%'
}
