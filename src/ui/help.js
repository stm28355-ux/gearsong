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
  return '<div class="fig-scroll">' + s + '</svg></div>';
}

// 歯車ごとに鳴る拍を並べた図（rows: [名前, 鳴る拍の配列, 高さ]）
function beatsFigure(rows, L, label) {
  const cw = 22;
  const w = L * cw + 96;
  const h = 26 + rows.length * 22;
  let s = `<svg class="help-fig" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">`;
  for (let t = 1; t <= L; t++) s += `<text x="${86 + (t - 1) * cw}" y="14" class="hf-num">${t}</text>`;
  rows.forEach(([name, beats, pitch], r) => {
    const y = 32 + r * 22;
    s += `<text x="4" y="${y + 4}" class="hf-lbl">${name}</text>`;
    for (const t of beats) if (t <= L) s += `<circle cx="${86 + (t - 1) * cw}" cy="${y}" r="6" fill="${PITCH_COLORS[pitch]}"/>`;
  });
  return '<div class="fig-scroll">' + s + '</svg></div>';
}
const upTo = (L, f) => { const out = []; for (let t = 1; t <= L; t++) if (f(t)) out.push(t); return out; };

// 章ごとの新しい物（open＝開いている一番大きい章。まだの章は名前だけ）
function chapterHelp(open) {
  const parts = [];
  const sec = (ch, title, body) => parts.push(open >= ch
    ? `<section><h4>${ch}章：${title}</h4>${body}</section>`
    : `<section class="muted"><h4>${ch}章：？</h4><p>${ch}章が開くと、ここに出る。</p></section>`);
  sec(2, '鐘のくせ', `<div class="help-row">${bellSVG('sodachi', 2, { size: 40 })}<p><b>そだちがね</b>は鳴るたびに音 +1。よく鳴る歯車ほど育つ。</p></div>
    <div class="help-row">${bellSVG('hibiki', 5, { size: 40 })}<p><b>ひびきがね</b>は、いっしょに鳴った鐘1つにつき音 +2。和音の中で強い。</p></div>
    <div class="help-row">${bellSVG('hitori', 4, { size: 40 })}<p><b>ひとりがね</b>は、ひとりで鳴ると ×5。ひとりで鳴る回数が多い歯車に（ほかの鐘はおたがいに重ねる）。</p></div>`);
  sec(3, '拍の決まり', `${beatsFigure([['強拍', upTo(16, (t) => t % 4 === 0), 2], ['歯車4', upTo(16, (t) => t % 4 === 0), 4], ['歯車3', upTo(16, (t) => t % 3 === 0), 0]], 16, '強拍と歯車4・歯車3')}
    <p><b>強拍</b>（4の倍数の拍 ×2）、<b>手拍子</b>（決まった拍 ×3 など）、<b>終わりの一打</b>（最後の拍 ×3 など。数は依頼で決まる）。決まった拍に大きな和音を合わせる。12拍目は強拍で、歯車4と歯車3が重なる。</p>
    <p><b>かなづち</b>は3つ以上の和音に入るたびに、その和音の鐘をずっと強くする。<b>しめのかね</b>は最後の拍に鳴ると ×5。</p>`);
  const fast = [6, 11, 15, 18, 20, 21, 22, 23, 24];
  const slow = [1, 3, 6, 10, 15, 21];
  const alt = [2, 5, 7, 10, 12, 15, 17, 20, 22];
  sec(4, 'かわる歯車', `${beatsFigure([['はやまる6', fast, 1], ['おそくなる1', slow, 3], ['かわりばんこ2/3', alt, 5]], 24, 'はやまる・おそくなる・かわりばんこの歯車が鳴る拍')}
    <p><b>はやまる歯車</b>（赤・とがった歯）は鳴るたびに1拍ずつ間が短くなる（1まで）。<b>おそくなる歯車</b>（青・まるい歯）は1拍ずつ長くなる。<b>かわりばんこ歯車</b>（緑・長い歯と短い歯）は2つの間を交互に。歯車の数は鳴らしている間に変わって見える。</p>
    <p><b>ふたごがね</b>は和音の数を2つ分に数える。<b>かがみがね</b>はいっしょに鳴った一番大きい音をまねる。<b>しずかに</b>の依頼では、多すぎる和音は0点。</p>`);
  sec(5, 'ぜんまい', `<p><b>ぜんまい</b>：鐘を打てる回数が決まっている（和音は鳴った鐘の数だけ使う）。足りなくなった拍で曲が止まる。止まっても、それまでの点は残る。打てる回数を大きな和音に使い切るのが考えどころ。</p>
    <div class="help-row">${bellSVG('shizuku', 3, { size: 40 })}<p><b>しずくがね</b>は、何も鳴らない拍の数だけ大きくなる。</p></div>
    <div class="help-row">${bellSVG('yobi', 0, { size: 40 })}<p><b>よびがね</b>は、決まった高さの鐘といっしょに鳴ると、その拍 ×3。</p></div>`);
  return parts.join('');
}

export function helpHTML(open = 1) {
  return `
  <section><h4>1. 軸に、歯車と鐘をつける</h4>
    <div class="help-row">${gearSVG(3, { size: 56 })}<p>歯車の数は<b>何拍に1回鳴るか</b>（歯の数と同じ）。印のピンが上に来ると、その軸の鐘を打つ。</p></div>
    <div class="help-row">${bellSVG('suzu', 0, { size: 48 })}<p>鐘は<b>音</b>（点のもと）と<b>高さ</b>（ド〜シと高いド、色）を持つ。種類ごとにくせがある。くせは札と軸の下に書いてある。</p></div>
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
      <li>ひとりで鳴ったほうがよい鐘もある（ほかの鐘をおたがいに重ねると、ひとりの拍が増える）</li>
      <li>こまったら、組む画面の「ヒントを見る」</li>
    </ul>
  </section>
  <section><h4>5. 設計図と自由演奏</h4>
    <p><b>設計図</b>（組む画面の上）：今の組み方を短い文字列にする。「写す」で残し、貼って「読み込む」で戻せる。同じ依頼の物だけ読める。</p>
    <p><b>自由演奏</b>（タイトルと依頼の一覧から。1-1 で ★1 を取ると開く）：今までに出会った歯車と鐘を全部使い、曲の長さと軸の数を選んで鳴らす。点の記録も★もない。</p>
  </section>
  ${chapterHelp(open)}`;
}
