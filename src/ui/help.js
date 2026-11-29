// 遊び方（絵つき）。言葉は docs/plan.md の「ゲームの中の言葉」を使う。
import { gearSVG, bellSVG } from './art.js';
import { PITCH_COLORS } from '../data/pieces.js';

// 2と3の歯車が、どの拍に鳴るかの小さな図
function rhythmFigure() {
  const L = 12;
  const cw = 24;
  const rows = [[2, 0], [3, 4]];
  let s = `<svg class="help-fig" viewBox="0 0 ${L * cw + 60} 92" width="${L * cw + 60}" height="92" role="img" aria-label="2と3の歯車が鳴る拍">`;
  for (let t = 1; t <= L; t++) {
    const x = 50 + (t - 1) * cw;
    const both = t % 2 === 0 && t % 3 === 0;
    if (both) s += `<rect x="${x - 10}" y="4" width="20" height="74" rx="4" class="hf-hit"/>`;
    s += `<text x="${x}" y="16" class="hf-num">${t}</text>`;
  }
  rows.forEach(([p, pitch], r) => {
    const y = 36 + r * 22;
    s += `<text x="6" y="${y + 4}" class="hf-lbl">歯車${p}</text>`;
    for (let t = p; t <= L; t += p) s += `<circle cx="${50 + (t - 1) * cw}" cy="${y}" r="6" fill="${PITCH_COLORS[pitch]}"/>`;
  });
  s += `<text x="${50 + 5 * cw}" y="88" class="hf-x">×2</text><text x="${50 + 11 * cw}" y="88" class="hf-x">×2</text>`;
  return s + '</svg>';
}

export function helpHTML() {
  return `
  <section><h4>1. 軸に、歯車と鐘をつける</h4>
    <div class="help-row">${gearSVG(3, { size: 56 })}<p>歯車の数は<b>何拍に1回鳴るか</b>（歯の数と同じ）。印のピンが上に来ると、その軸の鐘を打つ。</p></div>
    <div class="help-row">${bellSVG('suzu', 0, { size: 48 })}<p>鐘は<b>音</b>（点のもと）と<b>高さ</b>（ド〜シ、色）を持つ。種類ごとにくせがある。くせは札と軸の下に書いてある。</p></div>
    <p>手元の札を押して選び、軸を押すとつく。ドラッグでもよい。軸についた札を押して、別の軸を押すと入れ替え、手元を押すと外れる。<b>どの軸につけても同じ</b>（並びは点に効かない）。</p>
  </section>
  <section><h4>2. 同じ拍に重なると、和音</h4>
    ${rhythmFigure()}
    <p>2の歯車と3の歯車は、6拍ごとに同じ拍で鳴る。同じ拍に鳴った鐘の数で倍率が決まる：<b>1つ ×1、2つ ×2、3つ ×4、4つ ×8、5つ ×16</b>。</p>
    <p class="formula">その拍の点 ＝ 鳴った鐘の音の合計 × 和音の倍率（× 決まりの倍率）</p>
  </section>
  <section><h4>3. 鳴らして、★を取る</h4>
    <p>「鳴らす」で曲が始まる。楽譜には、どの拍にどの鐘が鳴るかが出る（組んでいる間も見える）。点は鳴らすと分かる。</p>
    <p>依頼には★1〜★3 の目標がある。★1 で次の依頼が開く。AI が見つけた一番の点に届くと <b>♛ 完ぺき</b>。</p>
    <p>運はない。同じ組み方は、いつも同じ点。</p>
  </section>
  <section><h4>4. 考えどころ</h4>
    <ul>
      <li>重なる歯車（2・3・6、4・8 など）を選ぶと、大きな和音が多く鳴る</li>
      <li>音の大きい鐘は、よく鳴る歯車か、大きな和音に入る歯車に</li>
      <li>わざと重ならない歯車を選んだほうがよい鐘もある</li>
    </ul>
  </section>`;
}
