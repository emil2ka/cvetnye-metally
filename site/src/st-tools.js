// Пять инструментов: пресс, твердомер, зажим, валки, капельница.
import { THREE, MAT_Y, V, add, group, rbox, cyl, lathe, solid, metal, metalOf, castMetal, glass, canvasTex, cuttingMat, decal, sampleCube, contact, rng, tween, fly, wait, ease } from './kit.js'
import { METALS, PROPS } from './data.js'

const XS = [-8, -4, 0, 4, 8]
const steel = () => metal('#c3c9d1', 0.3)
const dark = () => castMetal('#3c404a', 0.46)
const paint = () => solid('#f2a51c', 0.34)
const bottomBox = (w, h, d, r) => { const g = rbox(w, h, d, r); g.translate(0, h / 2, 0); return g }

/* ── пресс ── */
function press(g) {
  add(g, bottomBox(2.9, 0.45, 1.9, 0.1), dark(), 0, 0)
  add(g, cyl(0.75, 0.75, 0.06), steel(), 0, 0.47)
  for (const x of [-1.12, 1.12]) add(g, cyl(0.15, 0.15, 3), steel(), x, 1.9)
  add(g, bottomBox(2.9, 0.55, 1.1, 0.16), paint(), 0, 3.05)
  add(g, cyl(0.42, 0.42, 0.55), dark(), 0, 2.85)
  const ram = group(g)
  const rod = add(ram, cyl(0.2, 0.2, 1), steel())
  const setRam = y => { ram.position.y = y; rod.scale.y = 2.75 - y - 0.15; rod.position.y = 0.15 + rod.scale.y / 2 }
  add(ram, cyl(0.7, 0.7, 0.2), dark(), 0, 0.1)
  const dial = group(g, 0, 3.32, 0.58)
  const face = add(dial, cyl(0.24, 0.24, 0.05), solid('#fff8ea', 0.4)); face.rotation.x = Math.PI / 2
  const needle = group(dial, 0, 0, 0.04)
  add(needle, new THREE.BoxGeometry(0.03, 0.19, 0.01), solid('#c0261c', 0.4), 0, 0.08, 0, false)
  const Y = 0.5, UP = 2.15
  const reset = () => { setRam(UP); needle.rotation.z = 2.2 }
  reset()
  return {
    slot: V(0, Y, 0),
    reset,
    async run(key, s) {
      const end = { Pb: 0.28, Al: 0.62, Ti: 0.97 }[key]
      await tween(0.55, k => setRam(UP + (Y + 0.8 - UP) * k))
      await tween(1.3, k => {
        const sq = 1 + (end - 1) * k
        s.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq))
        setRam(Y + 0.8 * sq)
        needle.rotation.z = 2.2 - 4.2 * k
      })
      if (key === 'Ti') await tween(0.5, (e, q) => { g.position.x = g.userData.x + Math.sin(q * 60) * 0.025 * (1 - q) }, ease.lin)
      await wait(0.25)
      const y = ram.position.y
      await tween(0.6, k => { setRam(y + (UP - y) * k); needle.rotation.z = -2 + 4.2 * k })
    },
  }
}

/* ── твердомер ── */
function hardness(g) {
  add(g, bottomBox(2.6, 0.45, 1.9, 0.1), dark(), 0, 0)
  add(g, bottomBox(0.5, 3, 0.4, 0.1), paint(), 0, 0.4, -0.72)
  add(g, bottomBox(0.62, 0.5, 1.25, 0.12), paint(), 0, 2.85, -0.34)
  add(g, cyl(0.26, 0.26, 0.4), dark(), 0, 2.72, 0)
  const tool = group(g)
  add(tool, cyl(0.12, 0.12, 1.1), steel(), 0, 0.88)
  const tip = add(tool, cyl(0.14, 0, 0.34), metal('#565b66', 0.2), 0, 0.17); tip.castShadow = true
  const dent = group(g, 0, 0.862, 0)
  const hole = add(dent, new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ color: '#2b2d33', metalness: 0.8, roughness: 0.5, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), 0, 0, 0, false)
  hole.rotation.x = -Math.PI / 2
  const rim = add(dent, new THREE.TorusGeometry(1, 0.09, 10, 48), metal('#f4f6f8', 0.18), 0, 0, 0, false)
  rim.rotation.x = Math.PI / 2
  const reset = () => { tool.position.y = 1.7; dent.visible = false }
  reset()
  return {
    slot: V(0, 0.45, 0), shape: [1.7, 0.4, 1.2],
    reset,
    async run(key) {
      const depth = { Pb: 0.2, Al: 0.11, W: 0.015 }[key], r = { Pb: 0.38, Al: 0.23, W: 0.065 }[key]
      await tween(0.6, k => { tool.position.y = 1.7 - (1.7 - 0.86) * k })
      await tween(0.7, k => { tool.position.y = 0.86 - depth * k; dent.visible = true; dent.scale.setScalar(r * Math.max(0.05, k)) }, ease.out)
      await wait(0.3)
      const y = tool.position.y
      await tween(0.6, k => { tool.position.y = y + (1.7 - y) * k })
    },
  }
}

/* ── зажим: упругость ── */
function spring(g) {
  add(g, bottomBox(3, 0.28, 1.7, 0.08), dark(), 0, 0)
  add(g, bottomBox(0.7, 0.86, 1.1, 0.1), paint(), -1.15, 0.28)
  add(g, bottomBox(0.7, 0.34, 1.1, 0.1), paint(), -1.15, 1.23)
  add(g, cyl(0.09, 0.09, 0.55), steel(), -1.15, 1.82)
  const bar = add(g, cyl(0.06, 0.06, 0.75), steel(), -1.15, 2.08); bar.rotation.z = Math.PI / 2
  const L = 2.4, X0 = -1.25, Y = 1.185
  add(g, bottomBox(0.36, 3, 0.34, 0.08), paint(), 0.95, 0.2, -0.72)
  add(g, bottomBox(0.46, 0.42, 1.1, 0.1), paint(), 0.95, 2.95, -0.34)
  const pusher = group(g, 0.95, 2.2, 0)
  add(pusher, new THREE.SphereGeometry(0.17, 24, 16), dark(), 0, 0.17)
  const stem = add(pusher, cyl(0.07, 0.07, 1), steel())
  const setPush = y => { pusher.position.y = y; stem.scale.y = Math.max(0.05, 3.05 - y - 0.25); stem.position.y = 0.25 + stem.scale.y / 2 }
  let strip = null
  const bend = v => {
    if (!strip) return
    const p = strip.geometry.attributes.position, base = strip.userData.base
    for (let i = 0; i < p.count; i++) {
      const t = Math.max(0, (base[i * 3] - 0.35) / (L - 0.35))
      p.setY(i, base[i * 3 + 1] - v * t * t)
    }
    p.needsUpdate = true
    strip.geometry.computeVertexNormals()
  }
  const tipY = v => Y + 0.045 - v * ((0.95 - X0 - 0.35) / (L - 0.35)) ** 2
  const reset = () => { setPush(2.2); if (strip) { g.remove(strip); strip.geometry.dispose(); strip = null } }
  reset()
  return {
    slot: V(0.1, Y, 0),
    reset,
    make(key) {
      const geo = new THREE.BoxGeometry(L, 0.09, 0.7, 40, 1, 1)
      geo.translate(L / 2, 0, 0)
      strip = new THREE.Mesh(geo, metalOf(key))
      strip.castShadow = strip.receiveShadow = true
      strip.userData.base = geo.attributes.position.array.slice()
      strip.position.set(X0, Y, 0)
      g.add(strip)
    },
    async run(key) {
      const max = 0.82, stay = { Pb: 0.76, Al: 0.42, Bz: 0 }[key]
      await tween(0.45, k => setPush(2.2 + (tipY(0) - 2.2) * k))
      await tween(0.9, k => { bend(max * k); setPush(tipY(max * k)) })
      await wait(0.35)
      const up = pusher.position.y
      tween(0.35, k => setPush(up + (2.2 - up) * k), ease.out)
      if (key === 'Bz') await tween(1.6, (e, q) => bend(max * Math.cos(q * 34) * Math.exp(-q * 4.2) * (1 - q * q)), ease.lin)
      else await tween(key === 'Al' ? 0.35 : 0.5, k => bend(max + (stay - max) * k), ease.out)
      bend(stay)
    },
  }
}

/* ── валки: пластичность ── */
function rolls(g) {
  add(g, bottomBox(4, 0.2, 1.8, 0.06), dark(), 0, 0)
  for (const z of [-0.68, 0.68]) add(g, bottomBox(0.85, 2.05, 0.2, 0.1), paint(), 0, 0.15, z)
  for (const x of [-1.15, 1.15]) {
    add(g, bottomBox(1.5, 0.08, 0.95, 0.02), steel(), x, 0.82)
    add(g, bottomBox(0.14, 0.65, 0.7, 0.03), dark(), x * 1.5, 0.2)
  }
  const roller = y => {
    const r = group(g, 0, y, 0)
    const c = add(r, cyl(0.36, 0.36, 1.15), metal('#d8dde3', 0.16)); c.rotation.x = Math.PI / 2
    for (const z of [-0.82, 0.82]) {
      const cap = add(r, cyl(0.2, 0.2, 0.08), dark(), 0, 0, z); cap.rotation.x = Math.PI / 2
      add(r, new THREE.BoxGeometry(0.3, 0.07, 0.04), paint(), 0, 0, z * 1.06)
    }
    return r
  }
  const lo = roller(0.54), hi = roller(1.33)
  const out = []
  const reset = () => { while (out.length) g.remove(out.pop()); lo.rotation.z = hi.rotation.z = 0 }
  return {
    slot: V(-1.35, 0.9, 0), shape: [0.85, 0.34, 0.6],
    reset,
    async run(key, s) {
      const spin = a => { lo.rotation.z = a; hi.rotation.z = -a }
      await tween(0.7, k => { s.position.x = -1.35 + 0.6 * k })
      if (key === 'W') {
        await tween(1.2, (e, q) => {
          const j = Math.sin(q * 70) * 0.035 * (1 - q)
          s.position.x = -0.75 + j; spin(j * 3); hi.position.y = 1.33 + Math.abs(j)
        }, ease.lin)
        return
      }
      if (key === 'Au') {
        const strip = add(g, new THREE.BoxGeometry(1, 0.035, 0.78), metalOf('Au'), 0.1, 0.92, 0)
        out.push(strip)
        await tween(2, k => {
          const len = 0.05 + 2.45 * k
          strip.scale.x = len; strip.position.x = 0.05 + len / 2
          const rest = Math.max(0.001, 1 - k)
          s.scale.x = rest; s.position.x = -0.32 - 0.425 * rest
          spin(-k * 14)
        }, ease.lin)
        s.visible = false
        return
      }
      const r = rng(4), bits = []
      for (let i = 0; i < 11; i++) {
        const b = add(g, new THREE.TetrahedronGeometry(0.1 + r() * 0.13), metal(METALS.Zn.color, 0.5, { flatShading: true, roughnessMap: null }), 0.3, 0.95, 0)
        b.rotation.set(r() * 6, r() * 6, r() * 6); b.visible = false
        out.push(b); bits.push({ b, to: V(0.55 + r() * 1.5, 0.93, (r() - 0.5) * 0.8), d: r() * 0.4 })
      }
      await tween(1.4, k => {
        const rest = Math.max(0.001, 1 - k)
        s.scale.x = rest; s.position.x = -0.32 - 0.425 * rest; spin(-k * 8)
        for (const { b, to, d } of bits) {
          const q = Math.min(1, Math.max(0, (k - d) / 0.55))
          b.visible = q > 0
          b.position.set(0.25 + (to.x - 0.25) * q, 0.95 + (to.y - 0.95) * q + Math.sin(q * Math.PI) * 0.55, to.z * q)
        }
      }, ease.lin)
      s.visible = false
    },
  }
}

/* ── капельница: коррозия ── */
function corrosion(g) {
  add(g, bottomBox(2.7, 0.14, 1.9, 0.06), dark(), 0, 0)
  add(g, lathe([[0, 0], [1.12, 0], [1.2, 0.06], [1.2, 0.26], [1.14, 0.26], [1.12, 0.09], [0, 0.07]]), glass('#dff3ff', 0.3), 0, 0.15, 0, false)
  add(g, cyl(0.07, 0.07, 2.8), steel(), -1.05, 1.5, -0.72)
  const arm = add(g, rbox(1.35, 0.12, 0.14, 0.04), steel(), -0.52, 2.55, -0.4); arm.rotation.y = -0.56
  const pip = group(g, 0, 1.75, 0)
  add(pip, cyl(0.12, 0.12, 0.85), glass('#dff3ff', 0.35), 0, 0.62, 0, false)
  add(pip, cyl(0.12, 0.03, 0.22), glass('#dff3ff', 0.45), 0, 0.1, 0, false)
  add(pip, cyl(0.085, 0.085, 0.5), solid('#6fc4ee', 0.15, { transparent: true, opacity: 0.8 }), 0, 0.45, 0, false)
  add(pip, new THREE.SphereGeometry(0.2, 24, 16), solid('#d94a38', 0.35), 0, 1.18).scale.y = 1.35
  const water = solid('#8fd3f5', 0.05, { transparent: true, opacity: 0.5, envMapIntensity: 2, depthWrite: false })
  const TOP = 0.36
  const drop = add(g, new THREE.SphereGeometry(0.085, 16, 12), water, 0, 1.7, 0, false)
  const pool = add(g, new THREE.SphereGeometry(1, 40, 16), water, 0, TOP, 0, false)
  const damage = group(g, 0, TOP, 0)
  const clear = () => { while (damage.children.length) damage.remove(damage.children[0]) }
  const reset = () => { drop.visible = pool.visible = false; clear() }
  reset()
  const blotch = (color, seed) => canvasTex(512, 384, (c, W, H) => {
    const r = rng(seed)
    for (let i = 0; i < 900; i++) {
      const a = r() * 7, d = Math.sqrt(r())
      c.fillStyle = color[r() * color.length | 0]
      c.globalAlpha = 0.25 + r() * 0.6
      c.beginPath(); c.arc(W / 2 + Math.cos(a) * d * W * 0.44, H / 2 + Math.sin(a) * d * H * 0.43, 3 + r() * 22 * (1 - d * 0.6), 0, 7); c.fill()
    }
  })
  return {
    slot: V(0, 0.22, 0), shape: [1.6, 0.14, 1.15],
    reset,
    async run(key) {
      for (let i = 0; i < 4; i++) {
        drop.visible = true
        await tween(0.3, k => { drop.position.y = 1.72 - (1.72 - TOP) * k }, ease.in)
        drop.visible = false; pool.visible = true
        const s = 0.2 + i * 0.11
        await tween(0.16, k => pool.scale.set(s * k + 0.05, 0.05, s * 0.75 * k + 0.05))
      }
      const flat = mat => {
        const m = add(damage, new THREE.PlaneGeometry(1.5, 1.08), mat, 0, 0.004, 0, false)
        m.rotation.x = -Math.PI / 2
        return m
      }
      const r = rng(9), bits = []
      let layer
      if (key === 'Fe' || key === 'Mg') {
        layer = flat(new THREE.MeshStandardMaterial({
          map: blotch(key === 'Fe' ? ['#a8441a', '#d2701f', '#7a2d12'] : ['#ffffff', '#d8d6cc', '#6f6c66'], key === 'Fe' ? 3 : 6),
          roughness: 0.9, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
        }))
        const n = key === 'Fe' ? 24 : 46
        for (let i = 0; i < n; i++) {
          const b = add(damage, new THREE.IcosahedronGeometry(0.03 + r() * 0.07, 0), solid(key === 'Fe' ? '#9c3f18' : '#e9e6dc', 0.95), (r() - 0.5) * 1.25, 0.02, (r() - 0.5) * 0.85)
          b.scale.setScalar(0); bits.push({ b, d: r() * 0.6 })
        }
      } else {
        layer = flat(new THREE.MeshStandardMaterial({ color: '#bfe8ff', metalness: 0.6, roughness: 0.1, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }))
      }
      const bubbles = []
      if (key === 'Mg') for (let i = 0; i < 16; i++) {
        const b = add(damage, new THREE.SphereGeometry(0.025 + r() * 0.035, 10, 8), water, (r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.6, false)
        b.visible = false; bubbles.push({ b, d: r() })
      }
      const label = canvasTex(512, 128, c => {
        c.font = '700 66px "Unbounded Variable"'; c.textAlign = 'center'; c.textBaseline = 'middle'
        c.fillStyle = '#fff6e4'; c.fillText('7 ДНЕЙ', 256, 66)
      })
      const week = new THREE.Sprite(new THREE.SpriteMaterial({ map: label, transparent: true, depthTest: false }))
      week.scale.set(1.9, 0.475, 1); week.position.set(0, 1.25, 0.7); damage.add(week)
      const s0 = pool.scale.clone()
      await tween(2.6, (e, k) => {
        pool.scale.set(s0.x * (1 - k * 0.75), 0.05 * (1 - k * 0.8), s0.z * (1 - k * 0.75))
        layer.material.opacity = key === 'Al' ? Math.sin(k * Math.PI) * 0.45 + k * 0.14 : k * 0.96
        for (const { b, d } of bits) b.scale.setScalar(Math.min(1, Math.max(0, (k - d) / 0.35)))
        for (const { b, d } of bubbles) { const q = (k * 4 + d) % 1; b.visible = k < 0.96; b.position.y = q * 0.8 }
        week.material.opacity = Math.min(1, Math.sin(k * Math.PI) * 2)
      }, ease.lin)
      damage.remove(week); pool.visible = false
    },
  }
}

export function toolsStation(ctx) {
  const root = group(null)
  cuttingMat(root, 21, 12, '#4b349c', 'СВОЙСТВА МЕТАЛЛОВ · ИСПЫТАНИЯ')
  const done = ctx.state.props
  const builders = [press, hardness, spring, rolls, corrosion]
  let focus = null, busy = false, picked = null

  const tools = PROPS.map((p, i) => {
    const g = group(root, XS[i], MAT_Y, -0.9)
    g.userData.x = XS[i]
    const t = builders[i](g)
    contact(g, 4.2, 2.9, 0.45)
    const words = p.name === 'Коррозионная стойкость' ? ['КОРРОЗИОННАЯ', 'СТОЙКОСТЬ'] : [p.name.toUpperCase()]
    const name = decal(words, { width: words[0].length * 0.27, weight: 700 })
    name.position.set(XS[i], MAT_Y + 0.008, 4.05 + (words.length - 1) * 0.1); root.add(name)

    const slots = Object.keys(p.samples).map((key, j) => {
      const c = sampleCube(key, 0.68)
      c.position.set(XS[i] + (j - 1) * 1.1, MAT_Y, 2.35)
      root.add(c)
      ctx.pick(root, c, { tip: METALS[key].name, onClick: () => (focus === i ? run(i, key) : open(i)) })
      ctx.label(root, V(c.position.x, 0.1, 3.05), () => METALS[key].name, 'small', () => focus === i)
      return c
    })
    ctx.pick(root, g, { tip: p.name, onClick: () => open(i), lift: 0, enabled: () => focus !== i })
    return { g, t, p, slots, piece: null }
  })

  function clear(i) {
    const T = tools[i]
    T.t.reset()
    if (T.piece) { T.g.remove(T.piece); T.piece = null }
  }
  function open(i) {
    if (busy) return
    focus = i; picked = null
    ctx.refresh(); ctx.reframe()
  }

  async function run(i, key) {
    if (busy) return
    busy = true; picked = null; ctx.refresh()
    clear(i)
    const T = tools[i], { t } = T
    const from = T.slots[Object.keys(T.p.samples).indexOf(key)].position.clone().sub(T.g.position)
    if (t.make) {
      const c = add(T.g, bottomBox(0.5, 0.5, 0.5, 0.05), metalOf(key)); c.position.copy(from)
      await fly(c, t.slot, 0.65, 1.2)
      T.g.remove(c); t.make(key)
    } else {
      let piece
      if (t.shape) {
        piece = new THREE.Group()
        const geo = bottomBox(...t.shape, 0.05)
        add(piece, geo, metalOf(key))
      } else {
        piece = new THREE.Group()
        add(piece, bottomBox(0.8, 0.8, 0.8, 0.07), metalOf(key))
      }
      piece.position.copy(from); T.g.add(piece); T.piece = piece
      await fly(piece, t.slot, 0.65, 1.4)
    }
    await t.run(key, T.piece)
    picked = key; busy = false
    if (key === T.p.best) { done[T.p.id] = key; ctx.save() }
    ctx.refresh()
  }

  return {
    root,
    nav: 'Свойства',
    accent: '#4b349c',
    view: () => focus === null
      ? { x: 0, z: 0.1, y: 0.9, w: 20.2, d: 9.6, h: 3, el: 40, pw: 9 }
      : { x: XS[focus], z: 0.7, y: 1.5, w: 5.4, d: 4.6, h: 3.5, el: 31, pw: 4.8 },
    done: () => PROPS.every(p => done[p.id]),
    leave() { if (!busy) focus = null },
    card() {
      const n = PROPS.filter(p => done[p.id]).length
      const chips = `<div class="chips">${PROPS.map((p, i) => `<button class="chip ${done[p.id] ? 'on' : ''} ${focus === i ? 'cur' : ''}" data-act="open" data-arg="${i}" ${busy ? 'disabled' : ''}>${p.name}</button>`).join('')}</div>`
      if (focus === null) {
        return `<p class="eyebrow">Задание 2 · свойства</p><h2>Какой металл покажет свойство лучше всех?</h2>
          <p>Выбери свойство, а потом образец, который, по-твоему, проявит его сильнее остальных.</p>${chips}
          <div class="bar"><i style="width:${n * 20}%"></i></div><p class="soft">Подобрано ${n} из 5</p>
          ${n === 5 ? '<p class="ok">Все пять примеров найдены.</p><div class="row"><button data-act="next">К тиглю →</button></div>' : ''}`
      }
      const p = PROPS[focus], right = picked === p.best
      return `${chips}<h2>${p.name}</h2><p class="def">${p.def}</p><p class="soft">${p.action}</p>
        <div class="samples">${Object.keys(p.samples).map(k => `<button class="${picked === k ? (right ? 'win' : 'lose') : ''}" data-act="run" data-arg="${k}" ${busy ? 'disabled' : ''}><i style="--c:${METALS[k].color}"></i>${METALS[k].name}</button>`).join('')}</div>
        ${picked ? `<p class="${right ? 'ok' : 'bad'}">${p.samples[picked]} ${right ? '<b>Это лучший пример.</b>' : 'Попробуй другой образец.'}</p>` : busy ? '<p class="soft">Идёт испытание…</p>' : done[p.id] ? `<p class="ok">Пример уже найден: ${METALS[done[p.id]].name.toLowerCase()}.</p>` : ''}
        <div class="row">${done[p.id] && !busy ? (n < 5 ? '<button data-act="nextprop">Следующее свойство →</button>' : '<button data-act="next">К тиглю →</button>') : ''}<button class="ghost" data-act="all" ${busy ? 'disabled' : ''}>Все инструменты</button></div>`
    },
    act(a, arg) {
      if (a === 'open') open(+arg)
      if (a === 'run') run(focus, arg)
      if (a === 'all' && !busy) { focus = null; ctx.refresh(); ctx.reframe() }
      if (a === 'nextprop') open(PROPS.findIndex(p => !done[p.id]))
    },
  }
}
