import {detect, indexAt, joints, metricOptions, series} from './signals.js';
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

// Selected ranges: one [start, end] or a list of them, merged and sorted.
export function mergeRanges(selection) {
  const list = typeof selection?.[0] === 'number' ? [selection] : selection || [];
  const merged = [];
  for (const [start, end] of list.filter(([a, b]) => b > a).map(([a, b]) => [a, b]).sort((x, y) => x[0] - y[0])) {
    const last = merged.at(-1);
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}

// Each selected range is compared with the same width on each side of it; time inside any
// selected range counts as selected even when it is next to another range.
function contexts(ranges) {
  return mergeRanges(ranges.map(([start, end]) => [start - (end - start), end + (end - start)]));
}
const within = (ranges, time) => ranges.some(([start, end]) => time >= start && time < end);

export function suggestSignals(views, selection, limit = 4) {
  const ranges = mergeRanges(selection);
  if (!ranges.length) return [];
  const around = contexts(ranges);
  const ranks = [];
  const median = sorted => sorted[Math.floor(sorted.length / 2)];
  for (const view of views) {
    if (!view.data || !view.track) continue;
    const from = Math.max(0, indexAt(view.data.frames, around[0][0] - view.offset) - 1);
    const to = indexAt(view.data.frames, around.at(-1)[1] - view.offset) + 1;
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
      for (const [time,value] of series(nearby,joint,metric,other)) {
        if (!within(around, time)) continue;
        const bucket = Number(!within(ranges, time));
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

// Choose how to combine suggested signals. `conditions` are detect() conditions (with ids).
// Every AND/OR formula of them is run with detect() and the current minimum duration and
// gap on the selected ranges plus the same width on each side of each, and scored by the
// F1 of its time overlap with the selected ranges. Each card beyond the first costs
// `penalty`, so a card is only added when it clearly helps. Returns {pieces, f1} or null.
export function suggestFormula(conditions, selection, duration, minimum, gap, penalty = .02) {
  const ranges = mergeRanges(selection);
  if (!ranges.length) return null;
  const around = contexts(ranges).map(([a, b]) => [Math.max(0, a), Math.min(duration, b)]);
  const local = conditions.filter(Boolean).slice(0, 6).map(condition => {
    // Keep only samples near the scored windows (one step of margin) so detect() stays fast;
    // the gaps left between windows read as missing, so no event crosses them.
    const margin = (condition.step || 0) * 2;
    const samples = condition.samples.filter(([time]) => around.some(([a, b]) => time >= a - margin && time < b + margin));
    return {...condition, samples,
      joined: condition.joined?.filter(([a, b]) => around.some(([c, d]) => b > c && a < d))};
  }).filter(condition => condition.samples.length);
  if (!local.length) return null;
  const length = list => list.reduce((sum, [a, b]) => sum + b - a, 0);
  const common = (a, b) => {
    let total = 0;
    for (let i = 0, j = 0; i < a.length && j < b.length;) {
      total += Math.max(0, Math.min(a[i][1], b[j][1]) - Math.max(a[i][0], b[j][0]));
      if (a[i][1] < b[j][1]) i++;
      else j++;
    }
    return total;
  };
  const truth = length(ranges);
  // All formulas over each subset of cards, memoised by bit mask.
  const memo = new Map();
  const formulas = mask => {
    if (memo.has(mask)) return memo.get(mask);
    const bits = local.map((_, i) => i).filter(i => mask & (1 << i));
    let found = [];
    if (bits.length === 1) found = [{signal: local[bits[0]].id}];
    else {
      const low = 1 << bits[0];
      // Each split once: the left part keeps the lowest card.
      for (let left = (mask - 1) & mask; left; left = (left - 1) & mask) {
        if (!(left & low)) continue;
        for (const a of formulas(left)) for (const b of formulas(mask ^ left)) {
          for (const op of ['AND', 'OR']) found.push({op, items: [a, b]});
        }
      }
    }
    memo.set(mask, found);
    return found;
  };
  const leaves = tree => 'signal' in tree ? 1 : tree.items.reduce((sum, item) => sum + leaves(item), 0);
  let best = null;
  for (let mask = 1; mask < 1 << local.length; mask++) {
    for (const tree of formulas(mask)) {
      const found = mergeRanges(detect(local, duration, tree, minimum, gap).map(({start, end}) => [start, end]));
      const predicted = common(found, around), hit = common(found, ranges);
      const f1 = predicted + truth > 0 ? 2 * hit / (predicted + truth) : 0;
      const size = leaves(tree), value = f1 - penalty * (size - 1);
      if (!best || value > best.value + 1e-9) best = {tree, f1, value};
    }
  }
  return best && best.f1 > 0 ? {pieces: formulaPieces(best.tree), f1: best.f1} : null;
}

// Pieces for a formula tree, flattening chains of one operator; OR inside AND gets brackets.
export function formulaPieces(tree, parent = null) {
  if ('signal' in tree) return [{signal: tree.signal}];
  const items = tree.items.flatMap(item => 'op' in item && item.op === tree.op ? item.items : [item]);
  const pieces = items.flatMap((item, i) => [...(i ? [tree.op] : []), ...formulaPieces(item, tree.op)]);
  return tree.op === 'OR' && parent === 'AND' ? ['(', ...pieces, ')'] : pieces;
}
