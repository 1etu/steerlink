function h(tag, props, ...kids) {
  const el = document.createElement(tag)
  for (const k in props || {}) {
    const v = props[k]
    if (v == null || v === false) continue
    if (k === 'class') el.className = v
    else if (k === 'text') el.textContent = v
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v)
    else el.setAttribute(k, v === true ? '' : v)
  }
  for (const c of kids.flat()) {
    if (c == null || c === false) continue
    el.append(c.nodeType ? c : document.createTextNode(c))
  }
  return el
}

const ICONS = {
  home: 'M3.5 11.5L12 4.5l8.5 7M6 10v9.5h4.5V15h3v4.5H18V10',
  tune: 'M4 7h9M17 7h3M15 5v4M4 12h3M11 12h9M9 10v4M4 17h11M19 17h1M17 15v4',
  profiles: 'M3 16.5h11.5l1.5-3.5H6.5L3 16.5zM5.5 16.5v2M12 16.5v2M18.5 8.5a2 2 0 1 0 0 .01M18.5 4.5v1.2M18.5 11.3v1.2M14.8 6.6l1 .6M21.2 10.4l1 .6M14.8 10.4l1-.6M21.2 6.6l1-.6',
  calibrate: 'M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z',
  buttons: 'M7 7m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M17 7m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M7 17m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M17 17m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
  save: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6',
  revert: 'M5 12a7 7 0 1 0 2.1-5M5 4.5V8h3.5',
  usb: 'M12 3.5v13M9.5 6L12 3.5 14.5 6M7 9v3l5 2.5M17 8v2.5l-5 2.5M6 7.5h2v2H6zM12 16.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  share: 'M8 12.5l8-4.5M8 11.5l8 4.5M6 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  plus: 'M12 5v14M5 12h14',
  x: 'M6 6l12 12M18 6L6 18',
  chevron: 'M6 9l6 6 6-6',
}

function icon(name) {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  const path = document.createElementNS(ns, 'path')
  path.setAttribute('d', ICONS[name])
  svg.append(path)
  return svg
}

function panel(title, ...kids) {
  return h('div', { class: 'panel' }, title ? h('h2', { text: title }) : null, ...kids)
}

function fieldLabel(o) {
  return h('div', { class: 'line' },
    h('label', {}, o.code ? h('b', { text: `[${o.code}]` }) : null, o.label),
    o.tip ? h('i', { class: 'info', 'data-tip': o.tip, text: 'i' }) : null)
}

function slider(o) {
  const out = h('output', { class: 'vbox' })
  const input = h('input', { type: 'range', min: o.min, max: o.max, step: o.step })

  const sync = () => {
    const v = o.get()
    input.value = v
    input.style.setProperty('--f', ((v - o.min) / (o.max - o.min) * 100).toFixed(1) + '%')
    out.textContent = o.fmt(v)
  }

  input.addEventListener('input', () => {
    o.set(+input.value)
    sync()
    touch()
  })

  const el = h('div', { class: 'field' }, fieldLabel(o), h('div', { class: 'ctl' }, input, out))
  el.sync = sync
  sync()
  return el
}

function toggle(o) {
  const box = h('button', { type: 'button', class: 'tgl' }, h('i'))
  const state = h('span', { class: 'tstate' })

  const sync = () => {
    const v = !!o.get()
    box.classList.toggle('on', v)
    state.textContent = v ? o.on || 'On' : o.off || 'Off'
  }

  box.addEventListener('click', () => {
    o.set(!o.get())
    sync()
    touch()
  })

  const el = h('div', { class: 'field toggle' }, fieldLabel(o), h('div', { class: 'ctl' }, box, state))
  el.sync = sync
  sync()
  return el
}

function segmented(o) {
  const el = h('div', { class: 'seg' })
  const sync = () => {
    for (const b of el.children) b.classList.toggle('on', b.dataset.v === o.get())
  }
  for (const [v, label] of o.options) {
    el.append(h('button', { type: 'button', 'data-v': v, text: label, onclick: () => { o.set(v); sync(); touch() } }))
  }
  el.sync = sync
  sync()
  return el
}

function tabs(o) {
  return h('div', { class: 'tabs' }, ...o.items.map(([v, label]) => h('button', {
    type: 'button', 'data-tab': v, class: v === o.get() ? 'on' : null, text: label,
    onclick: () => o.set(v),
  })))
}

let openDrop = null

function dropdown(el, o) {
  el.replaceChildren()
  const head = h('button', { type: 'button', class: 'drop-head' }, h('span'), icon('chevron'))
  const list = h('div', { class: 'drop-list', hidden: true })

  const sync = () => {
    const cur = o.items().find(i => i.value === o.get())
    head.firstChild.textContent = cur ? cur.label : ''
  }

  head.addEventListener('click', e => {
    e.stopPropagation()
    if (!list.hidden) return closeDrop()
    closeDrop()
    list.replaceChildren(...o.items().map(i => h('button', {
      type: 'button', class: i.value === o.get() ? 'on' : null, text: i.label,
      onclick: ev => { ev.stopPropagation(); closeDrop(); o.set(i.value); sync() },
    })))
    list.hidden = false
    openDrop = list
  })

  el.append(head, list)
  el.sync = sync
  sync()
}

function closeDrop() {
  if (openDrop) openDrop.hidden = true
  openDrop = null
}

document.addEventListener('click', closeDrop)

const tipEl = h('div', { id: 'tip', hidden: true })
document.body.append(tipEl)

document.addEventListener('mouseover', e => {
  const t = e.target.closest ? e.target.closest('[data-tip]') : null
  if (!t) {
    tipEl.hidden = true
    return
  }
  tipEl.textContent = t.dataset.tip
  tipEl.hidden = false
  const r = t.getBoundingClientRect()
  tipEl.style.left = Math.max(8, Math.min(r.left, window.innerWidth - tipEl.offsetWidth - 8)) + 'px'
  tipEl.style.top = (r.bottom + 6) + 'px'
})
