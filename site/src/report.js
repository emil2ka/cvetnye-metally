// Отчёт для сдачи: собирается из того, что сделано на столе.
import { QUIZ, PROPS, ALLOYS, METALS } from './data.js'

const CONCLUSION = 'Цветные металлы — все металлы и сплавы, кроме железа и сплавов на его основе. По плотности их делят на лёгкие и тяжёлые. Свойства металлов зависят от строения кристаллической решётки, а сплавы позволяют получить нужное сочетание прочности, лёгкости, пластичности и стойкости к коррозии.'
const LETTERS = ['а', 'б', 'в']

export function createReport(el, state, save) {
  function open() {
    const score = QUIZ.filter((q, i) => state.quiz[i] === q.ok).length
    const missing = []
    const q = Object.keys(state.quiz).length, p = PROPS.filter(x => state.props[x.id]).length, a = ALLOYS.filter(x => state.alloys[x.id]).length
    if (q < 5) missing.push(`тест — ${q} из 5`)
    if (p < 5) missing.push(`свойства — ${p} из 5`)
    if (a < 7) missing.push(`сплавы — ${a} из 7`)

    el.innerHTML = `
      <div class="rbar"><button data-r="print">Печать или PDF</button><button class="ghost" data-r="close">Закрыть</button></div>
      <article class="sheet">
        ${missing.length ? `<p class="rnote">Пока выполнено не всё: ${missing.join(', ')}. Пустые строки заполнятся, когда закончишь на столе.</p>` : ''}
        <p class="rhead">Лабораторная работа № 4</p>
        <h1>Цветные металлы и их сплавы</h1>
        <div class="who">
          <label class="wide">Выполнил(а)<input data-f="name" autocomplete="off"></label>
          <label>Группа<input data-f="group" autocomplete="off"></label>
          <label>Дата<input data-f="date" autocomplete="off"></label>
        </div>
        <p><b>Цель:</b> познакомиться с понятием и видами цветных металлов и их свойствами.</p>

        <h2>1. Тест — ${q ? `${score} из 5` : 'не пройден'}</h2>
        <table><tr><th>№</th><th>Вопрос</th><th>Ответ</th><th>Оценка</th></tr>
        ${QUIZ.map((x, i) => { const v = state.quiz[i]; return `<tr><td>${i + 1}</td><td>${x.q}</td><td>${v === undefined ? '' : `${LETTERS[v]}) ${x.a[v]}`}</td><td>${v === undefined ? '' : v === x.ok ? '✓' : '✗'}</td></tr>` }).join('')}</table>

        <h2>2. Свойства металлов и примеры</h2>
        <table><tr><th>Свойство</th><th>Определение</th><th>Пример металла</th></tr>
        ${PROPS.map(x => `<tr><td><b>${x.name}</b></td><td>${x.def}</td><td>${state.props[x.id] ? METALS[state.props[x.id]].name : ''}</td></tr>`).join('')}</table>

        <h2>3. Сплавы цветных металлов</h2>
        <table><tr><th>Сплавы</th><th>Состав</th><th>Свойства</th><th>Применение</th></tr>
        ${ALLOYS.map(x => state.alloys[x.id] ? `<tr><td><b>${x.name}</b></td><td>${x.comp}</td><td>${x.props}</td><td>${x.use}</td></tr>` : '<tr class="empty"><td></td><td></td><td></td><td></td></tr>').join('')}</table>

        <h2>Вывод</h2>
        <div class="concl" contenteditable="true" data-f="conclusion" spellcheck="false"></div>
      </article>`

    // пользовательский текст вставляется только как текст
    const who = state.who
    const today = new Date().toLocaleDateString('ru-RU')
    for (const i of el.querySelectorAll('input')) i.value = who[i.dataset.f] ?? (i.dataset.f === 'date' ? today : '')
    el.querySelector('.concl').textContent = who.conclusion ?? CONCLUSION
    el.hidden = false
  }
  const close = () => { el.hidden = true }
  el.addEventListener('input', e => {
    const f = e.target.dataset.f
    if (!f) return
    state.who[f] = f === 'conclusion' ? e.target.textContent : e.target.value
    save()
  })
  el.addEventListener('click', e => {
    const r = e.target.closest('[data-r]')?.dataset.r
    if (r === 'print') window.print()
    if (r === 'close' || e.target === el) close()
  })
  return { open, close }
}
