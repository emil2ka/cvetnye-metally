// Руда: 2,5 т на тонну чугуна против 200 т на тонну меди.
import { THREE, MAT_Y, V, add, group, rbox, solid, castMetal, cuttingMat, decal, ingot, contact, rng, clamp, tween, ease } from './kit.js'

// камень = 1 тонна руды
function rockGeo(seed, base, vein, share) {
  const g = new THREE.IcosahedronGeometry(0.34, 1)
  const p = g.attributes.position
  const hash = (x, y, z) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 13.7) * 43758.5453
    return s - Math.floor(s)
  }
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const k = 0.74 + hash(Math.round(x * 90), Math.round(y * 90), Math.round(z * 90)) * 0.5
    p.setXYZ(i, x * k, y * k * 0.86, z * k)
  }
  g.computeVertexNormals()
  const r = rng(seed), col = []
  for (let f = 0; f < p.count; f += 3) {
    const c = new THREE.Color(r() < share ? vein[r() * vein.length | 0] : base[r() * base.length | 0])
    for (let j = 0; j < 3; j++) col.push(c.r, c.g, c.b)
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  return g
}

export function oreStation(ctx) {
  const root = group(null)
  cuttingMat(root, 19, 12, '#12755a', 'РУДА · 1 КАМЕНЬ = 1 ТОННА')
  const IRON = V(-5.6, 0, -0.9), COP = V(2.7, 0, -0.9)

  const plate = (x, w, d) => {
    add(root, rbox(w, 0.2, d, 0.08), castMetal('#6f7780', 0.5), x, MAT_Y + 0.1, -0.9)
    contact(root, w * 1.2, d * 1.25, 0.5, MAT_Y + 0.004).position.set(x, MAT_Y + 0.004, -0.9)
  }
  plate(IRON.x, 3.6, 3.2)
  plate(COP.x, 7.2, 6.2)

  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.2, flatShading: true })
  const r = rng(5)
  const base = MAT_Y + 0.2 + 0.25

  // позиции кучи: слои кольцами
  const heap = []
  const layers = [[2.85, 78], [2.4, 54], [1.9, 36], [1.4, 20], [0.9, 9], [0.4, 3]]
  layers.forEach(([R, n], l) => {
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + l, rad = R * Math.sqrt((i + 0.5) / n)
      heap.push({
        p: V(COP.x + Math.cos(a) * rad + (r() - 0.5) * 0.18, base + l * 0.52 + (r() - 0.5) * 0.1, COP.z + Math.sin(a) * rad * 0.9 + (r() - 0.5) * 0.18),
        rot: new THREE.Euler(r() * 6, r() * 6, r() * 6), s: 0.9 + r() * 0.28,
      })
    }
  })
  const iron = [
    { p: V(IRON.x - 0.5, base + 0.14, IRON.z + 0.1), rot: new THREE.Euler(0.4, 1, 0.2), s: 1.55 },
    { p: V(IRON.x + 0.55, base + 0.14, IRON.z - 0.3), rot: new THREE.Euler(2, 0.3, 1), s: 1.5 },
    { p: V(IRON.x + 0.3, base + 0.02, IRON.z + 0.8), rot: new THREE.Euler(1, 2, 0.5), s: 1.1 },
  ]
  const mk = (geo, list) => {
    const m = new THREE.InstancedMesh(geo, mat, list.length)
    m.castShadow = m.receiveShadow = true
    m.frustumCulled = false
    root.add(m)
    return m
  }
  const cm = mk(rockGeo(3, ['#7a6455', '#665245', '#8f7766'], ['#3d8f7a', '#56a48c', '#b8774e'], 0.24), heap)
  const im = mk(rockGeo(8, ['#6a5752', '#544541', '#7f6a60'], ['#a4503a', '#bd6a42', '#8c4030'], 0.45), iron)

  const o = new THREE.Object3D()
  const place = (mesh, i, it, k) => {
    o.position.copy(it.p); o.position.y += (1 - k * k) * 8
    if (k > 0.86) o.position.y += Math.sin((k - 0.86) / 0.14 * Math.PI) * 0.09
    o.rotation.set(it.rot.x + (1 - k) * 4, it.rot.y, it.rot.z + (1 - k) * 3)
    o.scale.setScalar(k > 0 ? it.s : 0)
    o.updateMatrix(); mesh.setMatrixAt(i, o.matrix)
  }
  let filled = !!ctx.state.ore, busy = false, cu = filled ? 200 : 0, fe = filled ? 2.5 : 0
  const setAll = k => {
    heap.forEach((h, i) => place(cm, i, h, k)); iron.forEach((h, i) => place(im, i, h, k))
    cm.instanceMatrix.needsUpdate = im.instanceMatrix.needsUpdate = true
  }
  setAll(filled ? 1 : 0)

  // готовый металл
  const make = (x, key, m, text) => {
    const g = ingot(key, { len: 2, h: 0.62, depth: 1.05, mat: m, label: null })
    g.position.set(x, MAT_Y, 3.35); root.add(g)
    const t = decal([text], { width: 2.9, weight: 700 })
    t.position.set(x, MAT_Y + 0.006, 4.65); root.add(t)
  }
  make(IRON.x, 'Fe', castMetal('#777a82', 0.46), '1 т ЧУГУНА')
  make(COP.x, 'Cu', undefined, '1 т МЕДИ')

  const lab = (pos, text) => ctx.label(root, pos, text, 'big', () => cu > 0 || fe > 0)
  const lFe = lab(V(IRON.x, 1.9, IRON.z), () => `${fe.toFixed(1).replace('.', ',')} т руды`)
  const lCu = lab(V(COP.x, 4.2, COP.z), () => `${Math.round(cu)} т руды`)

  async function pour() {
    if (busy) return
    busy = true; filled = false; cu = fe = 0; setAll(0); ctx.refresh()
    const total = 3.8, n = heap.length
    await tween(total, k => {
      const t = k * total
      let landed = 0
      heap.forEach((h, i) => {
        const q = clamp((t - 0.35 - i / n * 2.7) / 0.65)
        place(cm, i, h, q); if (q >= 1) landed++
      })
      let f = 0
      iron.forEach((h, i) => {
        const q = clamp((t - i * 0.25) / 0.65)
        place(im, i, h, q); if (q >= 1) f += i < 2 ? 1 : 0.5
      })
      cu = landed; fe = f
      cm.instanceMatrix.needsUpdate = im.instanceMatrix.needsUpdate = true
    }, ease.lin)
    cu = n; fe = 2.5; busy = false; filled = true
    ctx.state.ore = true; ctx.save(); ctx.refresh()
  }

  return {
    root,
    nav: 'Руда',
    accent: '#12755a',
    view: () => ({ x: -0.5, z: 0.45, y: 0.8, w: 16.4, d: 10, h: 2.6, el: 50, pw: 14.3 }),
    done: () => !!ctx.state.ore,
    card() {
      return `<p class="eyebrow">Теория · руда</p><h2>Почему цветные металлы дороже?</h2>
        <p>Цветные — это все металлы и сплавы, <b>кроме железа</b> и сплавов на его основе. Их выпускают гораздо меньше, чем сталей и чугунов.</p>
        <p>Сравни, сколько руды нужно на одну тонну металла.</p>
        <div class="row"><button data-act="pour" ${busy ? 'disabled' : ''}>${busy ? 'Сыплется…' : filled ? 'Насыпать ещё раз' : 'Насыпать руду'}</button></div>
        ${filled ? `<div class="facts"><div><b>2,0–2,5 т</b><span>железной руды на 1 т чугуна</span></div><div><b>до 200 т</b><span>медной руды на 1 т меди</span></div></div>
          <p class="ok">Медной руды нужно в 80–100 раз больше. Цветные металлы реже встречаются в природе, руды у них бедные, а примеси других металлов усложняют производство.</p>
          <div class="row"><button data-act="next">К весам →</button></div>` : ''}`
    },
    act(a) { if (a === 'pour') pour() },
    labels: [lFe, lCu],
  }
}
