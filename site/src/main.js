import './style.css'
import '@fontsource-variable/unbounded'
import '@fontsource-variable/golos-text'
import { THREE, clamp, tween, cancel, stepTweens, studioEnv, woodTable, ease } from './kit.js'
import { THEORY } from './data.js'
import { coverStation } from './st-cover.js'
import { oreStation } from './st-ore.js'
import { weighStation } from './st-weigh.js'
import { toolsStation } from './st-tools.js'
import { meltStation } from './st-melt.js'
import { testStation } from './st-test.js'
import { createReport } from './report.js'

const $ = s => document.querySelector(s)
const IDS = ['stol', 'ruda', 'vesy', 'svoistva', 'tigel', 'test']
const SPACING = 27
const FOV = 30
const T = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2))
const SPEED = new URLSearchParams(location.search).has('fast') ? 8 : 1
const KEY = 'cvetnye-metally-lr4'

async function start() {
  const sample = 'ЦВЕТНЫЕ металлы abc 123 №'
  await Promise.race([
    Promise.all(['700 60px "Unbounded Variable"', '500 40px "Golos Text Variable"'].map(f => document.fonts.load(f, sample))),
    new Promise(r => setTimeout(r, 4000)),
  ])

  /* прогресс */
  const state = { ore: false, weighed: {}, props: {}, alloys: {}, quiz: {}, who: {} }
  try { Object.assign(state, JSON.parse(localStorage.getItem(KEY)) || {}) } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch {} paintNav() }

  /* сцена */
  const canvas = $('#c')
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.NeutralToneMapping
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#3a2417')
  scene.environment = studioEnv(renderer)
  scene.environmentIntensity = 0.9
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 400)
  const sun = new THREE.DirectionalLight('#fff0da', 2.1)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 12, bottom: -12, near: 1, far: 48 })
  sun.shadow.radius = 5
  sun.shadow.bias = -0.0003
  sun.shadow.normalBias = 0.03
  scene.add(sun, sun.target, new THREE.HemisphereLight('#e6eeff', '#6a4a33', 0.5))

  /* контекст для станций */
  const labels = []
  let stations = [], cur = 0, flying = false
  const ctx = {
    state, save,
    refresh: () => renderCard(false),
    reframe: () => moveTo(computeView(), 1.1, 0),
    // на узком экране камера сама едет к тому, что сейчас происходит
    panTo(x) {
      if (!panRange) return
      const from = pan, to = clamp(x, -panRange, panRange)
      cancel('pan')
      tween(0.9, k => { pan = from + (to - from) * k }, ease.io, 'pan')
    },
    pick(root, obj, opts) {
      const p = { obj, h: 0, ...opts }
      obj.userData.pick = p
      ;(root.userData.picks ||= []).push(p)
    },
    label(root, pos, text, cls = '', visible = () => true) {
      const el = document.createElement('div')
      el.className = `lbl ${cls}`; el.hidden = true
      $('#labels').append(el)
      const l = { root, pos, text, visible, el }
      labels.push(l)
      return l
    },
  }

  stations = [coverStation, oreStation, weighStation, toolsStation, meltStation, testStation].map((make, i) => {
    const s = make(ctx)
    s.root.position.x = i * SPACING
    scene.add(s.root)
    return s
  })
  woodTable(scene, SPACING * stations.length + 120).position.x = SPACING * (stations.length - 1) / 2

  /* интерфейс */
  const card = $('#card'), ruler = $('#ruler'), tip = $('#tip')
  const report = createReport($('#report'), state, save)

  ruler.innerHTML = stations.map((s, i) => `<button data-go="${i}"><i></i>${s.nav}</button>`).join('')
  function paintNav() {
    ;[...ruler.children].forEach((b, i) => {
      b.classList.toggle('cur', i === cur)
      b.classList.toggle('done', !!stations[i]?.done())
    })
  }
  function renderCard(fresh) {
    const top = card.scrollTop
    card.innerHTML = stations[cur].card()
    card.scrollTop = fresh ? 0 : top
    if (fresh) { card.classList.remove('in'); void card.offsetWidth; card.classList.add('in') }
    paintNav()
  }
  ruler.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(+b.dataset.go) })
  card.addEventListener('click', e => {
    const b = e.target.closest('[data-act]')
    if (!b || b.disabled) return
    const a = b.dataset.act
    if (a === 'next') go(cur + 1)
    else if (a === 'report') report.open()
    else stations[cur].act(a, b.dataset.arg)
  })

  const theory = $('#theory')
  theory.innerHTML = `<button class="ghost" id="tClose">Закрыть</button><h2>Конспект по теме</h2>
    ${THEORY.map(([h, p]) => `<section><h3>${h}</h3><p>${p}</p></section>`).join('')}
    <button class="ghost" id="tReset">Начать лабораторную заново</button>`
  $('#bTheory').onclick = () => theory.classList.toggle('open')
  $('#tClose').onclick = () => theory.classList.remove('open')
  $('#tReset').onclick = () => {
    if (!confirm('Стереть весь прогресс и начать заново?')) return
    try { localStorage.removeItem(KEY) } catch {}
    location.reload()
  }
  $('#bReport').onclick = () => { theory.classList.remove('open'); report.open() }
  addEventListener('beforeprint', () => report.open())

  /* камера */
  const cam = { t: new THREE.Vector3(), d: 40, el: 1, ox: 0, oy: 0 }
  let pan = 0, panRange = 0
  function freeRect() {
    const W = innerWidth, H = innerHeight, r = card.getBoundingClientRect()
    if (W < H * 0.9) return { x: 0, y: 104, w: W, h: Math.max(160, H * 0.54 - 108), portrait: true }
    const x = r.left + card.offsetWidth + 12
    if (H < 560) return { x, y: 50, w: W - x - 8, h: H - 104 }
    return { x, y: 70, w: W - x - 14, h: H - 162 }
  }
  function computeView() {
    const v = stations[cur].view(), f = freeRect(), H = innerHeight
    const w = f.portrait ? v.pw ?? v.w * 0.6 : v.w
    const el = THREE.MathUtils.degToRad(f.portrait ? Math.min(78, v.el + 9) : v.el)
    const tall = v.d * Math.sin(el) + v.h * Math.cos(el)
    const d = Math.max(w * H / (f.w * T), tall * H / (f.h * T)) * 1.05
    panRange = f.portrait ? Math.max(0, (v.w - w) / 2) : 0
    pan = f.portrait ? clamp(v.pp ?? 0, -panRange, panRange) : 0
    return {
      t: new THREE.Vector3(stations[cur].root.position.x + v.x, v.y, v.z), d, el,
      ox: innerWidth / 2 - (f.x + f.w / 2), oy: H / 2 - (f.y + f.h / 2),
    }
  }
  const put = v => { cam.t.copy(v.t); cam.d = v.d; cam.el = v.el; cam.ox = v.ox; cam.oy = v.oy }
  function moveTo(to, dur, hop) {
    const from = { t: cam.t.clone(), d: cam.d, el: cam.el, ox: cam.ox, oy: cam.oy }
    cancel('cam')
    flying = hop > 0
    tween(dur, k => {
      const b = Math.sin(Math.PI * k)
      cam.t.lerpVectors(from.t, to.t, k)
      cam.d = from.d + (to.d - from.d) * k + b * hop
      cam.el = from.el + (to.el - from.el) * k + b * hop * 0.006
      cam.ox = from.ox + (to.ox - from.ox) * k
      cam.oy = from.oy + (to.oy - from.oy) * k
    }, ease.io, 'cam').then(ok => { if (ok) flying = false })
  }
  function go(i) {
    i = clamp(i, 0, stations.length - 1)
    theory.classList.remove('open'); report.close()
    if (i === cur) return
    const far = Math.abs(i - cur)
    stations[cur].leave?.()
    cur = i
    hover(null)
    history.replaceState(null, '', `#${IDS[i]}`)
    renderCard(true)
    moveTo(computeView(), 1.35 + Math.min(far - 1, 3) * 0.2, 5 + Math.min(far - 1, 3) * 3)
  }
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    cancel('cam'); flying = false
    put(computeView())
  }
  addEventListener('resize', resize)

  /* указатель */
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2()
  const look = { x: 0, y: 0, tx: 0, ty: 0 }
  let hovered = null, down = null, swiped = false
  function pickAt(e) {
    mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1)
    ray.setFromCamera(mouse, camera)
    const list = stations[cur].root.userData.picks || []
    for (const hit of ray.intersectObjects(list.map(p => p.obj), true)) {
      for (let o = hit.object; o; o = o.parent) {
        const p = o.userData.pick
        if (p && (!p.enabled || p.enabled())) return p
      }
    }
    return null
  }
  function hover(p, e) {
    hovered = p
    canvas.style.cursor = p ? 'pointer' : panRange ? 'grab' : 'default'
    if (!p || !e || e.pointerType === 'touch') { tip.hidden = true; return }
    const text = typeof p.tip === 'function' ? p.tip() : p.tip
    tip.hidden = !text
    tip.textContent = text || ''
    tip.style.left = `${Math.min(e.clientX, innerWidth - 200)}px`
    tip.style.top = `${e.clientY}px`
  }
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, pan, moved: false }; theory.classList.remove('open') })
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'touch') { look.tx = e.clientX / innerWidth - 0.5; look.ty = e.clientY / innerHeight - 0.5 }
    if (down) {
      const dx = e.clientX - down.x
      if (Math.hypot(dx, e.clientY - down.y) > 9) down.moved = true
      if (down.moved && panRange) { cancel('pan'); swiped = true; pan = clamp(down.pan - dx * cam.d * T / innerHeight, -panRange, panRange); hover(null); return }
    }
    if (!flying) hover(pickAt(e), e)
  })
  addEventListener('pointerup', e => {
    const d = down; down = null
    if (!d || d.moved || flying || e.target !== canvas) return
    pickAt(e)?.onClick?.()
    if (e.pointerType === 'touch') hover(null)
  })
  addEventListener('pointercancel', () => { down = null })
  canvas.addEventListener('pointerleave', () => hover(null))
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { report.close(); theory.classList.remove('open') }
    if (!$('#report').hidden || e.target.closest?.('input, [contenteditable]')) return
    if (e.key === 'ArrowRight') go(cur + 1)
    if (e.key === 'ArrowLeft') go(cur - 1)
  })

  /* кадр */
  const timer = new THREE.Timer()
  const v = new THREE.Vector3()
  let time = 0
  function frame() {
    timer.update()
    const dt = Math.min(timer.getDelta(), 0.05) * SPEED
    time += dt
    stepTweens(dt)
    for (const s of stations) s.update?.(dt, time)
    for (const p of stations[cur].root.userData.picks || []) {
      const body = p.obj.userData.body
      const to = hovered === p ? p.lift ?? 0.2 : 0
      if (!body || p.lift === 0 || Math.abs(p.h - to) < 0.002) continue
      p.h += (to - p.h) * 0.2
      body.position.y = Math.abs(p.h - to) < 0.002 ? to : p.h
    }

    look.x += (look.tx - look.x) * 0.05; look.y += (look.ty - look.y) * 0.05
    const tx = cam.t.x + pan
    camera.position.set(tx + look.x * 1.1, cam.t.y + Math.sin(cam.el) * cam.d - look.y * 0.5, cam.t.z + Math.cos(cam.el) * cam.d + look.y * 0.7)
    camera.lookAt(tx, cam.t.y, cam.t.z)
    camera.setViewOffset(innerWidth, innerHeight, cam.ox, cam.oy, innerWidth, innerHeight)
    sun.position.set(tx - 9, 17, 8)
    sun.target.position.set(tx, 0, 0)
    renderer.render(scene, camera)
    $('#swipe').hidden = swiped || flying || panRange < 0.5

    for (const l of labels) {
      const on = !flying && l.root === stations[cur].root && l.visible()
      l.el.hidden = !on
      if (!on) continue
      const text = typeof l.text === 'function' ? l.text() : l.text
      if (l.el.textContent !== text) l.el.textContent = text
      v.copy(l.pos).add(l.root.position).project(camera)
      l.el.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px, ${(1 - v.y) / 2 * innerHeight}px) translate(-50%, -100%)`
    }
  }

  /* запуск */
  const wanted = IDS.indexOf(location.hash.slice(1))
  cur = Math.max(0, wanted)
  renderCard(true)
  resize()
  if (cur === 0) {
    const end = computeView()
    put({ ...end, d: end.d * 1.5, el: Math.min(1.45, end.el + 0.32) })
    moveTo(end, 2.4, 0)
    stations[0].intro()
  }
  renderer.compile(scene, camera)
  renderer.setAnimationLoop(frame)
  requestAnimationFrame(() => $('#loader').classList.add('out'))
  if (location.hash === '#otchet') report.open()
  window.__lab = { go, stations, state, camera }
}

start()
