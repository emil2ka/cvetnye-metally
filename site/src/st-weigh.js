// Весы: взвесить образцы и разложить на лёгкие и тяжёлые.
import { THREE, MAT_Y, V, FD, add, group, rbox, cyl, solid, metal, castMetal, glass, canvasTex, cuttingMat, decal, sampleCube, contact, tween, fly, wait, ease, num } from './kit.js'
import { METALS, WEIGH, LIMIT } from './data.js'

export function weighStation(ctx) {
  const root = group(null)
  cuttingMat(root, 19, 12, '#b8442e', 'ПЛОТНОСТЬ · ОБРАЗЦЫ 10 см³')
  const SY = MAT_Y + 0.98 // верх чаши
  const SZ = -1.1

  // весы
  add(root, rbox(3.7, 0.62, 3.1, 0.18), solid('#ece5d8', 0.35), 0, MAT_Y + 0.33, SZ)
  add(root, cyl(0.5, 0.6, 0.18), metal('#aab0b8', 0.35), 0, MAT_Y + 0.72, SZ)
  add(root, cyl(1.28, 1.24, 0.14, 64), metal('#e6e9ee', 0.22), 0, MAT_Y + 0.9, SZ)
  contact(root, 4.8, 4.2, 0.55, MAT_Y + 0.006).position.set(0, MAT_Y + 0.006, SZ)
  let mass = 0
  const screen = canvasTex(512, 160, (g, W, H) => {
    g.fillStyle = '#0e1a14'; g.fillRect(0, 0, W, H)
    g.fillStyle = '#6dffae'; g.font = `600 92px ${FD}`; g.textAlign = 'right'; g.textBaseline = 'middle'
    g.fillText(num(mass, 1), W - 96, H / 2 + 4)
    g.font = `500 54px ${FD}`; g.fillText('г', W - 28, H / 2 + 14)
  })
  const holder = group(root, 0, MAT_Y + 0.5, SZ + 1.62)
  holder.rotation.x = -0.62
  add(holder, rbox(2.5, 0.82, 0.2, 0.07), solid('#24262c', 0.4))
  add(holder, new THREE.PlaneGeometry(2.24, 0.7), new THREE.MeshBasicMaterial({ map: screen, toneMapped: false }), 0, 0, 0.105, false)

  // лотки
  const tray = (x, color, big, small) => {
    const g = group(root, x, MAT_Y, -1.0)
    add(g, rbox(4.6, 0.16, 4, 0.06), solid(color, 0.5), 0, 0.09)
    for (const [w, d, px, pz] of [[4.8, 0.2, 0, -2.05], [4.8, 0.2, 0, 2.05], [0.2, 4, -2.3, 0], [0.2, 4, 2.3, 0]]) add(g, rbox(w, 0.5, d, 0.08), solid(color, 0.45), px, 0.27, pz)
    contact(g, 6, 5.2, 0.45)
    const a = decal([big], { width: big.length * 0.46, weight: 800 }); a.position.set(x, MAT_Y + 0.008, -3.85); root.add(a)
    const b = decal([small], { width: 2.4, weight: 500, color: '#ffe0b8' }); b.position.set(x, MAT_Y + 0.008, -3.28); root.add(b)
    return g
  }
  const trays = { light: tray(-5.7, '#f1e6cf', 'ЛЁГКИЕ', 'меньше 6 г/см³'), heavy: tray(5.7, '#34384a', 'ТЯЖЁЛЫЕ', 'больше 6 г/см³') }
  const SLOTS = [[-1.25, -0.9], [0, -0.9], [1.25, -0.9], [-0.65, 0.75], [0.65, 0.75]]
  const slotPos = (side, i) => V(trays[side].position.x + SLOTS[i][0], MAT_Y + 0.17, trays[side].position.z + SLOTS[i][1])

  const sample = k => {
    if (k !== 'Hg') return sampleCube(k, 0.9)
    const g = new THREE.Group(), body = group(g)
    add(body, cyl(0.38, 0.38, 0.62, 40), metal('#e4e9ef', 0.04), 0, 0.36)
    add(body, cyl(0.46, 0.46, 1.0, 40), glass('#e6f4ff', 0.2), 0, 0.5, 0, false)
    add(body, cyl(0.3, 0.3, 0.18, 32), solid('#c4413a', 0.4), 0, 1.08)
    contact(g, 1.5, 1.5, 0.5)
    return g
  }

  const done = ctx.state.weighed
  const cubes = {}
  let on = null, busy = false, msg = '', good = true
  const count = { light: 0, heavy: 0 }
  WEIGH.forEach((k, i) => {
    const g = sample(k)
    g.userData.home = V(-7 + i * 2, MAT_Y, 3.35)
    g.position.copy(g.userData.home)
    root.add(g); cubes[k] = g
    if (done[k]) g.position.copy(slotPos(done[k], count[done[k]]++))
    const nl = decal([METALS[k].name], { width: METALS[k].name.length * 0.19 + 0.1, weight: 600 })
    nl.position.set(g.userData.home.x, MAT_Y + 0.008, 4.55); root.add(nl)
    ctx.pick(root, g, { tip: () => `${METALS[k].name}${done[k] ? ' · ' + num(METALS[k].rho, 2) + ' г/см³' : ''}`, onClick: () => weigh(k) })
  })
  for (const side of ['light', 'heavy']) ctx.pick(root, trays[side], { tip: side === 'light' ? 'Положить к лёгким' : 'Положить к тяжёлым', onClick: () => choose(side), lift: 0 })

  const show = to => {
    const from = mass
    return tween(0.7, k => { mass = from + (to - from) * k; screen.userData.redraw() }, ease.out)
  }

  async function weigh(k) {
    if (busy) return
    if (done[k]) { msg = `${METALS[k].name} уже в лотке: ${num(METALS[k].rho, 2)} г/см³.`; good = true; ctx.refresh(); return }
    if (on === k) return
    busy = true; msg = ''
    if (on) { const prev = on; on = null; show(0); await fly(cubes[prev], cubes[prev].userData.home, 0.6) }
    await fly(cubes[k], V(0, SY, SZ), 0.7, 2)
    on = k; busy = false; ctx.refresh()
    show(METALS[k].rho * 10)
  }

  async function choose(side) {
    if (busy || !on) return
    const k = on, m = METALS[k]
    const right = m.rho < LIMIT ? 'light' : 'heavy'
    busy = true
    if (side !== right) {
      good = false; msg = `Нет. ${num(m.rho, 2)} г/см³ — это ${right === 'light' ? 'меньше' : 'больше'} границы 6 г/см³.`
      ctx.refresh()
      const x = cubes[k].position.x
      await tween(0.5, (e, q) => { cubes[k].position.x = x + Math.sin(q * Math.PI * 6) * 0.16 * (1 - q) }, ease.lin)
      busy = false; return
    }
    on = null; show(0)
    await fly(cubes[k], slotPos(side, count[side]++), 0.8, 2.2)
    done[k] = side; ctx.save()
    good = true
    msg = `Верно: ${m.name.toLowerCase()} — ${side === 'light' ? 'лёгкий' : 'тяжёлый'} металл.${['Pb', 'Hg'].includes(k) ? ' Осторожно: он очень ядовит.' : ''}`
    busy = false; ctx.refresh()
  }

  async function reset() {
    if (busy) return
    busy = true; on = null; msg = ''; show(0)
    for (const k of WEIGH) delete done[k]
    count.light = count.heavy = 0
    ctx.save(); ctx.refresh()
    await Promise.all(WEIGH.map(async (k, i) => { await wait(i * 0.05); await fly(cubes[k], cubes[k].userData.home, 0.6) }))
    busy = false
  }

  return {
    root,
    nav: 'Весы',
    accent: '#b8442e',
    view: () => ({ x: 0, z: 0.35, y: 0.6, w: 17.6, d: 10.2, h: 1.4, el: 54, pw: 9.8 }),
    done: () => WEIGH.every(k => done[k]),
    card() {
      const n = WEIGH.filter(k => done[k]).length
      const m = on && METALS[on]
      return `<p class="eyebrow">Теория · виды металлов</p><h2>Лёгкие или тяжёлые?</h2>
        <p>Граница — плотность <b>6 г/см³</b>. У всех образцов объём 10 см³.</p>
        ${m ? `<div class="formula"><span>ρ = m / V = ${num(m.rho * 10, 1)} г / 10 см³ =</span><b>${num(m.rho, 2)} г/см³</b></div>
            <div class="row two"><button data-act="side" data-arg="light">← Лёгкий</button><button data-act="side" data-arg="heavy">Тяжёлый →</button></div>`
          : n < WEIGH.length ? `<div class="chips">${WEIGH.map(k => `<button class="chip ${done[k] ? 'on' : ''}" data-act="weigh" data-arg="${k}">${METALS[k].name}</button>`).join('')}</div><p class="hint">Выбери образец — он прыгнет на весы.</p>` : ''}
        ${msg ? `<p class="${good ? 'ok' : 'bad'}">${msg}</p>` : ''}
        <div class="bar"><i style="width:${n / WEIGH.length * 100}%"></i></div><p class="soft">Разложено ${n} из ${WEIGH.length}</p>
        ${n === WEIGH.length ? `<p class="ok">Лёгкие: магний, алюминий, титан. Остальные тяжёлые. Самые опасные из тяжёлых — свинец, ртуть и кадмий.</p>
          <div class="row"><button data-act="next">К инструментам →</button><button class="ghost" data-act="reset">Заново</button></div>` : ''}`
    },
    act(a, arg) {
      if (a === 'weigh') weigh(arg)
      if (a === 'side') choose(arg)
      if (a === 'reset') reset()
    },
  }
}
