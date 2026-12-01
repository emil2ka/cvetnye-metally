// Тигель: собрать состав, расплавить, отлить — деталь встаёт на машину, строка пишется в бланк.
import { THREE, MAT_Y, V, FD, FB, add, group, rbox, cyl, lathe, solid, metal, metalOf, castMetal, canvasTex, cuttingMat, decal, ingot, crystals, contact, rng, tween, fly, wait, ease } from './kit.js'
import { METALS, ALLOYS, BASE } from './data.js'
import { product, car } from './products.js'

const F = V(-2.7, 0, -0.55)   // печь
const M = V(-2.7, 0, 2.85)    // изложница
const P = V(1.15, 0, 1.55)    // подставка для детали
const HOT = new THREE.Color('#ff6a12')

export function meltStation(ctx) {
  const root = group(null)
  cuttingMat(root, 21, 12, '#223246', 'ПЛАВКА · СПЛАВЫ ЦВЕТНЫХ МЕТАЛЛОВ')
  const found = ctx.state.alloys

  /* металлы слева */
  const shelf = {}
  BASE.forEach((k, i) => {
    const x = -8.85 + (i % 2) * 2.15, z = -3.1 + (i >> 1) * 1.95
    let g
    if (k === 'Si' || k === 'Sb') {
      g = new THREE.Group()
      const body = group(g)
      add(body, rbox(1.55, 0.14, 0.95, 0.05), solid('#e9dfcb', 0.5), 0, 0.07)
      const c = group(body, 0, 0.12, 0); crystals(c, k, 8, 0.27, k === 'Si' ? 3 : 12)
      contact(g, 2.1, 1.5, 0.5)
      g.userData.body = body
    } else g = ingot(k, { len: 1.5, h: 0.48, depth: 0.82 })
    g.position.set(x, MAT_Y, z)
    root.add(g)
    const ring = add(root, new THREE.TorusGeometry(0.98, 0.055, 12, 64), new THREE.MeshBasicMaterial({ color: '#ffc43d' }), x, MAT_Y + 0.04, z, false)
    ring.rotation.x = Math.PI / 2; ring.scale.y = 0.72; ring.visible = false
    const nm = decal([METALS[k].name], { width: METALS[k].name.length * 0.18 + 0.1, weight: 600 })
    nm.position.set(x, MAT_Y + 0.008, z + 0.84); root.add(nm)
    ctx.pick(root, g, { tip: `${METALS[k].name} — в тигель`, onClick: () => toggle(k) })
    shelf[k] = { g, ring }
  })

  /* печь и тигель */
  const bricks = canvasTex(512, 256, (g, W, H) => {
    const r = rng(2)
    g.fillStyle = '#d9c7b0'; g.fillRect(0, 0, W, H)
    for (let y = 0; y < 8; y++) for (let x = -1; x < 8; x++) {
      g.fillStyle = `hsl(${14 + r() * 10} ${52 + r() * 12}% ${40 + r() * 14}%)`
      g.fillRect(x * 64 + (y % 2) * 32 + 3, y * 32 + 3, 58, 26)
    }
  }, { repeat: [4, 1] })
  add(root, lathe([[0, 0.02], [1.6, 0.02], [1.6, 1.05], [1.5, 1.2], [1.18, 1.2], [1.08, 1.08], [1.04, 0.22], [0, 0.22]], 64), solid('#ffffff', 0.85, { map: bricks, side: THREE.DoubleSide }), F.x, MAT_Y, F.z)
  const emberMat = new THREE.MeshStandardMaterial({ color: '#2a140a', emissive: HOT, emissiveIntensity: 0.35 })
  const ember = add(root, new THREE.CircleGeometry(1.02, 40), emberMat, F.x, MAT_Y + 0.24, F.z, false)
  ember.rotation.x = -Math.PI / 2
  contact(root, 5, 4.4, 0.55).position.set(F.x, MAT_Y + 0.006, F.z)
  const light = new THREE.PointLight('#ff7a22', 0, 10, 1.6)
  light.position.set(F.x, 2.4, F.z + 0.4); root.add(light)

  const HOME = V(F.x, 0.48, F.z)
  const pot = group(root, HOME.x, HOME.y, HOME.z)
  add(pot, lathe([[0, 0], [0.55, 0], [0.8, 0.25], [0.9, 1.02], [1.0, 1.08], [0.93, 1.14], [0.78, 1.08], [0.7, 0.3], [0, 0.2]], 64), castMetal('#3a3634', 0.62))
  const liqMat = new THREE.MeshStandardMaterial({ color: '#3a1a08', emissive: HOT, emissiveIntensity: 2.2, roughness: 0.35 })
  const liquid = add(pot, new THREE.CircleGeometry(0.78, 40), liqMat, 0, 0.94, 0, false)
  liquid.rotation.x = -Math.PI / 2; liquid.visible = false
  ctx.pick(root, pot, { tip: 'Плавить', onClick: () => melt(), lift: 0 })

  /* изложница */
  const iron = castMetal('#2f333b', 0.55)
  add(root, rbox(2.6, 0.22, 1.6, 0.07), iron, M.x, MAT_Y + 0.12, M.z)
  for (const [w, d, x, z] of [[2.6, 0.24, 0, -0.68], [2.6, 0.24, 0, 0.68], [0.24, 1.2, -1.18, 0], [0.24, 1.2, 1.18, 0]]) add(root, rbox(w, 0.36, d, 0.08), iron, M.x + x, MAT_Y + 0.36, M.z + z)
  contact(root, 3.6, 2.6, 0.5).position.set(M.x, MAT_Y + 0.007, M.z)
  const castMat = new THREE.MeshStandardMaterial({ color: '#3a1a08', emissive: HOT, emissiveIntensity: 2, metalness: 0.2, roughness: 0.35 })
  const fillGeo = rbox(2.08, 0.3, 1.08, 0.07); fillGeo.translate(0, 0.15, 0)
  const cast = add(root, fillGeo, castMat, M.x, MAT_Y + 0.23, M.z)
  cast.visible = false

  const streamMat = new THREE.MeshStandardMaterial({ color: '#ff9a30', emissive: '#ff7a14', emissiveIntensity: 2.4 })
  const stream = add(root, cyl(0.085, 0.06, 1, 14), streamMat, M.x, 1.2, M.z, false)
  stream.visible = false

  /* искры */
  const N = 110, pos = new Float32Array(N * 3), vel = [], rs = rng(31)
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffd27a', size: 0.085, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))
  sparks.visible = false; sparks.frustumCulled = false; root.add(sparks)
  let spark = null
  const burst = (i, o) => {
    pos[i * 3] = o.x + (rs() - 0.5) * 0.7; pos[i * 3 + 1] = o.y; pos[i * 3 + 2] = o.z + (rs() - 0.5) * 0.6
    vel[i] = V((rs() - 0.5) * 2.2, 1.2 + rs() * 3, (rs() - 0.5) * 2.2)
  }
  const sparkAt = o => {
    spark = o; sparks.visible = !!o
    if (o) for (let i = 0; i < N; i++) { burst(i, o); pos[i * 3 + 1] += rs() }
  }

  /* подставка и полка с готовыми деталями */
  add(root, cyl(1.35, 1.45, 0.22, 64), solid('#e9dfcb', 0.4), P.x, MAT_Y + 0.11, P.z)
  add(root, new THREE.TorusGeometry(1.2, 0.035, 10, 72), metal('#ffc457', 0.25), P.x, MAT_Y + 0.23, P.z).rotation.x = Math.PI / 2
  contact(root, 4, 3.6, 0.45).position.set(P.x, MAT_Y + 0.006, P.z)
  const stage = group(root, P.x, MAT_Y + 0.23, P.z)
  const slotX = i => -4.7 + i * 1.95
  const onShelf = {}
  ALLOYS.forEach((a, i) => {
    add(root, cyl(0.7, 0.76, 0.14, 40), solid('#394c66', 0.5), slotX(i), MAT_Y + 0.07, -4.4)
    const nm = decal([a.name], { width: a.name.length * 0.15 + 0.1, weight: 600, color: '#ffe2ae' })
    nm.position.set(slotX(i), MAT_Y + 0.008, -3.4); root.add(nm)
  })
  function putOnShelf(a, anim) {
    if (onShelf[a.id]) return
    const g = group(root, slotX(ALLOYS.indexOf(a)), MAT_Y + 0.14, -4.4)
    g.add(product(a))
    g.scale.setScalar(anim ? 0.001 : 0.55)
    if (anim) tween(0.6, k => g.scale.setScalar(0.55 * k), ease.back)
    onShelf[a.id] = g
    ctx.pick(root, g, { tip: a.name, onClick: () => { if (!busy) { show = a; msg = ''; display(a); ctx.refresh() } } })
  }

  /* машина */
  const auto = car()
  auto.root.position.set(6.6, MAT_Y, 0.15); auto.root.rotation.y = -0.34; auto.root.scale.setScalar(0.83)
  root.add(auto.root)
  contact(auto.root, 8.2, 4.2, 0.5)
  let carText = ''
  ctx.label(root, V(6.6, 0.15, 2.25), () => carText, 'tag', () => !!carText)

  /* бланк */
  const sheet = canvasTex(1100, 620, (g, W, H) => {
    g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, W, H)
    g.fillStyle = '#1d1a16'; g.font = `700 38px ${FD}`; g.textAlign = 'center'; g.fillText('СПЛАВЫ ЦВЕТНЫХ МЕТАЛЛОВ', W / 2, 62)
    g.textAlign = 'left'
    ALLOYS.forEach((a, i) => {
      const y = 100 + i * 70
      g.strokeStyle = 'rgba(30,26,22,.25)'; g.lineWidth = 2; g.strokeRect(36, y, W - 72, 70)
      g.beginPath(); g.moveTo(400, y); g.lineTo(400, y + 70); g.stroke()
      g.font = `600 32px ${FB}`; g.fillStyle = found[a.id] ? '#1d1a16' : 'rgba(30,26,22,.3)'
      g.fillText(`${i + 1}. ${a.name}`, 58, y + 46)
      if (found[a.id]) { g.font = `500 28px ${FB}`; g.fillStyle = '#1f4fc4'; g.fillText(a.comp, 424, y + 45) }
    })
  })
  const paper = add(root, new THREE.PlaneGeometry(5.5, 3.1), solid('#ffffff', 0.9, { map: sheet, envMapIntensity: 0.4 }), 6.4, MAT_Y + 0.02, 3.75, false)
  paper.rotation.set(-Math.PI / 2, 0, 0.045)
  contact(root, 6.4, 3.9, 0.35).position.set(6.45, MAT_Y + 0.006, 3.8)

  /* логика */
  let sel = [], busy = false, msg = '', good = true, show = null, current = null
  const bits = {}

  function display(a, anim) {
    if (current) stage.remove(current)
    current = group(stage)
    current.add(product(a))
    if (anim) {
      current.scale.setScalar(0.001)
      const g = current
      tween(0.9, k => { g.scale.setScalar(Math.max(0.001, k)); g.position.y = (1 - k) * -0.4 }, ease.back)
    }
    carText = `На машине: ${a.car}`
  }

  async function toggle(k) {
    if (busy) return
    msg = ''; show = null; carText = ''
    ctx.panTo(-3.9)
    const { g, ring } = shelf[k]
    if (sel.includes(k)) {
      sel = sel.filter(x => x !== k); ring.visible = false
      const b = bits[k]; delete bits[k]
      ctx.refresh()
      if (b) { root.attach(b); await fly(b, V(g.position.x, 0.5, g.position.z), 0.5, 2); root.remove(b) }
    } else {
      if (sel.length >= 3) { good = false; msg = 'В этих сплавах не больше трёх металлов из списка.'; ctx.refresh(); return }
      sel.push(k); ring.visible = true
      const b = add(root, new THREE.DodecahedronGeometry(0.3, 0), metal(METALS[k].color, METALS[k].rough, { flatShading: true, roughnessMap: null }), g.position.x, 0.6, g.position.z)
      bits[k] = b
      ctx.refresh()
      const i = sel.length - 1
      await fly(b, V(F.x + (i - 1) * 0.42, 1.95, F.z + (i % 2) * 0.28), 0.65, 2.4)
      if (bits[k] !== b || !sel.includes(k)) return
      pot.attach(b)
      const y = b.position.y
      await tween(0.25, q => { b.position.y = y + (0.82 - y) * q }, ease.in)
    }
  }

  function clearSel() {
    for (const k of sel) { shelf[k].ring.visible = false; bits[k]?.removeFromParent(); delete bits[k] }
    sel = []
  }

  async function melt() {
    if (busy) return
    if (!sel.length) { good = false; msg = 'Сначала брось металлы в тигель.'; ctx.refresh(); return }
    busy = true; msg = ''; show = null; carText = ''; ctx.refresh()
    const parts = [...sel]
    const alloy = ALLOYS.find(a => a.parts.length === parts.length && a.parts.every(p => parts.includes(p)))
    ctx.panTo(-2.4)
    await wait(0.45)
    // нагрев
    liquid.visible = true; liquid.scale.setScalar(0.001); sparkAt(V(F.x, 1.55, F.z))
    liqMat.emissiveIntensity = 2.2
    await tween(1.5, k => {
      light.intensity = 26 * k; emberMat.emissiveIntensity = 0.35 + 2 * k
      liquid.scale.setScalar(Math.max(0.001, Math.min(1, k * 1.4)))
      for (const p of parts) if (bits[p]) bits[p].scale.setScalar(Math.max(0.001, 1 - k * 1.1))
    })
    clearSel()
    await wait(0.35)
    sparkAt(null)
    // перенос и разлив
    await tween(0.55, k => { pot.position.y = HOME.y + (2.35 - HOME.y) * k })
    await tween(0.75, k => { pot.position.z = F.z + (M.z - 1.35 - F.z) * k; pot.rotation.x = 1.26 * k })
    const lipY = pot.position.y - 0.56, floor = MAT_Y + 0.3
    castMat.color.set('#3a1a08'); castMat.emissive.copy(HOT); castMat.emissiveIntensity = 2; castMat.metalness = 0.2; castMat.roughness = 0.35
    stream.visible = true; cast.visible = true; cast.scale.y = 0.02; sparkAt(V(M.x, 0.7, M.z))
    await tween(1.35, k => {
      const len = (lipY - floor) * Math.min(1, k * 4)
      stream.scale.set(1 - Math.max(0, k - 0.75) * 3.4, len, 1 - Math.max(0, k - 0.75) * 3.4)
      stream.position.y = lipY - len / 2
      cast.scale.y = Math.max(0.02, k)
      liquid.scale.setScalar(Math.max(0.001, 1 - k))
      light.intensity = 26 - 14 * k
    }, ease.lin)
    stream.visible = false; liquid.visible = false; sparkAt(null)
    tween(0.9, k => { pot.position.z = M.z - 1.35 + (F.z - M.z + 1.35) * k; pot.rotation.x = 1.26 * (1 - k) })
      .then(() => tween(0.5, k => { pot.position.y = 2.35 + (HOME.y - 2.35) * k }))
    // остывание
    const target = new THREE.Color(alloy ? alloy.color : '#35302c')
    const from = castMat.color.clone()
    await tween(1.7, k => {
      castMat.color.lerpColors(from, target, Math.min(1, k * 1.5))
      castMat.emissiveIntensity = 2 * (1 - k) ** 2
      castMat.metalness = alloy ? 0.2 + 0.8 * k : 0.2
      castMat.roughness = alloy ? 0.35 + (alloy.rough - 0.35) * k : 0.35 + 0.6 * k
      light.intensity = 12 * (1 - k); emberMat.emissiveIntensity = 2.35 - 2 * k
    })
    if (alloy) {
      const fresh = !found[alloy.id]
      found[alloy.id] = true; ctx.save(); sheet.userData.redraw()
      display(alloy, true); auto.activate(alloy.id); putOnShelf(alloy, true)
      show = alloy; good = true
      ctx.panTo(3.6)
      msg = fresh ? 'Получилось! Строка записана в бланк.' : 'Этот сплав уже есть в бланке.'
    } else {
      good = false
      msg = parts.length === 1 ? 'Один металл — это ещё не сплав.'
        : ALLOYS.some(a => parts.every(p => a.parts.includes(p))) ? 'Почти: этому составу не хватает ещё одного металла.'
          : 'Получился бракованный слиток: такого сплава в бланке нет.'
    }
    busy = false; ctx.refresh()
    await wait(1.4)
    if (!busy) { await tween(0.4, k => { cast.scale.y = Math.max(0.02, 1 - k) }); if (!busy) cast.visible = false }
  }

  async function hint() {
    if (busy) return
    const a = ALLOYS.find(x => !found[x.id]) || ALLOYS[0]
    for (const k of [...sel]) if (!a.parts.includes(k)) await toggle(k)
    for (const k of a.parts) if (!sel.includes(k)) { toggle(k); await wait(0.22) }
    good = true; msg = `Это состав сплава «${a.name}». Жми «Плавить».`; ctx.refresh()
  }

  for (const a of ALLOYS) if (found[a.id]) { auto.activate(a.id, true); putOnShelf(a, false) }

  return {
    root,
    nav: 'Тигель',
    accent: '#223246',
    view: () => ({ x: 0.1, z: 0.05, y: 0.7, w: 20.2, d: 10.8, h: 2, el: 55, pw: 11.4, pp: -3.9 }),
    done: () => ALLOYS.every(a => found[a.id]),
    update(dt, t) {
      emberMat.color.setRGB(0.16 + Math.sin(t * 7) * 0.02, 0.07, 0.03)
      if (current) current.rotation.y += dt * 0.55
      if (spark) {
        for (let i = 0; i < N; i++) {
          const v = vel[i]
          v.y -= 6.5 * dt
          pos[i * 3] += v.x * dt; pos[i * 3 + 1] += v.y * dt; pos[i * 3 + 2] += v.z * dt
          if (pos[i * 3 + 1] < spark.y - 0.25 && v.y < 0) burst(i, spark)
        }
        sg.attributes.position.needsUpdate = true
      }
    },
    card() {
      const n = ALLOYS.filter(a => found[a.id]).length
      return `<p class="eyebrow">Задание 3 · сплавы</p><h2>Заполни таблицу: выплави семь сплавов</h2>
        <div class="chips metals">${BASE.map(k => `<button class="chip ${sel.includes(k) ? 'cur' : ''}" data-act="add" data-arg="${k}" ${busy ? 'disabled' : ''}><i style="--c:${METALS[k].color}"></i>${METALS[k].name}</button>`).join('')}</div>
        <div class="row"><button data-act="melt" ${busy || !sel.length ? 'disabled' : ''}>${busy ? 'Плавится…' : sel.length ? `Плавить: ${sel.join(' + ')}` : 'Плавить'}</button><button class="ghost" data-act="hint" ${busy ? 'disabled' : ''}>Подсказать</button></div>
        ${msg ? `<p class="${good ? 'ok' : 'bad'}">${msg}</p>` : ''}
        ${show ? `<div class="alloy"><h3>${show.name}</h3><dl><dt>Состав</dt><dd>${show.comp}</dd><dt>Свойства</dt><dd>${show.props}</dd><dt>Применение</dt><dd>${show.use}</dd></dl></div>` : ''}
        <div class="bar"><i style="width:${n / 7 * 100}%"></i></div><p class="soft">В бланке ${n} из 7</p>
        <div class="chips small">${ALLOYS.map(a => `<button class="chip ${found[a.id] ? 'on' : ''}" data-act="view" data-arg="${a.id}" ${found[a.id] && !busy ? '' : 'disabled'}>${a.name}</button>`).join('')}</div>
        ${n === 7 ? '<p class="ok">Таблица заполнена полностью.</p><div class="row"><button data-act="next">К тесту →</button></div>' : ''}`
    },
    act(a, arg) {
      if (a === 'add') toggle(arg)
      if (a === 'melt') melt()
      if (a === 'hint') hint()
      if (a === 'view') { show = ALLOYS.find(x => x.id === arg); msg = ''; display(show, true); ctx.refresh() }
    },
  }
}
