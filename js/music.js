export const KEYS = [
  { name: 'C', semi: 0 },
  { name: 'D', semi: 2 },
  { name: 'E', semi: 4 },
  { name: 'F', semi: 5 },
  { name: 'G', semi: 7 },
  { name: 'A', semi: 9 },
  { name: 'B', semi: 11 }
];

const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

// Diatonic chord palette relative to major scale root
export const CHORD_DEFS = {
  I:     { roman: 'I',     role: '主和弦 (穩定)',   rootSemi: 0,  intervals: [0, 4, 7, 12], suffix: '',     color: '#fbbf24' },
  Imaj7: { roman: 'Imaj7', role: '夢幻大七',       rootSemi: 0,  intervals: [0, 4, 7, 11], suffix: 'maj7', color: '#f59e0b' },
  ii:    { roman: 'ii',    role: '抒情過渡',       rootSemi: 2,  intervals: [0, 3, 7, 10], suffix: 'm7',   color: '#38bdf8' },
  iii:   { roman: 'iii',   role: '溫柔推進',       rootSemi: 4,  intervals: [0, 3, 7, 10], suffix: 'm7',   color: '#818cf8' },
  IV:    { roman: 'IV',    role: '下屬開闊',       rootSemi: 5,  intervals: [0, 4, 7, 12], suffix: '',     color: '#34d399' },
  IVmaj7:{ roman: 'IVmaj7',role: 'CityPop 亮點',   rootSemi: 5,  intervals: [0, 4, 7, 11], suffix: 'maj7', color: '#2dd4bf' },
  V:     { roman: 'V',     role: '屬和弦張力',     rootSemi: 7,  intervals: [0, 4, 7, 12], suffix: '',     color: '#fb7185' },
  V7:    { roman: 'V7',    role: '濃郁屬七',       rootSemi: 7,  intervals: [0, 4, 7, 10], suffix: '7',    color: '#f43f5e' },
  vi:    { roman: 'vi',    role: '微酸抒情',       rootSemi: 9,  intervals: [0, 3, 7, 12], suffix: 'm',    color: '#c084fc' },
  vi7:   { roman: 'vi7',   role: '深夜藍調感',     rootSemi: 9,  intervals: [0, 3, 7, 10], suffix: 'm7',   color: '#a855f7' }
};

export const PROGRESSIONS = [
  {
    id: 'tw_ballad',
    name: '🎤 台灣抒情金曲',
    bpm: 88,
    groove: 'ballad_arp',
    chords: ['I', 'V', 'vi', 'IV'],
    desc: '1-5-6-4 黃金流行進行！最容易哼出朗朗上口華語副歌。'
  },
  {
    id: 'canon',
    name: '✨ 永恆卡農神進行',
    bpm: 92,
    groove: 'folk_strum',
    chords: ['I', 'V', 'vi', 'iii', 'IV', 'I', 'IV', 'V'],
    desc: '8 小節百聽不膩卡農進行，層次感從溫柔一路堆疊！'
  },
  {
    id: 'citypop',
    name: '🌃 東京 City Pop',
    bpm: 108,
    groove: 'citypop_funk',
    chords: ['IVmaj7', 'V7', 'iii', 'vi7'],
    desc: '王道 4-5-3-6 復古七和弦！海港兜風微醺都會神律動。'
  },
  {
    id: 'harbor_folk',
    name: '🌅 海港旅人民謠',
    bpm: 96,
    groove: 'folk_strum',
    chords: ['I', 'IV', 'vi', 'V'],
    desc: '清爽民謠木吉他刷弦，寫旅人與海邊故事超對味！'
  },
  {
    id: 'anime_rock',
    name: '🔥 熱血操場搖滾',
    bpm: 124,
    groove: 'rock_drive',
    chords: ['IV', 'V', 'iii', 'vi'],
    desc: '高能量八分音符鼓組推進，一秒燃起青春奔跑熱血！'
  },
  {
    id: 'lofi_night',
    name: '☕ 深夜爵士咖啡',
    bpm: 82,
    groove: 'ballad_arp',
    chords: ['ii', 'V7', 'Imaj7', 'vi7'],
    desc: '經典 2-5-1-6 爵士和聲，休假夜晚配茶放鬆即興專用。'
  }
];

export const GROOVES = [
  { id: 'folk_strum', name: '🎸 民謠刷弦' },
  { id: 'ballad_arp', name: '🎹 抒情分解' },
  { id: 'citypop_funk', name: '🌃 放克切分' },
  { id: 'rock_drive', name: '🔥 熱血搖滾' }
];

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function getChordInfo(chordKey, keySemi = 0) {
  const def = CHORD_DEFS[chordKey] || CHORD_DEFS.I;
  const rootMidi = 48 + keySemi + def.rootSemi; // Around C3..B3
  const label = NOTE_NAMES[(keySemi + def.rootSemi) % 12] + def.suffix;
  const freqs = def.intervals.map((iv) => midiToFreq(rootMidi + iv));
  const bassFreq = midiToFreq(rootMidi - 12);
  return { ...def, key: chordKey, label, freqs, bassFreq };
}

// 8-note Major Scale keyboard locked to current key (zero sour notes when improvising!)
export function getLeadScaleNotes(keySemi = 0) {
  const degrees = [0, 2, 4, 5, 7, 9, 11, 12];
  const solfege = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do+'];
  return degrees.map((semi, idx) => {
    const midi = 60 + keySemi + semi;
    return {
      idx,
      solfege: solfege[idx],
      noteName: NOTE_NAMES[(keySemi + semi) % 12],
      freq: midiToFreq(midi)
    };
  });
}
