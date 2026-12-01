// Общий набор: анимации, текстуры, материалы, заготовки стола.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { METALS } from './data.js'

export { THREE }
export const MAT_Y = 0.12
export const FD = '"Unbounded Variable", sans-serif'
export const FB = '"Golos Text Variable", sans-serif'
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a, b, k) => a + (b - a) * k
export const num = (v, d = 1) => v.toFixed(d).replace('.', ',')

export function rng(seed = 1) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/* ── анимации ───────────────────────────── */
const tweens = new Set()
export const ease = {
  io: k => k * k * k * (k * (k * 6 - 15) + 10),
  out: k => 1 - (1 - k) ** 3,
  in: k => k * k * k,
  lin: k => k,
  back: k => 1 + 2.5 * (k - 1) ** 3 + 1.5 * (k - 1) ** 2,
}
export function tween(dur, fn, e = ease.io, tag) {
  return new Promise(res => tweens.add({ t: 0, dur: Math.max(dur, 1e-4), fn, e, tag, res }))
}
export const wait = s => tween(s, () => {}, ease.lin)
export function cancel(tag) {
  for (const a of tweens) if (a.tag === tag) { tweens.delete(a); a.res(false) }
}
export function stepTweens(dt) {
  for (const a of [...tweens]) {
    if (!tweens.has(a)) continue
    a.t += dt
    const k = Math.min(1, a.t / a.dur)
    a.fn(a.e(k), k)
    if (k >= 1) { tweens.delete(a); a.res(true) }
  }
}
// полёт по дуге
export function fly(obj, to, dur = 0.8, up = 1.6) {
  const from = obj.position.clone()
  return tween(dur, k => {
    obj.position.lerpVectors(from, to, k)
    obj.position.y += Math.sin(Math.PI * k) * up
  })
}

/* ── текстуры ───────────────────────────── */
export function canvasTex(w, h, draw, { srgb = true, repeat } = {}) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const g = c.getContext('2d')
  draw(g, w, h)
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat) }
  t.userData.redraw = () => { g.clearRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true }
  return t
}

let _brush, _grain, _soft
const brush = () => _brush ||= canvasTex(512, 512, (g, w, h) => {
  const r = rng(7)
  g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 2600; i++) {
    const v = 165 + r() * 90 | 0
    g.strokeStyle = `rgba(${v},${v},${v},.45)`
    g.lineWidth = 0.6 + r() * 1.6
    const y = r() * h, x = r() * w, l = 30 + r() * 220
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (r() - 0.5) * 3); g.stroke()
    g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w + l, y); g.stroke()
  }
}, { srgb: false, repeat: [0.7, 0.7] })
const grain = () => _grain ||= canvasTex(256, 256, (g, w, h) => {
  const r = rng(19)
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 2200; i++) {
    const v = 90 + r() * 80 | 0
    g.fillStyle = `rgba(${v},${v},${v},.55)`
    g.beginPath(); g.arc(r() * w, r() * h, 0.6 + r() * 3, 0, 7); g.fill()
  }
}, { srgb: false, repeat: [1.4, 1.4] })
const soft = () => _soft ||= canvasTex(128, 128, g => {
  const gr = g.createRadialGradient(64, 64, 6, 64, 64, 63)
  gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(0.55, 'rgba(0,0,0,.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128)
})

/* ── материалы ──────────────────────────── */
const cache = new Map()
export function metal(color, rough = 0.3, extra) {
  const make = () => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: rough, roughnessMap: brush(), envMapIntensity: 1.12, ...extra })
  if (extra) return make()
  const key = color + rough
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key)
}
export const metalOf = key => metal(METALS[key].color, METALS[key].rough)
export const castMetal = (color, rough) => new THREE.MeshStandardMaterial({ color, metalness: 0.95, roughness: rough, bumpMap: grain(), bumpScale: 0.8 })
export const solid = (color, rough = 0.55, extra) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra })
export const glass = (color = '#dff1ff', opacity = 0.22) => new THREE.MeshPhysicalMaterial({
  color, transparent: true, opacity, roughness: 0.04, metalness: 0, clearcoat: 1, depthWrite: false, envMapIntensity: 1.6,
})

/* ── меши ───────────────────────────────── */
export function add(parent, geo, mat, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat)
  m.position.set(x, y, z)
  m.castShadow = shadow; m.receiveShadow = true
  parent.add(m)
  return m
}
export const group = (parent, x = 0, y = 0, z = 0) => {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  parent?.add(g)
  return g
}
export const rbox = (w, h, d, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.05, h / 2.05, d / 2.05))
export const cyl = (rt, rb, h, s = 40) => new THREE.CylinderGeometry(rt, rb, h, s)
export const lathe = (pts, s = 48) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), s)

export function contact(parent, w, d, op = 0.5, y = 0.005) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: soft(), transparent: true, opacity: op, depthWrite: false }))
  m.rotation.x = -Math.PI / 2
  m.position.y = y
  parent.add(m)
  return m
}

export function ingotGeo(len, h, depth) {
  const b = 0.06, hb = depth / 2 - b, ht = depth * 0.37 - b
  const s = new THREE.Shape()
  s.moveTo(-hb, b); s.lineTo(hb, b); s.lineTo(ht, h - b); s.lineTo(-ht, h - b); s.closePath()
  const g = new THREE.ExtrudeGeometry(s, { depth: len - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 4 })
  g.translate(0, 0, -(len - 2 * b) / 2)
  g.rotateY(Math.PI / 2)
  return toCreasedNormals(g, Math.PI / 4.5)
}

// надпись, лежащая на плоскости
export function decal(lines, { width = 4, color = '#fff6e4', weight = 700, font = FD, opacity = 1, lh = 1.12, align = 'center', spacing = 0 } = {}) {
  const S = 150
  const m = document.createElement('canvas').getContext('2d')
  m.font = `${weight} ${S}px ${font}`
  if (spacing) m.letterSpacing = `${spacing}px`
  const cw = Math.ceil(Math.max(...lines.map(l => m.measureText(l).width))) + 40
  const ch = Math.ceil(lines.length * S * lh) + 30
  const k = Math.min(1, 4096 / cw)
  const tex = canvasTex(Math.ceil(cw * k), Math.ceil(ch * k), g => {
    g.scale(k, k)
    g.font = m.font
    if (spacing) g.letterSpacing = `${spacing}px`
    g.fillStyle = color; g.textBaseline = 'middle'; g.textAlign = align
    const x = align === 'center' ? cw / 2 : 20
    lines.forEach((l, i) => g.fillText(l, x, 15 + S * lh * (i + 0.52)))
  })
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, width * ch / cw),
    new THREE.MeshStandardMaterial({ map: tex, transparent: true, opacity, roughness: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
  )
  mesh.rotation.x = -Math.PI / 2
  mesh.receiveShadow = true
  return mesh
}

export function stamp(text, w, color = 'rgba(20,16,12,.55)') {
  const tex = canvasTex(256, 128, g => {
    g.font = `800 78px ${FD}`; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillStyle = 'rgba(255,255,255,.5)'; g.fillText(text, 130, 68)
    g.fillStyle = color; g.fillText(text, 128, 65)
  })
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2),
    new THREE.MeshStandardMaterial({ map: tex, transparent: true, metalness: 0.4, roughness: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }))
  m.rotation.x = -Math.PI / 2
  return m
}

// слиток: внешняя группа стоит на месте, внутренняя (body) приподнимается при наведении
export function ingot(key, { len = 1.7, h = 0.55, depth = 0.9, mat, label = key } = {}) {
  const g = new THREE.Group()
  const body = group(g)
  add(body, ingotGeo(len, h, depth), mat || metalOf(key))
  if (label) { const s = stamp(label, Math.min(len * 0.55, 0.95)); s.position.y = h + 0.004; body.add(s) }
  contact(g, len * 1.35, depth * 1.7, 0.55)
  g.userData.body = body
  return g
}

export function sampleCube(key, s = 0.9, label = true) {
  const g = new THREE.Group()
  const body = group(g)
  const geo = rbox(s, s, s, s * 0.09); geo.translate(0, s / 2, 0)
  add(body, geo, metalOf(key))
  if (label) { const t = stamp(key === 'Bz' ? 'Бр' : key, s * 0.9); t.position.y = s + 0.004; body.add(t) }
  contact(g, s * 1.7, s * 1.7, 0.5)
  g.userData.body = body
  return g
}

/* ── кристаллы (кремний, сурьма) ────────── */
export function crystals(parent, key, n = 7, size = 0.42, seed = 3) {
  const r = rng(seed)
  const mat = metal(METALS[key].color, METALS[key].rough, { flatShading: true, roughnessMap: null })
  for (let i = 0; i < n; i++) {
    const s = size * (0.55 + r() * 0.65)
    const m = add(parent, new THREE.DodecahedronGeometry(s, 0), mat, (r() - 0.5) * 1.0, s * 0.62, (r() - 0.5) * 0.55)
    m.rotation.set(r() * 3, r() * 3, r() * 3)
    m.scale.y = 0.75
  }
}

/* ── коврик и стол ──────────────────────── */
function roundRect(w, d, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -d / 2
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d)
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r)
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y)
  return s
}

export function cuttingMat(parent, w, d, color, tag) {
  const P = 100
  const tex = canvasTex(w * P, d * P, (g, W, H) => {
    const r = rng(w * 31 + d)
    g.fillStyle = color; g.fillRect(0, 0, W, H)
    const glow = g.createRadialGradient(W * 0.42, H * 0.4, 60, W / 2, H / 2, W * 0.66)
    glow.addColorStop(0, 'rgba(255,255,255,.09)'); glow.addColorStop(1, 'rgba(0,0,0,.2)')
    g.fillStyle = glow; g.fillRect(0, 0, W, H)
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'
      g.fillRect(r() * W, r() * H, 2, 2)
    }
    const m = 0.55 * P
    const line = (x1, y1, x2, y2, a, lw = 2) => {
      g.strokeStyle = `rgba(255,246,228,${a})`; g.lineWidth = lw
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke()
    }
    for (let i = 0, x = m; x <= W - m + 1; x += P / 2, i++) line(x, m, x, H - m, i % 2 ? 0.05 : 0.13)
    for (let i = 0, y = m; y <= H - m + 1; y += P / 2, i++) line(m, y, W - m, y, i % 2 ? 0.05 : 0.13)
    g.strokeStyle = 'rgba(255,246,228,.5)'; g.lineWidth = 3; g.strokeRect(m, m, W - 2 * m, H - 2 * m)
    g.fillStyle = 'rgba(255,246,228,.6)'; g.font = `500 19px ${FB}`; g.textAlign = 'center'
    for (let i = 0, x = m; x <= W - m + 1; x += P / 10, i++) {
      const L = i % 10 === 0 ? 20 : i % 5 === 0 ? 14 : 8
      line(x, m - L, x, m, 0.5, 1.5)
      if (i % 10 === 0) g.fillText(i / 10, x, m - 26)
    }
    for (let i = 0, y = H - m; y >= m - 1; y -= P / 10, i++) {
      const L = i % 10 === 0 ? 20 : i % 5 === 0 ? 14 : 8
      line(m - L, y, m, y, 0.5, 1.5)
      if (i % 10 === 0 && i) g.fillText(i / 10, m - 34, y + 6)
    }
    for (const a of [30, 45, 60]) {
      const t = a * Math.PI / 180, L = Math.min((W - 2 * m) / Math.cos(t), (H - 2 * m) / Math.sin(t))
      line(m, H - m, m + Math.cos(t) * L, H - m - Math.sin(t) * L, 0.1, 2)
    }
    g.textAlign = 'right'; g.font = `600 20px ${FD}`; g.fillStyle = 'rgba(255,246,228,.55)'
    g.fillText(tag, W - m, H - m + 32)
  })
  const shape = roundRect(w, d, 0.45)
  const top = new THREE.ShapeGeometry(shape, 8)
  const p = top.attributes.position, uv = top.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / d + 0.5)
  top.rotateX(-Math.PI / 2)
  add(parent, top, solid('#ffffff', 0.82, { map: tex, envMapIntensity: 0.35 }), 0, MAT_Y, 0, false)
  const side = new THREE.ExtrudeGeometry(shape, { depth: MAT_Y - 0.002, bevelEnabled: false, curveSegments: 8 })
  side.rotateX(-Math.PI / 2)
  add(parent, side, solid(new THREE.Color(color).multiplyScalar(0.6), 0.7))
  contact(parent, w * 1.16, d * 1.22, 0.55, 0.004)
}

export function woodTable(scene, length) {
  const tex = canvasTex(1024, 1024, (g, W, H) => {
    const r = rng(11)
    for (let p = 0; p < 4; p++) {
      const y = p * 256, l = 38 + r() * 9
      g.fillStyle = `hsl(27 44% ${l}%)`; g.fillRect(0, y, W, 256)
      for (let i = 0; i < 90; i++) {
        const yy = y + r() * 256, a = 4 + r() * 14, f = 1 + (r() * 3 | 0), ph = r() * 6
        g.strokeStyle = `hsla(22 48% ${r() > 0.6 ? l + 14 : l - 15}% / ${0.12 + r() * 0.3})`
        g.lineWidth = 0.7 + r() * 3
        g.beginPath()
        for (let x = 0; x <= W; x += 16) {
          const v = yy + Math.sin(x / W * Math.PI * 2 * f + ph) * a
          x ? g.lineTo(x, v) : g.moveTo(x, v)
        }
        g.stroke()
      }
      g.fillStyle = 'rgba(40,18,6,.55)'; g.fillRect(0, y, W, 4)
      g.fillRect((r() * W) | 0, y, 4, 256)
    }
  }, { repeat: [length / 16, 5] })
  const m = add(scene, new THREE.PlaneGeometry(length, 80), solid('#ffffff', 0.58, { map: tex, envMapIntensity: 0.45 }), 0, 0, 0, false)
  m.rotation.x = -Math.PI / 2
  return m
}

/* ── студийное окружение для отражений ──── */
export function studioEnv(renderer) {
  const s = new THREE.Scene()
  const sky = new THREE.SphereGeometry(40, 48, 24)
  const p = sky.attributes.position, col = []
  const lo = new THREE.Color(0.34, 0.28, 0.25), mid = new THREE.Color(0.4, 0.38, 0.39), hi = new THREE.Color(0.6, 0.66, 0.8)
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / 40
    const c = t < 0 ? mid.clone().lerp(lo, Math.min(1, -t * 2.5)) : mid.clone().lerp(hi, t)
    col.push(c.r, c.g, c.b)
  }
  sky.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  s.add(new THREE.Mesh(sky, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })))
  const panel = (w, h, color, k, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }))
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m)
  }
  panel(16, 9, '#ffffff', 2.6, -3, 14, 3)
  panel(3, 15, '#ffe2c2', 4.2, -15, 6, 3)
  panel(4, 11, '#cfe0ff', 2.8, 15, 5, -2)
  panel(20, 3, '#ffffff', 2.2, 0, 6, -16)
  panel(12, 2.2, '#ffd9b0', 1.6, 2, 5, 17)
  panel(1.6, 1.6, '#ffffff', 9, 8, 11, 8)
  panel(30, 8, '#ffffff', 1.25, 0, 11, -13)   // отблеск на верхних гранях
  panel(26, 5, '#fff0dc', 1.5, -2, -5, 15)     // подсветка передних граней
  panel(7, 2.4, '#ffffff', 3, 7, -1, 14)
  const pm = new THREE.PMREMGenerator(renderer)
  const tex = pm.fromScene(s, 0.025).texture
  pm.dispose()
  return tex
}

/* ── настольные мелочи ──────────────────── */
export function pencil(parent, x, z, rot, color = '#f2b21d') {
  const g = group(parent, x, MAT_Y + 0.13, z); g.rotation.y = rot
  const b = add(g, cyl(0.13, 0.13, 3, 6), solid(color, 0.4)); b.rotation.z = Math.PI / 2
  const w = add(g, cyl(0.035, 0.13, 0.4, 6), solid('#e5bd8c', 0.8), -1.7); w.rotation.z = Math.PI / 2
  const t = add(g, cyl(0, 0.038, 0.13, 6), solid('#34343a', 0.3), -1.965); t.rotation.z = Math.PI / 2
  const f = add(g, cyl(0.135, 0.135, 0.22, 24), metal('#d9dce0', 0.3), 1.6); f.rotation.z = Math.PI / 2
  const e = add(g, cyl(0.125, 0.125, 0.22, 24), solid('#e56f7e', 0.8), 1.82); e.rotation.z = Math.PI / 2
  return g
}

export function ruler(parent, x, z, rot, len = 6) {
  const g = group(parent, x, MAT_Y, z); g.rotation.y = rot
  add(g, rbox(len, 0.07, 0.7, 0.03), metal('#cfd3d8', 0.32), 0, 0.037)
  const tex = canvasTex(len * 200, 140, (c, W) => {
    c.fillStyle = 'rgba(30,30,34,.75)'; c.font = `600 28px ${FB}`; c.textAlign = 'center'
    for (let i = 0; i <= len * 10; i++) {
      const px = 20 + i * (W - 40) / (len * 10)
      c.fillRect(px, 0, 2, i % 10 ? (i % 5 ? 26 : 38) : 56)
      if (i % 10 === 0) c.fillText(i / 10, px, 90)
    }
  })
  const m = add(g, new THREE.PlaneGeometry(len - 0.05, 0.66), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false }), 0, 0.074, 0, false)
  m.rotation.x = -Math.PI / 2
  return g
}

export function caliper(parent, x, z, rot) {
  const g = group(parent, x, MAT_Y, z); g.rotation.y = rot
  const steel = metal('#cdd2d8', 0.24)
  add(g, rbox(4.2, 0.12, 0.34, 0.03), steel, 0, 0.07)
  const jaw = (px, m) => {
    add(g, rbox(0.3, 0.14, 1.15, 0.03), m, px, 0.08, 0.7)
    add(g, rbox(0.18, 0.14, 0.55, 0.03), m, px, 0.08, -0.38)
  }
  jaw(-1.95, steel); jaw(-1.15, steel)
  add(g, rbox(1.05, 0.2, 0.5, 0.05), metal('#8d939b', 0.4), -0.75, 0.11)
  add(g, cyl(0.12, 0.12, 0.1, 24), metal('#e0b35a', 0.3), -0.45, 0.13, 0.34)
  return g
}

export function magnifier(parent, x, z, rot) {
  const g = group(parent, x, MAT_Y + 0.14, z); g.rotation.y = rot
  const rim = add(g, new THREE.TorusGeometry(0.85, 0.1, 20, 64), metal('#e0b35a', 0.25)); rim.rotation.x = Math.PI / 2
  add(g, cyl(0.84, 0.84, 0.04, 48), glass('#d9f0ff', 0.18), 0, 0, 0, false)
  const h = add(g, cyl(0.16, 0.19, 1.6, 24), solid('#3a2a22', 0.4), 1.72); h.rotation.z = Math.PI / 2
  const n = add(g, cyl(0.12, 0.12, 0.2, 24), metal('#e0b35a', 0.25), 0.95); n.rotation.z = Math.PI / 2
  return g
}
