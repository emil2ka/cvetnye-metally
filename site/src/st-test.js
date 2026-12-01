// Тест: планшет с бланком и печать, которая отмечает ответы.
import { THREE, MAT_Y, V, FD, FB, add, group, rbox, cyl, lathe, solid, metal, canvasTex, cuttingMat, decal, ingot, sampleCube, contact, pencil, caliper, magnifier, tween, wait, fly, ease } from './kit.js'
import { QUIZ } from './data.js'

const LETTERS = ['а', 'б', 'в']
const PW = 900, PH = 1220, W3 = 5.9, H3 = W3 * PH / PW
const rowY = i => 250 + i * 160

export function testStation(ctx) {
  const root = group(null)
  cuttingMat(root, 18, 12, '#c9800c', 'ТЕСТ · ПЯТЬ ВОПРОСОВ')
  const ans = ctx.state.quiz
  const score = () => QUIZ.filter((q, i) => ans[i] === q.ok).length
  const answered = () => QUIZ.filter((q, i) => ans[i] !== undefined).length

  const CZ = 0.35
  add(root, rbox(6.6, 0.24, 8.8, 0.12), solid('#6a3f26', 0.45), 0, MAT_Y + 0.13, CZ)
  contact(root, 8.2, 10.4, 0.5).position.set(0, MAT_Y + 0.006, CZ)

  const sheet = canvasTex(PW, PH, g => {
    g.fillStyle = '#fbf7ee'; g.fillRect(0, 0, PW, PH)
    g.fillStyle = '#1d1a16'; g.textAlign = 'center'; g.font = `800 62px ${FD}`; g.fillText('ТЕСТ', PW / 2, 120)
    g.font = `500 32px ${FB}`; g.fillStyle = '#6f665a'; g.fillText('Цветные металлы и их сплавы', PW / 2, 172)
    QUIZ.forEach((q, i) => {
      const y = rowY(i)
      g.textAlign = 'left'; g.fillStyle = '#1d1a16'; g.font = `600 31px ${FB}`
      g.fillText(`${i + 1}. ${q.q}`, 70, y)
      q.a.forEach((_, j) => {
        const x = 110 + j * 150, cy = y + 62
        const chosen = ans[i] === j
        g.beginPath(); g.arc(x, cy, 30, 0, 7)
        g.fillStyle = chosen ? (j === q.ok ? '#0f7a4d' : '#b8321f') : '#fbf7ee'; g.fill()
        g.lineWidth = 4; g.strokeStyle = chosen ? g.fillStyle : '#8d8375'; g.stroke()
        g.fillStyle = chosen ? '#fff' : '#1d1a16'; g.textAlign = 'center'; g.font = `600 32px ${FB}`
        g.fillText(LETTERS[j], x, cy + 11)
      })
      if (ans[i] !== undefined) {
        const good = ans[i] === q.ok
        g.save(); g.translate(PW - 150, y + 56); g.rotate(-0.14)
        g.strokeStyle = g.fillStyle = good ? '#0f7a4d' : '#b8321f'; g.lineWidth = 6
        g.beginPath(); g.roundRect(-96, -36, 192, 72, 14); g.stroke()
        g.font = `700 30px ${FD}`; g.textAlign = 'center'; g.fillText(good ? 'ВЕРНО' : 'НЕТ', 0, 11); g.restore()
      }
    })
    g.textAlign = 'left'; g.fillStyle = '#1d1a16'; g.font = `700 38px ${FD}`
    g.fillText(`Результат: ${score()} из 5`, 70, PH - 80)
    if (answered() === 5) {
      const good = score() >= 3
      g.save(); g.translate(PW - 230, PH - 135); g.rotate(-0.22)
      g.strokeStyle = g.fillStyle = good ? 'rgba(184,50,31,.9)' : 'rgba(90,40,30,.85)'; g.lineWidth = 9
      g.beginPath(); g.roundRect(-190, -62, 380, 124, 18); g.stroke()
      g.font = `800 ${good ? 46 : 38}px ${FD}`; g.textAlign = 'center'; g.fillText(good ? 'ЗАЧТЕНО' : 'ПЕРЕСДАЧА', 0, 17); g.restore()
    }
  })
  const paper = add(root, new THREE.PlaneGeometry(W3, H3), solid('#ffffff', 0.9, { map: sheet, envMapIntensity: 0.35 }), 0, MAT_Y + 0.265, CZ + 0.18, false)
  paper.rotation.x = -Math.PI / 2

  const gold = metal('#e0b35a', 0.24)
  add(root, rbox(2.6, 0.22, 0.6, 0.1), metal('#c9ced5', 0.26), 0, MAT_Y + 0.4, CZ - 4.12)
  const loop = add(root, new THREE.TorusGeometry(0.42, 0.07, 12, 40, Math.PI), gold, 0, MAT_Y + 0.5, CZ - 4.38)
  loop.rotation.x = -Math.PI / 2

  // печать
  const REST = V(5.3, MAT_Y, 1.9)
  const seal = group(root, REST.x, REST.y, REST.z)
  add(seal, cyl(0.62, 0.62, 0.22), solid('#8e2a1d', 0.5), 0, 0.12)
  add(seal, cyl(0.56, 0.6, 0.2), gold, 0, 0.33)
  add(seal, lathe([[0, 0.4], [0.3, 0.4], [0.17, 0.62], [0.15, 0.95], [0.34, 1.22], [0.36, 1.4], [0.22, 1.56], [0, 1.6]]), solid('#5a2f1c', 0.28))
  contact(seal, 2, 2, 0.5)

  for (const [k, x, z, r] of [['Cu', -6.2, 2.4, 0.5], ['Al', -6.7, 0.3, -0.25], ['Zn', -5.7, 4.2, 0.12]]) {
    const g = ingot(k); g.position.set(x, MAT_Y, z); g.rotation.y = r; root.add(g)
  }
  for (const [k, x, z, r] of [['Ni', 6.6, -2.7, 0.4], ['Ti', 5.5, -3.5, -0.3]]) {
    const c = sampleCube(k, 1); c.position.set(x, MAT_Y, z); c.rotation.y = r; root.add(c)
  }
  pencil(root, 5.5, 4.3, 0.55, '#2f6fd0')
  caliper(root, -5.8, -3.8, 0.7)
  magnifier(root, 6.2, -0.6, -0.7)

  let cur = Math.max(0, QUIZ.findIndex((_, i) => ans[i] === undefined)), summary = answered() === 5, busy = false

  async function answer(j) {
    if (ans[cur] !== undefined || busy) return
    busy = true
    ans[cur] = j; ctx.save(); ctx.refresh()
    const row = V(W3 * (0.5 - 150 / PW), MAT_Y + 0.3, CZ + 0.18 + H3 * ((rowY(cur) + 56) / PH - 0.5))
    await fly(seal, row.clone().setY(1.7), 0.45, 0.8)
    await tween(0.14, k => { seal.position.y = 1.7 - (1.7 - row.y) * k }, ease.in)
    sheet.userData.redraw()
    await wait(0.12)
    await tween(0.18, k => { seal.position.y = row.y + 1.2 * k }, ease.out)
    await fly(seal, REST, 0.45, 0.8)
    busy = false
  }

  return {
    root,
    nav: 'Тест',
    accent: '#9c5d00',
    view: () => ({ x: 0, z: 0.25, y: 0.3, w: 14.4, d: 10.2, h: 1, el: 64, pw: 7.4 }),
    done: () => answered() === 5,
    card() {
      const dots = `<div class="dots">${QUIZ.map((q, i) => `<button class="${ans[i] === undefined ? '' : ans[i] === q.ok ? 'win' : 'lose'} ${!summary && i === cur ? 'cur' : ''}" data-act="q" data-arg="${i}">${i + 1}</button>`).join('')}</div>`
      if (summary && answered() === 5) {
        return `<p class="eyebrow">Задание 1 · тест</p><h2>Тест пройден</h2><div class="score">${score()}<small> из 5</small></div>${dots}
          <p>${score() === 5 ? 'Все ответы верные.' : 'Нажми на красный номер, чтобы посмотреть ошибку.'}</p>
          <div class="row"><button data-act="report">Открыть отчёт</button><button class="ghost" data-act="retry">Пройти заново</button></div>`
      }
      const q = QUIZ[cur], a = ans[cur]
      return `<p class="eyebrow">Задание 1 · тест</p>${dots}<h2>${q.q}</h2>
        <div class="opts">${q.a.map((t, j) => `<button class="${a === undefined ? '' : j === q.ok ? 'win' : a === j ? 'lose' : ''}" data-act="ans" data-arg="${j}" ${a === undefined ? '' : 'disabled'}><b>${LETTERS[j]}</b>${t}</button>`).join('')}</div>
        ${a === undefined ? '' : `<p class="${a === q.ok ? 'ok' : 'bad'}">${a === q.ok ? 'Верно. ' : 'Неверно. '}${q.why}</p>
          <div class="row"><button data-act="nextq">${answered() === 5 ? 'К результату →' : 'Следующий вопрос →'}</button></div>`}`
    },
    act(a, arg) {
      if (a === 'ans') answer(+arg)
      if (a === 'q') { cur = +arg; summary = false; ctx.refresh() }
      if (a === 'nextq') {
        const n = QUIZ.findIndex((_, i) => ans[i] === undefined)
        if (n < 0) summary = true; else cur = n
        ctx.refresh()
      }
      if (a === 'retry' && !busy) {
        for (const k of Object.keys(ans)) delete ans[k]
        cur = 0; summary = false; ctx.save(); sheet.userData.redraw(); ctx.refresh()
      }
    },
  }
}
