import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const source = await fs.readFile(new URL('../pandagesture/static/signals.js', import.meta.url), 'utf8');
const signals = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));

const hand = [
  [0, 0], [0, -1], [0, -2], [0, -3], [0, -4],
  [1, -1], [1, -2], [1, -3], [1, -4],
  [2, -1], [2, -2], [2, -3], [2, -4],
  [3, -1], [3, -2], [3, -3], [3, -4],
  [4, -1], [4, -2], [4, -3], [4, -4],
].map(([x, y]) => [x * 10, y * 10]);
const points = Array.from({length: 7}, () => [0, 0, .9]);
const view = {offset: 0, track: '1', data: {width: 100, height: 100, step: .1,
  frames: [[0, {'1': [[0, 0, 10, 10], points, [hand, null]]}]]}};

assert(signals.metricOptions(7, true).some(([metric]) => metric === 'openness'));
assert.equal(signals.metricOptions(8, true).some(([metric]) => metric === 'openness'), false);
assert(Number.isFinite(signals.series(view, 7, 'openness')[0][1]));
assert.equal(signals.invertDisplay('y'), true);
assert.equal(signals.invertDisplay('ny'), true);
assert.equal(signals.invertDisplay('dy'), true);
assert.equal(signals.invertDisplay('vy'), true);
assert.equal(signals.invertDisplay('pairY'), true);
assert.equal(signals.invertDisplay('by'), false);

points[4] = [23, 34, .01];
assert.equal(signals.series(view, 4, 'x')[0][1], 23);
assert.equal(signals.series(view, 4, 'confidence')[0][1], .01);

const samples = [[0, 0], [.1, 1], [.2, 1], [.3, 0]];
const intervals = signals.detect([{samples, start: 0, end: .4, step: .1,
  threshold: .5, upper: NaN, op: '>='}], .4, true, 0, 0);
assert.deepEqual(intervals, [{start: .1, end: .3}]);

const eaf = signals.exportEaf(intervals, [{uri: 'file:///video.mp4', mime: 'video/mp4', offset: 0}], 'wave');
assert(eaf.includes('<TIER TIER_ID="wave"'));
assert(eaf.includes('<ANNOTATION_VALUE>wave</ANNOTATION_VALUE>'));
assert.equal(eaf.includes('self-touch'), false);

console.log('signal metrics and binary detection: ok');

{
  const person = (x, y, size = 100) => [[x - size / 2, y - size, x + size / 2, y + size],
    [[x - 20, y - 50, .9], [x + 20, y - 50, .9]]];
  const steady = Array.from({length: 10}, (_, i) => [i / 10, {'1': person(100 + i * 2, 200)}]);
  const view = {offset: 0, track: '1', data: {frames: steady}};
  assert.deepEqual(signals.trackJumps(view), []);
  const jumped = steady.map(([t, people], i) => [t, i >= 5 ? {'1': person(300, 200)} : people]);
  const jumps = signals.trackJumps({...view, data: {frames: jumped}});
  assert.equal(jumps.length, 1);
  assert.equal(jumps[0].time, .5);
  assert(jumps[0].reasons.includes('jump'));
  const resized = steady.map(([t, people], i) => [t, i >= 5 ? {'1': person(110, 200, 200)} : people]);
  const sizes = signals.trackJumps({...view, data: {frames: resized}});
  assert.equal(sizes.length, 1);
  assert(sizes[0].reasons.includes('size'));
  console.log('track jump detection: ok');
}

{
  const person = (x, c = .9) => [[x - 10, 0, x + 10, 40], [[x, 5, c], [x + 4, 5, c]]];
  const frames = [[0, {'1': person(0)}], [.1, {}], [.2, {}], [.3, {'1': person(30)}],
    [.4, {'1': person(40, .1)}], [.5, {'1': person(50)}], [2, {'1': person(200)}]];
  const view = {offset: 0, track: '1', data: {step: .1, frames}};
  const cleaned = signals.preprocessView(view, {confidence: .3, interpolate: .5});
  const at = i => cleaned.data.frames[i][1]['1'];
  const round = values => values.map(value => Math.round(value * 1e6) / 1e6);
  assert.equal(cleaned.filledSamples, 2);
  assert.deepEqual(round(at(1)[1][0].slice(0, 2)), [10, 5]);
  assert.deepEqual(round(at(2)[0]), [10, 0, 30, 40]);
  assert.deepEqual(round(at(4)[1][0].slice(0, 2)), [40, 5]);
  assert(Number.isNaN(at(4)[1][0][2]));
  assert.equal(cleaned.data.frames[5][1]['1'][1][0][0], 50);
  const none = signals.preprocessView(view, {confidence: .3, interpolate: 0});
  assert.equal(none.data.frames[1][1]['1'], undefined);
  assert(Number.isNaN(none.data.frames[4][1]['1'][1][0][0]));
  assert.equal(none.data.frames[4][1]['1'][1][0][2], .1);
  const xs = signals.series(cleaned, 0, 'x');
  assert.equal(xs.length, 7);
  assert(xs.every(([, value]) => Number.isFinite(value)));
  console.log('keypoint preprocessing: ok');
}

{
  // Formula: (a AND b) OR c
  const make = values => values.map((value, i) => [i / 10, value]);
  const base = {start: 0, end: .6, step: .1, threshold: .5, upper: NaN, op: '>='};
  const a = {...base, id: 'a', samples: make([1, 1, 0, 0, 0, 0])};
  const b = {...base, id: 'b', samples: make([1, 0, 0, 1, 0, 0])};
  const c = {...base, id: 'c', samples: make([0, 0, 0, 1, 1, 0])};
  const round = list => list.map(({start, end}) => [Math.round(start * 10) / 10, Math.round(end * 10) / 10]);
  const S = id => ({signal: id});
  const parse = pieces => signals.parseFormula(pieces, new Set(['a', 'b', 'c']));
  const {tree} = parse([S('a'), 'AND', S('b'), 'OR', S('c')]);
  assert.deepEqual(tree, {op: 'OR', items: [{op: 'AND', items: [S('a'), S('b')]}, S('c')]});
  assert.deepEqual(round(signals.detect([a, b, c], .6, tree, 0, 0)), [[0, .1], [.3, .5]]);
  // Parentheses change the grouping: a AND (b OR c)
  const grouped = parse([S('a'), 'AND', '(', S('b'), 'OR', S('c'), ')']).tree;
  assert.deepEqual(round(signals.detect([a, b, c], .6, grouped, 0, 0)), [[0, .1]]);
  assert.deepEqual([...signals.formulaSignals(grouped)].sort(), ['a', 'b', 'c']);
  // Errors point at the piece that is wrong.
  assert.deepEqual(parse([]).error, {index: 0, code: 'empty'});
  assert.deepEqual(parse([S('a'), 'AND']).error, {index: 2, code: 'operand'});
  assert.deepEqual(parse([S('a'), S('b')]).error, {index: 1, code: 'operator'});
  assert.deepEqual(parse(['(', S('a')]).error, {index: 0, code: 'unclosed'});
  assert.deepEqual(parse([S('a'), ')']).error, {index: 1, code: 'unopened'});
  assert.deepEqual(parse(['AND', S('a')]).error, {index: 0, code: 'operand'});
  assert.deepEqual(parse([S('z')]).error, {index: 0, code: 'unknown'});
  // Legacy booleans still mean AND / OR over all rules.
  assert.deepEqual(round(signals.detect([a, b], .6, true, 0, 0)), [[0, .1]]);
  assert.deepEqual(round(signals.detect([a, b], .6, false, 0, 0)), [[0, .2], [.3, .4]]);
  // A missing value makes the formula unknown, not false, so gaps around it are not joined.
  const missing = {...base, id: 'm', samples: make([1, NaN, 1, 0, 0, 0])};
  assert.deepEqual(round(signals.detect([missing], .6, S('m'), 0, .5)), [[0, .1], [.2, .3]]);
  console.log('signal formulas: ok');
}

{
  const eaf = signals.exportEaf([{start: 0, end: 1, label: 'wave'}, {start: 2, end: 3, label: ''}],
    [{uri: 'file:///v.mp4', offset: 0}], 'R_gesture');
  assert(eaf.includes('<ANNOTATION_VALUE>wave</ANNOTATION_VALUE>'));
  assert(eaf.includes('<ANNOTATION_VALUE>R_gesture</ANNOTATION_VALUE>'));
  const saved = [{start: 1, end: 2, label: 'beat'}, {start: 5, end: 6, label: 'point'}, {start: 9, end: 9.1, label: 'gone'}];
  const {labels, used} = signals.matchLabels([{start: 1.1, end: 2.2}, {start: 4.9, end: 5.8}, {start: 7, end: 8}], saved);
  assert.deepEqual(labels, ['beat', 'point', '']);
  assert.deepEqual([...used].sort(), [0, 1]);
  console.log('event labels: ok');
}

{
  // Auto: ranges are merged, and the suggested formula combines cards to fit the selection.
  const store = new Map();
  globalThis.localStorage ??= {getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)),
    removeItem: key => store.delete(key)};
  globalThis.navigator ??= {language: 'en'};
  const picker = await import(new URL('../pandagesture/static/point-picker.js', import.meta.url));
  assert.deepEqual(picker.mergeRanges([5, 6]), [[5, 6]]);
  assert.deepEqual(picker.mergeRanges([[4, 5], [1, 2], [1.5, 3], [7, 7]]), [[1, 3], [4, 5]]);
  // Ten seconds at 10 Hz. Card a is high in 2-4 s and 6-8 s, card b in 3-7 s; only a AND b
  // is high exactly in the selected 3-4 s and 6-7 s.
  const times = Array.from({length: 100}, (_, i) => i / 10);
  const card = (id, on) => ({id, samples: times.map(t => [t, on(t) ? 1 : 0]), start: 0, end: 10, step: .1,
    threshold: .5, upper: NaN, op: '>='});
  const a = card('a', t => (t >= 2 && t < 4) || (t >= 6 && t < 8)), b = card('b', t => t >= 3 && t < 7);
  const both = picker.suggestFormula([a, b], [[3, 4], [6, 7]], 10, 0, 0);
  assert.deepEqual(both.pieces, [{signal: 'a'}, 'AND', {signal: 'b'}]);
  assert(both.f1 > .95);
  // One card that already fits stays alone: a second card must clearly help.
  assert.deepEqual(picker.suggestFormula([b, a], [3, 7], 10, 0, 0).pieces, [{signal: 'b'}]);
  assert.deepEqual(picker.formulaPieces({op: 'AND', items: [{op: 'OR', items: [{signal: 'a'}, {signal: 'b'}]}, {signal: 'c'}]}),
    ['(', {signal: 'a'}, 'OR', {signal: 'b'}, ')', 'AND', {signal: 'c'}]);
  console.log('auto suggestions: ok');
}
