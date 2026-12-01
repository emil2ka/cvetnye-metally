// Детали из сплавов и прозрачная модель машины.
import { THREE, add, group, rbox, cyl, lathe, solid, metal, stamp, tween, ease } from './kit.js'
import { ALLOYS } from './data.js'

const extr = (shape, depth, bevel = 0.04) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 24 })
  g.translate(0, 0, -depth / 2)
  return g
}
const shapeOf = pts => {
  const s = new THREE.Shape()
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
  s.closePath()
  return s
}

const BUILD = {
  brass(g, m) { // радиатор
    for (const x of [-0.92, 0.92]) add(g, rbox(0.34, 1.5, 0.52, 0.12), m, x, 0.78)
    for (let i = 0; i < 7; i++) { const t = add(g, cyl(0.055, 0.055, 1.6, 16), m, 0, 0.24 + i * 0.18); t.rotation.z = Math.PI / 2 }
    for (let i = 0; i < 13; i++) add(g, rbox(0.02, 1.2, 0.3, 0.006), m, -0.66 + i * 0.11, 0.78)
    add(g, cyl(0.12, 0.12, 0.22), m, -0.92, 1.62)
  },
  bronze(g, m) { // шестерня и втулка
    const s = new THREE.Shape(), N = 16
    for (let i = 0; i < N * 4; i++) {
      const a = (i + 0.5) / (N * 4) * Math.PI * 2, r = i % 4 < 2 ? 0.9 : 0.72
      i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    const hole = (x, y, r) => { const h = new THREE.Path(); h.absarc(x, y, r, 0, Math.PI * 2, true); s.holes.push(h) }
    hole(0, 0, 0.2)
    for (let i = 0; i < 5; i++) hole(Math.cos(i * 1.2566) * 0.45, Math.sin(i * 1.2566) * 0.45, 0.12)
    add(g, extr(s, 0.28), m, -0.25, 0.95)
    const b = add(g, lathe([[0.22, 0], [0.4, 0], [0.4, 0.65], [0.22, 0.65], [0.22, 0]]), m, 0.95, 0.02, 0.35)
    b.material = m
  },
  dural(g, m) { // самолёт
    const body = add(g, new THREE.CapsuleGeometry(0.2, 1.9, 10, 24), m, 0, 0.95); body.rotation.z = Math.PI / 2
    const wing = (pts, y) => { const w = add(g, extr(shapeOf(pts), 0.04, 0.02), m, 0, y); w.rotation.x = Math.PI / 2 }
    wing([[0.35, 0], [-0.35, 1.25], [-0.62, 1.25], [-0.3, 0], [-0.62, -1.25], [-0.35, -1.25]], 0.92)
    wing([[-0.8, 0], [-1.15, 0.55], [-1.3, 0.55], [-1.12, 0], [-1.3, -0.55], [-1.15, -0.55]], 0.98)
    add(g, extr(shapeOf([[-0.75, 0], [-1.2, 0.6], [-1.36, 0.6], [-1.18, 0]]), 0.05, 0.015), m, 0, 1.05)
    for (const z of [-0.55, 0.55]) { const e = add(g, cyl(0.11, 0.08, 0.38, 24), m, 0.05, 0.78, z); e.rotation.z = -Math.PI / 2 }
    add(g, cyl(0.03, 0.03, 0.75), solid('#22242a', 0.4), 0, 0.38)
    add(g, cyl(0.4, 0.45, 0.07), solid('#22242a', 0.4), 0, 0.035)
  },
  melchior(g, m) { // монета и ложка
    const coin = group(g, -0.45, 0.8, 0); coin.rotation.x = Math.PI / 2 - 0.25
    add(coin, cyl(0.72, 0.72, 0.13, 64), m)
    const rim = add(coin, new THREE.TorusGeometry(0.66, 0.045, 12, 64), m, 0, 0.07); rim.rotation.x = Math.PI / 2
    const t = stamp('20', 1.15); t.position.y = 0.072; coin.add(t)
    const sp = group(g, 0.8, 0.75, 0.1); sp.rotation.z = 1.2
    const bowl = add(sp, new THREE.SphereGeometry(0.32, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m.clone(), 0.55, 0)
    bowl.material.side = THREE.DoubleSide; bowl.scale.set(1.35, 0.6, 1)
    add(sp, rbox(1.25, 0.07, 0.15, 0.035), m, -0.45, -0.02)
    add(sp, rbox(0.4, 0.08, 0.24, 0.04), m, -0.95, -0.02)
  },
  nsilver(g, m) { // ключ
    const k = group(g, 0, 0.75, 0); k.rotation.z = 0.35
    add(k, new THREE.TorusGeometry(0.42, 0.14, 20, 48), m, -0.75, 0)
    add(k, rbox(1.45, 0.2, 0.16, 0.06), m, 0.35, 0)
    for (const [x, h] of [[0.55, 0.3], [0.8, 0.18], [1.0, 0.36]]) add(k, rbox(0.15, h, 0.14, 0.04), m, x, -0.1 - h / 2)
  },
  silumin(g, m) { // литой диск
    const w = group(g, 0, 0.98, 0); w.rotation.x = -0.12
    add(w, new THREE.TorusGeometry(0.82, 0.13, 20, 64), m)
    add(w, new THREE.TorusGeometry(0.66, 0.05, 12, 64), m, 0, 0, 0.08)
    for (let i = 0; i < 5; i++) {
      const arm = group(w); arm.rotation.z = i * Math.PI * 2 / 5
      for (const x of [-0.09, 0.09]) { const s = add(arm, rbox(0.1, 0.62, 0.14, 0.04), m, x, 0.42); s.rotation.z = -x * 0.55 }
    }
    const hub = add(w, cyl(0.24, 0.27, 0.24), m); hub.rotation.x = Math.PI / 2
    for (let i = 0; i < 5; i++) add(w, new THREE.SphereGeometry(0.035, 12, 8), solid('#22242a', 0.4), Math.cos(i * 1.2566 + 1.57) * 0.15, Math.sin(i * 1.2566 + 1.57) * 0.15, 0.13)
  },
  babbitt(g, m) { // вкладыши подшипника
    const s = new THREE.Shape()
    s.absarc(0, 0, 0.68, 0, Math.PI, false); s.lineTo(-0.45, 0); s.absarc(0, 0, 0.45, Math.PI, 0, true); s.closePath()
    const a = add(g, extr(s, 0.75), m, -0.55, 0.05); a.rotation.y = 0.5
    const b = add(g, extr(s, 0.75), m, 0.75, 0.74, 0.15); b.rotation.set(0, -0.5, Math.PI)
  },
}

export function product(alloy) {
  const g = new THREE.Group()
  BUILD[alloy.id](g, metal(alloy.color, alloy.rough))
  return g
}

export function car() {
  const root = new THREE.Group()
  const quiet = m => { m.castShadow = false; return m }
  const shell = shapeOf([[-3, 0.55], [3, 0.55], [3.05, 1.12], [1.9, 1.3], [1.0, 2.08], [-1.2, 2.08], [-2.2, 1.36], [-3, 1.24]])
  const geo = extr(shell, 2.2, 0.12)
  const skin = new THREE.MeshPhysicalMaterial({ color: '#bfe2ff', transparent: true, opacity: 0.13, roughness: 0.04, clearcoat: 1, depthWrite: false, envMapIntensity: 1.8 })
  quiet(add(root, geo, skin))
  root.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), new THREE.LineBasicMaterial({ color: '#e8f4ff', transparent: true, opacity: 0.3 })))

  const ghost = new THREE.MeshStandardMaterial({ color: '#9fb0c8', transparent: true, opacity: 0.26, roughness: 0.4, metalness: 0.3, depthWrite: false })
  const parts = Object.fromEntries(ALLOYS.map(a => [a.id, []]))
  const part = (id, g, x, y, z, keep) => {
    const m = quiet(add(root, g, ghost, x, y, z))
    m.userData.keep = keep
    parts[id].push(m)
    return m
  }

  // колёса: шины всегда, диски — силумин
  for (const x of [-1.95, 1.95]) for (const z of [-1.28, 1.28]) {
    add(root, new THREE.TorusGeometry(0.43, 0.19, 18, 40), solid('#191a1f', 0.75), x, 0.62, z)
    part('silumin', new THREE.TorusGeometry(0.25, 0.06, 12, 32), x, 0.62, z * 1.04)
    const hub = part('silumin', cyl(0.1, 0.1, 0.14, 20), x, 0.62, z * 1.04); hub.rotation.x = Math.PI / 2
    for (let i = 0; i < 3; i++) { const s = part('silumin', rbox(0.5, 0.07, 0.06, 0.025), x, 0.62, z * 1.04); s.rotation.z = i * Math.PI / 3 }
  }
  // радиатор — латунь
  for (const y of [0.62, 1.1]) part('brass', rbox(0.2, 0.14, 1.6, 0.05), 2.65, y, 0)
  for (let i = 0; i < 9; i++) part('brass', cyl(0.035, 0.035, 0.42, 10), 2.65, 0.86, -0.64 + i * 0.16)
  // двигатель
  part('silumin', rbox(1.05, 0.42, 0.95, 0.1), 1.65, 0.8, 0)
  for (const x of [1.32, 1.65, 1.98]) {
    part('silumin', cyl(0.15, 0.15, 0.14, 24), x, 1.06, 0)
    part('bronze', cyl(0.04, 0.04, 0.2, 10), x, 1.2, 0)
    const b = part('bronze', new THREE.TorusGeometry(0.11, 0.055, 12, 24), x, 1.36, 0); b.rotation.y = Math.PI / 2
  }
  const shaft = quiet(add(root, cyl(0.06, 0.06, 1.35, 12), metal('#8a9099', 0.35), 1.65, 0.5, 0.62)); shaft.rotation.z = Math.PI / 2
  for (const x of [1.2, 1.65, 2.1]) { const r = part('babbitt', new THREE.TorusGeometry(0.12, 0.065, 12, 28), x, 0.5, 0.62); r.rotation.y = Math.PI / 2 }
  // тормозные трубки — мельхиор
  const tube = pts => part('melchior', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 40, 0.045, 8), 0, 0, 0)
  tube([[1.1, 0.62, 0.45], [0.4, 0.55, 0.72], [-1.2, 0.55, 0.75], [-1.95, 0.62, 1.05]])
  tube([[1.1, 0.62, 0.45], [0.5, 0.55, 0.1], [-0.9, 0.55, -0.6], [-1.95, 0.62, -1.05]])
  tube([[1.1, 0.62, 0.45], [1.5, 0.62, 0.9], [1.95, 0.62, 1.05]])
  tube([[1.1, 0.62, 0.45], [1.1, 0.7, -0.6], [1.95, 0.62, -1.05]])
  // ключ и контакты — нейзильбер
  part('nsilver', new THREE.TorusGeometry(0.17, 0.06, 12, 28), 0.35, 1.55, -0.35)
  part('nsilver', rbox(0.5, 0.09, 0.07, 0.025), 0.68, 1.55, -0.35)
  part('nsilver', rbox(0.07, 0.14, 0.07, 0.02), 0.86, 1.46, -0.35)
  part('nsilver', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.95, 1.5, -0.35), new THREE.Vector3(1.2, 1.35, -0.55), new THREE.Vector3(1.6, 1.05, -0.5)]), 24, 0.03, 8), 0, 0, 0)
  // панели кузова — дюралюминий
  part('dural', rbox(2.0, 0.07, 2.0, 0.03), -0.1, 2.23, 0)
  const hood = part('dural', rbox(1.05, 0.07, 1.95, 0.03), 2.48, 1.36, 0); hood.rotation.z = -0.15
  const trunk = part('dural', rbox(0.7, 0.07, 1.95, 0.03), -2.6, 1.45, 0); trunk.rotation.z = 0.15
  for (const z of [-1.245, 1.245]) part('dural', rbox(2.0, 0.56, 0.05, 0.02), -0.15, 1.0, z)

  function activate(id, instant) {
    const a = ALLOYS.find(x => x.id === id)
    const panel = id === 'dural'
    const mat = new THREE.MeshStandardMaterial({ color: a.color, metalness: 1, roughness: a.rough, emissive: a.color, emissiveIntensity: 0.1, transparent: panel, opacity: panel ? 0.72 : 1 })
    for (const m of parts[id]) { m.material = mat; m.castShadow = true }
    if (!instant) tween(2.4, (e, k) => { mat.emissiveIntensity = 0.1 + Math.abs(Math.sin(k * Math.PI * 3)) * (1 - k) * 0.85 }, ease.lin)
  }
  return { root, activate }
}
