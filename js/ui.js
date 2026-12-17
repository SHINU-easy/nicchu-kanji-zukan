// 漢字の日中ちがい図鑑｜中日汉字异同图鉴 — 画面（入力した字はどこにも保存・送信しない）
import { lookup, strokeNames, charPage } from './zukan.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const zh = s => `<span class="zh" lang="zh-CN">${s}</span>`;
const bi = (ja, cn) => `${ja}${zh(cn)}`;
// 漢字辞典オンライン：漢字1字の「と一致する」検索で、その字のページに移る（2026-12-17 上野先生指示。氏名ナビと同じ）
const JITENON = c => `https://kanji.jitenon.jp/cat/search?getdata=${c.codePointAt(0).toString(16).toUpperCase()}&search=match&how=%E6%BC%A2%E5%AD%97`;
// 「もっと調べる」のリンクはアイコン付きのボタン（筆：筆順、本：漢字辞典、名札：氏名ナビ。2026-12-17 上野先生指示。氏名ナビと同じ形）
const IC = {
  drill: '<path d="M4 20l4.5-1L19 8.5 15.5 5 5 15.5 4 20zM13.5 7l3.5 3.5"/>',
  jitenon: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19M9 7.5h6M9 11h6"/>',
  navi: '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5zM6.5 15c.6-1.6 1.7-2.4 2.75-2.4S11.4 13.4 12 15M14.5 10h4M14.5 13.5h3"/><circle cx="9.25" cy="10" r="1.6"/>',
};
const svgIc = (d, cls) => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const EXT = '<path d="M14 4h6v6M20 4l-8 8M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>';
const icLi = (kind, href, ja, cn) => `<li><a class="ic-link ${kind}" href="${href}" target="_blank" rel="noopener">${svgIc(IC[kind], 'ic')}<span class="t">${bi(ja, cn)}</span>${svgIc(EXT, 'ext')}</a></li>`;
const jitenonLi = c => icLi('jitenon', JITENON(c), `「${esc(c)}」を漢字辞典オンラインで見る`, `在“漢字辞典オンライン”查看“${esc(c)}”`);
const DRILL = 'https://shinu-easy.github.io/kanji-hanzi-drill/?k=';
const NAVI = 'https://shinu-easy.github.io/shimei-chunichi-kanji-navi/?k=';
let data = null;

async function loadData() {
  if (window.__ZUKAN_DATA__) return window.__ZUKAN_DATA__;
  // @fetch-start
  const r = await fetch('data/zukan.json');
  return r.json();
  // @fetch-end
}

const sec = (id, ja, cn, body) => `<section class="card" id="${id}"><h2>${ja}<span class="zh" lang="zh-CN">${cn}</span></h2>${body}</section>`;
// n：同じ字形の欄の中でいちばん多い字の数。3つの枠で字の大きさをそろえる（2026-12-17）
const tile = (label, labelZh, glyphs, cls, lang, n = glyphs.length) => `<figure class="tile ${cls}">
  <div class="glyphs n${Math.min(Math.max(n, 1), 4)}" lang="${lang}">${glyphs.length ? glyphs.map(g => `<span>${esc(g)}</span>`).join('') : '<span class="none">—</span>'}</div>
  <figcaption>${bi(label, labelZh)}</figcaption></figure>`;

function kubunWords(k) {
  if (k.startsWith('日中共通')) return bi(`日本でも使う字（${k.replace(/^日中共通（|）$/g, '')}）`, '日本也使用的字');
  if (k.startsWith('常用・人名用外')) return bi('日本の常用漢字・人名用漢字にない字', '不在日本常用汉字、人名用汉字中的字');
  return esc(k);
}

function renderChars(p) {
  const jpChars = p.jp.map(j => j.c);
  const twChars = p.fan.length ? p.fan : [p.simp];
  const nMax = Math.max(1, twChars.length, jpChars.length);
  const plate = `<div class="plate">
    ${tile('簡体字', '简体字', [p.simp], 'cn', 'zh-CN', nMax)}
    ${tile('繁体字', '繁体字', twChars, 'tw', 'zh-TW', nMax)}
    ${!jpChars.length && p.yomi ? tile('日本での字形（戸籍には使えない）', '日本的字形（不可用于户籍）', [p.zj], 'jp nojp', 'ja', nMax) : tile('日本の字', '日本字形', jpChars, 'jp', 'ja', nMax)}
  </div>`;
  const merged = p.jp.length > 1
    ? `<p class="note">${bi(`簡体字では同じ字になる：${esc(jpChars.join('・'))}`, `在简体字中是同一个字：${esc(jpChars.join('、'))}`)}</p>` : '';
  // 日本だけの字のうち、中国ではこの字にあたる字（彫→雕、働→动など。2026-12-17 上野先生の選択）
  const jpOnly = Object.entries(data.jp_only).filter(([k, v]) => v.cn === p.simp && !jpChars.includes(k.normalize('NFC')))
    .map(([k, v]) => { const kd = v.kind.replace(/（.*）/, ''); return { k, ja: kd, zh: kd.replace('漢字', '汉字') }; });
  const btn = x => `<button type="button" class="alt" data-k="${esc(x.k)}" lang="ja">${esc(x.k)}</button>`;
  const jpOnlyNote = jpOnly.length
    ? `<p class="note">${jpChars.length
      ? bi(`日本の${jpOnly.map(x => `“${btn(x)}”（${esc(x.ja)}）`).join('・')}も、中国ではこの字にあたります。`, `日本的${jpOnly.map(x => `“${btn(x)}”（${esc(x.zh)}）`).join('、')}在中国也对应这个字。`)
      : bi(`日本では${jpOnly.map(x => `“${btn(x)}”（${esc(x.ja)}）`).join('・')}を使います。`, `在日本用${jpOnly.map(x => `“${btn(x)}”（${esc(x.zh)}）`).join('、')}。`)}</p>` : '';
  // 代わりの字（同じ字の別の形。日本の戸籍に使えない字で、常用・人名用に同じ字の別の形がある字。2026-12-17 上野先生の選択）
  const kw = (p.kw || []).filter(j => !jpOnly.some(x => x.k.normalize('NFC') === j.c))
    .map(j => ({ k: j.c, ja: j.k === '常用' ? '常用漢字' : '人名用漢字', zh: j.k === '常用' ? '常用汉字' : '人名用汉字' }));
  const kwNote = kw.length
    ? `<p class="note">${bi(`日本の戸籍には、同じ字の別の形${kw.map(x => `“${btn(x)}”（${esc(x.ja)}）`).join('・')}を使えます。`, `在日本户籍中，可以用同一个字的另一种字形${kw.map(x => `“${btn(x)}”（${esc(x.zh)}）`).join('、')}。`)}</p>` : '';
  const form = sec('k-form', '字形', '字形', `${plate}<p class="kubun">${kubunWords(p.kubun)}</p>${merged}${jpOnlyNote}${kwNote}`);

  // 戸籍に使えない字の日本語の読み（上野先生が確かめたものだけ。2026-12-16）
  const yomiRows = y => `<li><b lang="ja" class="nojp">${esc(p.zj)}</b>　${y.on.length || y.kun.length
      ? `${y.on.length ? `${bi('音', '音读')}：${esc(y.on.join('、'))}` : ''}${y.kun.length ? `　${bi('訓', '训读')}：${esc(y.kun.join('、'))}` : ''}`
      : bi('日本でふつうに使う読みはありません', '在日本没有常用的读音')}${y.c ? bi(`（“${esc(y.c)}”の読み）`, `（“${esc(y.c)}”的读音）`) : ''}</li>`
    + (y.ref.length ? `<li class="src">${bi('参考（ふだんは使わない読み）', '参考（平时不用的读音）')}：<span lang="ja">${esc(y.ref.join('、'))}</span></li>` : '')
    // 読みのない字には「読みは Unihan によります」を出さない（2026-12-17 上野先生選択）
    + `<li class="src">${y.on.length || y.kun.length || y.ref.length
      ? bi('常用漢字・人名用漢字にない字なので、日本の戸籍には使えません。読みは Unicode の漢字データ Unihan によります。', '不在常用汉字、人名用汉字中，不能用于日本户籍。读音依据 Unicode 汉字数据库 Unihan。')
      : bi('常用漢字・人名用漢字にない字なので、日本の戸籍には使えません。', '不在常用汉字、人名用汉字中，不能用于日本户籍。')}</li>`;
  const onkun = p.jp.length
    ? p.jp.map(j => `<li><b lang="ja">${esc(j.c)}</b>　${j.on.length ? `${bi('音', '音读')}：${esc(j.on.join('、'))}` : ''}${j.kun.length ? `　${bi('訓', '训读')}：${esc(j.kun.join('、'))}` : ''}</li>`).join('')
    : p.yomi ? yomiRows(p.yomi)
    : `<li>${bi('日本の音読み・訓読みはありません', '没有日语的音读和训读')}</li>`;
  const read = sec('k-read', '読み', '读音', `<dl class="rows">
    <dt>${bi('ピンイン', '汉语拼音')}</dt><dd class="roman">${esc(p.py.join('／'))}</dd>
    <dt>${bi('日本の読み', '日语读音')}</dt><dd><ul class="plain">${onkun}</ul></dd></dl>`);

  const strokes = sec('k-strokes', '画数', '笔画数', `<table class="strokes"><tr><th lang="zh-CN">${esc(p.simp)}</th><td>${p.strokesCn ?? '—'}${bi('画', '画')}</td></tr>
    ${p.jp.map(j => `<tr><th lang="ja">${esc(j.c)}</th><td>${j.strokes ?? '—'}${bi('画', '画')}</td></tr>`).join('')}</table>`);

  const names = strokeNames(p.order);
  const order = sec('k-order', '中国の筆順', '中国的笔顺', names.length
    ? `<ol class="order">${names.map(n => `<li><span lang="zh-CN">${esc(n.zh)}</span><small>${esc(n.ja)}</small></li>`).join('')}</ol>
       <p class="src">${bi('《通用规范汉字笔顺规范》GF 0023-2020 による', '依据《通用规范汉字笔顺规范》GF 0023-2020')}</p>
       ${p.joyo ? `<p>${bi('日本の筆順は「漢字 筆順れんしゅう」で動かして見られます（下のリンク）。', '日本的笔顺可以在“汉字笔顺练习”里看动画（见下方链接）。')}</p>` : ''}`
    : `<p>${bi('筆順のデータがありません', '没有笔顺数据')}</p>`);

  let mean = '';
  if (p.meaning || p.words.length) {
    const m = p.meaning ? `<p class="lead">${esc(p.meaning.ja)}${p.meaning.zh ? zh(esc(p.meaning.zh)) : ''}</p>` : '';
    const w = p.words.map(x => `<li><b lang="zh-CN">${esc(x.w)}</b> <span class="roman">${esc(x.py)}</span>${x.cls ? `<em>${esc(x.cls)}</em>` : ''}<p>${esc(x.ja)}${x.zh ? zh(esc(x.zh)) : ''}</p></li>`).join('');
    const key = w ? `<p class="src">${bi('印：「異義」＝意味がまったく違う語、「ずれ」＝意味の一部が重なる語。日本語の注記は、語彙表（HSK・中検）の日中同形語の注記です。', '标记：“異義”＝意思完全不同的词，“ずれ”＝意思部分重合的词。')}</p>` : '';
    mean = sec('k-mean', '意味の違い', '意思的不同', `${m}${w ? `<ul class="words">${w}</ul>` : ''}${key}`);
  }
  const daiji = p.daiji ? sec('k-daiji', '大字（数字の書き方）', '大写数字', `<dl class="rows">
    <dt>${bi('中国の大写', '中国的大写')}</dt><dd lang="zh-CN" class="big">${esc(p.daiji.zh)}</dd>
    <dt>${bi('日本の大字', '日本的大字')}</dt><dd lang="ja" class="big">${esc(p.daiji.ja)}</dd></dl>${p.daiji.note ? `<p class="src">${esc(p.daiji.note)}</p>` : ''}`) : '';

  const drill = p.jp.filter(j => j.k === '常用').map(j => icLi('drill', `${DRILL}${encodeURIComponent(j.c)}`, `「${esc(j.c)}」の日本の筆順を練習する（漢字 筆順れんしゅう）`, `练习“${esc(j.c)}”的日本笔顺`)).join('');
  const jitenon = (p.jp.length ? p.jp.map(j => j.c) : (p.zj ? [p.zj] : [])).map(jitenonLi).join('');
  const links = sec('k-links', 'もっと調べる', '进一步了解', `<ul class="links">${jitenon}${drill}
    ${icLi('navi', `${NAVI}${encodeURIComponent(p.simp)}`, `“${esc(p.simp)}”を名前に使うと（氏名の中日漢字ナビ）`, `用“${esc(p.simp)}”起名时（姓名中日汉字导航）`)}</ul>`);
  return form + read + strokes + order + mean + daiji + links;
}

function renderJpOnly(key) {
  const r = data.jp_only[key];
  const plate = `<div class="plate">${tile('簡体字', '简体字', [], 'cn', 'zh-CN')}${tile('繁体字', '繁体字', [], 'tw', 'zh-TW')}${tile('日本の字', '日本字形', [key], 'jp', 'ja')}</div>`;
  const kubun = r.cn
    ? bi(`中国では使わない字形（日本の字・${esc(r.kind)}）。中国では“${esc(r.cn)}”の字を使います。`, `中国不使用这个字形，相应地用“${esc(r.cn)}”。`)
    : bi(`中国では使わない字（日本だけの字・${esc(r.kind)}）`, '中国不使用的字（只在日本使用）');
  const cnBtn = r.cn ? `<dt>${bi('対応する字', '对应的字')}</dt><dd><button type="button" class="alt" data-k="${esc(r.cn)}" lang="zh-CN">${esc(r.cn)}</button></dd>` : '';
  const say = (r.cn || r.say) ? sec('k-mean', '中国語では', '在中文里', `<dl class="rows">${cnBtn}${r.say ? `<dt>${bi('言い方', '说法')}</dt><dd lang="ja">${esc(r.say)}</dd>` : ''}</dl>`) : '';
  return sec('k-form', '字形', '字形', `${plate}<p class="kubun">${kubun}</p>`)
    + sec('k-read', '読み', '读音', `<dl class="rows"><dt>${bi('ピンイン', '汉语拼音')}</dt><dd>${bi('中国では使わない', '中国不使用')}</dd>
      <dt>${bi('日本の読み', '日语读音')}</dt><dd lang="ja">${esc([...r.on, ...r.kun].join('、'))}</dd></dl>`)
    + sec('k-strokes', '画数', '笔画数', `<table class="strokes"><tr><th lang="ja">${esc(key)}</th><td>${r.strokes ?? '—'}${bi('画', '画')}</td></tr></table>`)
    + say
    + sec('k-links', 'もっと調べる', '进一步了解', `<ul class="links">${jitenonLi(key)}</ul>`);
}

function render(raw) {
  const box = $('result');
  const L = lookup(raw, data);
  if (L.kind === 'empty') { box.innerHTML = `<p class="empty-state">${bi('知っている漢字を1字入れると、ここに日中のちがいが出ます。', '输入一个你认识的汉字，这里会显示中日的不同。')}</p>`; return; }
  if (L.kind === 'notHan') { box.innerHTML = `<p class="warn">${bi('漢字を1字入れてください。', '请输入一个汉字。')}</p>`; return; }
  if (L.kind === 'none') { box.innerHTML = `<p class="warn">${bi(`この図鑑にない字です（${esc(L.key)}）。`, `本图鉴未收录此字（${esc(L.key)}）。`)}</p>`; return; }
  const alts = L.alts && L.alts.length
    ? `<p class="note">${bi('ほかの簡体字の候補：', '其他简体字候选：')}${L.alts.map(a => `<button type="button" class="alt" data-k="${esc(a)}" lang="zh-CN">${esc(a)}</button>`).join('')}</p>` : '';
  box.innerHTML = alts + (L.kind === 'jp_only' ? renderJpOnly(L.key) : renderChars(charPage(L.key, data)));
  box.querySelectorAll('button.alt').forEach(b => b.addEventListener('click', () => { $('q').value = b.dataset.k; render(b.dataset.k); }));
}

function initialKey() {
  const k = new URLSearchParams(location.search).get('k');
  if (k) return k;
  return location.hash ? decodeURIComponent(location.hash.slice(1)) : '';
}

(async () => {
  data = await loadData();
  const q = $('q');
  q.addEventListener('input', () => render(q.value));
  const k = initialKey();
  if (k) q.value = k;
  render(q.value);
  document.body.dataset.ready = '1';
})();
