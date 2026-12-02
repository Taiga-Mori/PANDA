import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const source = await fs.readFile(new URL('../static/signals.js', import.meta.url), 'utf8');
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
