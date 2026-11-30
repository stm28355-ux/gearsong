// 鐘の音（WebAudio でその場で作る）。和音はほんとうに和音で鳴る。
import { PITCH_SEMI } from '../data/pieces.js';

let ctx = null;
let master = null;
let volume = 0.5;

export function setVolume(v) {
  volume = v;
  if (master) master.gain.value = v * 0.5;
}

function ensure() {
  if (volume <= 0) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = volume * 0.5;
    // 大きな和音で音が割れないように、まとめて抑える
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.ratio.value = 6;
    master.connect(comp).connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// 鐘の種類ごとの響き（倍音の比と強さ、長さ、オクターブ）
const TIMBRE = {
  suzu: { oct: 0, parts: [[1, 1], [2.76, 0.35], [5.4, 0.12]], decay: 1.1 },
  ookane: { oct: -1, parts: [[1, 1], [2.0, 0.5], [3.0, 0.25], [4.2, 0.12]], decay: 2.2 },
  sodachi: { oct: 0, parts: [[1, 1], [3.0, 0.3]], decay: 1.0 },
  hibiki: { oct: 0, parts: [[1, 1], [2.0, 0.45], [4.0, 0.2]], decay: 1.6 },
  hitori: { oct: 1, parts: [[1, 1], [2.76, 0.25]], decay: 0.9 },
  kanazuchi: { oct: 0, parts: [[1, 0.8], [2.4, 0.5], [6.1, 0.2]], decay: 0.5 },
  shime: { oct: 0, parts: [[1, 1], [2.0, 0.4], [3.0, 0.2]], decay: 1.8 },
  futago: { oct: 1, parts: [[1, 1], [1.006, 0.8], [2.76, 0.2]], decay: 1.0 },
  kagami: { oct: 1, parts: [[1, 1], [3.0, 0.35], [5.0, 0.15]], decay: 1.2 },
  shizuku: { oct: 1, parts: [[1, 1], [2.0, 0.2]], decay: 0.8 },
  yobi: { oct: 0, parts: [[1, 1], [2, 0.6], [3, 0.4], [4, 0.2]], decay: 0.7 },
};

// 1拍に鳴る鐘をまとめて鳴らす。bells = [{kind,pitch}]
export function ringChord(bells, { loud = 1 } = {}) {
  const ac = ensure();
  if (!ac || !bells.length) return;
  const t0 = ac.currentTime + 0.01;
  const each = Math.min(0.5, 0.9 / Math.sqrt(bells.length)) * loud;
  for (const b of bells) {
    const tim = TIMBRE[b.kind] || TIMBRE.suzu;
    const base = 523.25 * 2 ** ((PITCH_SEMI[b.pitch] ?? 0) / 12) * 2 ** tim.oct;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(each, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + tim.decay);
    g.connect(master);
    for (const [ratio, amp] of tim.parts) {
      const o = ac.createOscillator();
      o.type = 'sine';
      o.frequency.value = base * ratio;
      const pg = ac.createGain();
      pg.gain.value = amp;
      o.connect(pg).connect(g);
      o.start(t0);
      o.stop(t0 + tim.decay + 0.05);
    }
  }
}

// ★が増えたときの音（増えた★の数だけ上がる）。完ぺきは最後に和音
export function fanfare(from, to, perfect = false) {
  const ac = ensure();
  if (!ac) return;
  const notes = [0, 2, 4, 7]; // ド・ミ・ソ・高いド
  const seq = [];
  for (let i = from; i < to; i++) seq.push([{ kind: 'suzu', pitch: notes[Math.min(i, 3)] }]);
  if (perfect) seq.push([{ kind: 'kagami', pitch: 0 }, { kind: 'suzu', pitch: 2 }, { kind: 'hibiki', pitch: 4 }, { kind: 'ookane', pitch: 0 }]);
  seq.forEach((bells, i) => setTimeout(() => ringChord(bells, { loud: i === seq.length - 1 ? 1.3 : 1 }), 180 + i * 170));
}

// 小さな効果音（札をつける・外す・★）
export function blip(kind = 'put') {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + 0.005;
  const o = ac.createOscillator();
  const g = ac.createGain();
  const freq = { put: 880, off: 520, star: 1318.5, error: 220 }[kind] || 660;
  o.type = kind === 'error' ? 'triangle' : 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (kind === 'off') o.frequency.exponentialRampToValueAtTime(freq * 0.7, t0 + 0.08);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.15);
  o.connect(g).connect(master);
  o.start(t0);
  o.stop(t0 + 0.2);
}
