const inGame = typeof GetParentResourceName === 'function'
const res = inGame ? GetParentResourceName() : 'dev'
const handlers = {}

const DEV_ACTIONS = [
  ['horn', 'Horn', 'driving'], ['handbrake', 'Handbrake', 'driving'], ['headlights', 'Headlights', 'driving'],
  ['lookBehind', 'Look behind', 'driving'], ['exitVehicle', 'Exit vehicle', 'driving'],
  ['indicatorLeft', 'Left indicator', 'lights'], ['indicatorRight', 'Right indicator', 'lights'], ['hazards', 'Hazard lights', 'lights'],
  ['camera', 'Change camera', 'camera'], ['cinematicCamera', 'Cinematic camera', 'camera'], ['radioWheel', 'Radio wheel', 'camera'],
  ['radioNext', 'Next station', 'camera'], ['radioPrevious', 'Previous station', 'camera'],
  ['toggleWheel', 'Wheel input on / off', 'steerlink'], ['openSettings', 'Open Steerlink', 'steerlink'],
  ['shiftUp', 'Shift up', 'gearbox'], ['shiftDown', 'Shift down', 'gearbox'],
  ['gear1', 'Gear 1', 'gearbox'], ['gear2', 'Gear 2', 'gearbox'], ['gear3', 'Gear 3', 'gearbox'], ['gear4', 'Gear 4', 'gearbox'],
  ['gear5', 'Gear 5', 'gearbox'], ['gear6', 'Gear 6', 'gearbox'], ['gear7', 'Gear 7', 'gearbox'], ['reverse', 'Reverse', 'gearbox'],
  ['seatbelt', 'Seatbelt', 'server'],
].map(([id, label, group]) => ({ id, label, group }))

let devOn = true

function devPost(cb, data) {
  if (cb === 'ready') {
    const out = {}
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key === 'meta' || key.startsWith('dev:') || key.startsWith('prof:')) out[key] = localStorage.getItem(key)
    }
    return { store: out, actions: DEV_ACTIONS, enabled: devOn }
  }

  if (cb === 'store') {
    if (typeof data.v === 'string') localStorage.setItem(data.k, data.v)
    else localStorage.removeItem(data.k)
  }

  if (cb === 'toggle') {
    devOn = !devOn
    setTimeout(() => handlers.enabled && handlers.enabled(devOn))
    return { enabled: devOn }
  }

  if (cb === 'close') setTimeout(() => handlers.panel && handlers.panel(false))

  return {}
}

function post(cb, data) {
  if (!inGame) {
    try {
      return Promise.resolve(devPost(cb, data || {}))
    } catch (e) {
      return Promise.resolve({})
    }
  }
  return fetch(`https://${res}/${cb}`, { method: 'POST', body: JSON.stringify(data || {}) }).then(r => r.json())
}

function on(action, fn) {
  handlers[action] = fn
}

window.addEventListener('message', e => {
  const fn = e.data && handlers[e.data.action]
  if (fn) fn(e.data.data)
})

function hello() {
  post('ready').then(boot).catch(() => setTimeout(hello, 250))
}
