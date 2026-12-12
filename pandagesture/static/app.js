import {joints, measures, series, indexAt, detect, validThreshold, parseEaf, exportEaf, overlap, invertDisplay, trackJumps, parseFormula, formulaSignals, matchLabels,
  trackJumpLimits, preprocessView, preprocessDefaults} from './signals.js';
import {tr, jointLabel, localize, getLanguage, setLanguage} from './i18n.js';

import {mergeRanges, openPointPicker, suggestFormula, suggestSignals} from './point-picker.js';
import {showHelp} from './help.js';

const $ = id => document.getElementById(id);
const poseLinks = [[6,0],[6,1],[0,1],[0,2],[2,4],[1,3],[3,5]];
const views = [];
const rules = [];
let tiers = [], intervals = [], reference = [], windowRange = null, duration = 0;
// Highlighted time ranges, merged and sorted; Shift+drag adds one, a plain drag replaces them.
let timeSelection = [], rangeDrag = null, playbackRange = null, playbackKind = null;
// Ranges still to play after playbackRange, and the short pause between them.
let playbackQueue = [], playbackTimer = null;
const rangePause = .1;
let busy = false, pendingUpdate = 0;
let project = localStorage.getItem('panda-project') || localStorage.getItem('hand-gesture-project') || '', browsedFolder = '';
let folderRequest = 0;
const timeLabel = value => {
  const ms = Math.max(0, Math.round(value * 1000));
  return String(Math.floor(ms / 60000)).padStart(2, '0') + ':' +
    ((ms % 60000) / 1000).toFixed(3).padStart(6, '0');
};
const number = id => $(id).valueAsNumber;
const optionList = (select, entries, value) => {
  select.replaceChildren(...entries.map(([key, label]) => new Option(label, key)));
  if (entries.some(([key]) => String(key) === String(value))) select.value = value;
};
const selectedTier = () => tiers.find(tier => tier.name === $('tier').value);
let statusMessage = () => '';
// Processing settings. Tracking values rerun the server-side ID post-processing (Reprocess);
// keypoint values (confidence filter, gap filling) apply immediately in the browser.
const processingDefaults = {maxSpeed: .9, jitter: .06, maxAreaChange: 2, maxGap: null, ...preprocessDefaults};
const processingFields = {maxSpeed: 'procMaxSpeed', jitter: 'procJitter', maxAreaChange: 'procAreaChange',
  maxGap: 'procMaxGap', confidence: 'procConfidence', interpolate: 'procInterpolate'};
const trackingFields = ['maxSpeed', 'jitter', 'maxAreaChange', 'maxGap'];
let processing = {...processingDefaults};
const trackingRequest = () => ({max_speed: processing.maxSpeed, jitter: processing.jitter,
  max_area_change: Math.log(processing.maxAreaChange), max_gap: processing.maxGap});
function cleanProcessing(saved) {
  const clean = {...processingDefaults};
  const limits = {maxSpeed: [.05, 20], jitter: [0, 2], maxAreaChange: [1.05, 100], maxGap: [.1, 30],
    confidence: [0, 1], interpolate: [0, 10]};
  for (const [name, [low, high]] of Object.entries(limits)) {
    const value = saved?.[name];
    if (value === null || value === undefined || value === '') continue;
    const number = Number(value);
    if (Number.isFinite(number) && number >= low && number <= high) clean[name] = number;
  }
  return clean;
}
// True when a view's data was post-processed with other tracking settings than the current ones.
function trackingStale(view) {
  const params = view.data?.tracking?.params;
  if (!params) return false;
  const wanted = trackingRequest();
  const gap = wanted.max_gap ?? Math.min(2, Math.max(1, 5 / view.data.rate));
  return Math.abs(params.max_speed - wanted.max_speed) > 1e-9 || Math.abs(params.jitter - wanted.jitter) > 1e-9 ||
    Math.abs(params.max_area_change - wanted.max_area_change) > 1e-9 || Math.abs(params.max_gap - gap) > 1e-9;
}
function status(message, params) {
  statusMessage = typeof message === 'function' ? message : () => tr(message, params);
  $('status').textContent = statusMessage();
}
function personOptions(view) {
  const counts = view.counts || [];
  optionList(view.select, [['', tr('Choose a person')], ...counts.map(([id, count]) =>
    [id, tr('Person #{id} ({count} samples)', {id, count})])], view.track);
}
function personStatus(view, message) {
  view.message = typeof message === 'function' ? message : () => tr(message);
  view.card.querySelector('.view-state').textContent = view.message();
}
const master = () => views[0]?.video;
const now = () => master()?.currentTime || 0;
const pause = () => {
  clearTimeout(playbackTimer);
  playbackTimer = null;
  playbackQueue = [];
  playbackRange = null;
  playbackKind = null;
  views.forEach(view => view.video.pause());
};

async function request(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw Error(data.error || response.statusText);
  return data;
}

function seek(time) {
  if (!master() || !duration) return;
  master().currentTime = Math.max(0, Math.min(duration, time));
  sync(true);
  paint();
}

function sync(force = false) {
  const clock = master();
  if (!clock) return;
  for (const view of views.slice(1)) {
    const local = clock.currentTime - view.offset;
    const video = view.video;
    if (!Number.isFinite(video.duration)) continue;
    const inside = local >= 0 && local < video.duration;
    const target = Math.max(0, Math.min(video.duration, local));
    if (force || Math.abs(video.currentTime - target) > .12) video.currentTime = target;
    if ((!inside || clock.paused) && !video.paused) video.pause();
    if (inside && !clock.paused && video.paused) video.play().catch(() => {});
  }
}

function addView(file) {
  if (views.some(view => view.id === file.id)) return;
  const card = document.createElement('article');
  card.className = 'view';
  card.innerHTML = `
    <div class="view-head"><strong></strong><span class="view-tools">
      <button type="button" class="closeup" aria-pressed="false" disabled>Close-up</button>
      <button type="button" class="remove" aria-label="Remove video" title="Remove video">×</button></span></div>
    <div class="picture"><div class="stage"><video playsinline preload="metadata"></video><canvas aria-label="Select a person"></canvas></div></div>
    <div class="view-controls"><label>Person<select><option value="">Choose a person</option></select></label></div>
    <div class="view-state"></div>
    <div class="track-check" hidden><span class="track-count"></span>
      <button type="button" class="prev-switch" title="Previous possible ID switch">◀</button>
      <button type="button" class="next-switch" title="Next possible ID switch">▶</button></div>`;
  const video = card.querySelector('video');
  const canvas = card.querySelector('canvas');
  const select = card.querySelector('select');
  const view = {...file, card, video, canvas, select, offset: 0, track: '', data: null};
  card.querySelector('strong').textContent = file.name;
  canvas.title = 'Click a person box after analysis';
  video.src = file.url;
  video.addEventListener('loadedmetadata', () => { refreshVideos(); sync(true); applyCloseUp(view); });
  video.addEventListener('error', () => {
    personStatus(view, 'Cannot play this file. Try an H.264 MP4.');
  });
  video.addEventListener('pause', () => { if (master() === video) { sync(); paint(); } });
  video.addEventListener('ended', () => { if (master() === video) pause(); });
  video.addEventListener('seeked', paint);
  video.addEventListener('volumechange', () => { if (view !== views[0]) video.muted = true; });
  select.onchange = () => { view.track = select.value; handsHold = false; refresh(); };
  card.querySelector('.prev-switch').onclick = () => goToSwitch(view, -1);
  card.querySelector('.next-switch').onclick = () => goToSwitch(view, 1);
  iconButton(card.querySelector('.closeup'), 'zoom', 'Close-up', 'Zoom in on the area the selected person moves in');
  card.querySelector('.closeup').onclick = () => {
    view.closeUp = !view.closeUp;
    applyCloseUp(view);
  };
  card.querySelector('.remove').onclick = () => {
    if (busy) return;
    const previousMaster = views[0];
    pause();
    views.splice(views.indexOf(view), 1);
    card.remove();
    video.removeAttribute('src');
    video.load();
    windowRange = null;
    if (view === previousMaster) timeSelection = [];
    refreshVideos();
    refresh();
  };
  canvas.onclick = event => {
    const frame = currentFrame(view);
    if (!frame) return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * canvas.width / rect.width;
    const y = (event.clientY - rect.top) * canvas.height / rect.height;
    const hits = Object.entries(frame[1]).filter(([, [[a, b, c, d]]]) =>
      x >= a && x <= c && y >= b && y <= d);
    hits.sort(([, [[a,b,c,d]]], [, [[e,f,g,h]]]) => (c-a)*(d-b) - (g-e)*(h-f));
    if (hits.length) {
      view.track = select.value = hits[0][0];
      handsHold = false;
      refresh();
    }
  };
  views.push(view);
  $('views').append(card);
  localize(card);
  personOptions(view);
  refreshVideos();
  refresh();
}

function refreshVideos() {
  duration = Number.isFinite(master()?.duration) ? master().duration : 0;
  $('empty').hidden = views.length > 0;
  $('seek').max = duration;
  $('play').disabled = $('seek').disabled = !duration;
  $('playSelection').disabled = !duration || !timeSelection.length;
  $('previousFrame').disabled = $('nextFrame').disabled = !duration;
  $('analyze').disabled = $('openAnalyze').disabled = busy || !views.length;
  $('files').disabled = $('project').disabled = $('modelMode').disabled = busy;
  views.forEach((view, i) => {
    view.video.muted = i !== 0;
    view.offset = 0; // all videos are assumed to be recorded in sync
    view.card.querySelector('.remove').disabled = busy;
  });
  fitVideos();
  paint();
}

// Running server jobs (pose analysis and finger analysis); the stop button cancels them all.
const activeJobs = new Set();
let handsHold = false; // after a stop, fingers wait until a person is chosen again
function updateCancel() {
  $('cancelJobs').hidden = !activeJobs.size;
}

// Poll a server job until it finishes; a cancelled job throws an error with .cancelled set.
async function waitForJob(job, report) {
  activeJobs.add(job);
  updateCancel();
  try {
    let state;
    do {
      state = await request('/api/jobs/' + job);
      report(state);
      if (!state.result && !state.error) await new Promise(resolve => setTimeout(resolve, 700));
    } while (!state.result && !state.error);
    if (state.cancelled) throw Object.assign(Error(tr('Stopped')), {cancelled: true});
    if (state.error) throw Error(state.error);
    return state;
  } finally {
    activeJobs.delete(job);
    updateCancel();
  }
}

async function stopJobs() {
  handsHold = true;
  await Promise.all([...activeJobs].map(job =>
    request('/api/jobs/' + job + '/cancel', {method: 'POST'}).catch(() => null)));
}

async function loadAnalysis(view, settings, label) {
  const {job} = await request('/api/analyze', {
    method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({id: view.id, ...settings, project, tracking: trackingRequest()}),
  });
  return waitForJob(job, state => status(`${label} · ${tr(state.stage)} · ${Math.round(state.progress * 100)}%`));
}

// After reprocessing, person numbers can change. Follow the selected person by finding the new
// ID that shares the most detections (identical boxes) with the previously selected track.
function followTrack(oldData, oldTrack, newData) {
  if (!oldData || !oldTrack) return '';
  const shared = new Map();
  oldData.frames.forEach(([, people], index) => {
    const box = people[oldTrack]?.[0];
    const next = newData.frames[index]?.[1];
    if (!box || !next) return;
    for (const [id, person] of Object.entries(next)) {
      if (person[0].every((value, i) => value === box[i])) shared.set(id, (shared.get(id) || 0) + 1);
    }
  });
  return [...shared].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
}

function setViewData(view, data, keepTrack) {
  const previous = view.data, previousTrack = view.track;
  view.data = data;
  const counts = new Map();
  for (const [, people] of view.data.frames) {
    for (const key of Object.keys(people)) counts.set(key, (counts.get(key) || 0) + 1);
  }
  view.track = keepTrack ? followTrack(previous, previousTrack, data) : '';
  view.counts = [...counts].sort((a, b) => b[1] - a[1]);
  personOptions(view);
  // Only problems are shown under the video.
  personStatus(view, counts.size ? '' : 'No person tracks in this range.');
}

async function analyze() {
  const start = number('start'), end = $('end').value ? number('end') : null, rate = number('rate');
  if (!(start >= 0 && (end === null || end > start) && rate >= 1 && rate <= 60)) {
    status('Check the time range and sample rate.');
    return;
  }
  busy = true;
  handsHold = false;
  pause();
  refreshVideos();
  let failures = 0, completed = 0, stopped = false;
  const snapshot = [...views];
  const mode = $('modelMode').value;
  let reused = 0, reusedPose = 0;
  try {
    for (const view of snapshot) {
      try {
        const settings = {start: Math.max(0, start - view.offset), end: end === null ? null : end - view.offset, rate, mode,
          model: $('poseModel').value};
        const state = await loadAnalysis(view, settings, `${completed + 1}/${snapshot.length} ${view.name}`);
        reused += Number(Boolean(state.reused));
        reusedPose += Number(Boolean(state.pose_reused));
        view.analysis = settings;
        setViewData(view, state.result, false);
      } catch (error) {
        if (error.cancelled) {
          stopped = true;
          break;
        }
        failures++;
        personStatus(view, error.message);
      }
      completed++;
    }
    if (stopped) {
      status('Analysis stopped.');
      refresh();
      return;
    }
    const finish = Math.min(end ?? duration, duration);
    windowRange = finish > start ? [start, finish] : null;
    seek(start);
    status(() => failures ? tr('{count} video analyses failed.', {count: failures}) :
      [tr('Analysis complete'), reused ? tr('{count} loaded from project cache', {count: reused}) : null,
        reusedPose ? tr('{count} body analyses reused', {count: reusedPose}) : null,
        tr('Select a person')].filter(Boolean).join(' · '));
    refresh();
  } finally {
    busy = false;
    refreshVideos();
  }
}

function fillProcessingInputs() {
  for (const [name, id] of Object.entries(processingFields)) {
    const value = processing[name];
    if (document.activeElement !== $(id)) $(id).value = value ?? '';
  }
}

// Summary of the processing state for each analyzed video, shown in the processing dialog.
function paintProcessing() {
  if (!$('processingDialog').open) return;
  fillProcessingInputs();
  const analyzed = views.filter(view => view.data);
  const stale = analyzed.some(trackingStale);
  $('reprocess').disabled = busy || !analyzed.some(view => view.analysis);
  $('reprocess').classList.toggle('needed', stale);
  const lines = analyzed.map(view => {
    const box = document.createElement('div');
    const head = document.createElement('p');
    const tracking = view.data.tracking;
    head.textContent = view.name + (tracking ? ' · ' + tr('{people} person IDs · {repairs} ID repairs',
      {people: tracking.stable_tracks, repairs: tracking.id_repairs}) : '');
    box.append(head);
    if (trackingStale(view)) {
      const note = document.createElement('p');
      note.className = 'stale';
      note.textContent = tr('Tracking settings changed · press Reprocess to apply');
      box.append(note);
    }
    if (view.track) {
      const prepared = preparedView(view);
      const frames = prepared.data.frames;
      let present = 0, points = 0, removed = 0;
      for (const [, people] of frames) {
        const person = people[view.track];
        if (!person) continue;
        present++;
        for (const point of person[1]) {
          points++;
          if (!Number.isFinite(point[0])) removed++;
        }
      }
      const percent = value => (100 * value).toFixed(1) + '%';
      const detail = document.createElement('p');
      detail.textContent = tr('Person #{id}: not detected in {missing} of samples · {filled} samples filled · {removed} of body keypoints missing or below confidence · {switches} possible ID switches', {
        id: view.track, missing: percent(1 - present / Math.max(1, frames.length)),
        filled: prepared.filledSamples || 0, removed: percent(removed / Math.max(1, points)),
        switches: (view.switches || []).length});
      box.append(detail);
    }
    return box;
  });
  if (!lines.length) {
    const empty = document.createElement('p');
    empty.textContent = tr('Analyze a video to see the processing results.');
    lines.push(empty);
  }
  $('processingSummary').replaceChildren(...lines);
}

// Rerun only the ID post-processing on the saved pose results with the current settings.
async function reprocess() {
  const targets = views.filter(view => view.data && view.analysis);
  if (!targets.length || busy) return;
  busy = true;
  pause();
  refreshVideos();
  let failures = 0, completed = 0;
  try {
    for (const view of targets) {
      try {
        const state = await loadAnalysis(view, view.analysis, `${completed + 1}/${targets.length} ${view.name}`);
        setViewData(view, state.result, true);
      } catch (error) {
        if (error.cancelled) {
          status('Analysis stopped.');
          refresh();
          return;
        }
        failures++;
        personStatus(view, error.message);
      }
      completed++;
    }
    status(() => failures ? tr('{count} video analyses failed.', {count: failures})
      : tr('Reprocessed {count} videos · the selected person was matched to the new person numbers', {count: targets.length}));
    refresh();
  } finally {
    busy = false;
    refreshVideos();
    paintProcessing();
  }
}

function currentFrame(view) {
  if (!view.data) return null;
  const t = now() - view.offset;
  if (t >= view.data.end) return null;
  const i = indexAt(view.data.frames, t + .001);
  const frame = view.data.frames[i];
  return frame && t - frame[0] <= view.data.step * 1.5 ? frame : null;
}

function paintVideo(view) {
  const {canvas, video} = view;
  if (!video.videoWidth) return;
  const width = view.data?.width || video.videoWidth, height = view.data?.height || video.videoHeight;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const frame = currentFrame(view);
  if (!frame) return;
  for (const [id, [box, points, hands]] of Object.entries(frame[1])) {
    const active = id === view.track;
    if (!active && !video.paused) continue;
    const [x, y, right, bottom] = box;
    ctx.strokeStyle = active ? '#55e9bc' : '#fff';
    ctx.lineWidth = active ? 3 : 1;
    ctx.strokeRect(x, y, right - x, bottom - y);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('#' + id, x + 4, y + 18);
    if (!active) continue;
    ctx.lineWidth = 2;
    for (const [a, b] of poseLinks) {
      if (!points[a] || !points[b] || !(points[a][0] || points[a][1]) || !(points[b][0] || points[b][1])) continue;
      ctx.beginPath();
      ctx.moveTo(points[a][0], points[a][1]);
      ctx.lineTo(points[b][0], points[b][1]);
      ctx.stroke();
    }
    for (const [px, py] of points) {
      if (!(px || py)) continue;
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, 2 * Math.PI);
      ctx.fill();
    }
    for (const hand of hands || []) {
      if (!hand) continue;
      ctx.strokeStyle = '#ffd18f';
      ctx.fillStyle = '#ffd18f';
      ctx.lineWidth = 1.5;
      for (let i = 1; i <= 20; i++) {
        const parent = i % 4 === 1 ? 0 : i - 1;
        ctx.beginPath();
        ctx.moveTo(...hand[parent]);
        ctx.lineTo(...hand[i]);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(...hand[i], 2, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  }
  paintActiveKeypoints(view, ctx, frame);
  const suspect = view.track && frame[1][view.track] && activeSwitch(view, now());
  if (suspect) {
    const [x, y, right, bottom] = frame[1][view.track][0];
    const size = Math.max(14, Math.min(canvasScale(view) * 15, 32));
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = '#ff5a5a';
    ctx.lineWidth = Math.max(3, size / 4);
    ctx.setLineDash([size / 1.5, size / 3]);
    ctx.strokeRect(x, y, right - x, bottom - y);
    ctx.setLineDash([]);
    ctx.font = `bold ${size}px sans-serif`;
    ctx.fillText(tr('ID switch?'), x + 4, Math.max(size, y - 6));
    ctx.restore();
  }
}

// Possible tracking ID switches (sudden torso jumps or box size changes) for each view's person.
function preparedView(view) {
  const key = [view.data, view.track, view.offset, processing.confidence, processing.interpolate, view.handsVersion];
  if (!view.preparedKey || key.some((value, i) => value !== view.preparedKey[i])) {
    view.prepared = preprocessView(view, processing);
    view.preparedKey = key;
  }
  return view.prepared;
}

function updateSwitches(view) {
  const key = [view.data, view.track, view.offset, processing.maxSpeed, processing.jitter, processing.maxAreaChange];
  if (!view.switchKey || key.some((value, i) => value !== view.switchKey[i])) {
    view.switches = trackJumps(view, {...trackJumpLimits, speed: processing.maxSpeed,
      jitter: processing.jitter, area: Math.log(processing.maxAreaChange)});
    view.switchKey = key;
  }
  const box = view.card.querySelector('.track-check');
  box.hidden = !view.data || !view.track || !view.switches.length;
  box.classList.toggle('found', view.switches.length > 0);
  box.querySelector('.track-count').textContent = view.switches.length
    ? tr('Possible ID switches: {count}', {count: view.switches.length})
    : tr('No sudden jumps or size changes');
}

function switchReason(event) {
  return event.reasons.map(reason => tr(reason === 'jump' ? 'sudden torso movement' : 'sudden box size change')).join(' · ');
}

function goToSwitch(view, direction) {
  const time = now(), lead = .3;
  const list = view.switches || [];
  const target = direction > 0
    ? list.find(event => event.time - lead > time + 1e-3)
    : [...list].reverse().find(event => event.time - lead < time - 1e-3);
  if (!target) return;
  const [start, end] = range();
  if (windowRange && (target.time < start || target.time > end)) {
    const span = end - start;
    const next = Math.max(0, Math.min(duration - span, target.time - span / 2));
    windowRange = [next, next + span];
  }
  seek(Math.max(0, target.time - lead));
  status(() => tr('Possible ID switch at {time} · {reason}', {time: timeLabel(target.time), reason: switchReason(target)}));
  refresh();
}

function activeSwitch(view, time) {
  const margin = (view.data?.step || .1) * 1.5;
  return (view.switches || []).find(event => time >= event.time - margin && time <= event.end + margin);
}

// Detection formula built from pieces: {signal: rule id}, 'AND', 'OR', '(' and ')'.
// Signals are shown by their card number (position in the list), stored by a stable id.
let formula = [];
let ruleCounter = 0;
const newRuleId = () => 's' + Date.now().toString(36) + (ruleCounter++).toString(36);
const isSignalPiece = piece => piece && typeof piece === 'object' && typeof piece.signal === 'string';
function cleanFormula(pieces) {
  return Array.isArray(pieces) ? pieces.filter(piece => ['AND', 'OR', '(', ')'].includes(piece) || isSignalPiece(piece))
    .map(piece => typeof piece === 'object' ? {signal: piece.signal} : piece) : [];
}
// Settings saved before formulas: groups (AND inside, OR between), or the old
// "All signals (AND)" / "Any signal (OR)" choice. Disabled signals are left out.
function legacyFormula(saved, added) {
  const used = added.filter(({source}) => source.enabled !== false);
  let groups;
  if (used.some(({source}) => typeof source.group === 'string')) {
    const byGroup = new Map();
    for (const item of used) byGroup.set(item.source.group || 'A', [...(byGroup.get(item.source.group || 'A') || []), item]);
    groups = [...byGroup.keys()].sort().map(key => byGroup.get(key));
  } else {
    groups = saved?.controls?.logic === 'all' ? [used] : used.map(item => [item]);
  }
  const pieces = [];
  groups.filter(group => group.length).forEach((group, index) => {
    if (index) pieces.push('OR');
    const wrap = group.length > 1 && groups.length > 1;
    if (wrap) pieces.push('(');
    group.forEach((item, position) => {
      if (position) pieces.push('AND');
      pieces.push({signal: item.rule.id});
    });
    if (wrap) pieces.push(')');
  });
  return pieces;
}

// ---- Event list: labels and playback sync ----
// Saved labels are {start, end, label}; they follow the detected interval they overlap most,
// so small threshold changes keep them. Unmatched labels are kept for when the event returns.
let eventLabels = [], labelsUsed = new Set(), eventsKey = '', eventPosition = '';
const cleanLabels = list => Array.isArray(list) ? list.filter(item => item && Number.isFinite(item.start) &&
  Number.isFinite(item.end) && typeof item.label === 'string' && item.label.trim())
  .map(({start, end, label}) => ({start, end, label})) : [];

function storeLabels() {
  const kept = eventLabels.filter((_, index) => !labelsUsed.has(index));
  const current = intervals.filter(interval => interval.label?.trim())
    .map(({start, end, label}) => ({start, end, label}));
  eventLabels = [...kept, ...current];
  labelsUsed = new Set(current.map((_, index) => kept.length + index));
  saveRules();
}

function renderEvents() {
  const key = JSON.stringify([intervals.map(({start, end}) => [start, end]), getLanguage(), $('phenomenon').value]);
  if (key === eventsKey) return;
  eventsKey = key;
  eventPosition = '';
  const rows = intervals.map((interval, index) => {
    const row = document.createElement('div');
    row.className = 'event-row';
    const time = document.createElement('button');
    time.type = 'button';
    time.className = 'segment';
    time.textContent = `${timeLabel(interval.start)} – ${timeLabel(interval.end)}`;
    time.title = tr('Jump to this event');
    time.onclick = () => seek(interval.start);
    const label = document.createElement('input');
    label.className = 'event-label';
    label.type = 'text';
    label.maxLength = 200;
    label.value = interval.label || '';
    label.placeholder = $('phenomenon').value.trim() || tr('Gesture label');
    label.setAttribute('aria-label', tr('Gesture label') + ' ' + (index + 1));
    label.title = tr('Label for this event (exported to CSV and EAF)');
    label.oninput = () => { interval.label = label.value; storeLabels(); };
    label.onkeydown = event => { if (event.key === 'Enter' || event.key === 'Escape') label.blur(); };
    row.append(time, label);
    return row;
  });
  $('intervals').replaceChildren(...(rows.length ? rows : [tr('No detected events')]),
    Object.assign(document.createElement('div'), {className: 'now-marker', hidden: true}));
}

// Highlight the event under the playhead and keep it (or the gap between two events) centred.
function syncEventList(time, active) {
  const list = $('intervals');
  const rows = [...list.querySelectorAll('.event-row')];
  rows.forEach((row, index) => row.classList.toggle('active', index === active));
  const marker = list.querySelector('.now-marker');
  if (!rows.length || !marker) return;
  let focusY;
  if (active >= 0) {
    marker.hidden = true;
    focusY = rows[active].offsetTop + rows[active].offsetHeight / 2;
  } else {
    let gap = intervals.findIndex(({start}) => start > time);
    if (gap < 0) gap = rows.length;
    const last = rows.at(-1);
    focusY = gap === 0 ? rows[0].offsetTop - 3
      : gap >= rows.length ? last.offsetTop + last.offsetHeight + 3
      : (rows[gap - 1].offsetTop + rows[gap - 1].offsetHeight + rows[gap].offsetTop) / 2;
    marker.style.top = focusY + 'px';
    marker.hidden = false;
  }
  const position = active >= 0 ? 'event' + active : 'gap' + focusY;
  if (position === eventPosition) return;
  eventPosition = position;
  if (!list.contains(document.activeElement)) list.scrollTop = focusY - list.clientHeight / 2;
}

// ---- Formula editor: drag pieces from the palette into the formula (or click to append). ----
const operatorPieces = ['AND', 'OR', '(', ')'];
const pieceHints = {AND: 'AND: both sides must pass', OR: 'OR: either side passes',
  '(': 'Start a group', ')': 'End a group'};
const formulaErrors = {
  empty: 'Drag pieces here',
  operand: 'A signal or ( is needed here',
  operator: 'AND or OR is needed here',
  unclosed: 'This ( is not closed',
  unopened: 'This ) has no matching (',
  unknown: 'This signal was removed',
};
let pieceDrag = null;

function pieceLabel(piece) {
  if (!isSignalPiece(piece)) return piece;
  const index = rules.findIndex(rule => rule.id === piece.signal);
  return index >= 0 ? String(index + 1) : '?';
}

function pieceTitle(piece) {
  const rule = isSignalPiece(piece) && rules.find(item => item.id === piece.signal);
  if (!rule) return '';
  const name = jointLabel(joints[rule.joint.value]) + (rule.other === null ? '' : ' ↔ ' + jointLabel(joints[rule.other]));
  return `${rules.indexOf(rule) + 1}: ${name} — ${tr(measures[rule.metric.value])}`;
}

function makePiece(piece, from, index) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = 'piece ' + (isSignalPiece(piece) ? 'signal-piece' : piece === 'AND' || piece === 'OR' ? 'operator-piece' : 'paren-piece');
  element.textContent = pieceLabel(piece);
  element.title = isSignalPiece(piece) ? pieceTitle(piece) : tr(pieceHints[piece]);
  element.dataset.from = from;
  element.addEventListener('pointerdown', event => startPieceDrag(event, piece, from, index, element));
  element.addEventListener('click', event => {
    // Pointer clicks are handled on pointerup; this handles keyboard activation.
    if (event.detail !== 0) return;
    if (from === 'palette') { formula.push(piece); refresh(); }
  });
  if (from === 'formula') {
    element.addEventListener('keydown', event => {
      if (event.key !== 'Delete' && event.key !== 'Backspace') return;
      event.preventDefault();
      event.stopPropagation();
      formula.splice(index, 1);
      refresh();
    });
  }
  return element;
}

function renderFormula(error) {
  if (pieceDrag?.moved) return; // never rebuild the pieces under an active drag
  const palette = $('formulaPalette'), box = $('formula');
  palette.replaceChildren(...rules.map(rule => makePiece({signal: rule.id}, 'palette')),
    ...operatorPieces.map(piece => makePiece(piece, 'palette')));
  const pieces = formula.map((piece, index) => {
    const element = makePiece(piece, 'formula', index);
    element.classList.toggle('invalid', Boolean(error) && error.code !== 'empty' && error.index === index);
    return element;
  });
  box.replaceChildren(...pieces, Object.assign(document.createElement('span'), {className: 'drop-marker', hidden: true}));
  box.dataset.empty = tr(formulaErrors.empty);
  box.classList.toggle('invalid-end', Boolean(error) && error.code !== 'empty' && error.index >= formula.length);
  box.classList.toggle('valid', !error);
  $('formulaError').textContent = error && formula.length ? tr(formulaErrors[error.code]) : '';
  $('clearFormula').disabled = !formula.length;
}

function startPieceDrag(event, piece, from, index, element) {
  if (event.button !== 0) return;
  event.preventDefault();
  pieceDrag = {piece, from, index, element, x: event.clientX, y: event.clientY, moved: false, pointer: event.pointerId};
}

// Insertion index in the (wrapping) formula row for a pointer position.
function formulaInsertIndex(x, y) {
  const tiles = [...$('formula').querySelectorAll('.piece')];
  for (let i = 0; i < tiles.length; i++) {
    const rect = tiles[i].getBoundingClientRect();
    if (y < rect.top - 4) return i;
    if (y <= rect.bottom + 4 && x < rect.left + rect.width / 2) return i;
  }
  return tiles.length;
}

function overFormula(x, y) {
  const rect = $('formula').getBoundingClientRect();
  return x >= rect.left - 16 && x <= rect.right + 16 && y >= rect.top - 16 && y <= rect.bottom + 16;
}

function showDropMarker(index) {
  const box = $('formula'), marker = box.querySelector('.drop-marker');
  if (index === null) { marker.hidden = true; return; }
  const tiles = [...box.querySelectorAll('.piece')];
  const boxRect = box.getBoundingClientRect();
  let left, top, height;
  if (!tiles.length) {
    left = 10; top = 8; height = boxRect.height - 16;
  } else {
    const tile = tiles[Math.min(index, tiles.length - 1)].getBoundingClientRect();
    left = (index < tiles.length ? tile.left - 4 : tile.right + 3) - boxRect.left;
    top = tile.top - boxRect.top; height = tile.height;
  }
  Object.assign(marker.style, {left: left + 'px', top: top + 'px', height: height + 'px'});
  marker.hidden = false;
}

window.addEventListener('pointermove', event => {
  const drag = pieceDrag;
  if (!drag || event.pointerId !== drag.pointer) return;
  if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 4) return;
  if (!drag.moved) {
    drag.moved = true;
    drag.ghost = drag.element.cloneNode(true);
    drag.ghost.classList.add('piece-ghost');
    document.body.append(drag.ghost);
    if (drag.from === 'formula') drag.element.classList.add('dragging');
    document.body.classList.add('dragging-piece');
  }
  Object.assign(drag.ghost.style, {left: event.clientX + 'px', top: event.clientY + 'px'});
  drag.target = overFormula(event.clientX, event.clientY) ? formulaInsertIndex(event.clientX, event.clientY) : null;
  showDropMarker(drag.target);
  drag.ghost.classList.toggle('removing', drag.from === 'formula' && drag.target === null);
});

function finishPieceDrag(event, cancelled) {
  const drag = pieceDrag;
  if (!drag || event.pointerId !== drag.pointer) return;
  pieceDrag = null;
  drag.ghost?.remove();
  drag.element.classList.remove('dragging');
  document.body.classList.remove('dragging-piece');
  showDropMarker(null);
  if (cancelled) { refresh(); return; }
  if (!drag.moved) {
    if (drag.from === 'palette') formula.push(drag.piece);
    else drag.element.focus();
  } else if (drag.target !== null && drag.target !== undefined) {
    let target = drag.target;
    if (drag.from === 'formula') {
      formula.splice(drag.index, 1);
      if (target > drag.index) target--;
    }
    formula.splice(target, 0, drag.piece);
  } else if (drag.from === 'formula') {
    formula.splice(drag.index, 1); // dragged out of the formula: remove it
  }
  refresh();
}
window.addEventListener('pointerup', event => finishPieceDrag(event, false));
window.addEventListener('pointercancel', event => finishPieceDrag(event, true));

const poseJointCount = joints.length - 42;
let activeRule = null;

function keypointAt(points, hands, index) {
  const point = index < poseJointCount ? points?.[index]
    : hands?.[Math.floor((index - poseJointCount) / 21)]?.[(index - poseJointCount) % 21];
  return point && Number.isFinite(point[0]) && Number.isFinite(point[1]) && (point[0] || point[1]) ? point : null;
}

// Highlight the keypoints used by the signal being edited, on that signal's own video and person.
function paintActiveKeypoints(view, ctx, frame) {
  const rule = activeRule;
  if (!rule || !rules.includes(rule) || rule.view !== view || !view.track) return;
  const track = frame[1][view.track];
  if (!track) return;
  const [, points, hands] = track;
  const indices = [Number(rule.joint.value)];
  if (rule.other !== null) indices.push(rule.other);
  else if (rule.metric.value === 'faceDistance') indices.push(joints.indexOf('Nose'));
  const marks = indices.map(index => keypointAt(points, hands, index));
  const radius = Math.max(7, Math.min(canvasScale(view) * 9, 18));
  ctx.save();
  ctx.strokeStyle = '#ff4fd8';
  ctx.fillStyle = '#ff4fd8';
  ctx.shadowColor = '#ff4fd8';
  ctx.shadowBlur = radius;
  if (marks.length === 2 && marks[0] && marks[1]) {
    ctx.lineWidth = Math.max(2, radius / 3);
    ctx.setLineDash([radius, radius / 2]);
    ctx.beginPath();
    ctx.moveTo(marks[0][0], marks[0][1]);
    ctx.lineTo(marks[1][0], marks[1][1]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const mark of marks) {
    if (!mark) continue;
    ctx.lineWidth = Math.max(2, radius / 3);
    ctx.beginPath();
    ctx.arc(mark[0], mark[1], radius, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(mark[0], mark[1], radius / 2.5, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.restore();
}

// Video pixels per CSS pixel, so highlight marks stay readable at any video resolution.
function canvasScale(view) {
  return view.canvas.clientWidth ? view.canvas.width / view.canvas.clientWidth : 1;
}

function setActiveRule(rule) {
  if (activeRule === rule) return;
  activeRule = rule;
  rules.forEach(item => item.card.classList.toggle('active-signal', item === rule));
  paint();
}

function addRule(joint, options = {}, update = true) {
  const card = document.createElement('div');
  card.className = 'signal';
  // Video, keypoints and metric are fixed for a card; add a new signal to use others.
  const head = document.createElement('div');
  head.className = 'signal-head';
  head.title = 'Drag to reorder (Option+↑/↓)';
  const title = document.createElement('span');
  title.className = 'signal-title';
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'remove';
  remove.setAttribute('aria-label', 'Remove signal');
  remove.title = 'Remove signal';
  remove.textContent = '×';
  const row = document.createElement('div');
  row.className = 'rule';
  row.innerHTML = `<label class="threshold-label" title="Double-click the plot above the line for at or above, below it for at or below">Threshold<input class="threshold" type="number" step="any"></label>
    <label class="signal-gap-label" title="Bridge short gaps in this signal before combining">Join gaps (s)<input class="signalGap" type="number" value="0" min="0" step=".05"></label>`;
  const canvas = document.createElement('canvas');
  canvas.className = 'plot';
  const rule = {canvas, card, title, other: options.other ?? null, video: options.video || null,
    videoName: options.videoName || null,
    videoIndex: Number.isInteger(options.videoIndex) ? options.videoIndex : null,
    joint: {value: String(joint)}, metric: {value: options.metric ?? 'bodySpeed'},
    operator: {value: options.operator === '<=' ? '<=' : '>='}};
  attachPlot(canvas, rule);
  rule.threshold = row.querySelector('.threshold');
  rule.signalGap = row.querySelector('.signalGap');
  rule.threshold.value = options.threshold ?? .5;
  rule.signalGap.value = options.signalGap ?? 0;
  rule.id = typeof options.id === 'string' && !rules.some(item => item.id === options.id) ? options.id : newRuleId();
  rule.number = document.createElement('span');
  rule.number.className = 'signal-number';
  row.oninput = schedule;
  remove.onclick = () => {
    rules.splice(rules.indexOf(rule), 1);
    card.remove();
    formula = formula.filter(piece => piece.signal !== rule.id);
    if (activeRule === rule) activeRule = null;
    refresh();
  };
  attachReorder(head, rule);
  card.addEventListener('pointerdown', () => setActiveRule(rule), true);
  card.addEventListener('focusin', () => setActiveRule(rule));
  rules.push(rule);
  head.append(rule.number, title, remove);
  card.append(head, row, canvas);
  $('rules').append(card);
  localize(card);
  if (update) {
    if (!formula.length) formula = [{signal: rule.id}];
    refresh();
    setActiveRule(rule);
  }
  return rule;
}

function signalName(rule) {
  const points = jointLabel(joints[rule.joint.value]) + (rule.other === null ? '' : ' ↔ ' + jointLabel(joints[rule.other]));
  return [views.length > 1 ? rule.videoName : null, points, tr(measures[rule.metric.value])].filter(Boolean).join(' · ');
}

// Reorder signal cards by dragging their header, or with Option+↑/↓ on the active card.
function moveRule(rule, index) {
  const from = rules.indexOf(rule);
  index = Math.max(0, Math.min(rules.length - 1, index));
  if (from < 0 || index === from) return;
  rules.splice(from, 1);
  rules.splice(index, 0, rule);
  $('rules').insertBefore(rule.card, rules[index + 1]?.card || null);
  refresh();
}

function attachReorder(head, rule) {
  head.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.target.closest('button')) return;
    event.preventDefault();
    const pointer = event.pointerId;
    rule.card.classList.add('reordering');
    const move = moveEvent => {
      if (moveEvent.pointerId !== pointer) return;
      const others = rules.filter(item => item !== rule);
      let index = others.findIndex(item => {
        const rect = item.card.getBoundingClientRect();
        return moveEvent.clientY < rect.top + rect.height / 2;
      });
      if (index < 0) index = others.length;
      moveRule(rule, index);
    };
    const stop = upEvent => {
      if (upEvent.pointerId !== pointer) return;
      rule.card.classList.remove('reordering');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  });
}

function schedule() {
  if (pendingUpdate) cancelAnimationFrame(pendingUpdate);
  pendingUpdate = requestAnimationFrame(() => { pendingUpdate = 0; refresh(); });
}

// Close-up: zoom the video onto the whole area the selected person's box covers.
function closeUpBox(view) {
  if (view.boxKey?.[0] === view.data && view.boxKey?.[1] === view.track) return view.box;
  let box = null;
  for (const [, people] of view.data?.frames || []) {
    const person = view.track && people[view.track];
    if (!person) continue;
    const [x1, y1, x2, y2] = person[0];
    box = box ? [Math.min(box[0], x1), Math.min(box[1], y1), Math.max(box[2], x2), Math.max(box[3], y2)] : [x1, y1, x2, y2];
  }
  view.boxKey = [view.data, view.track];
  view.box = box;
  return box;
}

function applyCloseUp(view) {
  const stage = view.card.querySelector('.stage'), button = view.card.querySelector('.closeup');
  const box = closeUpBox(view);
  button.disabled = !box;
  button.setAttribute('aria-pressed', String(Boolean(view.closeUp && box)));
  const sourceWidth = view.data?.width || view.video.videoWidth, sourceHeight = view.data?.height || view.video.videoHeight;
  const width = view.video.clientWidth, height = view.video.clientHeight;
  if (!view.closeUp || !box || !width || !height || !sourceWidth || !sourceHeight) {
    stage.style.transform = '';
    return;
  }
  const scale = width / sourceWidth;
  const pad = .04 * Math.max(box[2] - box[0], box[3] - box[1]);
  const [x1, y1, x2, y2] = [box[0] - pad, box[1] - pad, box[2] + pad, box[3] + pad].map(value => value * scale);
  const zoom = Math.max(1, Math.min(8, width / (x2 - x1), height / (y2 - y1)));
  const tx = Math.max(width - zoom * width, Math.min(0, width / 2 - zoom * (x1 + x2) / 2));
  const ty = Math.max(height - zoom * height, Math.min(0, height / 2 - zoom * (y1 + y2) / 2));
  stage.style.transform = `translate(${tx}px, ${ty}px) scale(${zoom})`;
}

// Fingers are analysed on demand for the selected person only (many times faster than
// analysing everyone), when the keypoint model is "Body + fingers".
function ensureHands(view) {
  if (handsHold || $('modelMode').value !== 'hands' || !view.data || !view.track) return;
  if (view.handsData !== view.data) {
    view.handsData = view.data;
    view.handTracks = new Set();
    view.handsPending = new Set();
  }
  const track = view.track, data = view.data;
  if (view.handTracks.has(track) || view.handsPending.has(track)) return;
  view.handsPending.add(track);
  const detections = [];
  data.frames.forEach((frame, index) => {
    const person = frame[1][track];
    if (person) detections.push([index, person[0], person[1]]);
  });
  (async () => {
    try {
      const {job} = await request('/api/hands', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({id: view.id, start: data.start, end: data.end, rate: data.rate, project, detections}),
      });
      const state = await waitForJob(job, state =>
        status(`${view.name} · #${track} · ${tr('Fingers')} · ${Math.round(state.progress * 100)}%`));
      if (view.data !== data) return; // reanalysed meanwhile
      for (const [index, hands] of Object.entries(state.result.hands || {})) {
        const person = data.frames[+index]?.[1][track];
        if (person) person[2] = hands;
      }
      data.hand_device = state.result.hand_device || 'CPU';
      view.handTracks.add(track);
      view.handsVersion = (view.handsVersion || 0) + 1;
      status(() => tr('Fingers ready · {name} #{id}', {name: view.name, id: track}));
      refresh();
    } catch (error) {
      status(error.cancelled ? 'Finger analysis stopped.' : error.message);
    } finally {
      view.handsPending?.delete(track);
    }
  })();
}

// The detect() condition for a signal card: its series, threshold and joined gaps.
function ruleCondition(rule) {
  let view = views.find(item => item.uri === rule.video);
  if (!view && views.length) {
    const savedName = rule.videoName || decodeURIComponent(rule.video?.split('/').at(-1) || '');
    view = views.find(item => item.name === savedName) ||
      (Number.isInteger(rule.videoIndex) ? views[rule.videoIndex] : null) || views[0];
    rule.video = view.uri;
    rule.videoName = view.name;
    rule.videoIndex = views.indexOf(view);
  }
  rule.view = view || null;
  if (view) {
    rule.videoName = view.name;
    rule.videoIndex = views.indexOf(view);
  }
  const joint = Number(rule.joint.value);
  rule.title.textContent = signalName(rule);
  const metric = rule.metric.value;
  const key = [view?.data, view?.track, view?.offset, joint, metric, rule.other, view?.handsVersion,
    processing.confidence, processing.interpolate];
  if (!rule.seriesKey || key.some((value, i) => value !== rule.seriesKey[i])) {
    rule.yWindow = null;
    rule.samples = view?.data && view.track ? series(preparedView(view), joint, metric, rule.other) : null;
    rule.seriesKey = key;
  }
  const op = rule.operator.value;
  const condition = {samples: rule.samples, start: view?.data?.start + view?.offset,
    end: view?.data?.end + view?.offset, step: view?.data?.step,
    threshold: rule.threshold.valueAsNumber, upper: NaN, op, id: rule.id};
  const valid = validThreshold(condition);
  const signalGap = Math.max(0, rule.signalGap.valueAsNumber || 0);
  if (signalGap && valid && rule.samples) {
    condition.joined = detect([condition], duration, false, 0, signalGap, true)
      .map(({start, end}) => [start, end]);
  }
  return condition;
}
function refresh() {
  views.forEach(updateSwitches);
  views.forEach(ensureHands);
  views.forEach(applyCloseUp);
  const conditions = rules.map(ruleCondition);
  rules.forEach((rule, index) => { rule.number.textContent = index + 1; });
  const parsed = parseFormula(formula, new Set(rules.map(rule => rule.id)));
  const used = parsed.tree ? formulaSignals(parsed.tree) : new Set();
  const effective = conditions.filter(condition => used.has(condition.id));
  intervals = parsed.tree ? detect(effective, duration, parsed.tree,
    Math.max(0, number('minimum') || 0), Math.max(0, number('gap') || 0)) : [];
  const matched = matchLabels(intervals, eventLabels);
  intervals.forEach((interval, index) => { interval.label = matched.labels[index]; });
  labelsUsed = matched.used;
  renderFormula(parsed.error);
  const offset = number('referenceOffset') || 0;
  reference = (selectedTier()?.intervals || [])
    .filter(item => !$('labelFilter').value || item.label === $('labelFilter').value)
    .map(item => ({...item, start: item.start + offset, end: item.end + offset}));
  const ready = duration > 0 && Boolean(parsed.tree) && effective.length > 0 &&
    effective.every(rule => rule.samples?.length && validThreshold(rule));
  $('csv').disabled = $('eaf').disabled = !ready;
  for (const rule of rules) {
    rule.canvas.setAttribute('aria-label', jointLabel(joints[rule.joint.value]) + (rule.other === null ? '' : ' ↔ ' + jointLabel(joints[rule.other])) + ' — ' + tr(measures[rule.metric.value]));
  }
  renderEvents();
  const [from, to] = range();
  const spanStart = ready ? Math.max(0, from, ...effective.map(rule => Math.max(rule.start, rule.samples[0][0]))) : 0;
  const spanEnd = ready ? Math.min(duration, to, ...effective.map(rule => rule.end)) : 0;
  const span = spanEnd - spanStart;
  const visible = intervals.filter(({start, end}) => start < spanEnd && end > spanStart);
  const detected = visible.reduce((total, {start, end}) =>
    total + Math.max(0, Math.min(end, spanEnd) - Math.max(start, spanStart)), 0);
  const percent = value => Number.isFinite(value) ? (value * 100).toFixed(1) + '%' : '—';
  $('share').textContent = span > 0 ? percent(detected / span) : '—';
  $('frequency').textContent = span > 0 ? (visible.length * 60 / span).toFixed(1) : '—';
  $('intervalCount').textContent = span > 0 ? visible.length : '—';
  $('detectedTime').textContent = span > 0 ? detected.toFixed(2) + ' s' : '—';
  $('statsRange').textContent = span > 0
    ? tr('Stats for visible analyzed time · {range}', {range: `${timeLabel(spanStart)}–${timeLabel(spanEnd)}`})
    : '';
  if (selectedTier() && span > 0) {
    const [precision, recall] = overlap(intervals, reference, spanStart, spanEnd);
    $('score').textContent = tr('Time overlap · Precision {precision} · Recall {recall}', {precision: percent(precision), recall: percent(recall)});
  } else $('score').textContent = '';
  $('emptySignals').hidden = Boolean(rules.length);
  $('exportSignals').disabled = !rules.length;
  saveRules();
  paint();
  paintProcessing();
}

const settingIds = ['minimum','gap','modelMode','poseModel','phenomenon'];
let savingReady = false, lastSettings = '', pendingSave, saveTimer, loadToken = 0;
let saveQueue = Promise.resolve();

function signalSettings() {
  return {version: 1, controls: Object.fromEntries(settingIds.map(id => [id,$(id).value])),
    processing: {...processing},
    rules: rules.map(rule => ({joint:+rule.joint.value, other:rule.other, video:rule.video,
      videoName:rule.videoName, videoIndex:rule.videoIndex,
      metric:rule.metric.value, operator:rule.operator.value, threshold:rule.threshold.value,
      signalGap:rule.signalGap.value, id:rule.id})),
    formula: cleanFormula(formula), labels: cleanLabels(eventLabels)};
}

function saveRules() {
  if (!savingReady) return;
  const data = signalSettings();
  const serialized = JSON.stringify(data);
  if (serialized === lastSettings) return;
  lastSettings = serialized;
  data.updatedAt = Date.now();
  if (!project) {
    localStorage.setItem('panda-signals:', JSON.stringify(data));
    return;
  }
  // Kept only as a fallback for when the project folder cannot be read.
  localStorage.setItem('panda-signals:' + project, JSON.stringify(data));
  pendingSave = {project, settings:data};
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushRules,150);
}

function flushRules() {
  clearTimeout(saveTimer);
  const entry = pendingSave;
  if (!entry) return;
  pendingSave = null;
  saveQueue = saveQueue.then(() => request('/api/signals', {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(entry), keepalive:true,
  })).catch(error => {
    if (project === entry.project) status(error.message);
  });
}

function applySignalSettings(saved) {
  rules.splice(0).forEach(rule => rule.card.remove());
  activeRule = null;
  $('emptySignals').hidden = false;
  $('autoStatus').textContent = '';
  const defaults = {minimum:'.2',gap:'.15',modelMode:'pose',poseModel:'n',phenomenon:''};
  for (const id of settingIds) $(id).value = saved?.controls?.[id] ?? defaults[id];
  processing = cleanProcessing(saved?.processing);
  paintProcessing();
  const added = [];
  const splits = new Map(); // old "between" signal id -> its new "at or below" partner
  for (const source of saved?.rules ?? []) {
    if (Number.isInteger(source.joint) && joints[source.joint] &&
        (source.other == null || Number.isInteger(source.other) && joints[source.other])) {
      // A two-line "between" signal becomes two cards: at or above the lower line, at or below the upper.
      const between = source.operator === 'between' && String(source.upper ?? '').trim() !== '' && Number.isFinite(Number(source.upper));
      const rule = addRule(source.joint, {...source, operator: between || source.operator === 'between' ? '>=' : source.operator}, false);
      added.push({source, rule});
      if (between) splits.set(rule.id, addRule(source.joint, {...source, id: undefined, operator: '<=', threshold: source.upper}, false));
    }
  }
  const count = rules.length;
  formula = Array.isArray(saved?.formula) ? cleanFormula(saved.formula) : legacyFormula(saved, added);
  formula = formula.flatMap(piece => isSignalPiece(piece) && splits.has(piece.signal)
    ? ['(', piece, 'AND', {signal: splits.get(piece.signal).id}, ')'] : [piece]);
  eventLabels = cleanLabels(saved?.labels);
  labelsUsed = new Set();
  eventsKey = '';
  refresh();
  return count;
}

async function loadRules() {
  const token = ++loadToken, folder = project;
  savingReady = false;
  $('addRule').disabled = true;
  $('autoSignals').disabled = true;
  let saved;
  try {
    // With a project, its folder is the only source: a project that was emptied on purpose
    // must not be refilled from an old copy in this browser. The browser copy is only for
    // working without a project, or when the project cannot be read.
    const local = JSON.parse(localStorage.getItem('panda-signals:' + folder) || 'null');
    await saveQueue;
    if (token !== loadToken) return;
    if (folder) {
      saved = await request('/api/signals?project=' + encodeURIComponent(folder));
      localStorage.removeItem('panda-signals:' + folder);
    } else {
      saved = local;
    }
  } catch (error) {
    if (token === loadToken) status(error.message);
    try { saved = JSON.parse(localStorage.getItem('panda-signals:' + folder) || 'null'); } catch {}
  }
  if (token !== loadToken) return;
  applySignalSettings(saved);
  lastSettings = '';
  savingReady = true;
  $('addRule').disabled = false;
  paintSelection();
}

async function importSignalSettings(file) {
  let saved;
  if (file.size > 256 * 1024) throw Error(tr('Could not read this signal settings JSON.'));
  try {
    saved = JSON.parse(await file.text());
  } catch {
    throw Error(tr('Could not read this signal settings JSON.'));
  }
  if (!saved || saved.version !== 1 || !saved.controls || !Array.isArray(saved.rules)) {
    throw Error(tr('Could not read this signal settings JSON.'));
  }
  flushRules();
  await saveQueue;
  savingReady = false;
  const count = applySignalSettings(saved);
  lastSettings = '';
  savingReady = true;
  saveRules();
  flushRules();
  status('Loaded {count} signals from {name}.', {count, name:file.name});
}

window.addEventListener('pagehide', () => { saveRules(); flushRules(); });

function range() {
  return windowRange || [0, duration || 1];
}

function zoomPlot(rule, canvas, clientX, clientY, horizontalFactor, verticalFactor) {
  if (!duration) return;
  const rect = canvas.getBoundingClientRect();
  clientX = Number.isFinite(clientX) ? clientX : rect.left + canvas.clientWidth / 2;
  clientY = Number.isFinite(clientY) ? clientY : rect.top + canvas.clientHeight / 2;
  const left = 52, right = canvas.clientWidth - 12;
  const horizontalPosition = Math.max(0, Math.min(1, (clientX - rect.left - left) / (right - left)));
  const [start, end] = range();
  const oldSpan = end - start;
  const span = Math.min(duration, Math.max(1 / 60, oldSpan * Math.max(.2, Math.min(5, horizontalFactor))));
  const pivot = start + horizontalPosition * oldSpan;
  const nextStart = Math.max(0, Math.min(duration - span, pivot - horizontalPosition * span));
  windowRange = span >= duration - 1e-6 ? null : [nextStart, nextStart + span];

  const axis = rule?.axis;
  if (axis && Number.isFinite(axis.lo) && Number.isFinite(axis.hi)) {
    const verticalPosition = Math.max(0, Math.min(1, (clientY - rect.top - axis.top) / (axis.bottom - axis.top)));
    const fractionFromLow = axis.inverted ? verticalPosition : 1 - verticalPosition;
    const oldHeight = axis.hi - axis.lo;
    const height = Math.max(1e-9, Math.min(1e12, oldHeight * Math.max(.2, Math.min(5, verticalFactor))));
    const value = axis.lo + fractionFromLow * oldHeight;
    const lo = value - fractionFromLow * height;
    rule.yWindow = {lo, hi:lo + height};
  }
  schedule();
}

// macOS does not reliably attach Shift/Option to trackpad pinch events, so track the keys directly.
const heldKeys = {shift:false, alt:false};
const trackModifiers = event => {
  heldKeys.shift = event.shiftKey || (event.type === 'keydown' && event.key === 'Shift');
  heldKeys.alt = event.altKey || (event.type === 'keydown' && event.key === 'Alt');
};
window.addEventListener('keydown', trackModifiers, true);
window.addEventListener('keyup', trackModifiers, true);
window.addEventListener('blur', () => { heldKeys.shift = heldKeys.alt = false; });

// Drag the plot like grabbing paper: horizontal moves time, vertical moves values.
function panPlot(rule, canvas, pan, clientX, clientY) {
  const width = canvas.clientWidth - 64;
  const [start, end] = pan.range;
  const span = end - start;
  if (duration && width > 0 && span < duration - 1e-6) {
    const nextStart = Math.max(0, Math.min(duration - span, start - (clientX - pan.x) / width * span));
    windowRange = [nextStart, nextStart + span];
  }
  const axis = pan.axis, dy = clientY - pan.y;
  if (axis && (pan.vertical || Math.abs(dy) > 6)) {
    pan.vertical = true;
    const height = axis.hi - axis.lo;
    const shift = dy / (axis.bottom - axis.top) * height * (axis.inverted ? -1 : 1);
    rule.yWindow = {lo: axis.lo + shift, hi: axis.hi + shift};
  }
  schedule();
}

function attachPlot(canvas, rule) {
  let suppressSeek = false;
  const point = event => {
    const rect = canvas.getBoundingClientRect();
    return [event.clientX - rect.left - canvas.clientLeft, event.clientY - rect.top - canvas.clientTop];
  };
  const nearLine = ([x, y]) => {
    const axis = rule?.axis;
    if (!axis || x < axis.left || x > axis.right) return null;
    let closest = null, distance = 10;
    for (const [field, line] of Object.entries(axis.lines)) {
      if (Math.abs(y - line) < distance) {
        closest = field;
        distance = Math.abs(y - line);
      }
    }
    return closest;
  };
  const seekAt = x => {
    const [start, end] = range();
    const fraction = Math.max(0, Math.min(1, (x - 52) / (canvas.clientWidth - 64)));
    seek(start + fraction * (end - start));
  };
  // Two-finger touch pinch: the finger direction picks the axis.
  // Mostly horizontal fingers zoom time, mostly vertical fingers zoom values, diagonal zooms both.
  const touches = new Map();
  let pinch = null, gestureActive = false, pan = null;
  const pinchState = () => {
    const [a, b] = [...touches.values()];
    const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
    return {dx, dy, distance: Math.hypot(dx, dy), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2};
  };
  const pinchAxes = ({dx, dy}) => {
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    return angle < 30 ? 'x' : angle > 60 ? 'y' : 'xy';
  };
  const releaseTouch = event => {
    if (!touches.delete(event.pointerId)) return false;
    if (touches.size < 2) pinch = null;
    if (!touches.size && suppressSeek) setTimeout(() => { if (!touches.size && !gestureActive) suppressSeek = false; }, 100);
    return true;
  };
  // Trackpads and mouse wheels report only a zoom amount, never a direction.
  // Plain pinch zooms both axes, Shift zooms time only, Option/Alt zooms values only.
  const modifierZoom = (event, factor) => {
    const shift = event.shiftKey || heldKeys.shift, alt = event.altKey || heldKeys.alt;
    const [horizontal, vertical] = shift && !alt ? [factor, 1] : alt && !shift ? [1, factor] : [factor, factor];
    zoomPlot(rule, canvas, event.clientX, event.clientY, horizontal, vertical);
  };
  canvas.onpointerdown = event => {
    if (event.pointerType === 'touch') {
      touches.set(event.pointerId, {x: event.clientX, y: event.clientY});
      if (touches.size === 2) {
        if (rule?.drag) {
          rule.drag = null;
          schedule();
        }
        pan = null;
        suppressSeek = true;
        const state = pinchState();
        pinch = {...state, axes: pinchAxes(state)};
        for (const id of touches.keys()) {
          try { canvas.setPointerCapture(id); } catch {}
        }
        event.preventDefault();
        return;
      }
      if (touches.size > 2) return;
    }
    if (event.button !== 0) return;
    const field = nearLine(point(event));
    if (field) {
      rule.drag = {...rule.axis, field, pointer: event.pointerId};
      canvas.setPointerCapture(event.pointerId);
      canvas.style.cursor = 'ns-resize';
      event.preventDefault();
    } else {
      pan = {pointer: event.pointerId, x: event.clientX, y: event.clientY, range: range(),
        axis: rule?.axis && Number.isFinite(rule.axis.lo) ? {...rule.axis} : null, moved: false, vertical: false};
      try { canvas.setPointerCapture(event.pointerId); } catch {}
      event.preventDefault();
    }
  };
  canvas.onpointermove = event => {
    if (touches.has(event.pointerId)) {
      touches.set(event.pointerId, {x: event.clientX, y: event.clientY});
      if (pinch && touches.size >= 2) {
        const state = pinchState();
        if (state.distance > 4 && pinch.distance > 4) {
          const factor = pinch.distance / state.distance;
          zoomPlot(rule, canvas, state.x, state.y,
            pinch.axes.includes('x') ? factor : 1, pinch.axes.includes('y') ? factor : 1);
        }
        Object.assign(pinch, state);
        event.preventDefault();
        return;
      }
    }
    if (pan?.pointer === event.pointerId) {
      if (!pan.moved && Math.hypot(event.clientX - pan.x, event.clientY - pan.y) < 4) return;
      pan.moved = true;
      canvas.style.cursor = 'grabbing';
      panPlot(rule, canvas, pan, event.clientX, event.clientY);
      return;
    }
    const [x, y] = point(event);
    if (rule?.drag?.pointer === event.pointerId) {
      const {lo, hi, top, bottom, field, inverted} = rule.drag;
      const position = Math.max(0, Math.min(1, inverted
        ? (y - top) / (bottom - top) : (bottom - y) / (bottom - top)));
      rule[field].value = Number((lo + (hi - lo) * position).toPrecision(5));
      schedule();
    } else {
      canvas.style.cursor = nearLine([x, y]) ? 'ns-resize' : 'grab';
    }
  };
  canvas.onpointerup = event => {
    const wasPinching = suppressSeek;
    releaseTouch(event);
    if (event.button !== 0) return;
    if (rule?.drag?.pointer === event.pointerId) {
      rule.drag = null;
      canvas.releasePointerCapture(event.pointerId);
      schedule();
      return;
    }
    const panned = pan?.pointer === event.pointerId && pan.moved;
    if (pan?.pointer === event.pointerId) {
      pan = null;
      canvas.style.cursor = 'grab';
      try { canvas.releasePointerCapture(event.pointerId); } catch {}
    }
    if (!wasPinching && !panned) seekAt(point(event)[0]);
  };
  canvas.onpointercancel = event => {
    releaseTouch(event);
    if (pan?.pointer === event.pointerId) pan = null;
  };
  // Double-click above the threshold line to pass at or above it, below to pass at or below.
  canvas.ondblclick = event => {
    const line = rule?.axis?.lines?.threshold;
    if (!Number.isFinite(line)) return;
    const visuallyAbove = point(event)[1] < line;
    rule.operator.value = visuallyAbove !== rule.axis.inverted ? '>=' : '<=';
    schedule();
  };
  canvas.onlostpointercapture = event => {
    if (rule?.drag?.pointer === event.pointerId) {
      rule.drag = null;
      schedule();
    }
  };
  canvas.addEventListener('wheel', event => {
    if (!event.ctrlKey) return;
    event.preventDefault();
    if (gestureActive || touches.size >= 2) return;
    const delta = event.deltaY || event.deltaX;
    modifierZoom(event, Math.exp(Math.max(-1.25, Math.min(1.25, delta * .012))));
  }, {passive:false});
  // Safari reports trackpad pinches as gesture events instead of ctrl+wheel.
  let gestureScale = 1;
  canvas.addEventListener('gesturestart', event => {
    event.preventDefault();
    gestureActive = true;
    gestureScale = event.scale || 1;
    suppressSeek = true;
  }, {passive:false});
  canvas.addEventListener('gesturechange', event => {
    event.preventDefault();
    const scale = event.scale || 1;
    const factor = gestureScale / scale;
    gestureScale = scale;
    if (touches.size >= 2) return; // a touch-screen pinch is already handled with direction
    modifierZoom(event, factor);
  }, {passive:false});
  canvas.addEventListener('gestureend', event => {
    event.preventDefault();
    gestureActive = false;
    setTimeout(() => { if (!touches.size && !gestureActive) suppressSeek = false; }, 100);
  }, {passive:false});
}

function chart(canvas, rule) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (w < 80 || !h) return;
  const dpr = window.devicePixelRatio || 1;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.font = '12px system-ui, sans-serif';
  const [start, end] = range();
  const left = 52, right = w - 12, top = 12, bottom = h - 25;
  const x = time => left + (time - start) / (end - start) * (right - left);

  ctx.save();
  ctx.beginPath();
  ctx.rect(left, 0, right - left, bottom + 1);
  ctx.clip();
  if (rule) {
    const threshold = rule.threshold.valueAsNumber;
    const samples = rule.samples || [];
    const first = Math.max(0, indexAt(samples, start));
    const stop = Math.min(samples.length, indexAt(samples, end) + 2);
    const thresholds = [threshold].filter(Number.isFinite);
    let lo = thresholds.length ? Math.min(...thresholds) : NaN;
    let hi = thresholds.length ? Math.max(...thresholds) : NaN;
    let hasData = false;
    for (let i = first; i < stop; i++) {
      const value = samples[i][1];
      if (!Number.isFinite(value)) continue;
      hasData = true;
      lo = Number.isFinite(lo) ? Math.min(value, lo) : value;
      hi = Number.isFinite(hi) ? Math.max(value, hi) : value;
    }
    if (!Number.isFinite(lo)) { lo = 0; hi = 1; }
    const padding = (hi - lo || Math.max(.1, Math.abs(hi) / 2)) * .10;
    lo -= padding;
    hi += padding;
    if (rule.yWindow && Number.isFinite(rule.yWindow.lo) && Number.isFinite(rule.yWindow.hi)) {
      ({lo, hi} = rule.yWindow);
    } else if (rule.drag) {
      ({lo, hi} = rule.drag);
    }
    const inverted = invertDisplay(rule.metric.value);
    const y = value => inverted
      ? top + (value - lo) / (hi - lo) * (bottom - top)
      : bottom - (value - lo) / (hi - lo) * (bottom - top);
    const lines = {threshold: y(threshold)};
    rule.axis = {left, right, top, bottom, lo, hi, lines, inverted};
    if (validThreshold({threshold, upper: NaN, op: rule.operator.value})) {
      ctx.fillStyle = '#55e9bc1c';
      const above = rule.operator.value === '>=';
      const [shadeTop, shadeBottom] = above !== inverted ? [top, lines.threshold] : [lines.threshold, bottom];
      ctx.fillRect(left, shadeTop, right - left, shadeBottom - shadeTop);
    }
    ctx.fillStyle = '#29394e';
    for (let i = 0; i < 4; i++) ctx.fillRect(left, y(lo + (hi - lo) * i / 3), right - left, 1);
    ctx.fillStyle = '#ff5a5a99';
    for (const event of rule.view?.switches || []) {
      if (event.end < start || event.time > end) continue;
      const from = x(event.time);
      ctx.fillRect(from - 1, top, Math.max(2, x(event.end) - from + 2), bottom - top);
    }
    ctx.strokeStyle = '#70d8fe';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    let continuous = false;
    for (let i = first; i < stop; i++) {
      const [t, value] = samples[i];
      if (!Number.isFinite(value)) { continuous = false; continue; }
      if (continuous) ctx.lineTo(x(t), y(value));
      else ctx.moveTo(x(t), y(value));
      continuous = true;
    }
    ctx.stroke();
    for (const [field, line] of Object.entries(lines)) {
      if (!Number.isFinite(line)) continue;
      ctx.fillStyle = field === 'upper' ? '#ffd9a4' : '#ffc375';
      ctx.fillRect(left, line - 1, right - left, 2);
      ctx.fillRect(right - (field === 'upper' ? 26 : 13), line - 3, 7, 6);
    }
    if (!hasData) {
      ctx.fillStyle = '#a2b3c8';
      ctx.fillText(tr(rule.samples ? 'No valid samples here' : 'Analyze a video and choose a person'), left + 10, top + 16);
    }
    ctx.restore();
    ctx.fillStyle = '#a2b3c8';
    for (let i = 0; i < 4; i++) {
      const value = lo + (hi - lo) * i / 3;
      ctx.fillText(Number(value.toPrecision(3)), 4, y(value) + 4, left - 8);
    }
  } else {
    const tracks = [[intervals, '#55e9bc', top + 9, 'Detect'], [reference, '#9f9cfb', bottom - 17, 'Ref']];
    for (const [bands, color, y] of tracks) {
      ctx.fillStyle = '#253649';
      ctx.fillRect(left, y, right - left, 12);
      ctx.fillStyle = color;
      for (const {start: a, end: b} of bands) {
        if (b <= start || a >= end) continue;
        ctx.fillStyle = color;
        const from = x(Math.max(a, start)), to = x(Math.min(b, end));
        ctx.fillRect(from, y, Math.max(1, to - from), 12);
      }
    }
    ctx.restore();
    ctx.fillStyle = '#a2b3c8';
    for (const [, , y, caption] of tracks) ctx.fillText(tr(caption), 5, y + 10, 44);
  }
  for (const selected of timeSelection) {
    const a = Math.max(start, selected[0]), b = Math.min(end, selected[1]);
    if (b > a) {
      ctx.fillStyle = '#aa9aff24';
      ctx.fillRect(x(a), top, x(b) - x(a), bottom - top);
      ctx.fillStyle = '#b9a8ff';
      ctx.fillRect(x(a), top, 1, bottom - top);
      ctx.fillRect(x(b) - 1, top, 1, bottom - top);
    }
  }
  if (now() >= start && now() <= end) {
    ctx.fillStyle = '#f7fbff';
    ctx.fillRect(x(now()), top, 1, bottom - top);
  }
  ctx.fillStyle = '#a2b3c8';
  const ticks = w < 350 ? 2 : 4;
  for (let i = 0; i <= ticks; i++) {
    const t = start + (end - start) * i / ticks;
    const label = timeLabel(t).slice(0, -2);
    ctx.fillText(label, Math.min(w - 52, x(t)), h - 7);
  }
}

function paintSelection() {
  const canvas = $('timeSelection');
  const width = canvas.clientWidth, height = canvas.clientHeight, scale = window.devicePixelRatio || 1;
  if (!width || !height) return;
  if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#283a50';
  ctx.fillRect(0, 4, width, height - 8);
  if (duration) {
    ctx.fillStyle = '#af9af6';
    for (const selected of timeSelection) {
      const [a, b] = selected.map(time => time / duration * width);
      ctx.fillRect(a, 3, Math.max(2, b - a), height - 6);
    }
    ctx.fillStyle = '#edf3fa';
    ctx.fillRect(now() / duration * (width - 1), 1, 1, height - 2);
  }
  $('selectionTime').textContent = timeSelection.length === 1 ? timeSelection[0].map(timeLabel).join(' – ')
    : timeSelection.length ? tr('{count} ranges', {count: timeSelection.length}) : '';
  $('clearSelection').disabled = !timeSelection.length;
  $('playSelection').disabled = !duration || !timeSelection.length;
  $('autoSignals').disabled = !savingReady || busy || !timeSelection.length || !views.some(view => view.data && view.track);
}

function attachRangeSelection() {
  const canvas = $('timeSelection');
  const position = event => {
    const rect = canvas.getBoundingClientRect();
    return Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)) * duration;
  };
  canvas.onpointerdown = event => {
    if (!duration || event.button !== 0) return;
    const time = position(event);
    // Shift+drag adds a range; a plain drag replaces the ranges.
    rangeDrag = {pointer: event.pointerId, time, x: event.clientX, kept: event.shiftKey ? timeSelection : []};
    canvas.setPointerCapture(event.pointerId);
    seek(time);
  };
  canvas.onpointermove = event => {
    if (rangeDrag?.pointer !== event.pointerId || Math.abs(event.clientX - rangeDrag.x) < 3) return;
    const time = position(event);
    timeSelection = mergeRanges([...rangeDrag.kept, [rangeDrag.time, time].sort((a, b) => a - b)]);
    seek(time);
  };
  canvas.onpointerup = event => {
    if (rangeDrag?.pointer !== event.pointerId) return;
    const time = position(event);
    if (Math.abs(event.clientX - rangeDrag.x) >= 3) {
      timeSelection = mergeRanges([...rangeDrag.kept, [rangeDrag.time, time].sort((a, b) => a - b)]);
    }
    rangeDrag = null;
    seek(time);
  };
  canvas.onlostpointercapture = () => { rangeDrag = null; };
  $('clearSelection').onclick = () => {
    timeSelection = [];
    if (playbackKind === 'selection') pause();
    paint();
  };
}

function eventIndexAt(time) {
  return intervals.findIndex(({start, end}) => time >= start - .001 && time < end - .001);
}

function previousEventIndex(time) {
  const active = eventIndexAt(time);
  if (active >= 0) return active - 1;
  for (let i = intervals.length - 1; i >= 0; i--) {
    if (intervals[i].start < time - .001) return i;
  }
  return -1;
}

function nextEventIndex(time) {
  const active = eventIndexAt(time);
  if (active >= 0) return active + 1 < intervals.length ? active + 1 : -1;
  return intervals.findIndex(({start}) => start > time + .001);
}

function playableEventIndex(time) {
  const active = eventIndexAt(time);
  if (active >= 0) return active;
  const next = nextEventIndex(time);
  return next >= 0 ? next : intervals.length - 1;
}

function goToEvent(index) {
  if (!intervals[index]) return;
  pause();
  seek(intervals[index].start);
}

function setButtonText(id, label) {
  const button = $(id);
  const text = tr(label);
  if (button.textContent !== text) button.textContent = text;
}

// Transport buttons show icons; their names (with shortcuts) are in the tooltip and aria-label.
const transportIcons = {
  play: '<path d="M4.5 2.5v11l9-5.5z"/>',
  pause: '<path d="M3.5 2.5h3.2v11H3.5zM9.3 2.5h3.2v11H9.3z"/>',
  playRange: '<path d="M1 2h2.6v1.4H2.4v9.2h1.2V14H1zM15 2h-2.6v1.4h1.2v9.2h-1.2V14H15zM5.8 4.6v6.8L11 8z"/>',
  pauseRange: '<path d="M1 2h2.6v1.4H2.4v9.2h1.2V14H1zM15 2h-2.6v1.4h1.2v9.2h-1.2V14H15zM5.3 4.6h2v6.8h-2zM8.7 4.6h2v6.8h-2z"/>',
  frameBack: '<path d="M2.5 3h2v10h-2zM13.5 3v10L6 8z"/>',
  frameForward: '<path d="M11.5 3h2v10h-2zM2.5 3v10L10 8z"/>',
  previousEvent: '<path d="M1.5 3h2v10h-2zM9 3v10L3.5 8zM14.5 3v10L9 8z"/>',
  nextEvent: '<path d="M12.5 3h2v10h-2zM1.5 3v10L7 8zM7 3v10l5.5-5z"/>',
  playEvent: '<path d="M4.5 1.5v9.5l7.5-4.75zM2 13h12v1.8H2z"/>',
  pauseEvent: '<path d="M4 1.5h2.8v9.5H4zM9.2 1.5H12v9.5H9.2zM2 13h12v1.8H2z"/>',
};
function setButtonIcon(id, icon, label, shortcut = '') {
  const button = $(id);
  if (button.dataset.icon !== icon) {
    button.dataset.icon = icon;
    button.innerHTML = `<svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor" aria-hidden="true">${transportIcons[icon]}</svg>`;
  }
  const name = tr(label) + (shortcut ? ` (${shortcut})` : '');
  if (button.title !== name) {
    button.title = name;
    button.setAttribute('aria-label', name);
  }
}

// Outline icons for the other buttons. Each icon button gets "name — hint" as its tooltip.
const lineIcons = {
  analyze: '<circle cx="8" cy="3" r="1.7"/><path d="M8 5.2v4.8M4.2 7.2 8 6l3.8 1.2M8 10l-2.6 4M8 10l2.6 4"/>',
  sliders: '<path d="M2 4h6.5M12.5 4H14M2 8h1.5M7.5 8H14M2 12h8.5M14 12h0"/><circle cx="10.5" cy="4" r="1.6"/><circle cx="5.5" cy="8" r="1.6"/><circle cx="12.4" cy="12" r="1.6"/>',
  folder: '<path d="M1.8 4.3a1 1 0 0 1 1-1h3.4l1.5 1.6h5.5a1 1 0 0 1 1 1v6.4a1 1 0 0 1-1 1H2.8a1 1 0 0 1-1-1z"/>',
  power: '<path d="M8 1.8v6M4.3 4.1a5.3 5.3 0 1 0 7.4 0"/>',
  addVideo: '<rect x="1.5" y="3.5" width="9" height="9" rx="1.6"/><path d="M10.5 7.1 14.5 5v6l-4-2.1M6 6v4M4 8h4"/>',
  zoom: '<circle cx="7" cy="7" r="4.6"/><path d="M10.4 10.4 14.2 14.2M7 5v4M5 7h4"/>',
  clearRange: '<path d="M2 3v10M14 3v10M5.6 5.6l4.8 4.8M10.4 5.6l-4.8 4.8"/>',
  reference: '<rect x="1.5" y="1.8" width="8.5" height="10.4" rx="1.2"/><path d="M6.5 14.2h6.8a1.2 1.2 0 0 0 1.2-1.2V5.2M3.8 5h4M3.8 7.6h4M3.8 10.2h2.4"/>',
  download: '<path d="M8 2v8M4.5 6.6 8 10l3.5-3.4M2.5 13.6h11"/>',
  upload: '<path d="M8 10.2V2M4.5 5.4 8 2l3.5 3.4M2.5 13.6h11"/>',
  trash: '<path d="M2.5 4h11M6.2 4V2.4h3.6V4M4 4l.8 9.6h6.4L12 4M6.8 6.6v4.6M9.2 6.6v4.6"/>',
  fit: '<path d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4"/>',
  plus: '<path d="M8 2.5v11M2.5 8h11"/>',
  stop: '<rect x="3.5" y="3.5" width="9" height="9" rx="1.6" fill="currentColor"/>',
  wand: '<path d="M2.4 13.6 10 6M9.6 1.8v2.4M13.2 3.1l-1.7 1.7M14.2 6.4h-2.4M5.4 2.4l.6 1.7M2.2 5.8l1.7.6"/>',
};
function lineIcon(name) {
  return `<svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${lineIcons[name]}</svg>`;
}
function iconButton(element, icon, label, hint = '', text = '') {
  if (!element) return;
  const target = element.querySelector('.icon-slot') || element;
  if (element.dataset.icon !== icon) {
    element.dataset.icon = icon;
    target.innerHTML = lineIcon(icon) + (text ? `<span class="icon-text">${text}</span>` : '');
    element.classList.add('icon-button');
  }
  const name = tr(label);
  element.title = hint ? `${name} — ${tr(hint)}` : name;
  element.setAttribute('aria-label', name);
}
const staticIconButtons = [
  ['openAnalyze', 'analyze', 'Analyze pose…', 'Set the time range and model, then analyze pose'],
  ['cancelJobs', 'stop', 'Stop', 'Stop the running analysis'],
  ['openProcessing', 'sliders', 'Processing settings', 'Person tracking, keypoint confidence and gap filling'],
  ['shutdown', 'power', 'Exit', 'Stop PANDA'],
  ['openVideos', 'addVideo', 'Open videos', 'Add video files'],
  ['clearSelection', 'clearRange', 'Clear range', 'Delete'],
  ['openReference', 'reference', 'Reference EAF…', 'Compare with annotations from an ELAN (EAF) file'],
  ['csv', 'download', 'Export CSV', 'Save the detected events as CSV', 'CSV'],
  ['eaf', 'download', 'Export EAF', 'Save the detected events as an ELAN (EAF) file', 'EAF'],
  ['clearFormula', 'trash', 'Clear formula', 'Remove all pieces from the formula'],
  ['fit', 'fit', 'Full view', 'Reset the zoom of all plots'],
  ['addRule', 'plus', 'Add signal', 'Choose keypoints and a metric to add a signal'],
  ['autoSignals', 'wand', 'Auto', 'Suggest signals that differ inside the selected time range'],
  ['loadSignals', 'upload', 'Load settings', 'Load signals and thresholds from a JSON file'],
  ['exportSignals', 'download', 'Export settings', 'Save signals, thresholds and settings as JSON'],
];
function applyIcons() {
  for (const [id, icon, label, hint, text] of staticIconButtons) iconButton($(id), icon, label, hint, text);
  for (const view of views) iconButton(view.card.querySelector('.closeup'), 'zoom', 'Close-up', 'Zoom in on the area the selected person moves in');
  showProject();
}

function paint() {
  const time = now();
  $('seek').value = time;
  $('clock').value = `${timeLabel(time)} / ${timeLabel(duration)}`;
  // The pause between selected ranges still counts as playing.
  const playing = master()?.paused === false || Boolean(playbackTimer);
  setButtonIcon('play', playing ? 'pause' : 'play', playing ? 'Pause' : 'Play', 'Space');
  setButtonIcon('playSelection', playing && playbackKind === 'selection' ? 'pauseRange' : 'playRange',
    playing && playbackKind === 'selection' ? 'Pause range' : 'Play range', '⌘/Ctrl + Space');
  setButtonIcon('previousFrame', 'frameBack', 'Previous frame', '←');
  setButtonIcon('nextFrame', 'frameForward', 'Next frame', '→');
  const eventPlayback = playing && playbackKind === 'event';
  setButtonIcon('playEvent', eventPlayback ? 'pauseEvent' : 'playEvent', eventPlayback ? 'Pause event' : 'Play event');
  setButtonIcon('previousEvent', 'previousEvent', 'Previous event');
  setButtonIcon('nextEvent', 'nextEvent', 'Next event');
  $('playEvent').disabled = !intervals.length;
  $('previousEvent').disabled = previousEventIndex(time) < 0;
  $('nextEvent').disabled = nextEventIndex(time) < 0;
  const activeEvent = eventIndexAt(time);
  syncEventList(time, activeEvent);
  const eventPlaying = master()?.paused === false && activeEvent >= 0;
  views.forEach(view => view.card.classList.toggle('detected-event-playing', eventPlaying));
  for (const view of views) {
    const list = view.switches || [];
    view.card.querySelector('.prev-switch').disabled = !list.some(event => event.time - .3 < time - 1e-3);
    view.card.querySelector('.next-switch').disabled = !list.some(event => event.time - .3 > time + 1e-3);
  }
  views.forEach(paintVideo);
  rules.forEach(rule => chart(rule.canvas, rule));
  chart($('combined'));
  paintSelection();
}

function playback() {
  if (!master()?.paused && master()) {
    if (playbackRange && now() >= playbackRange[1] - .01 && playbackQueue.length) {
      // Next selected range after a short pause.
      const next = playbackQueue.shift();
      views.forEach(view => view.video.pause());
      playbackRange = next;
      playbackTimer = setTimeout(async () => {
        playbackTimer = null;
        seek(next[0]);
        try {
          await master().play();
          playback();
        } catch (error) {
          pause();
          status(error.message);
        }
      }, rangePause * 1000);
      paint();
      return;
    }
    if (playbackRange && now() >= playbackRange[1] - .01) {
      const end = playbackRange[1];
      pause();
      seek(end);
      return;
    }
    sync();
    paint();
    requestAnimationFrame(playback);
  }
}

async function togglePlayback(range = null, kind = null) {
  const video = master();
  if (!video) return;
  if ((!video.paused || playbackTimer) && (!range || playbackRange)) {
    pause();
    paint();
    return;
  }
  if (!video.paused) pause();
  // `range` is one [start, end] or a list of them, played in turn.
  const queue = range ? mergeRanges(range) : [];
  // Start in the range under the playhead, else from the first.
  const current = Math.max(0, queue.findIndex(([a, b]) => now() >= a && now() < b - .01));
  playbackRange = queue[current] ? [...queue[current]] : null;
  playbackQueue = queue.slice(current + 1);
  playbackKind = playbackRange ? kind : null;
  if (playbackRange) {
    if (now() < playbackRange[0] || now() >= playbackRange[1] - .01) seek(playbackRange[0]);
  } else if (video.ended || video.currentTime >= video.duration - .05) {
    seek(windowRange?.[0] ?? 0);
  }
  try {
    await video.play();
    playback();
  } catch (error) {
    playbackRange = null;
    status(error.message);
  }
}

function stepFrame(direction) {
  const view = views[0];
  const fps = view?.fps || view?.data?.source_fps;
  const step = fps > 0 ? 1 / fps : view?.data?.step || 1 / Math.max(1, number('rate') || 10);
  pause();
  seek(now() + direction * step);
}

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], {type}));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function showProject() {
  const button = $('project');
  const name = document.createElement('span');
  name.textContent = project ? project.split(/[\\/]/).filter(Boolean).at(-1) || project : tr('Choose project folder');
  button.innerHTML = lineIcon('folder');
  button.append(name);
  button.classList.add('icon-button', 'with-text');
  button.title = project || tr('Choose where to save analysis results');
}

async function browseFolder(path) {
  const id = ++folderRequest;
  $('pickFolder').disabled = true;
  $('folderError').textContent = '';
  try {
    const folder = await request('/api/directories?path=' + encodeURIComponent(path || ''));
    if (id !== folderRequest) return;
    browsedFolder = folder.path;
    $('folderPath').value = folder.path;
    const nodes = [folder.path !== folder.parent ? [tr('Parent folder'), folder.parent] : null,
      ...folder.directories.map(name => [name, folder.path.replace(/[/\\]$/, '') + '/' + name])].filter(Boolean);
    $('folders').replaceChildren(...nodes.map(([label, destination]) => {
      const button = document.createElement('button');
      button.textContent = label;
      button.onclick = () => browseFolder(destination);
      return button;
    }));
    $('pickFolder').disabled = false;
  } catch (error) {
    if (id === folderRequest) $('folderError').textContent = tr(error.message);
  }
}
// Choose the project folder with the Finder folder picker (macOS); other systems fall back
// to the in-page folder browser.
$('project').onclick = async () => {
  $('project').disabled = true;
  try {
    const chosen = await request('/api/choose-folder', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({path: project, prompt: tr('Choose where to save analysis results')}),
    });
    if (chosen.unsupported) {
      $('projectDialog').showModal();
      browseFolder(project);
    } else if (chosen.path) {
      setProject(chosen.path);
    }
  } catch (error) {
    status(error.message);
  } finally {
    $('project').disabled = false;
  }
};
$('shutdown').onclick = async () => {
  if (!window.confirm(tr('Stop PANDA?'))) return;
  $('shutdown').disabled = true;
  try {
    saveRules();
    flushRules();
    await saveQueue;
    await request('/api/shutdown', {method: 'POST'});
    pause();
    status('PANDA stopped. You can close this tab.');
  } catch (error) {
    $('shutdown').disabled = false;
    status(error.message);
  }
};
$('closeProject').onclick = () => $('projectDialog').close();
$('goFolder').onclick = () => browseFolder($('folderPath').value);
$('folderPath').onkeydown = event => { if (event.key === 'Enter') $('goFolder').click(); };
function setProject(folder) {
  saveRules();
  flushRules();
  const changed = project !== folder;
  project = folder;
  localStorage.setItem('panda-project', project);
  showProject();
  if (changed) loadRules();
}
$('pickFolder').onclick = () => {
  setProject(browsedFolder);
  $('projectDialog').close();
};

$('files').onchange = async event => {
  const files = [...event.target.files];
  event.target.value = '';
  for (const file of files) {
    status('Importing {name}…', {name: file.name});
    try {
      addView(await request('/api/upload', {
        method: 'POST', headers: {'X-Filename': encodeURIComponent(file.name)}, body: file,
      }));
      status('');
    } catch (error) { status(error.message); }
  }
};
$('reference').onchange = async event => {
  if (!event.target.files[0]) return;
  try {
    tiers = parseEaf(await event.target.files[0].text());
    optionList($('tier'), [['', tr('Choose a tier')], ...tiers.map(tier => [tier.name, tier.name])], '');
    $('tier').disabled = !tiers.length;
    $('tier').onchange();
  } catch (error) { status(error.message); }
};
$('tier').onchange = () => {
  const tierLabels = [...new Set(selectedTier()?.intervals.map(item => item.label) || [])].filter(Boolean).sort();
  optionList($('labelFilter'), [['', tr('All labels')], ...tierLabels.map(label => [label, label])],
    tierLabels.length === 1 ? tierLabels[0] : '');
  $('labelFilter').disabled = !tierLabels.length;
  refresh();
};
$('play').onclick = () => togglePlayback();
$('playSelection').onclick = () => { if (timeSelection.length) togglePlayback(timeSelection, 'selection'); };
$('previousEvent').onclick = () => goToEvent(previousEventIndex(now()));
$('nextEvent').onclick = () => goToEvent(nextEventIndex(now()));
$('playEvent').onclick = () => {
  const interval = intervals[playableEventIndex(now())];
  if (interval) togglePlayback([interval.start, interval.end], 'event');
};
$('previousFrame').onclick = () => stepFrame(-1);
$('nextFrame').onclick = () => stepFrame(1);
$('seek').oninput = () => seek(number('seek'));
$('fit').onclick = () => {
  windowRange = null;
  rules.forEach(rule => { rule.yWindow = null; });
  refresh();
};
$('openAnalyze').onclick = () => { paintModelMeter(); $('analyzeDialog').showModal(); };
$('cancelJobs').onclick = stopJobs;
// Pose model choice: speed and accuracy shown as five-step meters.
function paintModelMeter() {
  const rank = ['n', 's', 'm', 'l', 'x'].indexOf($('poseModel').value);
  for (const [kind, level] of [['speed', 5 - rank], ['accuracy', rank + 1]]) {
    const bar = document.querySelector(`#modelMeter .bar[data-kind=${kind}]`);
    bar.replaceChildren(...Array.from({length: 5}, (_, i) => Object.assign(document.createElement('i'), {className: i < level ? 'on' : ''})));
  }
}
$('poseModel').addEventListener('change', () => { paintModelMeter(); saveRules(); });
$('closeAnalyze').onclick = () => $('analyzeDialog').close();
$('analyze').onclick = () => { $('analyzeDialog').close(); analyze(); };
$('openReference').onclick = () => $('referenceDialog').showModal();
$('closeReference').onclick = () => $('referenceDialog').close();

// ---- Workbench layout: draggable borders between the four areas ----
// Sizes are fractions of the workbench (left column width) or of each column (top area height),
// remembered per browser.
const layoutDefaults = {left: .42, video: .72, detect: .46};
const layoutLimits = {left: [260, 360], video: [180, 150], detect: [150, 160]}; // min px before / after
let layout = {...layoutDefaults};
try { Object.assign(layout, JSON.parse(localStorage.getItem('panda-layout') || '{}')); } catch {}

function applyLayout() {
  const bench = $('workbench');
  bench.style.setProperty('--left-width', (layout.left * 100).toFixed(2) + '%');
  bench.style.setProperty('--video-height', (layout.video * 100).toFixed(2) + '%');
  bench.style.setProperty('--detect-height', (layout.detect * 100).toFixed(2) + '%');
  fitVideos();
}

// Keep the videos inside their area: each gets the area's height minus its card's own controls.
function fitVideos() {
  const body = document.querySelector('.videos-body');
  if (!body) return;
  const card = body.querySelector('.view'), picture = card?.querySelector('.picture');
  const chrome = card && picture ? card.offsetHeight - picture.offsetHeight : 90;
  const rows = Math.max(1, Math.round(views.length / Math.max(1, Math.floor(body.clientWidth / 265))));
  const height = body.clientHeight && getComputedStyle(body).overflow !== 'visible'
    ? Math.max(120, body.clientHeight / rows - chrome - 4) : 430;
  body.style.setProperty('--video-max', Math.round(height) + 'px');
  views.forEach(applyCloseUp);
}

function saveLayout() {
  try { localStorage.setItem('panda-layout', JSON.stringify(layout)); } catch {}
}

function setSplit(name, fraction) {
  const container = name === 'left' ? $('workbench') : document.querySelector(name === 'video' ? '.left-column' : '.right-column');
  const rect = container.getBoundingClientRect();
  const total = name === 'left' ? rect.width : rect.height;
  const [before, after] = layoutLimits[name];
  if (total > before + after) fraction = Math.min(Math.max(fraction, before / total), 1 - after / total);
  layout[name] = Math.min(.9, Math.max(.1, fraction));
  applyLayout();
  paint();
}

for (const splitter of document.querySelectorAll('.splitter')) {
  const name = splitter.dataset.split;
  splitter.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    splitter.setPointerCapture(event.pointerId);
    splitter.classList.add('dragging');
    document.body.classList.add('resizing');
  });
  splitter.addEventListener('pointermove', event => {
    if (!splitter.hasPointerCapture(event.pointerId)) return;
    const container = name === 'left' ? $('workbench') : splitter.parentElement;
    const rect = container.getBoundingClientRect();
    setSplit(name, name === 'left' ? (event.clientX - rect.left) / rect.width : (event.clientY - rect.top) / rect.height);
  });
  const stop = event => {
    if (!splitter.hasPointerCapture(event.pointerId)) return;
    splitter.releasePointerCapture(event.pointerId);
    splitter.classList.remove('dragging');
    document.body.classList.remove('resizing');
    saveLayout();
  };
  splitter.addEventListener('pointerup', stop);
  splitter.addEventListener('pointercancel', stop);
  splitter.addEventListener('dblclick', () => { setSplit(name, layoutDefaults[name]); saveLayout(); });
  splitter.addEventListener('keydown', event => {
    const keys = name === 'left' ? {ArrowLeft: -1, ArrowRight: 1} : {ArrowUp: -1, ArrowDown: 1};
    if (!(event.key in keys)) return;
    event.preventDefault();
    event.stopPropagation();
    setSplit(name, layout[name] + keys[event.key] * .02);
    saveLayout();
  });
}
new ResizeObserver(() => { fitVideos(); paint(); }).observe($('workbench'));
applyLayout();
$('clearFormula').onclick = () => { formula = []; refresh(); };
for (const button of document.querySelectorAll('button.help')) {
  button.onclick = () => showHelp($('helpDialog'), button.dataset.help, getLanguage());
}
$('closeHelp').onclick = () => $('helpDialog').close();
$('openProcessing').onclick = () => {
  $('processingDialog').showModal();
  paintProcessing();
};
$('closeProcessing').onclick = () => $('processingDialog').close();
$('reprocess').onclick = reprocess;
$('resetProcessing').onclick = () => {
  processing = {...processingDefaults};
  fillProcessingInputs();
  refresh();
  paintProcessing();
};
for (const [name, id] of Object.entries(processingFields)) {
  $(id).addEventListener('input', () => {
    const input = $(id);
    if (input.value === '' && name === 'maxGap') processing.maxGap = null;
    else if (input.value === '' || !Number.isFinite(input.valueAsNumber)) return;
    else processing = cleanProcessing({...processing, [name]: input.valueAsNumber});
    if (!trackingFields.includes(name)) schedule();
    else refresh();
    paintProcessing();
  });
}
$('addRule').onclick = () => {
  // A card's video is fixed, so it is chosen here when there is more than one video.
  optionList($('pointVideo'), views.map(view => [view.id, view.name]), $('pointVideo').value || views[0]?.id);
  $('pointVideoLabel').hidden = views.length < 2;
  openPointPicker($('pointDialog'), $('modelMode').value === 'hands' || views.some(view => view.data?.hand_device),
    (joint, options) => {
      const view = views.find(item => item.id === $('pointVideo').value) || views[0];
      addRule(joint, {...options, video: view?.uri || null, videoName: view?.name || null,
        videoIndex: view ? views.indexOf(view) : null});
    });
};
$('closePoints').onclick = () => $('pointDialog').close();
$('autoSignals').onclick = () => {
  if (!timeSelection.length) return;
  const found = suggestSignals(views, timeSelection);
  const fresh = found.filter(candidate => !rules.some(rule => rule.video === candidate.video &&
    +rule.joint.value === candidate.joint && rule.other === candidate.other && rule.metric.value === candidate.metric));
  for (const candidate of fresh) addRule(candidate.joint,candidate,false);
  // Suggest how to combine the suggested cards (new or already there).
  const cards = found.map(candidate => rules.find(rule => rule.video === candidate.video &&
    +rule.joint.value === candidate.joint && rule.other === candidate.other && rule.metric.value === candidate.metric))
    .filter(Boolean);
  const conditions = cards.map(ruleCondition)
    .filter(condition => condition.samples?.length && validThreshold(condition));
  const suggestion = suggestFormula(conditions, timeSelection, duration,
    Math.max(0, number('minimum') || 0), Math.max(0, number('gap') || 0));
  let status = fresh.length ? tr('Added {count} signal suggestions.',{count:fresh.length})
    : tr('No new signals with enough contrast and samples.');
  if (suggestion) {
    // An empty formula takes the suggestion; an existing one keeps its terms and gains it with OR.
    formula = formula.length ? [...formula, 'OR', '(', ...suggestion.pieces, ')'] : suggestion.pieces;
    status += ' ' + tr(formula === suggestion.pieces ? 'Formula set from the suggestion.' : 'Suggested formula added with OR.');
  }
  $('autoStatus').textContent = status;
  refresh();
};
function exportNames() {
  const name = $('phenomenon').value.trim();
  const tier = name || 'target_gesture';
  const stem = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/[. ]+$/,'');
  return {tier, stem: stem || 'panda-gestures'};
}
$('exportSignals').onclick = () => {
  const {stem} = exportNames();
  const data = signalSettings();
  data.updatedAt = Date.now();
  download(stem + '-signal-settings.json', JSON.stringify(data, null, 2) + '\n', 'application/json');
};
$('loadSignals').onclick = () => $('importSignals').click();
$('importSignals').onchange = async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  try {
    await importSignalSettings(file);
  } catch (error) {
    status(error.message);
  }
};
$('csv').onclick = () => {
  const {tier,stem} = exportNames();
  const cell = '"' + tier.replaceAll('"','""') + '"';
  const quote = text => '"' + String(text || '').replaceAll('"','""') + '"';
  download(stem + '.csv', 'start_s,end_s,tier,label\n' +
    intervals.map(({start,end,label}) => `${start.toFixed(3)},${end.toFixed(3)},${cell},${quote(label?.trim())}\n`).join(''), 'text/csv');
};
$('eaf').onclick = () => {
  const {tier,stem} = exportNames();
  download(stem + '.eaf', exportEaf(intervals, views, tier), 'application/xml');
};
$('phenomenon').oninput = () => { saveRules(); schedule(); };
for (const id of ['minimum','gap','labelFilter','referenceOffset','modelMode']) $(id).oninput = schedule;
document.addEventListener('keydown', event => {
  if (event.isComposing) return;
  const target = event.target;
  // Option+↑/↓ moves the active signal card.
  if (event.altKey && !event.metaKey && !event.ctrlKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown') &&
      activeRule && rules.includes(activeRule) && !(target instanceof Element && target.closest('textarea, input[type=text]'))) {
    event.preventDefault();
    moveRule(activeRule, rules.indexOf(activeRule) + (event.key === 'ArrowUp' ? -1 : 1));
    activeRule.card.scrollIntoView({block: 'nearest'});
    return;
  }
  if (target instanceof Element && target.closest('input, select, textarea, [contenteditable=true]')) return;
  if (event.code === 'Space' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    if (!event.repeat && timeSelection.length) $('playSelection').click();
  } else if (event.code === 'Space') {
    event.preventDefault();
    if (!event.repeat) $('play').click();
  } else if (!event.metaKey && !event.ctrlKey && !event.altKey && event.key === 'ArrowLeft') {
    event.preventDefault();
    stepFrame(-1);
  } else if (!event.metaKey && !event.ctrlKey && !event.altKey && event.key === 'ArrowRight') {
    event.preventDefault();
    stepFrame(1);
  } else if ((event.key === 'Delete' || event.key === 'Backspace') && timeSelection.length) {
    event.preventDefault();
    $('clearSelection').click();
  }
});
let signalDragDepth = 0;
const isFileDrag = event => [...(event.dataTransfer?.types || [])].includes('Files');
document.addEventListener('dragenter', event => {
  if (!isFileDrag(event)) return;
  event.preventDefault();
  signalDragDepth++;
  $('signalDrop').hidden = false;
});
document.addEventListener('dragover', event => {
  if (!isFileDrag(event)) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
});
document.addEventListener('dragleave', event => {
  if (!isFileDrag(event)) return;
  signalDragDepth = Math.max(0, signalDragDepth - 1);
  if (!signalDragDepth) $('signalDrop').hidden = true;
});
document.addEventListener('drop', event => {
  if (!isFileDrag(event)) return;
  event.preventDefault();
  signalDragDepth = 0;
  $('signalDrop').hidden = true;
  const files = [...event.dataTransfer.files].filter(file => file.name.toLowerCase().endsWith('.json'));
  if (files.length !== 1) {
    status('Choose one PANDA signal settings JSON file.');
    return;
  }
  importSignalSettings(files[0]).catch(error => status(error.message));
});
window.addEventListener('resize', () => { views.forEach(applyCloseUp); paint(); });
$('language').value = getLanguage();
$('language').onchange = () => {
  setLanguage($('language').value);
  applyIcons();
  if ($('helpDialog').open) showHelp($('helpDialog'), $('helpDialog').dataset.topic, getLanguage());
  $('status').textContent = statusMessage();
  showProject();
  if ($('projectDialog').open) browseFolder($('folderPath').value);
  for (const view of views) {
    personOptions(view);
    if (view.message) personStatus(view, view.message);
  }
  const currentTier = $('tier').value, currentLabel = $('labelFilter').value;
  optionList($('tier'), [['', tr('Choose a tier')], ...tiers.map(tier => [tier.name, tier.name])], currentTier);
  $('tier').onchange();
  $('labelFilter').value = currentLabel;
  refresh();
};
setLanguage(getLanguage());
applyIcons();
attachPlot($('combined'));
attachRangeSelection();
loadRules();
