const poseJoints = ['Left shoulder', 'Right shoulder', 'Left elbow', 'Right elbow', 'Left wrist', 'Right wrist', 'Nose'];
const handJoints = ['Hand wrist', 'Thumb base', 'Thumb MCP', 'Thumb IP', 'Thumb tip',
  ...['Index', 'Middle', 'Ring', 'Pinky'].flatMap(finger =>
    ['MCP', 'PIP', 'DIP', 'tip'].map(part => finger + ' ' + part))];
export const joints = [...poseJoints, ...['Left', 'Right'].flatMap(side => handJoints.map(joint => side + ' ' + joint))];
export const measures = {
  x: 'X (px)', y: 'Y (px)', nx: 'X (frame fraction)', ny: 'Y (frame fraction)',
  bx: 'Body-relative X', by: 'Body-relative height',
  dx: 'ΔX (px)', dy: 'ΔY (px)', distance: 'Distance (px)',
  vx: 'X velocity (px/s)', vy: 'Y velocity (px/s)', speed: 'Speed (px/s)',
  bodySpeed: 'Body-relative speed (shoulder widths/s)', faceDistance: 'Distance to nose (shoulder widths)',
  confidence: 'Pose keypoint confidence',
  openness: 'Hand openness (palm lengths)',
  pinch: 'Thumb–index distance (palm lengths)', extension: 'Finger extension (palm lengths)',
  flexion: 'Finger bend (degrees)',
  pairDistance: 'Distance between points (px)',
  pairBodyDistance: 'Distance between points (shoulder widths)',
  pairX: 'Horizontal separation (px)',
  pairY: 'Vertical separation (px)',
};

const invertedDisplayMeasures = new Set(['y', 'ny', 'dy', 'vy', 'pairY']);
export const invertDisplay = measure => invertedDisplayMeasures.has(measure);

export function metricOptions(joint, handMode, other = null) {
  return Object.entries(measures).filter(([metric]) => {
    if (metric.startsWith('pair')) return other !== null;
    if (other !== null) return false;
    if (metric === 'openness') return handMode && (joint === 4 || joint === 5 ||
      joint >= 7 && (joint - 7) % 21 === 0);
    if (metric === 'pinch') return handMode && (joint >= 7 || joint === 4 || joint === 5);
    if (metric === 'extension' || metric === 'flexion') return joint >= 7 && (joint - 7) % 21 !== 0;
    if (metric === 'confidence') return joint < 7;
    return true;
  });
}

function handMeasure(hand, index, measure) {
  if (!hand) return NaN;
  const distance = (i, j) => Math.hypot(hand[i][0] - hand[j][0], hand[i][1] - hand[j][1]);
  const palm = distance(0, 9);
  if (palm < 3) return NaN;
  if (measure === 'openness') {
    const fingers = [[1,4], [5,8], [9,12], [13,16], [17,20]];
    return fingers.reduce((sum, [base, tip]) => sum + distance(base, tip), 0) / fingers.length / palm;
  }
  if (measure === 'pinch') return distance(4, 8) / palm;
  if (index < 1) return NaN;
  const tip = Math.ceil(index / 4) * 4;
  if (measure === 'extension') return distance(tip, tip - 3) / palm;
  const a = hand[tip - 3], b = hand[tip - 2], c = hand[tip];
  const dx = a[0] - b[0], dy = a[1] - b[1], ex = c[0] - b[0], ey = c[1] - b[1];
  const length = Math.hypot(dx, dy) * Math.hypot(ex, ey);
  if (!length) return NaN;
  return 180 - Math.acos(Math.max(-1, Math.min(1, (dx * ex + dy * ey) / length))) * 180 / Math.PI;
}

export function series(view, joint, measure, other = null) {
  const {frames, width, height, step} = view.data;
  let previous;
  const handIndex = joint >= poseJoints.length ? joint - poseJoints.length : -1;
  const side = handIndex >= 0 ? Math.floor(handIndex / 21) : joint - 4;
  return frames.map(([localTime, tracks]) => {
    const time = localTime + view.offset;
    const track = tracks[view.track];
    const points = track?.[1] ?? [];
    const hand = track?.[2]?.[side];
    const point = handIndex < 0 ? points[joint] : hand?.[handIndex % 21];
    const available = p => p && Number.isFinite(p[0]) && Number.isFinite(p[1]) && (p[0] !== 0 || p[1] !== 0);
    let value = NaN;
    if (other !== null) {
      const resolve = index => {
        if (index < poseJoints.length) return available(points[index]) ? points[index] : null;
        const finger = index - poseJoints.length;
        return track?.[2]?.[Math.floor(finger / 21)]?.[finger % 21];
      };
      const a = resolve(joint), b = resolve(other);
      if (!a || !b) return [time, NaN];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const distance = Math.hypot(dx, dy);
      if (measure === 'pairDistance') return [time, distance];
      if (measure === 'pairX') return [time, dx];
      if (measure === 'pairY') return [time, dy];
      const [left, right] = points;
      const scale = available(left) && available(right) ? Math.hypot(left[0] - right[0], left[1] - right[1]) : 0;
      return [time, scale >= 5 ? distance / scale : NaN];
    }
    const current = {time};
    if (['openness', 'pinch', 'extension', 'flexion'].includes(measure)) {
      return [time, handMeasure(hand, handIndex % 21, measure)];
    }
    if (measure === 'confidence' && handIndex < 0 && point) value = point[2];
    if (available(point)) {
      const [x, y] = point;
      Object.assign(current, {x, y});
      if (available(points[0]) && available(points[1])) {
        const [left, right] = points;
        const scale = Math.hypot(left[0] - right[0], left[1] - right[1]);
        if (scale >= 5) {
          current.bx = (x - (left[0] + right[0]) / 2) / scale;
          current.by = ((left[1] + right[1]) / 2 - y) / scale;
          if (available(points[6])) current.faceDistance = Math.hypot(x - points[6][0], y - points[6][1]) / scale;
        }
      }
      const dt = previous ? time - previous.time : 0;
      const dx = x - previous?.x;
      const dy = y - previous?.y;
      const difference = dt > 0 && dt <= step * 1.5 ? {
        dx, dy, distance: Math.hypot(dx, dy), vx: dx / dt, vy: dy / dt,
        speed: Math.hypot(dx, dy) / dt,
        bodySpeed: Math.hypot(current.bx - previous?.bx, current.by - previous?.by) / dt,
      } : {};
      if (measure !== 'confidence') {
        value = {...current, nx: x / width, ny: y / height, ...difference}[measure];
      }
    }
    previous = current;
    return [time, Number.isFinite(value) ? value : NaN];
  });
}

export function indexAt(samples, time) {
  let low = 0, high = samples.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (samples[mid][0] <= time) low = mid + 1;
    else high = mid;
  }
  return low - 1;
}

export function validThreshold({threshold, upper, op}) {
  return Number.isFinite(threshold) && (op !== 'between' || Number.isFinite(upper) && upper >= threshold);
}

// Formula pieces: {signal: id} for a signal, or 'AND' / 'OR' / '(' / ')'.
// AND binds tighter than OR, as in arithmetic. Returns {tree} or {error: {index, code}} where
// index is the piece where the problem is (pieces.length = at the end) and code is one of
// 'empty', 'operand' (a signal or "(" is needed), 'operator' (AND/OR is needed),
// 'unclosed' (a "(" is never closed), 'unopened' (a ")" without "("), 'unknown' (deleted signal).
export function parseFormula(pieces, knownSignals = null) {
  if (!pieces?.length) return {error: {index: 0, code: 'empty'}};
  let position = 0;
  const fail = (index, code) => { throw {index, code}; };
  const isSignal = piece => piece && typeof piece === 'object' && 'signal' in piece;
  const expression = () => {
    const terms = [term()];
    while (pieces[position] === 'OR') { position++; terms.push(term()); }
    return terms.length > 1 ? {op: 'OR', items: terms} : terms[0];
  };
  const term = () => {
    const factors = [factor()];
    while (pieces[position] === 'AND') { position++; factors.push(factor()); }
    return factors.length > 1 ? {op: 'AND', items: factors} : factors[0];
  };
  const factor = () => {
    const piece = pieces[position];
    if (isSignal(piece)) {
      if (knownSignals && !knownSignals.has(piece.signal)) fail(position, 'unknown');
      position++;
      return {signal: piece.signal};
    }
    if (piece === '(') {
      const open = position++;
      const inner = expression();
      if (pieces[position] !== ')') fail(position < pieces.length ? position : open, position < pieces.length ? 'operator' : 'unclosed');
      position++;
      return inner;
    }
    return fail(position, 'operand');
  };
  try {
    const tree = expression();
    if (position < pieces.length) fail(position, pieces[position] === ')' ? 'unopened' : 'operator');
    return {tree};
  } catch (error) {
    if (error && 'code' in error) return {error};
    throw error;
  }
}

export function formulaSignals(tree, found = new Set()) {
  if (!tree) return found;
  if ('signal' in tree) found.add(tree.signal);
  else tree.items.forEach(item => formulaSignals(item, found));
  return found;
}

// Three-valued evaluation: true, false or null (unknown because a value is missing).
function evaluate(tree, value) {
  if ('signal' in tree) return value(tree.signal);
  const results = tree.items.map(item => evaluate(item, value));
  if (tree.op === 'AND') return results.includes(false) ? false : results.includes(null) ? null : true;
  return results.includes(true) ? true : results.includes(null) ? null : false;
}

// `logic` combines the rules: a formula tree whose signals are rule.id values;
// true or 'all' = every rule (AND); false or 'any' = any rule (OR).
export function detect(rules, duration, logic, minimum, gap, bridgeMissing = false) {
  if (!rules.length || rules.some(rule => !rule.samples || !validThreshold(rule))) return [];
  const tree = logic && typeof logic === 'object' ? logic
    : {op: logic === true || logic === 'all' ? 'AND' : 'OR', items: rules.map((_, index) => ({signal: index}))};
  const indexOf = new Map(rules.map((rule, index) => [logic && typeof logic === 'object' ? rule.id : index, index]));
  const boundaries = new Set([0, duration]);
  for (const {samples, start, end, step} of rules) {
    if (start > 0 && start < duration) boundaries.add(start);
    for (let i = 0; i < samples.length; i++) {
      const time = samples[i][0];
      const until = Math.min(samples[i + 1]?.[0] ?? end, end, time + step * 1.5);
      if (time > 0 && time < duration) boundaries.add(time);
      if (until > 0 && until < duration) boundaries.add(until);
    }
  }
  const sorted = [...boundaries].sort((a, b) => a - b);
  const intervals = [];
  let missing = false;
  for (let i = 0; i + 1 < sorted.length; i++) {
    const start = sorted[i], end = sorted[i + 1], time = (start + end) / 2;
    const flags = rules.map(({samples, threshold, upper, op, start: first, end: limit, step, joined}) => {
      if (joined) {
        const index = indexAt(joined, time);
        if (index >= 0 && time < joined[index][1]) return true;
      }
      const sample = samples[indexAt(samples, time)];
      if (!sample || time < first || time >= limit ||
          time >= sample[0] + step * 1.5 || !Number.isFinite(sample[1])) {
        return null;
      }
      if (op === 'between') return sample[1] >= threshold && sample[1] <= upper;
      return op === '>=' ? sample[1] >= threshold : sample[1] <= threshold;
    });
    const state = evaluate(tree, id => flags[indexOf.get(id)] ?? null);
    const pass = state === true;
    const unknown = state === null;
    const last = intervals.at(-1);
    if (pass) {
      if (last && !missing && start - last.end <= gap + 1e-9) last.end = end;
      else intervals.push({start, end});
      missing = false;
    } else if (unknown && !bridgeMissing) {
      missing = true;
    }
  }
  return intervals.filter(({start, end}) => end - start + 1e-9 >= minimum);
}

export function parseEaf(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.documentElement.tagName !== 'ANNOTATION_DOCUMENT') throw Error('Could not read this EAF file.');
  const times = new Map([...doc.querySelectorAll('TIME_SLOT[TIME_VALUE]')].map(node =>
    [node.getAttribute('TIME_SLOT_ID'), Number(node.getAttribute('TIME_VALUE')) / 1000]));
  const annotations = new Map([...doc.querySelectorAll('[ANNOTATION_ID]')].map(node =>
    [node.getAttribute('ANNOTATION_ID'), node]));
  return [...doc.querySelectorAll('TIER')].map(tier => {
    const intervals = [];
    for (const annotation of tier.querySelectorAll('[ANNOTATION_ID]')) {
      let source = annotation;
      const visited = new Set();
      while (source?.hasAttribute('ANNOTATION_REF') && !visited.has(source)) {
        visited.add(source);
        source = annotations.get(source.getAttribute('ANNOTATION_REF'));
      }
      const start = times.get(source?.getAttribute('TIME_SLOT_REF1'));
      const end = times.get(source?.getAttribute('TIME_SLOT_REF2'));
      if (Number.isFinite(start) && end > start) {
        intervals.push({start, end, label: annotation.querySelector('ANNOTATION_VALUE')?.textContent ?? ''});
      }
    }
    return {name: tier.getAttribute('TIER_ID'), intervals};
  }).filter(tier => tier.intervals.length);
}

function attribute(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
  }[c]));
}

// Each interval's label (when set) becomes its annotation value; otherwise the tier name is used.
export function exportEaf(intervals, views, tier = 'target_gesture') {
  const bounds = intervals.map(({start, end, label}) =>
    [Math.round(start * 1000), Math.round(end * 1000), String(label || '').trim() || tier]).filter(([a, b]) => b > a);
  const times = [...new Set(bounds.flatMap(([a, b]) => [a, b]))].sort((a, b) => a - b);
  const ids = new Map(times.map((time, i) => [time, 'ts' + (i + 1)]));
  const media = views.map(view => {
    // ELAN adds TIME_ORIGIN to the annotation clock to get local media time.
    return `<MEDIA_DESCRIPTOR MEDIA_URL="${attribute(view.uri)}" MIME_TYPE="${attribute(view.mime || 'video/mp4')}" TIME_ORIGIN="${Math.round(-view.offset * 1000)}"/>`;
  }).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<ANNOTATION_DOCUMENT AUTHOR="" DATE="${new Date().toISOString()}" FORMAT="3.0" VERSION="3.0"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:noNamespaceSchemaLocation="http://www.mpi.nl/tools/elan/EAFv3.0.xsd">
  <HEADER MEDIA_FILE="" TIME_UNITS="milliseconds">${media}</HEADER>
  <TIME_ORDER>${times.map(time => `<TIME_SLOT TIME_SLOT_ID="${ids.get(time)}" TIME_VALUE="${time}"/>`).join('')}</TIME_ORDER>
  <TIER TIER_ID="${attribute(tier)}" LINGUISTIC_TYPE_REF="target_gesture">
    ${bounds.map(([a, b, value], i) => `<ANNOTATION><ALIGNABLE_ANNOTATION ANNOTATION_ID="a${i + 1}" TIME_SLOT_REF1="${ids.get(a)}" TIME_SLOT_REF2="${ids.get(b)}"><ANNOTATION_VALUE>${attribute(value)}</ANNOTATION_VALUE></ALIGNABLE_ANNOTATION></ANNOTATION>`).join('\n')}
  </TIER>
  <LINGUISTIC_TYPE GRAPHIC_REFERENCES="false" LINGUISTIC_TYPE_ID="target_gesture" TIME_ALIGNABLE="true"/>
</ANNOTATION_DOCUMENT>`;
}

export function overlap(predicted, reference, from, to) {
  const merge = intervals => {
    const union = [];
    for (const {start, end} of [...intervals].sort((a, b) => a.start - b.start)) {
      const a = Math.max(start, from), b = Math.min(end, to);
      if (a >= b) continue;
      const last = union.at(-1);
      if (last && a <= last.end) last.end = Math.max(last.end, b);
      else union.push({start: a, end: b});
    }
    return union;
  };
  const a = merge(predicted), b = merge(reference);
  const length = ranges => ranges.reduce((sum, range) => sum + range.end - range.start, 0);
  let common = 0;
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    common += Math.max(0, Math.min(a[i].end, b[j].end) - Math.max(a[i].start, b[j].start));
    if (a[i].end < b[j].end) i++;
    else j++;
  }
  return [length(a) ? common / length(a) : NaN, length(b) ? common / length(b) : NaN];
}

// Flag likely tracking ID switches for the selected person: the torso (shoulder midpoint,
// or box centre when shoulders are missing) jumps too far between samples, or the person box
// suddenly changes size. Distances are relative to the previous box diagonal so they do not
// depend on video resolution or how close the person stands to the camera.
// People are assumed to be seated or walking slowly, matching MAX_SPEED/JITTER in pose.py:
// a move is suspicious beyond jitter + speed × elapsed seconds.
export const trackJumpLimits = {jitter: .06, speed: .9, height: .3, heightRate: .3,
  area: .55, areaRate: .5, confidence: .4, merge: .3};

export function trackJumps(view, limits = trackJumpLimits) {
  const frames = view?.data?.frames;
  if (!frames || !view.track) return [];
  const usable = p => p && p[2] >= limits.confidence && Number.isFinite(p[0]) && Number.isFinite(p[1]) && (p[0] || p[1]);
  const events = [];
  let previous = null;
  for (const [localTime, tracks] of frames) {
    const track = tracks[view.track];
    if (!track) continue;
    const [box, points = []] = track;
    const width = Math.max(1, box[2] - box[0]), height = Math.max(1, box[3] - box[1]);
    const [left, right] = points;
    const current = {time: localTime + (view.offset || 0), width, height,
      box: [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2],
      torso: usable(left) && usable(right) ? [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2] : null};
    if (previous) {
      const elapsed = Math.max(1e-3, current.time - previous.time);
      const scale = Math.max(32, Math.hypot(previous.width, previous.height));
      const [a, b] = previous.torso && current.torso ? [previous.torso, current.torso] : [previous.box, current.box];
      const moved = Math.hypot(b[0] - a[0], b[1] - a[1]) / scale;
      const heightChange = Math.abs(Math.log(current.height / previous.height));
      const areaChange = Math.abs(Math.log(current.width * current.height / (previous.width * previous.height)));
      const reasons = [];
      if (moved > limits.jitter + limits.speed * elapsed) reasons.push('jump');
      if (heightChange > limits.height + limits.heightRate * elapsed ||
          areaChange > limits.area + limits.areaRate * elapsed) reasons.push('size');
      if (reasons.length) {
        const last = events.at(-1);
        if (last && current.time - last.end <= limits.merge) {
          last.end = current.time;
          last.reasons = [...new Set([...last.reasons, ...reasons])];
          last.moved = Math.max(last.moved, moved);
          last.sizeRatio = Math.max(last.sizeRatio, Math.exp(areaChange));
        } else {
          events.push({time: current.time, end: current.time, reasons, moved, sizeRatio: Math.exp(areaChange)});
        }
      }
    }
    previous = current;
  }
  return events;
}

// Keypoint preprocessing for the selected person, applied before any metric is computed.
// Body points below `confidence` become missing (their confidence is kept for the confidence
// metric). Gaps up to `interpolate` seconds between two valid samples are filled linearly,
// including samples where the person was not detected at all. Returns a view whose frames
// carry the cleaned person; other people are untouched.
export const preprocessDefaults = {confidence: .3, interpolate: .5};

export function preprocessView(view, {confidence = preprocessDefaults.confidence,
  interpolate = preprocessDefaults.interpolate} = {}) {
  const frames = view?.data?.frames;
  if (!frames || !view.track) return view;
  const track = view.track;
  const entries = frames.map(([, people]) => people[track] || null);
  const times = frames.map(([time]) => time);
  const valid = point => point && Number.isFinite(point[0]) && Number.isFinite(point[1]) && (point[0] || point[1]);
  const step = view.data.step || 0;
  const limit = Math.max(0, interpolate || 0) + step * .5 + 1e-6;
  const lerp = (a, b, f) => a + (b - a) * f;
  // Fill a per-sample series of values (null = missing) across short gaps.
  const fill = (values, blend) => {
    const out = values.slice();
    let previous = -1;
    for (let i = 0; i < values.length; i++) {
      if (values[i] == null) continue;
      if (previous >= 0 && i - previous > 1 && times[i] - times[previous] <= limit) {
        for (let k = previous + 1; k < i; k++) {
          out[k] = blend(values[previous], values[i], (times[k] - times[previous]) / (times[i] - times[previous]));
        }
      }
      previous = i;
    }
    return out;
  };
  const pointCount = Math.max(0, ...entries.map(entry => entry?.[1]?.length || 0));
  const boxes = fill(entries.map(entry => entry?.[0] || null), (a, b, f) => a.map((value, i) => lerp(value, b[i], f)));
  const points = Array.from({length: pointCount}, (_, joint) => fill(
    entries.map(entry => {
      const point = entry?.[1]?.[joint];
      return valid(point) && !(point[2] < confidence) ? point : null;
    }),
    (a, b, f) => [lerp(a[0], b[0], f), lerp(a[1], b[1], f), NaN]));
  const hasHands = entries.some(entry => entry?.[2]);
  const hands = hasHands ? [0, 1].map(side => fill(
    entries.map(entry => entry?.[2]?.[side] || null),
    (a, b, f) => a.map((point, i) => [lerp(point[0], b[i][0], f), lerp(point[1], b[i][1], f)]))) : null;
  let changed = 0;
  const cleaned = frames.map((frame, index) => {
    const entry = entries[index];
    if (!entry && !boxes[index]) return frame;
    const body = Array.from({length: pointCount}, (_, joint) => {
      if (points[joint][index]) return points[joint][index];
      const original = entry?.[1]?.[joint];
      return [NaN, NaN, original?.[2] ?? NaN];
    });
    const person = [entry?.[0] || boxes[index], body];
    if (hands) person.push([hands[0][index], hands[1][index]]);
    else if (entry?.[2]) person.push(entry[2]);
    if (!entry) changed++;
    return [frame[0], {...frame[1], [track]: person}, ...frame.slice(2)];
  });
  return {...view, data: {...view.data, frames: cleaned}, filledSamples: changed};
}

// Carry user labels over to freshly detected intervals: each saved label goes to the current
// interval it overlaps most (at least half of the shorter one). Returns the labels per interval
// and which saved entries were used.
export function matchLabels(intervals, saved) {
  const labels = intervals.map(() => '');
  const used = new Set();
  const pairs = [];
  saved.forEach((entry, s) => intervals.forEach((interval, i) => {
    const common = Math.min(entry.end, interval.end) - Math.max(entry.start, interval.start);
    const shorter = Math.min(entry.end - entry.start, interval.end - interval.start);
    if (common > 0 && shorter > 0 && common >= shorter * .5) pairs.push([common, s, i]);
  }));
  pairs.sort((a, b) => b[0] - a[0]);
  for (const [, s, i] of pairs) {
    if (used.has(s) || labels[i]) continue;
    labels[i] = saved[s].label;
    used.add(s);
  }
  return {labels, used};
}
