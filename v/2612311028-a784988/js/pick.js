// 選角畫面：進房間前和大廳裡共用。look = { name, c, hat }，選了就直接改進去
import { h, slimeSVG, COLORS, sound, buzz, toast } from './ui.js';
import { CHARS, COLOR_NAMES, charOf } from './chars.js';
import { stand } from './cast.js';

const rnd = (a) => a[Math.floor(Math.random() * a.length)];
export const randomLook = () => ({ c: Math.floor(Math.random() * COLORS.length), hat: rnd(CHARS)[0] });

/** onPick：每換一次就呼叫（大廳裡會馬上讓大家看到）。回傳 { els, sync }，sync(其他玩家) 會標出被選走的顏色 */
export function picker(look, { onPick, onDone, label }) {
  look.hat = charOf(look.hat)[0];
  let others = [], turn = 0;
  const man = stand({ c: look.c, hat: look.hat }, { cls: '.pk-man', full: true, size: 0.58, act: 'idle' }), hero = h('button.pk-hero', { 'aria-label': '戳一下角色', onclick: () => pose(turn++ % 2 ? 'win' : 'lose') }, man), nm = h('b.pk-name'), line = h('span.pk-line');
  const owner = (i) => (others.length < COLORS.length ? others.find((p) => p.c === i) : null);
  const pose = (f) => {
    sound.pop(); man.play(f, 2600);
    man.animate([{ transform: 'scale(1.22,.7)' }, { transform: 'translateY(-16%) scale(.9,1.14)' }, { transform: 'scale(1.1,.9)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
  };
  const choose = (x) => { Object.assign(look, x); buzz(10); paint(); pose('win'); onPick?.(); };

  const cs = CHARS.map(([id, name]) => h('button', { 'aria-label': name, onclick: () => choose({ hat: id }) }));
  const sw = COLORS.map((_, i) => h('button', { onclick: () => { const o = owner(i); if (o) { sound.bad(); toast(`${COLOR_NAMES[i]}是${o.name}的，換一個吧`); } else choose({ c: i }); } }));
  function paint() {
    const [, name, tag] = charOf(look.hat); nm.textContent = name; line.textContent = tag; man.look({ c: look.c, hat: look.hat });
    cs.forEach((b, i) => { const on = CHARS[i][0] === look.hat; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.innerHTML = slimeSVG(look.c, { hat: CHARS[i][0] }); });
    swatches();
  }
  function swatches() {
    sw.forEach((b, i) => {
      const o = owner(i), on = i === look.c; b.className = on ? 'on' : o ? 'taken' : ''; b.setAttribute('aria-pressed', on);
      b.setAttribute('aria-label', COLOR_NAMES[i] + (o ? `，${o.name}選走了` : '')); b.innerHTML = o ? slimeSVG(i, { hat: o.hat, face: 'sly' }) : `<i style="background:${COLORS[i]}"></i>`;
    });
  }

  const name = h('input.namein', { id: 'name', maxlength: 8, placeholder: '你的暱稱', value: look.name, autocomplete: 'off', enterkeyhint: 'done', 'aria-label': '暱稱', onkeydown: (e) => { if (e.key === 'Enter' && !e.isComposing) name.blur(); } });
  const done = () => {
    const v = name.value.trim(); if (!v) { name.classList.remove('shake'); void name.offsetWidth; name.classList.add('shake'); toast('先取個暱稱'); name.focus(); return; }
    look.name = v; name.blur(); onDone();
  };
  const dice = () => { const free = COLORS.map((_, i) => i).filter((i) => i !== look.c && !owner(i)); choose({ hat: rnd(CHARS.filter((c) => c[0] !== look.hat))[0], c: free.length ? rnd(free) : look.c }); };
  paint();
  return {
    els: [
      h('div.pk-top', hero, h('div.pk-id', nm, line, name)),
      h('div.pk-lists', h('div.row.pk-h', h('h3.grow', '角色'), h('button.link.small', { id: 'dice', onclick: dice }, '隨機')), h('div.hats', cs), h('h3.pk-h', '顏色'), h('div.swatches', sw)),
      h('button.btn', { id: 'enter', onclick: done }, label),
    ],
    sync(list) { others = list; swatches(); },
  };
}
