// Обложка: большое название на коврике и слитки.
import { MAT_Y, add, group, cyl, metal, cuttingMat, decal, ingot, pencil, ruler, caliper, magnifier, tween, wait, num } from './kit.js'
import { METALS, LIMIT } from './data.js'

export function coverStation(ctx) {
  const root = group(null)
  cuttingMat(root, 19, 12, '#1f4fc4', 'СТОЛ МЕТАЛЛОВЕДА · A1')

  const t1 = decal(['ЦВЕТНЫЕ', 'МЕТАЛЛЫ'], { width: 12.6, weight: 800, lh: 1.04 })
  t1.position.set(0, MAT_Y + 0.006, -1.55); root.add(t1)
  const t2 = decal(['лабораторная работа № 4 · металлы и их сплавы'], { width: 10.4, weight: 500, color: '#ffd9a0' })
  t2.position.set(0, MAT_Y + 0.007, 1.42); root.add(t2)

  caliper(root, -6.1, -4.7, 0.06)
  pencil(root, 6.3, -4.8, -0.12)
  magnifier(root, 8.0, -1.7, 0.9)
  ruler(root, -8.6, 0.2, Math.PI / 2 - 0.05, 5)
  for (const [x, z, h] of [[7.8, 1.2, 3], [8.45, 1.85, 1]]) {
    for (let i = 0; i < h; i++) add(root, cyl(0.42, 0.42, 0.11, 48), metal('#ffd468', 0.22), x + i * 0.04, MAT_Y + 0.06 + i * 0.115, z)
  }

  const keys = ['Al', 'Cu', 'Zn', 'Sn', 'Ni', 'Ti', 'Pb', 'Au']
  const rots = [0.14, -0.1, 0.07, -0.16, 0.1, -0.06, 0.13, -0.12]
  let sel = null
  const items = keys.map((k, i) => {
    const g = ingot(k, { len: 1.65, h: 0.58, depth: 0.95 })
    g.position.set(-7.35 + i * 2.1, MAT_Y, 3.5 + (i % 2) * 0.55)
    g.rotation.y = rots[i]
    root.add(g)
    ctx.pick(root, g, {
      tip: METALS[k].name,
      onClick: () => {
        sel = k
        ctx.refresh()
        tween(0.7, (e, raw) => {
          g.userData.body.position.y = Math.sin(Math.PI * raw) * 0.9
          g.userData.body.rotation.y = e * Math.PI * 2
        })
      },
    })
    return g
  })

  const drop = k => (k < 0.72 ? (k / 0.72) ** 2 : 1 - Math.sin((k - 0.72) / 0.28 * Math.PI) * 0.035)

  return {
    root,
    nav: 'Стол',
    accent: '#1f4fc4',
    view: () => ({ x: 0, z: 0.15, y: 0.2, w: 18.6, d: 11.4, h: 1, el: 63, pw: 13.6 }),
    done: () => false,
    intro() {
      items.forEach((g, i) => {
        const y = g.position.y
        g.visible = false
        wait(0.35 + i * 0.09).then(() => {
          g.visible = true
          tween(0.75, k => { g.position.y = y + (1 - k) * 5 }, drop)
        })
      })
    },
    card() {
      if (sel) {
        const m = METALS[sel]
        return `<p class="eyebrow">Образец</p><h2>${m.name}</h2>
          <div class="facts"><div><b>${num(m.rho, 2)}</b><span>г/см³</span></div><div><b>${m.rho < LIMIT ? 'лёгкий' : 'тяжёлый'}</b><span>по плотности</span></div></div>
          <p>${m.note}</p>
          <div class="row"><button data-act="next">Начать →</button><button class="ghost" data-act="back">О работе</button></div>`
      }
      return `<p class="eyebrow">Химия · лабораторная № 4</p><h2>Цветные металлы и их сплавы</h2>
        <p><b>Цель:</b> познакомиться с видами цветных металлов и их свойствами.</p>
        <p class="soft">Пять остановок на одном столе: руда, весы, инструменты, тигель и тест. В конце — отчёт для сдачи.</p>
        <div class="row"><button data-act="next">Начать работу →</button></div>
        <p class="hint">Нажми на слиток, чтобы узнать о металле.</p>`
    },
    act(a) {
      if (a === 'back') { sel = null; ctx.refresh() }
    },
  }
}
