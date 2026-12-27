import { KEYS, CHORD_DEFS, PROGRESSIONS, GROOVES, getChordInfo, getLeadScaleNotes } from './music.js';
import { LiveBandAudio } from './bandAudio.js';
import { StreetStageRenderer } from './stageRenderer.js';

const canvas = document.getElementById('stage-canvas');
const btnPlay = document.getElementById('btn-play');
const btnFill = document.getElementById('btn-fill');
const btnRecAudio = document.getElementById('btn-rec-audio');
const progressionBar = document.getElementById('progression-bar');
const progDescEl = document.getElementById('prog-desc');
const barSlotsEl = document.getElementById('bar-slots');
const leadKeysEl = document.getElementById('lead-keys');
const keyPillsEl = document.getElementById('key-pills');
const bpmSlider = document.getElementById('bpm-slider');
const bpmValEl = document.getElementById('bpm-val');
const grooveGridEl = document.getElementById('groove-grid');
const chordPadsEl = document.getElementById('chord-pads');
const toastEl = document.getElementById('toast');

let toastT = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => (toastEl.hidden = true), 2400);
}

const audio = new LiveBandAudio();
const renderer = new StreetStageRenderer(canvas);

const state = {
  progId: PROGRESSIONS[0].id,
  chords: [...PROGRESSIONS[0].chords],
  keySemi: 0, // C major
  bpm: PROGRESSIONS[0].bpm,
  groove: PROGRESSIONS[0].groove,
  section: 'pre', // verse | pre | chorus
  isPlaying: false,
  barIndex: 0,
  stepInBar: 0,
  fillQueued: false,
  chordLabel: 'C',
  chordRoman: 'I',
  chordRole: '主和弦 (穩定)',
  chordColor: '#fbbf24'
};

let timerId = null;
let isRecording = false;
let mediaRecorder = null;
let recChunks = [];

function syncChordDisplay() {
  const key = state.chords[state.barIndex % state.chords.length] || 'I';
  const info = getChordInfo(key, state.keySemi);
  state.chordLabel = info.label;
  state.chordRoman = info.roman;
  state.chordRole = info.role;
  state.chordColor = info.color;
}

function renderProgressions() {
  progressionBar.innerHTML = '';
  for (const p of PROGRESSIONS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `prog-btn${p.id === state.progId ? ' active' : ''}`;
    b.textContent = p.name;
    b.addEventListener('click', () => {
      state.progId = p.id;
      state.chords = [...p.chords];
      state.bpm = p.bpm;
      state.groove = p.groove;
      state.barIndex = 0;
      state.stepInBar = 0;
      bpmSlider.value = String(state.bpm);
      bpmValEl.textContent = `${state.bpm} BPM`;
      progDescEl.textContent = p.desc;
      syncChordDisplay();
      renderAll();
      if (state.isPlaying) restartScheduler();
      showToast(`🎶 已載入「${p.name}」進行！`);
    });
    progressionBar.appendChild(b);
  }
}

function renderBarSlots() {
  barSlotsEl.innerHTML = '';
  state.chords.forEach((ck, idx) => {
    const info = getChordInfo(ck, state.keySemi);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `bar-slot${idx === state.barIndex ? ' active' : ''}`;
    btn.innerHTML = `<strong>${info.label}</strong><small>小節 ${idx + 1} • ${info.roman}</small>`;
    btn.addEventListener('click', () => {
      state.barIndex = idx;
      state.stepInBar = 0;
      syncChordDisplay();
      renderBarSlots();
      audio.playGuitarStrum(info.freqs, 0.18, false);
      renderer.spawnNote(120 + idx * 60, 175, info.color, '♫');
    });
    barSlotsEl.appendChild(btn);
  });
}

function renderKeyPills() {
  keyPillsEl.innerHTML = '';
  for (const k of KEYS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `key-pill${k.semi === state.keySemi ? ' active' : ''}`;
    b.textContent = k.name;
    b.addEventListener('click', () => {
      state.keySemi = k.semi;
      syncChordDisplay();
      renderKeyPills();
      renderBarSlots();
      renderChordPads();
      renderLeadKeys();
      showToast(`🎼 全樂團已即時轉調至 ${k.name} 大調！`);
    });
    keyPillsEl.appendChild(b);
  }
}

function renderGrooves() {
  grooveGridEl.innerHTML = '';
  for (const g of GROOVES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `groove-btn${g.id === state.groove ? ' active' : ''}`;
    b.textContent = g.name;
    b.addEventListener('click', () => {
      state.groove = g.id;
      renderGrooves();
      showToast(`🎵 切換律動：${g.name}`);
    });
    grooveGridEl.appendChild(b);
  }
}

function renderChordPads() {
  chordPadsEl.innerHTML = '';
  for (const ck of Object.keys(CHORD_DEFS)) {
    const info = getChordInfo(ck, state.keySemi);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chord-pad';
    b.style.borderColor = info.color + '88';
    b.innerHTML = `<strong>${info.label}</strong><small>${info.roman}</small>`;
    b.addEventListener('click', () => {
      // Replace current bar chord & strum immediately!
      state.chords[state.barIndex] = ck;
      syncChordDisplay();
      renderBarSlots();
      audio.playGuitarStrum(info.freqs, 0.19, false);
      audio.playBass(info.bassFreq, 0.35, 0.25);
      renderer.spawnNote(300, 160, info.color, '♪');
    });
    chordPadsEl.appendChild(b);
  }
}

function renderLeadKeys() {
  leadKeysEl.innerHTML = '';
  const notes = getLeadScaleNotes(state.keySemi);
  notes.forEach((n, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lead-key';
    b.dataset.idx = String(i);
    b.innerHTML = `<strong>${n.noteName}</strong><small>${n.solfege} (${i + 1})</small>`;
    const hit = () => {
      audio.playLeadNote(n.freq);
      b.classList.add('hit');
      setTimeout(() => b.classList.remove('hit'), 150);
      renderer.spawnNote(80 + i * 62, 165, '#fde047', '♬');
    };
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      hit();
    });
    leadKeysEl.appendChild(b);
  });
}

function renderAll() {
  renderProgressions();
  renderBarSlots();
  renderKeyPills();
  renderGrooves();
  renderChordPads();
  renderLeadKeys();
}

// Live Band Step Sequencer
function tickStep() {
  const ck = state.chords[state.barIndex % state.chords.length];
  const isBarStart = state.stepInBar === 0;
  syncChordDisplay();
  if (isBarStart) {
    renderBarSlots();
    renderer.spawnNote(120 + Math.random() * 360, 175, state.chordColor, state.section === 'chorus' ? '♫' : '♪');
  }

  audio.playGrooveStep(ck, state.keySemi, state.groove, state.section, state.stepInBar, isBarStart, state.fillQueued);

  state.stepInBar += 1;
  if (state.stepInBar >= 8) {
    state.stepInBar = 0;
    state.fillQueued = false;
    state.barIndex = (state.barIndex + 1) % state.chords.length;
  }
}

function restartScheduler() {
  clearInterval(timerId);
  const eighthMs = Math.round((60 / state.bpm / 2) * 1000);
  timerId = setInterval(tickStep, eighthMs);
}

function startBand() {
  audio.ensure();
  state.isPlaying = true;
  state.stepInBar = 0;
  btnPlay.textContent = '⏹ 停止演出';
  btnPlay.classList.add('playing');
  tickStep();
  restartScheduler();
}

function stopBand() {
  state.isPlaying = false;
  clearInterval(timerId);
  btnPlay.textContent = '▶ 開演！樂團上台';
  btnPlay.classList.remove('playing');
}

btnPlay.addEventListener('click', () => {
  if (state.isPlaying) stopBand();
  else startBand();
});

btnFill.addEventListener('click', () => {
  state.fillQueued = true;
  audio.playDrum('tom', 0.3);
  setTimeout(() => audio.playDrum('snare', 0.28), 110);
  setTimeout(() => audio.playDrum('crash', 0.25), 220);
  renderer.spawnNote(365, 160, '#fb7185', '💥');
  showToast('🥁 鼓手熱血過門 Fill 準備爆發！');
});

bpmSlider.addEventListener('input', () => {
  state.bpm = Number(bpmSlider.value);
  bpmValEl.textContent = `${state.bpm} BPM`;
  if (state.isPlaying) restartScheduler();
});

document.querySelectorAll('#section-grid .sec-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#section-grid .sec-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.section = btn.dataset.sec;
    const names = { verse: '🌙 主歌輕柔', pre: '🌤️ 橋段堆疊', chorus: '🔥 副歌全開火力！' };
    showToast(`切換段落張力：${names[state.section]}`);
  });
});

document.querySelectorAll('#mixer-grid .mix-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const inst = btn.dataset.inst;
    audio.mix[inst] = !audio.mix[inst];
    btn.classList.toggle('on', audio.mix[inst]);
    btn.querySelector('small').textContent = audio.mix[inst] ? 'ON' : 'MUTE';
  });
});

// Backing Track Audio Recording -> .webm download!
btnRecAudio.addEventListener('click', () => {
  if (isRecording) {
    isRecording = false;
    btnRecAudio.classList.remove('recording');
    btnRecAudio.textContent = '🔴 錄製伴奏';
    if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop();
    return;
  }

  const stream = audio.getStream();
  if (!stream || typeof window.MediaRecorder === 'undefined') {
    showToast('⚠️ 目前瀏覽器不支援直接錄製音檔！');
    return;
  }
  if (!state.isPlaying) startBand();

  recChunks = [];
  mediaRecorder = new MediaRecorder(stream);
  mediaRecorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) recChunks.push(ev.data);
  };
  mediaRecorder.onstop = () => {
    const blob = new Blob(recChunks, { type: 'audio/webm' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `street-band-${state.progId}-${state.bpm}bpm.webm`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast(`🎧 伴奏音檔匯出完成（${Math.round(blob.size / 1024)} KB），可以直接丟進 MV 工作室！`);
  };
  mediaRecorder.start(250);
  isRecording = true;
  btnRecAudio.classList.add('recording');
  btnRecAudio.textContent = '⏹ 停止並存音檔';
  showToast('🔴 開始錄製 Live 樂團伴奏！彈點主旋律再按停止下載吧！');
});

// Keyboard shortcuts: Space play/stop, 1-8 lead melody notes!
window.addEventListener('keydown', (e) => {
  if (e.key === ' ') {
    e.preventDefault();
    if (state.isPlaying) stopBand();
    else startBand();
  } else if (e.key >= '1' && e.key <= '8') {
    const idx = Number(e.key) - 1;
    const notes = getLeadScaleNotes(state.keySemi);
    if (notes[idx]) {
      audio.playLeadNote(notes[idx].freq);
      const btn = leadKeysEl.querySelector(`[data-idx="${idx}"]`);
      if (btn) {
        btn.classList.add('hit');
        setTimeout(() => btn.classList.remove('hit'), 150);
      }
      renderer.spawnNote(80 + idx * 62, 165, '#fde047', '♬');
    }
  }
});

window.__STREET_BAND__ = { state, audio };

// Init
syncChordDisplay();
progDescEl.textContent = PROGRESSIONS[0].desc;
renderAll();

let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  audio.decayPulses(dt);
  renderer.render(dt, state, audio.pulses, audio.mix);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
