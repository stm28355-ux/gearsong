// 鳴らしている間の時計。τ（拍、小数）を進め、拍をまたいだら onBeat を呼ぶ。
// ペインが裏に回って requestAnimationFrame が来なくても、setTimeout で進む（前作の教訓）。

export const BEAT_MS = 450;

export function axleAngle(ax, tau) {
  // ax = { rings:[鳴った拍], next } → 0..1（1回まわる中のどこか）と、そのときの歯車の数
  let prev = 0;
  let next = ax.next ?? Infinity;
  for (const r of ax.rings) {
    if (r <= tau) prev = r;
    else { next = r; break; }
  }
  const span = next - prev;
  if (!Number.isFinite(span) || span <= 0) return { frac: 0, span: 0 };
  return { frac: (tau - prev) / span, span };
}

export function createPlayer({ res, L, speed = 1, onFrame, onBeat, onEnd }) {
  const endAt = res.stoppedAt != null ? res.stoppedAt - 0.5 : L + 0.7;
  let tau = 0;
  let lastBeat = 0;
  let spd = speed;
  let running = true;
  let last = performance.now();
  let raf = 0;
  let to = 0;

  function step(now) {
    if (!running) return;
    const dt = Math.min(200, now - last);
    last = now;
    tau = Math.min(endAt, tau + (dt / BEAT_MS) * spd);
    const beatNow = Math.min(Math.floor(tau + 1e-9), res.stoppedAt != null ? res.stoppedAt - 1 : L);
    while (lastBeat < beatNow) { lastBeat++; onBeat(lastBeat); }
    onFrame(tau);
    if (tau >= endAt) { running = false; onEnd(); return; }
    schedule();
  }
  function schedule() {
    cancelAnimationFrame(raf);
    clearTimeout(to);
    raf = requestAnimationFrame((n) => { clearTimeout(to); step(n); });
    // rAF が 50ms 来なければ setTimeout で進める
    to = setTimeout(() => { cancelAnimationFrame(raf); step(performance.now()); }, 50);
  }
  schedule();

  return {
    get tau() { return tau; },
    setSpeed(s) { spd = s; },
    stop() { running = false; cancelAnimationFrame(raf); clearTimeout(to); },
    // 残りを一気に進める
    finish() {
      if (!running) return;
      running = false; cancelAnimationFrame(raf); clearTimeout(to);
      const lastB = res.stoppedAt != null ? res.stoppedAt - 1 : L;
      while (lastBeat < lastB) { lastBeat++; onBeat(lastBeat, true); }
      tau = endAt;
      onFrame(tau);
      onEnd();
    },
    get running() { return running; },
  };
}
