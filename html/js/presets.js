const RIMS = {
  es: { name: 'Moza ES', src: 'img/rims/es.webp', cx: 50, cy: 50.74, r: 43.06, clip: true },
  cs: { name: 'Moza CS', src: 'img/rims/cs.webp', cx: 50.05, cy: 49.31, r: 42.82, clip: true },
  rs: { name: 'Moza RS', src: 'img/rims/rs.webp', cx: 50, cy: 48.43, r: 43.06, clip: true },
  gs: { name: 'Moza GS', src: 'img/rims/gs.webp', cx: 50, cy: 50, r: 45.97, clip: false },
  fs: { name: 'Moza FS', src: 'img/rims/fs.webp', cx: 50, cy: 50, r: 43.29, clip: false },
  g29: { name: 'Logitech G29', src: 'img/rims/g29.webp', cx: 50.1, cy: 50.5, r: 49.9, clip: true },
  g923x: { name: 'Logitech G923 Xbox', src: 'img/rims/g923x.webp', cx: 50, cy: 50.2, r: 50, clip: true },
  g923p: { name: 'Logitech G923 PlayStation', src: 'img/rims/g923p.webp', cx: 50, cy: 50.2, r: 50, clip: true },
  generic: { name: 'Classic', src: 'img/rims/generic.webp', cx: 50, cy: 50, r: 47.5, clip: true },
}

const PEDAL_ART = {
  crp: {
    name: 'Moza CRP',
    src: 'img/pedals/crp.webp',
    w: 440,
    h: 352,
    pedals: {
      clutch: {
        poly: [[50, 27], [140, 27], [143.5, 34], [125, 111], [114, 111], [114, 233], [80, 233], [80, 111], [65, 111], [46.5, 34]],
        plate: [[50, 27], [140, 27], [143.5, 34], [125, 111], [65, 111], [46.5, 34]],
        hole: [[48, 25], [142, 25], [145.5, 34], [127, 113], [113, 113], [113, 232], [81, 232], [81, 113], [63, 113], [44.5, 34]],
        hinge: [97, 231],
      },
      brake: {
        poly: [[169, 27], [269, 27], [271, 34], [251, 115], [239, 115], [239, 234], [200, 234], [200, 115], [187, 115], [167, 34]],
        plate: [[169, 27], [269, 27], [271, 34], [251, 115], [187, 115], [167, 34]],
        hole: [[167, 25], [271, 25], [273.5, 34], [253, 117], [237.5, 117], [237.5, 232.5], [201.5, 232.5], [201.5, 117], [185, 117], [164.5, 34]],
        hinge: [219.5, 232],
      },
      throttle: {
        poly: [[331, 24], [342, 13], [354, 16], [367, 34], [369, 236], [286, 236], [288, 218], [315, 50]],
        plate: [[331, 24], [342, 13], [354, 16], [366, 34], [366, 230], [290, 230], [290, 218], [316, 50]],
        hole: [[329.5, 23], [341.5, 11], [355, 14], [369, 33.5], [371, 212], [367.5, 216], [367.5, 234.5], [287.5, 234.5], [289.5, 219], [286.5, 215], [313, 49.5]],
        hinge: [327.5, 234],
      },
    },
  },
  generic: {
    name: 'Classic',
    src: 'img/pedals/generic.webp',
    w: 440,
    h: 352,
    pedals: {
      clutch: {
        poly: [[72, 96], [152, 96], [152, 178], [122, 178], [122, 290], [102, 290], [102, 178], [72, 178]],
        plate: [[72, 96], [152, 96], [152, 178], [72, 178]],
        hole: [[70.5, 94.5], [153.5, 94.5], [153.5, 179.5], [120.5, 179.5], [120.5, 290], [103.5, 290], [103.5, 179.5], [70.5, 179.5]],
        hinge: [112, 290],
      },
      brake: {
        poly: [[180, 96], [260, 96], [260, 178], [230, 178], [230, 290], [210, 290], [210, 178], [180, 178]],
        plate: [[180, 96], [260, 96], [260, 178], [180, 178]],
        hole: [[178.5, 94.5], [261.5, 94.5], [261.5, 179.5], [228.5, 179.5], [228.5, 290], [211.5, 290], [211.5, 179.5], [178.5, 179.5]],
        hinge: [220, 290],
      },
      throttle: {
        poly: [[298, 60], [362, 60], [362, 278], [342, 278], [342, 290], [318, 290], [318, 278], [298, 278]],
        plate: [[298, 60], [362, 60], [362, 278], [298, 278]],
        hole: [[296.5, 58.5], [363.5, 58.5], [363.5, 279.5], [340.5, 279.5], [340.5, 290], [319.5, 290], [319.5, 279.5], [296.5, 279.5]],
        hinge: [330, 290],
      },
    },
  },
}

const BASES = {
  r3: 'img/bases/r3.webp',
  r5: 'img/bases/r5.webp',
  r9: 'img/bases/r9.webp',
  r12: 'img/bases/r12.webp',
  r16: 'img/bases/r16.webp',
  r21: 'img/bases/r21.webp',
}

const ACCESSORIES = {
  moza: { hpattern: 'img/acc/hgp.webp', sequential: 'img/acc/sgp.webp', handbrake: 'img/acc/hbp.webp' },
  logitech: { hpattern: 'img/acc/lgh.webp', sequential: 'img/acc/lgs.webp', handbrake: 'img/acc/lgs.webp' },
}

const MODELS = [
  { id: 'moza-r3', name: 'Moza R3', vendor: '346e', products: ['0005', '0015'], match: /\bR3\b/i, base: 'r3', rim: 'es', pedals: 'crp', maxRot: 2700 },
  { id: 'moza-r5', name: 'Moza R5', vendor: '346e', products: ['0004', '0014'], match: /\bR5\b/i, base: 'r5', rim: 'es', pedals: 'crp', maxRot: 2700 },
  { id: 'moza-r9', name: 'Moza R9', vendor: '346e', products: ['0002', '0012'], match: /\bR9\b/i, base: 'r9', rim: 'es', pedals: 'crp', maxRot: 2700 },
  { id: 'moza-r12', name: 'Moza R12', vendor: '346e', products: ['0006', '0016'], match: /\bR12\b/i, base: 'r12', rim: 'es', pedals: 'crp', maxRot: 2700 },
  { id: 'moza-r16', name: 'Moza R16', vendor: '346e', products: ['0000', '0010'], match: /\bR16\b/i, base: 'r16', rim: 'es', pedals: 'crp', maxRot: 2700 },
  { id: 'moza-r21', name: 'Moza R21', vendor: '346e', products: ['0000', '0010'], match: /\bR21\b/i, base: 'r21', rim: 'es', pedals: 'crp', maxRot: 2700 },
  { id: 'g29', name: 'Logitech G29', vendor: '046d', products: ['c24f'], match: /\bG29\b/i, rim: 'g29', pedals: 'generic', acc: 'logitech', maxRot: 900 },
  { id: 'g923p', name: 'Logitech G923', vendor: '046d', products: ['c266', 'c267'], match: /G923.*Play/i, rim: 'g923p', pedals: 'generic', acc: 'logitech', maxRot: 900 },
  { id: 'g923x', name: 'Logitech G923', vendor: '046d', products: ['c26d', 'c26e'], match: /\bG923\b/i, rim: 'g923x', pedals: 'generic', acc: 'logitech', maxRot: 900 },
  { id: 'moza', name: 'Moza', vendor: '346e', products: [], match: null, base: 'r5', rim: 'es', pedals: 'crp', maxRot: 2700 },
]

const GENERIC = { id: 'generic', name: 'Wheel', rim: 'generic', pedals: 'generic', maxRot: 1080 }

function hwId(id) {
  const m = /Vendor:\s*([0-9a-f]{4})\s*Product:\s*([0-9a-f]{4})/i.exec(id || '')
  return m ? { vendor: m[1].toLowerCase(), product: m[2].toLowerCase() } : { vendor: '', product: '' }
}

function detect(id) {
  if (!id || !cfg.presets) return GENERIC
  const { vendor, product } = hwId(id)
  const name = devName(id)

  const byId = MODELS.filter(m => m.vendor === vendor && m.products.includes(product))
  if (byId.length) return byId.find(m => m.match.test(name)) || byId[0]
  for (const m of MODELS) {
    if (m.match && m.match.test(name) && (!vendor || m.vendor === vendor)) return m
  }
  for (const m of MODELS) {
    if (!m.match && m.vendor === vendor) return m
  }
  return GENERIC
}

function devName(id) {
  return (id || '').replace(/\s*\((STANDARD GAMEPAD\s*)?Vendor:.*$/i, '').trim() || id || ''
}

function chosen(m) {
  const pick = cfg.presets && work && MODELS.find(x => x.id === work.look.base && x.match)
  return pick || m
}

function modelLabel(m) {
  return m.base ? m.name : RIMS[m.rim].name
}

function modelName(model, id) {
  return model === GENERIC ? devName(id) || 'Wheel' : model.name
}

function lookFor(model, pick) {
  const p = pick || {}
  const rim = cfg.presets && RIMS[p.rim] ? p.rim : model.rim
  const pedals = cfg.presets && PEDAL_ART[p.pedals] ? p.pedals : model.pedals
  return { rim: RIMS[rim] ? rim : 'generic', pedals: PEDAL_ART[pedals] ? pedals : 'generic' }
}

function thumbFor(model) {
  return model.base ? BASES[model.base] : RIMS[model.rim].src
}

function accFor(model, kind) {
  return ACCESSORIES[model.acc || 'moza'][kind]
}

function splitName(name) {
  const i = name.indexOf(' ')
  return i < 0 ? ['', name] : [name.slice(0, i), name.slice(i + 1)]
}
