import {indexAt, joints, metricOptions, series} from './signals.js';
import {tr, jointLabel} from './i18n.js';

const body = [[28,32],[72,32],[16,57],[84,57],[9,80],[91,80],[50,11]];
const bodyLinks = [[6,0],[6,1],[0,1],[0,2],[2,4],[1,3],[3,5]];
const hand = [[49,91],[36,73],[26,65],[17,56],[9,48],[38,58],[33,41],[30,30],[28,19],
  [51,55],[50,34],[49,23],[48,11],[64,58],[66,40],[67,29],[68,19],[75,65],[80,52],[84,43],[87,35]];
const handLinks = Array.from({length:20}, (_, i) => [i % 4 === 0 ? 0 : i, i + 1]);

export function openPointPicker(dialog, handMode, add) {
  const diagrams = dialog.querySelector('#pointDiagrams');
  const first = dialog.querySelector('#firstPoint'), second = dialog.querySelector('#secondPoint');
  const metric = dialog.querySelector('#pointMetric'), confirm = dialog.querySelector('#confirmPoint');
  const available = joints.slice(0, handMode ? joints.length : body.length);
  const options = () => available.map((name, i) => new Option(jointLabel(name), i));
  first.replaceChildren(new Option(tr('Choose a point'), ''), ...options());
  second.replaceChildren(new Option(tr('One point'), ''), ...options());
  const groups = [[body, bodyLinks, 0, 'Body']];
  if (handMode) groups.push([hand, handLinks, 7, 'Left hand'], [hand.map(([x,y]) => [100-x,y]), handLinks, 28, 'Right hand']);
  diagrams.replaceChildren(...groups.map(([points, links, offset, title]) => {
    const section = document.createElement('section');
    const caption = document.createElement('p');
    caption.textContent = tr(title);
    const field = document.createElement('div');
    field.className = 'point-field';
    for (const [a,b] of links) {
      const [x,y] = points[a], [u,v] = points[b];
      const line = document.createElement('i');
      line.style.cssText = `left:${x}%;top:${y}%;width:${Math.hypot(u-x,v-y)}%;transform:rotate(${Math.atan2(v-y,u-x)}rad)`;
      field.append(line);
    }
    points.forEach(([x,y], i) => {
      const button = document.createElement('button');
      const point = i + offset;
      button.type = 'button';
      button.dataset.point = point;
      button.style.left = x + '%';
      button.style.top = y + '%';
      button.title = jointLabel(joints[point]);
      button.setAttribute('aria-label', button.title);
      field.append(button);
    });
    section.append(caption, field);
    return section;
  }));
  function update() {
    if (second.value === first.value) second.value = '';
    const previous = metric.value;
    const entries = first.value === '' ? [] : metricOptions(+first.value, handMode, second.value === '' ? null : +second.value);
    metric.replaceChildren(...entries.map(([key,label]) => new Option(tr(label),key)));
    if (entries.some(([key]) => key === previous)) metric.value = previous;
    else if (second.value !== '') metric.value = 'pairBodyDistance';
    confirm.disabled = !metric.value;
    for (const point of diagrams.querySelectorAll('[data-point]')) {
      point.setAttribute('aria-pressed', [first.value, second.value].includes(point.dataset.point));
    }
  }
  const pick = (a,b = '') => { first.value = a; second.value = b; update(); };
  let source = null;
  diagrams.onpointerdown = event => {
    if (event.button !== 0 || !event.target.matches('[data-point]')) return;
    source = event.target.dataset.point;
    diagrams.setPointerCapture(event.pointerId);
  };
  diagrams.onpointerup = event => {
    if (source === null) return;
    const target = document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-point]')?.dataset.point;
    if (target !== undefined) pick(source, target === source ? '' : target);
    source = null;
  };
  diagrams.onlostpointercapture = () => { source = null; };
  diagrams.onclick = event => {
    if (!event.detail && event.target.matches('[data-point]')) {
      if (event.shiftKey && first.value !== '') pick(first.value,event.target.dataset.point);
      else pick(event.target.dataset.point);
    }
  };
  first.onchange = second.onchange = update;
  confirm.onclick = () => {
    add(+first.value, {other: second.value === '' ? null : +second.value, metric: metric.value});
    dialog.close();
  };
  update();
  dialog.showModal();
}

export function suggestSignals(views, [start,end], confidence, limit = 4) {
  const ranks = [];
  const width = end - start;
  const median = sorted => sorted[Math.floor(sorted.length / 2)];
  for (const view of views) {
    if (!view.data || !view.track) continue;
    const from = Math.max(0, indexAt(view.data.frames, start - width - view.offset) - 1);
    const to = indexAt(view.data.frames, end + width - view.offset) + 1;
    const nearby = {...view, data: {...view.data, frames: view.data.frames.slice(from, to)}};
    const handMode = Boolean(view.data.hand_device);
    const candidates = joints.slice(0, handMode ? joints.length : 7).flatMap((_, joint) =>
      metricOptions(joint, handMode).filter(([key]) => !['nx','ny','vx','vy','speed'].includes(key))
        .map(([metric]) => ({joint, metric, other: null})));
    for (const [joint,other] of [[4,6],[5,6],[4,5],...(handMode ? [[6,11],[6,32],[11,15],[32,36]] : [])]) {
      candidates.push({joint,other,metric:'pairBodyDistance'});
    }
    for (const candidate of candidates) {
      const {joint,other,metric} = candidate;
      const groups = [[],[]], counts = [0,0];
      for (const [time,value] of series(nearby,joint,metric,confidence,other)) {
        if (time < start-width || time >= end+width) continue;
        const bucket = Number(time < start || time >= end);
        counts[bucket]++;
        if (Number.isFinite(value)) groups[bucket].push(value);
      }
      const [inside,outside] = groups;
      if (groups.some((items,i) => items.length < 3 || items.length < counts[i]*.5)) continue;
      groups.forEach(items => items.sort((a,b)=>a-b));
      const a = median(inside), b = median(outside);
      const quantile = (items,q) => items[Math.floor((items.length-1)*q)];
      const spread = items => quantile(items,.75)-quantile(items,.25);
      const delta = Math.abs(a-b);
      if (delta < 1e-9) continue;
      const score = delta / (delta + spread(inside) + spread(outside)) *
        Math.min(inside.length/counts[0], outside.length/counts[1]);
      ranks.push({...candidate, video: view.uri, score, enabled:false,
        operator: a >= b ? '>=' : '<=', threshold: Number(((a+b)/2).toPrecision(7))});
    }
  }
  const seen = new Set();
  return ranks.sort((a,b)=>b.score-a.score).filter(candidate => {
    const {video,joint,other,metric} = candidate;
    const family = ['x','bx'].includes(metric) ? 'x' : ['y','by'].includes(metric) ? 'y' : metric;
    const key = JSON.stringify([video,joint,other,family]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0,limit);
}
