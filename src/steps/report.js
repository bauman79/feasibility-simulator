import { PXI } from './prices.js';
// 사업성 검토 보고서(PDF, A4 세로). 글자는 그림이 아니라 진짜 글자라서 찾기와 복사가 된다.
// 문체는 개조식 명사형, 위계는 1. → 1) → - 를 지킨다. 표의 금액은 백만원.
import { CI, ciOf, whenOf } from './levy.js';
import { CS, csNote, csOf, csPrice } from './price.js';
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { vatOf, demOf, U, calc, val, stdOf, zoneOf, sum, yearly, solve, verdict, noIrr } from './engine.js';
import { DEF, GROUPS, ST, CHECKED, groupsFor, getAt } from './model.js';
import { HT, OWN, CIV, CLS, SUP, civOf, kindOf, modeOf } from './kinds.js';
import { NOIS, CAPS, DRS, solveProp, kpis, sens, limits, grid, isOver } from './tables.js';
import { f, eok, pct, floorNm } from './fmt.js';
import { HOW, METRO, WAY, heldOf, howNm, lotNm, lotLegal, udLegal } from './ud.js';

const W = 595.28, H = 841.89, L = 56, R = W - 56, CW = R - L, TOP = H - 74, BOT = 62;
const hex = h => rgb(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));
const INK = hex('#111111'), MUT = hex('#5f5f5a'), LINE = hex('#d8d8d4'), FILL = hex('#efefeb'), P1 = hex('#dededa'), P2 = hex('#c9c9c4'), P3 = hex('#a3a39d'), HOT = hex('#ffe600'), BAD = hex('#b3261e');
const mil = x => f(x / 100), red = (t, x) => (x < 0 ? { t, c: BAD } : t);
const REGION = ['sewer', 'water', 'trans', 'heat', 'gas'];
const W_UD = { good: '사업 가능', maybe: '조건부', hard: '사업 곤란' }, W_UDP = { good: '재무성 확보', maybe: '보완 필요', hard: '재무성 부족' };
export const WORD = { ud: W_UD, udp: W_UDP, dev: { good: '사업 가능', maybe: '조건부', hard: '사업 곤란' }, sh: { good: '재무성 확보', maybe: '보완 필요', hard: '재무성 부족' }, pub: { good: '경제성 확보', maybe: '보완 필요', hard: '경제성 부족' } };

// 면적 비율대로 네모를 나눈다. 늘 긴 변을 자른다
function splitArea(a, x, y, w, h, out) {
  if (a.length < 2) { if (a.length) out.push([a[0], x, y, w, h]); return; }
  const T = sum(a.map(q => q.r)); let t = 0, i = 0; while (i < a.length - 1 && (i === 0 || t + a[i].r / 2 < T / 2)) t += a[i++].r;
  const k = t / T, A = a.slice(0, i), B = a.slice(i); if (w >= h) { splitArea(A, x, y, w * k, h, out); splitArea(B, x + w * k, y, w * (1 - k), h, out); } else { splitArea(A, x, y + h * (1 - k), w, h * k, out); splitArea(B, x, y, w, h * (1 - k), out); }
}

export const reportName = (s, d = new Date()) => `(${[d.getFullYear() % 100, d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('')})[${(s.nm || '이름 없는 프로젝트').replace(/[\\/:*?"<>|[\]]/g, ' ').trim()}]사업성검토보고서.pdf`;

// 앱의 설명체 사유를 보고서의 명사형으로 바꾼다
const NOUN = [['학교용지를 무상으로 공급합니다', '학교용지 무상 공급'], ['시·군이면 고르세요', '시·군 여부 확인'], ['감면 여부를 확인하세요', '감면 여부 확인'], ['조성 이익이 생기는 도시개발사업입니다', '조성 이익 발생 사업'], ['가 필요합니다', ' 필요'], ['이 필요합니다', ' 필요'], ['금액은 직접 넣습니다', '금액 별도 입력'], ['모두 냅니다', '모두 부과'], ['비과세입니다', '비과세'], ['이 아닙니다', '이 아님'], ['이 없습니다', '이 없음'], ['이면 고르세요', ' 여부 확인'], ['를 쓰면 고르세요', ' 사용 여부 확인'], ['이면 확인하세요', ' 여부 확인'], ['입니다', '']];
export const noun = t => NOUN.reduce((q, [a, b]) => q.replaceAll(a, b), t);

// 조건을 문장으로 적은 요약. 앱의 설명과 같은 계산을 쓴다.
function summaryRep(s, c) {
  const r = c.rep, L = udLegal(s, c), nm = k => L.filter(q => q.st === k).map(q => q.nm).join(', '), o = [`구역 ${f(s.area)}㎡에 ${f(c.units)}세대(${f(c.pop)}명) 계획. 환지 방식으로 조성 후 땅값 ${eok(r.V)}원 중 사업비 ${eok(r.C)}원을 체비지로 충당.`], p = r.prop == null ? null : solveProp(s, 'price', 100, 0.05, 6);
  if (r.prop == null) o.push('조성 전 땅값 미입력으로 비례율 산정 불가. 입력 후 재검토 필요.');
  else o.push(`권리가액 ${eok(r.R)}원, 비례율 ${f(r.prop, 1)}%. ${r.prop >= 99.95 ? `토지소유자의 종전 가치 보전 가능.${p ? ` 조성 후 땅값 ${f((1 - p) * 100, 1)}% 하락까지 비례율 100% 유지.` : ''}` : `토지소유자의 종전 가치 감소로 동의 확보 곤란.${p ? ` 비례율 100% 도달에는 조성 후 땅값 ${f((p - 1) * 100, 1)}% 상승 필요.` : ''}`}`);
  o.push(`평균부담률 ${f(r.burden, 1)}%, 평균 토지부담률 ${f(r.landB, 1)}%로 50% 기준 ${r.burden <= 50.05 && r.landB <= 50.05 ? '이내' : '초과, 토지소유자 동의 또는 지정권자 인정 필요'}. 체비지 ${f(r.chebiA)}㎡.`);
  if (c.con) o.push(`체비지 직접 개발의 건축 이익 ${eok(c.gain2)}원.${c.md === 'ud' ? ` 총사업비 대비 이익률 ${pct(c.mg)}(목표 ${f(val(s, 'goal'))}%).` : ''}`);
  if (Math.abs(r.setl) > r.R * 0.05) o.push(`청산금 ${eok(Math.abs(r.setl))}원 ${r.setl > 0 ? '징수' : '교부'} 필요. 환지 비율 조정 검토.`);
  if (nm('bad')) o.push(`법정 기준 미달: ${nm('bad')}. 토지이용계획 또는 용지별 규모 조정 필요.`); if (nm('may')) o.push(`협의 또는 확인 필요: ${nm('may')}.`);
  return o;
}
function summaryUd(s, c) {
  if (c.rep) return summaryRep(s, c);
  const pri = c.md === 'ud', g = pri ? val(s, 'goal') : 0, o = s.land ? [] : ['토지 매입 단가 미입력으로 토지비를 제외한 결과이며, 단가 입력 후 재검토 필요.'], big = [['토지비', c.land + c.tax + c.comp], ['조성비', c.devC], ['건축공사비', c.con]].sort((a, b) => b[1] - a[1])[0], p = solve(s, 'price', g, 0.1, 6), l = s.land ? solve(s, 'land', g, 0, 6) : null, L = udLegal(s, c), nm = k => L.filter(r => r.st === k).map(r => r.nm).join(', '), w = '분양가와 용지 매각가';
  o.push(`구역 ${f(s.area)}㎡에 ${f(c.units)}세대(${f(c.pop)}명) 계획, 총사업비 ${eok(c.cost)}원, 수입 ${eok(c.all)}원으로 이익 ${eok(c.gain)}원 예상.`, `조성사업 이익 ${eok(c.gain1)}원, 건축사업 이익 ${eok(c.gain2)}원. 총사업비 중 ${big[0]} 비중이 ${f(big[1] / (c.cost || 1) * 100)}%로 가장 큼.`);
  if (verdict(s, c) === 'good') o.push(`${pri ? `목표 이익률 ${f(g)}%` : '기준(NPV 0 이상)'} 충족.${p ? ` ${w} ${f((1 - p) * 100, 1)}% 하락까지 기준 유지 가능.` : ''}`);
  else if (pri && c.mg >= g) o.push(`이익률은 목표를 충족하나 NPV ${eok(c.npv)}원으로 기간 단축 또는 초기 투입비 절감 필요.`);
  else o.push(`기준 도달에는 ${[p && `${w} ${f((p - 1) * 100, 1)}% 상승`, l && `토지 매입 단가 ${f(s.land * l)}만원/㎡로 인하`].filter(Boolean).join(' 또는 ') || '수입 증대와 비용 절감 병행'} 필요.`);
  if (nm('bad')) o.push(`법정 기준 미달: ${nm('bad')}. 토지이용계획 또는 용지별 규모 조정 필요.`); if (nm('may')) o.push(`협의 또는 확인 필요: ${nm('may')}.`);
  const x = sens(s, c)[0]; if (x) o.push(`검토한 여건 변화 중 「${x[0]}」의 영향이 가장 크며, 이 경우 ${pri ? '이익' : 'NPV'} ${eok(x[1])}원.`);
  return o;
}
export function summary(s, c) {
  if (c.lots) return summaryUd(s, c);
  const g = val(s, 'goal'), dev = c.md === 'dev', pub = c.md === 'pub', o = [];
  if (dev) {
    const big = [['토지비', c.land + c.tax], ['공사비', c.con]].sort((a, b) => b[1] - a[1])[0], p = solve(s, 'price', g, 0.1, 6), l = s.land ? solve(s, 'land', g, 0, 6) : null;
    o.push(`총사업비 ${eok(c.cost)}원, ${[c.sale > 0 && '분양수입', c.value > 0 && '임대 자산가치'].filter(Boolean).join('과 ') || '수입'} ${c.sale > 0 && c.value > 0 ? '합계 ' : ''}${eok(c.all)}원으로 이익 ${eok(c.profit)}원(이익률 ${pct(c.mg)}) 예상.`, `총사업비 중 ${big[0]} 비중이 ${f(big[1] / (c.cost || 1) * 100)}%로 가장 큼.`);
    if (c.mg >= g && c.npv >= 0) o.push(`목표 이익률 ${f(g)}% 충족.${p ? ` 분양가와 임대료가 ${f((1 - p) * 100, 1)}% 하락하는 범위까지 목표 유지 가능.` : ''}`);
    else if (c.mg >= g) o.push(`이익률은 목표 ${f(g)}%를 충족하나, 할인율 ${f(val(s, 'dr'), 1)}% 기준 NPV는 ${eok(c.npv)}원으로 기간 단축 또는 초기 투입비 절감 필요.`);
    else o.push(`목표 이익률 ${f(g)}% 도달에는 ${[p && `분양가와 임대료 ${f((p - 1) * 100, 1)}% 상승`, l && `토지 단가 ${f(s.land * l)}만원/㎡로 인하`].filter(Boolean).join(' 또는 ') || '수입 증대와 비용 절감 병행'} 필요.`);
  } else {
    const z = solve(s, pub ? 'vis' : 'price', 0, 0, 20), y = solve(s, 'con', 0, 0, 6), w = pub ? '이용객' : '분양가·시세·임대료';
    o.push(`준공 후 ${f(c.H)}년 현재가치 기준 비용 ${eok(c.pvC)}원, ${pub ? '편익' : '수입'} ${eok(c.pvB)}원으로 순현재가치(NPV) ${eok(c.npv)}원, B/C ${f(c.bc, 2)}.`);
    o.push(c.npv >= 0 ? `기준(NPV 0 이상) 충족.${z ? ` ${w} ${f((1 - z) * 100, 1)}% 감소까지 기준 유지 가능.` : ''}` : z || y ? `기준 도달에는 ${[z && `${w} ${f((z - 1) * 100, 1)}% 증가`, y && `공사비 ${eok(c.con * y)}원 수준으로 절감`].filter(Boolean).join(' 또는 ')} 필요.` : `${w}이나 공사비 중 한 가지 조정만으로는 기준 도달 불가.`);
    o.push(c.noi < 0 ? `첫해 운영수지 ${eok(c.noi)}원으로 해마다 운영비 지원 필요.` : `첫해 운영수지 ${eok(c.noi)}원.`);
  }
  const w = sens(s, c)[0];
  if (w) o.push(`검토한 여건 변화 중 「${w[0]}」의 영향이 가장 크며, 이 경우 ${dev ? '이익' : 'NPV'} ${eok(w[1])}원.`);
  if (isOver(s, c)) o.push(`계획 용적률 ${f(c.far)}%가 ${zoneOf(s).nm}지역 상한 ${f(zoneOf(s).far)}%를 초과하여 규모 조정 필요.`);
  return o;
}

export async function buildReport(s, alts, fonts, { by = '', date = new Date() } = {}) {
  const c = calc(s), md = c.md, ud = !!c.lots, dev = md === 'dev' || md === 'ud', sh = md === 'sh', pub = md === 'pub', v = k => val(s, k), k = kindOf(s), B = pub ? '편익' : '수입';
  const doc = await PDFDocument.create(); doc.registerFontkit(fontkit);
  const opt = { subset: true, features: { tnum: true } }, reg = await doc.embedFont(fonts.regular, opt), bold = await doc.embedFont(fonts.bold, opt);
  const has = new Set(reg.getCharacterSet()), ok = t => [...String(t ?? '').normalize('NFC')].map(x => (has.has(x.codePointAt(0)) ? x : '□')).join('');
  const name = ok(s.nm || '이름 없는 프로젝트'), day = `${date.getFullYear()}. ${date.getMonth() + 1}. ${date.getDate()}.`;
  doc.setTitle(`${name} 사업성 검토 보고서`); doc.setSubject(`${OWN[k.own]} ${k.nm}`); doc.setLanguage('ko-KR'); doc.setCreator('건축사업 사업성 검토기'); doc.setProducer('건축사업 사업성 검토기'); if (by) doc.setAuthor(ok(by)); doc.setCreationDate(date);

  let pg, y; const toc = [];
  const wid = (t, z, b) => (b ? bold : reg).widthOfTextAtSize(t, z);
  const text = (t, x, yy, z = 9.5, { b, c: col = INK, al = 'l', page = pg } = {}) => { const q = ok(t), w = al === 'l' ? 0 : wid(q, z, b); page.drawText(q, { x: al === 'r' ? x - w : al === 'c' ? x - w / 2 : x, y: yy, size: z, font: b ? bold : reg, color: col }); };
  // 낱말 단위로 줄을 바꾸고, 한 낱말이 칸보다 길면 글자 단위로 자른다
  const wrap = (t, z, w, b) => {
    const out = []; let line = '';
    for (const word of ok(t).split(' ')) {
      const n = line ? line + ' ' + word : word;
      if (wid(n, z, b) <= w) { line = n; continue; }
      if (line) out.push(line); line = '';
      for (const ch of word) { if (wid(line + ch, z, b) > w && line) { out.push(line); line = ''; } line += ch; }
    }
    return out.concat(line || (out.length ? [] : ['']));
  };
  const rule = (yy, w = 0.5, col = LINE, a = L, b = R) => pg.drawLine({ start: { x: a, y: yy }, end: { x: b, y: yy }, thickness: w, color: col });
  const rect = (x, yy, w, h, col, more) => { if (w > 0 && h > 0) pg.drawRectangle({ x, y: yy, width: w, height: h, color: col, ...more }); };
  const page = () => { pg = doc.addPage([W, H]); y = TOP; };
  const need = h => { if (y - h < BOT) page(); };
  const h1 = (t, h = 150) => { if (toc.length) y -= 16; need(h); const n = `${toc.length + 1}. ${t}`; toc.push([n, doc.getPageCount()]); rect(L, y - 19, 4, 19, INK); text(n, L + 12, y - 16, 16, { b: 1 }); y -= 34; };
  const h2 = (t, h = 70) => { need(h); y -= 8; text(t, L, y - 10, 11.5, { b: 1 }); y -= 20; };
  const para = (t, { x = L, z = 9.5, col = INK, dash = 1, gap = 3 } = {}) => { const ls = wrap(t, z, R - x - (dash ? 10 : 0)); ls.forEach((q, i) => { need(z * 1.55); if (dash && !i) text('-', x, y - z, z, { c: col }); text(q, x + (dash ? 10 : 0), y - z, z, { c: col }); y -= z * 1.55; }); y -= gap; };
  const note = t => para('※ ' + t, { z: 8, col: MUT, dash: 0, gap: 2 });
  const ciLine = () => { if (ciOf(s) !== 'own') note(`부담금 단가는 고시값에 ${CI[ciOf(s)].replace(' 연동', '')} 상승률(${whenOf(s)}까지)을 곱한 예상값. 실제 부과액은 부과 시점의 고시값 적용.`); };
  const unit = (t = '(단위: 백만원)') => { need(100); text(t, R, y - 7, 8, { c: MUT, al: 'r' }); y -= 12; };
  // cols: [제목, 너비 비율, 정렬]. rows: 배열 또는 { r: 배열, b: 굵게 }. 칸은 글자 또는 { t, c, fill }
  const table = (cols, rows, { z = 8.8, head = true } = {}) => {
    const tw = sum(cols.map(q => q[1])), ws = cols.map(q => q[1] / tw * CW), P = 5, lh = z * 1.4;
    const row = (cells, o = {}) => {
      const cs = cells.map(q => (q && typeof q === 'object' ? q : { t: q ?? '' })), ls = cs.map((q, i) => wrap(q.t, z, ws[i] - P * 2, o.b)), h = Math.max(...ls.map(q => q.length)) * lh + 7;
      if (y - h < BOT) { page(); if (head && !o.head) hd(); }
      if (o.head || o.b) rect(L, y - h, CW, h, FILL);
      let x = L; cs.forEach((q, i) => { if (q.fill) rect(x, y - h, ws[i], h, q.fill); const al = cols[i][2] || 'l', n = ls[i].length; ls[i].forEach((t, j) => text(t, al === 'r' ? x + ws[i] - P : al === 'c' ? x + ws[i] / 2 : x + P, y - (h - n * lh) / 2 - (j + 1) * lh + lh * 0.3, z, { b: o.b || o.head || q.b, al, c: q.c || INK })); x += ws[i]; });
      y -= h; rule(y, o.head ? 0.8 : 0.5, o.head ? INK : LINE);
    };
    const hd = () => { const t = y; row(cols.map(q => q[0]), { head: 1 }); rule(t, 1.2, INK); };
    const first = rows.filter(Boolean), all = (first.length + 1) * (lh + 7); need(all < 200 ? all : 4 * (lh + 7));
    if (head) hd(); else rule(y, 1.2, INK);
    // 마지막 두 줄은 떼지 않는다(합계만 다음 쪽으로 넘어가는 일을 막는다)
    first.forEach((r, i) => { if (i && i === first.length - 2 && y - 2 * (lh + 7) < BOT) { page(); if (head) hd(); } if (Array.isArray(r)) row(r); else row(r.r, r); }); y -= 10;
  };
  // 두 항목씩 나란히 놓는 개요표
  const pairs = rows => { const q = rows.filter(Boolean), o = []; for (let i = 0; i < q.length; i += 2) o.push([{ t: q[i][0], c: MUT }, q[i][1], { t: q[i + 1]?.[0] ?? '', c: MUT }, q[i + 1]?.[1] ?? '']); table([['', 17], ['', 33], ['', 17], ['', 33]], o, { head: false }); };

  // 토지이용계획을 면적 비율대로 나눈 그림
  function drawLand(x0, y0, w0, h0) {
    const T = { apt: P2, mix: P3, house: P1, com: P3, off: P2, ind: P2, edu: P1, pub: P1 }, i = c.inf, a = [...c.lots.map(x => [lotNm(x.l), x.l.r, T[x.l.t], x.units ? f(x.units) + '세대' : f(x.A) + '㎡']), ['공원·녹지', i.park, FILL, f(c.parkArea) + '㎡'], ['도로', i.road, FILL, f(i.road, 1) + '%'], ['주차장', i.pk, FILL, ''], ['기타', i.etc, FILL, '']].filter(q => q[1] > 0).sort((p, q) => q[1] - p[1]), out = [];
    splitArea(a.map(q => ({ r: q[1], q })), x0, y0, w0, h0, out);
    for (const [{ q }, x, yy, w, h] of out) { rect(x, yy, w, h, q[2], { borderColor: rgb(1, 1, 1), borderWidth: 1.4 }); const ls = wrap(q[0], 8.5, w - 8); if (h > 14 * ls.length + 2 && ls.length < 3 && w > 24) { ls.forEach((t, j) => text(t, x + 5, yy + h - 12 - j * 11, 8.5)); if (q[3] && h > 14 * ls.length + 14 && wid(q[3], 8) < w - 8) text(q[3], x + 5, yy + h - 12 - ls.length * 11, 8, { c: MUT }); } }
  }

  // ── 도시개발사업의 본문 ──
  function district() {
    const rp = c.rep, A = s.area, i = c.inf, p1 = q => f(q, 1), nn = (x, u) => (x == null ? '-' : f(x, u === '%' ? 1 : 0) + u), ST1 = { ok: '충족', bad: { t: '미달', c: BAD }, may: '확인 필요', info: '필요 사항' };
    h1('구역 개요와 토지이용계획', 290); h2('1) 구역 개요');
    pairs([['구역 면적', f(A) + '㎡'], ['지역', METRO[s.ud.metro]], ['현재 용도지역', zoneOf(s).nm], ['토지 확보', WAY[s.ud.way].replace('사들이기', '매수').replace('환지로 돌려주기', '환지')], [rp ? '조성 전 땅값' : '토지 매입 단가', f(s.land) + '만원/㎡'], ['세대수', f(c.units) + '세대'], ['임대주택', f(c.rent) + '세대'], ['계획 인구', f(c.pop) + '명'], ['지상 연면적', f(c.gfa) + '㎡'], ['구역 지정·보상', f(c.pre * 3) + '개월'], ['조성공사', f(c.n1 * 3) + '개월'], c.n2 > 0 && ['건축공사', f(c.n2 * 3) + '개월'], ['전체 기간', f(c.T0 * 3) + '개월']]);
    h2('2) 토지이용계획', 230); const inf = [['도로', i.road], ['공원·녹지', i.park], ['노외주차장', i.pk], ['그 밖의 시설', i.etc]].filter(q => q[1] > 0);
    table([['구분', 34], ['용도지역', 18], ['면적(㎡)', 14, 'r'], ['비율(%)', 11, 'r'], ['처리', 23, 'c']], [...c.lots.map(x => [lotNm(x.l), x.zone.nm, f(x.A), p1(x.l.r), howNm(x)]), { r: ['용지 소계', '', f(sum(c.lots.map(x => x.A))), p1(sum(c.lots.map(x => x.l.r))), ''], b: 1 }, ...inf.map(([n, q]) => [n, '-', f(A * q / 100), p1(q), '기반시설']), { r: ['합계', '', f(A * (i.sum + sum(c.lots.map(x => x.l.r))) / 100), p1(i.sum + sum(c.lots.map(x => x.l.r))), ''], b: 1 }]);
    h2('3) 법정 기준 검토', 230); table([['항목', 19], ['계획', 15, 'r'], ['기준', 15, 'r'], ['판단', 12, 'c'], ['근거', 39]], udLegal(s, c).map(q => [q.nm, nn(q.plan, q.u), q.need ? nn(q.need, q.u) : '-', ST1[q.st], [q.tip, q.law].filter(Boolean).join(' / ') || '-']), { z: 8.2 });

    h1('용지별 규모'); h2('1) 용지별 건축 규모');
    table([['용지', 25], ['연면적(㎡)', 16, 'r'], ['용적률/상한(%)', 17, 'r'], ['층수(어림)', 12, 'r'], ['세대수', 13, 'r'], ['주차/법정(대)', 17, 'r']], [...c.lots.map(x => [lotNm(x.l), f(x.gfa), `${f(x.far, 1)} / ${f(x.zone.far)}`, `${f(x.fl)}층`, x.units ? f(x.units) : '-', `${f(x.cars)} / ${f(x.legal)}`]), { r: ['합계', f(c.gfa), '', '', f(c.units), f(sum(c.lots.map(x => x.cars)))], b: 1 }]);
    let k = 2; const ty = c.lots.filter(x => x.ty.length);
    if (ty.length) { h2(`${k++}) 세대유형`, 230); table([['용지', 34], ['전용면적(㎡)', 18, 'r'], ['공급', 14, 'c'], ['세대수', 17, 'r'], ['용지 내 비율', 17, 'r']], ty.flatMap(x => x.ty.map((t, j) => [j ? '' : lotNm(x.l), f(t.a, Number.isInteger(t.a) ? 0 : 1), t.k ? '임대' : '분양', f(t.n), f(x.units ? t.n / x.units * 100 : 0, 1) + '%']))); }
    const other = c.lots.filter(x => sum(x.g.slice(1)) > 0); if (other.length) { h2(`${k++}) 비주거 용도`, 230); table([['용지', 28], ...U.slice(1).map(n => [n + '(㎡)', 18, 'r'])], other.map(x => [lotNm(x.l), ...x.g.slice(1).map(q => (q > 0 ? f(q) : '-'))])); }
    const lg = c.lots.flatMap(x => lotLegal(s, x).filter(q => !['용적률', '주차', '꼭 넣을 시설'].includes(q.nm) || q.st === 'bad').map(q => [lotNm(x.l), q.nm, nn(q.plan, q.u), q.need ? nn(q.need, q.u) : '-', ST1[q.st]])); if (lg.length) { h2(`${k++}) 용지별 법정 기준`, 230); table([['용지', 28], ['항목', 24], ['계획', 16, 'r'], ['기준', 16, 'r'], ['판단', 16, 'c']], lg); note('조경과 공개공지는 서울시 건축 조례, 주민공동시설은 주택건설기준 등에 관한 규정 기준.'); }

    if (rp) {
      const own = A * heldOf(s).rest; h1('환지계획'); h2('1) 비례율과 부담률');
      table([['항목', 26], ['결과', 20, 'r'], ['산출 근거', 54]], [['조성 후 땅값 합계', eok(rp.V) + '원', '용지별 면적 × 조성 후 단가, 무상 공급 제외'], ['사업비', eok(rp.C) + '원', `조성비, 부담금, 조성 이자${v('repM') ? `, 시행 이윤 ${f(v('repM'), 1)}%` : ''}`], rp.lose > 0.5 && ['팔지 못할 체비지', eok(rp.lose) + '원', `매각률 ${f(v('sr'))}% 적용`], ['권리가액', eok(rp.R) + '원', '조성 후 땅값 − 사업비 − 팔지 못할 체비지'], ['조성 전 땅값', eok(rp.O) + '원', `${f(own)}㎡ × ${f(s.land)}만원/㎡`], { r: ['비례율', rp.prop == null ? '산정 불가' : p1(rp.prop) + '%', '권리가액 ÷ 조성 전 땅값(시행규칙 제26조)'], b: 1 }, { r: ['평균부담률', p1(rp.burden) + '%', '사업비 ÷ (권리가액 + 체비지 땅값), 50% 이하(시행규칙 제27조의2)'], b: 1 }, { r: ['평균 토지부담률', p1(rp.landB) + '%', '(공공시설용지 + 체비지) ÷ 구역 면적, 50% 이하(시행규칙 제29조)'], b: 1 }, Math.abs(rp.setl) > 1 && [rp.setl > 0 ? '청산금 징수' : '청산금 교부', eok(Math.abs(rp.setl)) + '원', '환지 땅값과 권리가액의 차이']]);
      h2('2) 용지별 환지와 체비지', 230); table([['용지', 30], ['면적(㎡)', 15, 'r'], ['환지 비율', 13, 'r'], ['환지(㎡)', 15, 'r'], ['체비지(㎡)', 15, 'r'], ['단가(만원/㎡)', 16, 'r']], [...c.lots.map(x => [lotNm(x.l), f(x.A), x.how === 'give' ? '무상' : p1(x.back * 100) + '%', x.how === 'give' ? '-' : f(x.A - x.own), x.how === 'give' ? '-' : f(x.own), x.how === 'give' ? '-' : f(x.price)]), { r: ['합계', f(sum(c.lots.map(x => x.A))), '', f(rp.backA), f(rp.chebiA), ''], b: 1 }]);
      if (own > 0) note(`조성 전 100㎡당 평균 ${f(rp.backA / own * 100, 1)}㎡ 환지. 평면환지 기준이며 입체환지, 필지별 환지, 토지소유자의 건축비와 세금은 미반영.`);
    }

    h1('총사업비'); h2('1) 항목별 사업비'); unit(); const per = x => f(x / (c.cost || 1) * 100, 1) + '%', o2 = c.lots.filter(x => x.b), ds = sum(o2.map(x => x.b.design + x.b.superv)), pc = sum(o2.map(x => x.b.cont + x.b.pm));
    table([['항목', 26], ['산출 근거', 42], ['금액', 18, 'r'], ['비율', 12, 'r']], [rp ? c.land > 0 && ['사들이는 땅', `${f(A * heldOf(s).own)}㎡ × ${f(s.land)}만원/㎡`, c.land] : ['토지비', `${f(A)}㎡ × ${f(s.land)}만원/㎡`, c.land], c.tax > 0 && ['토지 취득세', `토지비 × ${f(v('tax.land'), 1)}%`, c.tax], [rp ? '지장물 보상·이주대책' : '보상 부대비·이주대책', `${rp ? '땅값' : '토지비'} × ${f(v('comp'), 1)}%`, c.comp], ['조성공사비', `${f(A)}㎡ × ${f(v('dev'), 1)}만원/㎡`, c.devC], ['조사·설계·관리', `조성공사비 × ${f(v('soft'), 1)}%`, c.soft], ['조성 예비비', `조성공사비 × ${f(v('cont'), 1)}%`, c.cont1], c.extra > 0 && ['구역 밖 시설 등', '직접 입력', c.extra], c.con > 0 && ['건축공사비', '용지별 연면적 × 용도별 단가', c.con], ds > 0 && ['건축 설계·감리', '용지별 공사비 구간 요율', ds], pc > 0 && ['건축 예비비·사업관리', `공사비 × ${f(v('cont') + v('pm'), 1)}%`, pc], c.sell > 0 && ['분양 경비', `분양수입 × ${f(v('sell'), 1)}%`, c.sell], ['부담금과 건물 취득세', '아래 2) 참조', c.chg], c.setOut > 0.5 && ['청산금 교부', '환지계획 참조', c.setOut], ['금융비용', `금리 ${f(v('rate'), 2)}%, 자기자본 ${f(v('eq'))}%`, c.fin]].filter(Boolean).map(q => [q[0], q[1], mil(q[2]), per(q[2])]).concat([{ r: ['합계', `조성원가 ${f(c.real)}만원/㎡`, mil(c.cost), '100.0%'], b: 1 }]));
    note('부가가치세, 법인세 제외.'); { const q = csNote(s, [2, 4].filter(u => c.lots.some(x => x.b && x.g[u] > 0))); if (q) note(`${q.includes('공공청사') ? '업무·공공시설 ' : ''}공사비 단가: ${q}.`); }
    h2('2) 부담금 검토'); unit(); table([['항목', 25], ['판단', 13, 'c'], ['사유', 40], ['금액', 14, 'r']], c.charges.map(x => [x.nm, x.on ? '반영' : x.st === 'may' ? '확인 필요' : '제외', noun(x.why), x.on ? mil(x.val) : '-']).concat([{ r: ['합계', '', '', mil(c.chg)], b: 1 }])); ciLine();

    h1('용지별 사업성'); h2('1) 용지별 수입과 이익'); unit();
    table([['용지', 24], [rp ? '체비지' : '처리', 12, 'c'], ['용지 단가', 13, 'r'], ['매각·땅값', 13, 'r'], ['분양·임대', 13, 'r'], ['조성 이익', 13, 'r'], ['건축 이익', 13, 'r'], ['합계', 13, 'r']], [...c.lots.map(x => [lotNm(x.l), rp && x.back > 0.9995 ? '전부 환지' : rp ? { sell: '매각', build: '직접 개발', give: '무상 공급' }[x.how] : HOW[x.how], x.how === 'give' ? '무상' : f(x.price), x.how === 'give' ? '-' : mil(x.landIn + x.move), x.b ? mil(x.in2) : '-', red(mil(x.gain1), x.gain1), x.b ? red(mil(x.gain2), x.gain2) : '-', red(mil(x.gain), x.gain)]), { r: ['합계', '', '', mil(c.landIn + c.move), mil(c.sale + c.value), red(mil(c.gain1), c.gain1), red(mil(c.gain2), c.gain2), red(mil(c.gain), c.gain)], b: 1 }], { z: 8.2 });
    note(rp ? `용지 단가는 만원/㎡. 토지소유자에게 돌려주는 땅을 뺀 체비지의 수입과 이익. 사업비만큼 체비지를 남기므로 조성 이익은 0에 가까움. 건축 이익은 분양·임대 수입에서 건축비와 땅값을 뺀 값.` : `용지 단가는 만원/㎡. 조성 이익은 용지 수입에서 조성원가(${f(c.real)}만원/㎡)를 뺀 값, 건축 이익은 분양·임대 수입에서 건축비와 땅값을 뺀 값. 직접 개발용지의 땅값 ${eok(c.move)}원은 합계에서 상쇄.`);
    const bl = c.lots.filter(x => x.b); if (bl.length) { h2('2) 적용 단가', 230); table([['용지', 30], ['구분', 30], ['전용면적(㎡)', 20, 'r'], ['단가(만원/㎡)', 20, 'r']], bl.flatMap(x => { const l = x.l, r = []; const own = x.ex[0] * (1 - x.rs); if (own > 0.5) r.push(['주택 분양', own, f(l.sp[0] ?? v('sp.0'))]); if (x.rs > 0) r.push(['임대주택 인수', x.ex[0] * x.rs, f(l.spR ?? v('spR'))]); for (const u of [1, 2, 3]) if (x.g[u] > 0) r.push([`${U[u]} ${l.sm[u] ? '분양' : '임대(월)'}${u === 1 ? ', 1층' : ''}`, x.ex[u], l.sm[u] ? f(l.sp[u] ?? v('sp.' + u)) : f(l.rp[u] ?? v('rp.' + u), 2)]); return r.map((q, j) => [j ? '' : lotNm(l), q[0], f(q[1]), q[2]]); })); }
  }

  // ── 표지 ──
  page();
  rect(L, H - 150, 46, 6, HOT);
  text('사업성 검토 보고서', L, H - 200, 32, { b: 1 });
  let ty = H - 236; wrap(name, 17, CW, 0).slice(0, 3).forEach(q => { text(q, L, ty, 17); ty -= 25; });
  // 규모를 단순한 덩어리로 보여 준다
  if (ud) drawLand(L + 60, 300, CW - 120, 290); else {
    const TONE = [P1, P3, P2, P2, P2], HT0 = [3, 4.5, 4, 3.3, 4.5], foot = s.area * zoneOf(s).bcr / 100 * v('footR') / 100 || 1, fl = c.gfaU.map(x => x / foot), hm = sum(fl.map((x, i) => x * HT0[i])) || 1, sc = Math.min(200 / hm, 9), w = 118, dx = 54, dy = 25, bx = L + 26, by0 = 318; let yy = by0;
    const poly = (pts, col) => pg.drawSvgPath('M' + pts.map(([a, b]) => `${a} ${-b}`).join('L') + 'Z', { x: 0, y: 0, color: col, borderColor: rgb(1, 1, 1), borderWidth: 0.6 });
    const mix = (q, t, r) => rgb(...['red', 'green', 'blue'].map(n => q[n] * (1 - r) + t * r));
    poly([[bx - 26, by0 - 8], [bx + w + 6, by0 - 8], [bx + w + dx + 8, by0 + dy + 6], [bx + dx - 8, by0 + dy + 6]], FILL);
    const lab = [];
    [4, 1, 2, 3, 0].forEach(u => { if (!(c.gfaU[u] > 0)) return; const t = fl[u] * HT0[u] * sc, n = Math.round(fl[u]), q = TONE[u]; poly([[bx, yy], [bx + w, yy], [bx + w, yy + t], [bx, yy + t]], q); poly([[bx + w, yy], [bx + w + dx, yy + dy], [bx + w + dx, yy + dy + t], [bx + w, yy + t]], mix(q, 0, 0.2)); poly([[bx, yy + t], [bx + w, yy + t], [bx + w + dx, yy + dy + t], [bx + dx, yy + dy + t]], mix(q, 1, 0.45)); for (let i = 1; i < Math.min(n, 60); i++) pg.drawLine({ start: { x: bx, y: yy + t * i / n }, end: { x: bx + w, y: yy + t * i / n }, thickness: 0.4, color: rgb(1, 1, 1) }); lab.push([yy + t / 2 + dy / 2, u]); yy += t; });
    let last = -1e9; lab.forEach(([a, u]) => { a = Math.max(a, last + 14); last = a; text(`${U[u]} ${f(c.gfaU[u])}㎡`, bx + w + dx + 12, a - 3, 9.5, { c: MUT }); });
  }
  y = 256; pairs([['사업 유형', `${OWN[k.own]} ${k.nm}`], ['검토일', day], [ud ? '구역 면적' : '대지면적', f(s.area) + '㎡'], [ud ? '현재 용도지역' : '용도지역', zoneOf(s).nm], ud ? ['세대수', f(c.units) + '세대'] : ['연면적', f(c.tot) + '㎡'], ['작성', by || '-']]);
  const tocY = y - 6;

  // ── 1. 검토 결과 ──
  page(); h1('검토 결과');
  const vd = verdict(s, c), word = (c.rep ? W_UD : WORD[md])[vd];
  h2('1) 종합 판정', 120);
  { const h = 52; rect(L, y - h, CW, h, vd === 'good' ? HOT : FILL); if (vd === 'hard') rect(L, y - h, 4, h, BAD); text(word, L + 16, y - 33, 20, { b: 1, c: vd === 'hard' ? BAD : INK }); text(c.rep ? `판정 기준: 비례율 100% 이상, 평균부담률 50% 이하, ${md === 'ud' && c.con > 0 ? `이익률 ${f(v('goal'))}% 이상` : '수지 0 이상'}` : dev ? `판정 기준: 이익률 ${f(v('goal'))}% 이상, NPV 0 이상` : `판정 기준: NPV 0 이상(B/C 1 이상), 할인율 ${f(v('dr'), 1)}%${c.infl ? `(물가 포함 ${f(c.drN, 2)}%)` : ''}${ud ? '' : `, 운영 ${f(c.H)}년`}`, R - 14, y - 30, 9, { al: 'r', c: MUT }); y -= h + 8; }
  { const a = kpis(s, c), cw = CW / 3; a.forEach(([n, t, x], i) => { const x0 = L + (i % 3) * cw, y0 = y - Math.floor(i / 3) * 44; text(n, x0, y0 - 12, 8.5, { c: MUT }); text(t, x0, y0 - 31, 15, { b: 1, c: x < 0 ? BAD : INK }); }); y -= 88; rule(y); y -= 6; }
  h2('2) 검토 요지'); summary(s, c).forEach(t => para(t));
  h2(`3) 비용과 ${B} 구성`, 215);
  {
    const p = c.pvp, cost = p ? [['토지비', p.land], ['건설 사업비', p.dev], [pub ? '운영비' : '수선유지·운영비', p.op], ['보증금 반환', p.back]] : ud ? [[c.rep ? '보상·매입비' : '토지비', c.land + c.tax + c.comp], ['조성비', c.devC + c.soft + c.cont1 + c.extra], ['건축비', c.cost2 - c.chg2], ['부담금 등', c.chg], ['청산금 교부', c.setOut], ['금융비용', c.fin]] : [['토지비', c.land + c.tax], ['공사비', c.con], ['설계·감리·관리', c.design + c.superv + c.cont + c.pm + c.sell], ['부담금 등', c.chg], ['금융비용', c.fin]];
    const rev = p ? [['분양수입', p.sale], [pub ? '운영수입' : '임대료', p.rent], ['보증금', p.dep], ['이용자 편익', p.ben], ['분양전환', p.cv], ['보조금', p.gr], ['잔존가치', p.exit]] : ud ? [[c.rep ? '체비지 매각' : '용지 매각', c.landIn], ['분양', c.sale], ['임대 자산가치', c.value], ['청산금 징수', c.setIn]] : [...U.map((n, u) => [n + ' 분양', c.saleU[u]]), ['임대 자산가치', c.value]];
    const T1 = sum(cost.map(x => x[1])), T2 = sum(rev.map(x => x[1])), mx = Math.max(T1, T2, 1), tone = [P3, P2, P1, P3, P2, P1, P2];
    [['비용', cost, T1], [B, rev, T2]].forEach(([n, a, t]) => {
      text(n, L, y - 13, 9.5, { b: 1 }); text(eok(t) + '원', L, y - 26, 9); let x = L + 62; const full = CW - 62, y0 = y - 30;
      const q = a.filter(z => z[1] > 0); q.forEach(([, m], i) => { const w = m / mx * full; rect(x, y0, w, 26, tone[i % 7]); pg.drawLine({ start: { x: x + w, y: y0 }, end: { x: x + w, y: y0 + 26 }, thickness: 1, color: rgb(1, 1, 1) }); if (w > 24) text(f(m / (t || 1) * 100) + '%', x + w / 2, y0 + 9.5, 8.5, { al: 'c' }); x += w; });
      let lx = L + 62, ly = y0 - 14; q.forEach(([m, z], i) => { const e = `${m} ${eok(z)}`, w = wid(ok(e), 8.2) + 22; if (lx + w > R + 6) { lx = L + 62; ly -= 13; } rect(lx, ly - 0.5, 7, 7, tone[i % 7], { borderColor: MUT, borderWidth: 0.3 }); text(e, lx + 11, ly, 8.2, { c: MUT }); lx += w; });
      y = ly - 16;
    });
    note(dev || ud ? '이자를 포함한 준공 시점 합계 기준.' : `할인율 ${f(c.drN, c.infl ? 2 : 1)}% 현재가치 기준.`);
  }

  if (ud) district(); else {
  // ── 2. 사업 개요 ──
  h1('사업 개요'); h2('1) 대지와 규모');
  pairs([['대지면적', f(s.area) + '㎡'], ['용도지역', zoneOf(s).nm], ['건폐율 상한', f(zoneOf(s).bcr) + '%'], ['용적률', `${f(c.far)}% (상한 ${f(zoneOf(s).far)}%)`], ['지상 연면적', f(c.gfa) + '㎡'], ['지하 연면적', f(c.bs + c.ug) + '㎡'], ['층수', `지상 ${f(Math.max(0, ...c.rows.map(r => r.f)))}층`], ['주차', `${f(c.cars)}대 (법정 ${f(c.legal)}대)`], c.units > 0 && ['세대수', `${f(c.units)}세대 (전용 ${f(v('unit'))}㎡)`], pub && ['연 이용객', f(c.visits) + '명'], ['인허가·준비', f(c.pre * 3) + '개월'], ['공사 기간', f(c.n * 3) + '개월']]);
  h2('2) 용도별 면적');
  table([['용도', 20], ['지상(㎡)', 18, 'r'], ['지하(㎡)', 18, 'r'], ['합계(㎡)', 18, 'r'], ['비율', 12, 'r'], ['전용(㎡)', 18, 'r']], [...U.map((n, u) => c.allU[u] > 0 && [n, f(c.gfaU[u]), f(c.bsU[u]), f(c.allU[u]), f(c.allU[u] / (c.tot || 1) * 100, 1) + '%', f(c.exU[u])]), c.ug > 0 && ['지하 주차장', '-', f(c.ug), f(c.ug), f(c.ug / (c.tot || 1) * 100, 1) + '%', '-'], { r: ['합계', f(c.gfa), f(c.bs + c.ug), f(c.tot), '100.0%', f(sum(c.exU))], b: 1 }]);
  { // 구성이 같은 층은 한 줄로 묶는다
    const by1 = new Map(); for (const r of c.rows) if (r.g > 0.5) by1.set(r.f, [...(by1.get(r.f) || []), r]);
    const o = []; for (const n of [...by1.keys()].sort((a, b) => b - a)) { const a = by1.get(n), key = a.map(r => `${U[r.u]} ${f(r.g)}`).join(', '), p = o.at(-1); if (p && p.key === key && p.lo === n + 1) p.lo = n; else o.push({ hi: n, lo: n, key, g: sum(a.map(r => r.g)) }); }
    if (o.length) { h2('3) 층별 구성'); table([['층', 20], ['용도별 연면적(㎡)', 56], ['층별 합계(㎡)', 24, 'r']], o.map(q => [q.hi === q.lo ? floorNm(q.hi) : `${floorNm(q.lo)} ~ ${floorNm(q.hi)}`, q.key, f(q.g)])); note(s.fl ? '층별 면적은 직접 입력한 값.' : '층별 면적은 연면적을 아래층부터 채운 개략 배치.'); }
  }
  if (sh) { h2(`${c.rows.length ? 4 : 3}) 공급 방식`); table([['공급 방식', 40], ['비율', 30, 'r'], ['세대수', 30, 'r']], HT.map((n, i) => c.hs[i] > 0.004 && [n, f(c.hs[i] * 100, 1) + '%', f(c.units * c.hs[i]) + '세대'])); }

  // ── 3. 총사업비 ──
  h1('총사업비'); h2('1) 항목별 사업비'); unit();
  const per = x => f(x / (c.cost || 1) * 100, 1) + '%', at = (n, r) => `${n} × ${f(r, 2)}%`;
  table([['항목', 24], ['산출 근거', 44], ['금액', 18, 'r'], ['비율', 12, 'r']], [
    ['토지비', s.land ? `${f(s.area)}㎡ × ${f(s.land)}만원/㎡` : '토지비 미반영', mil(c.land), per(c.land)],
    c.tax > 0 && ['토지 취득세', at('토지비', v('tax.land')), mil(c.tax), per(c.tax)],
    ...U.map((n, u) => c.gfaU[u] > 0 && [`지상 공사비(${n})`, `${f(c.gfaU[u])}㎡ × ${f(v('cu.' + u), 1)}만원/㎡`, mil(c.conU[u]), per(c.conU[u])]),
    c.conB > 0 && ['지하 공사비', `${f(c.ug + c.bs)}㎡ × ${f(v('cb'), 1)}만원/㎡`, mil(c.conB), per(c.conB)],
    c.civ > 0 && [`건설공사비(${CIV[civOf(s)]})`, '직접 입력', mil(c.civ), per(c.civ)], c.exh > 0 && ['전시공사비', '직접 입력(전시 설계 포함)', mil(c.exh), per(c.exh)],
    [c.civ > 0 ? '건축 설계비' : '설계비', at(c.mix ? '건축공사비' : '공사비', c.designR), mil(c.designB), per(c.designB)], c.civ > 0 && ['건설공사 설계비', at('건설공사비', c.civR), mil(c.designC), per(c.designC)], ['감리비', at('공사비', c.supervR) + (pub ? (c.gen ? ' (일반감리)' : ' (전면 책임감리)') : ''), mil(c.superv), per(c.superv)],
    ['예비비', at(dev ? '공사비' : '사업비', v('cont')), mil(c.cont), per(c.cont)], ...(c.parts ? c.parts.filter(x => x[2] > 0).map(([n, k, x, b, r]) => [n, at(b, r) + (k === 'cmp' && x < c.designB * r / 100 - 0.01 ? `, 한도 ${eok(v('cmpMax'))}원` : ''), mil(x), per(x)]) : [['사업관리·부대비', at('공사비', v('pm')), mil(c.pm), per(c.pm)]]),
    c.demo > 0 && ['철거비', `${f(v('dem'))}㎡ × ${f(demOf(s).u, 2)}만원/㎡`, mil(c.demo), per(c.demo)],
    c.mgmt > 0 && ['일반관리·판매·인건비', `토지·공사·설계·감리 × ${f(v('mg') + v('ms') + v('ml'), 2)}%`, mil(c.mgmt), per(c.mgmt)],
    c.chg > 0 && ['부담금과 건물 취득세', '아래 2) 참조', mil(c.chg), per(c.chg)], c.sell > 0 && ['분양 경비', at('분양수입', v('sell')), mil(c.sell), per(c.sell)],
    !pub && ['금융비용', `평균 금리 ${f(c.rate0, 2)}%, 준공까지`, mil(c.fin), per(c.fin)],
    { r: ['합계', c.gfa ? `지상 연면적 기준 ${f(c.cost / c.gfa)}만원/㎡` : '', mil(c.cost), '100.0%'], b: 1 },
  ]);
  note(dev ? '부가가치세, 법인세, 종합부동산세 제외.' : '공사비 단가에 부가가치세 포함.'); if (c.mix) note(`${[c.civ > 0 && '건설공사비: 건설부문 요율(기본조사설계와 실시설계)로 설계비 별도 산정, 감리비와 시설부대비 대상에 포함', c.exh > 0 && '전시공사비: 전시 설계가 포함된 금액으로 보아 설계비 산정에서 제외, 감리비와 시설부대비 대상에 포함'].filter(Boolean).join('. ')}. 현재 가격 기준 직접 입력값.`); if (c.demo) note(`철거비: 서울시 ${PXI.ed}년 공사비 가이드라인 ${demOf(s).nm} 철거비 ${demOf(s).c}만원/㎡와 철거설계비 ${demOf(s).d}만원/㎡에 보정 ${f(demOf(s).adj, 2)}% 적용. 석면 제거비와 폐기물 처리비 별도.`); { const q = csNote(s, [0, 1, 2, 3, 4].filter(u => c.gfaU[u] > 0)); if (q) note(`공사비 단가: ${q}.`); }
  h2('2) 부담금 검토'); unit();
  table([['항목', 25], ['판단', 13, 'c'], ['사유', 40], ['금액', 14, 'r']], c.charges.map(x => [x.nm, x.on ? '반영' : x.st === 'may' ? '확인 필요' : '제외', noun(x.why), x.on ? mil(x.val) : '-']).concat([{ r: ['합계', '', '', mil(c.chg)], b: 1 }])); ciLine();
  h2('3) 재원 구성'); unit();
  table([['재원', 50], ['금액', 25, 'r'], ['비율', 25, 'r']], (pub ? [['국비·시도비', c.grant], ['자체예산', c.base - c.grant]] : sh ? [['자체자금', c.own], ['주택도시기금', c.need * c.fundR / 100], ['공사채', Math.max(0, c.need - c.own - c.need * c.fundR / 100)], ['보조금', c.grant]] : [['자기자본', c.own], ['대출과 분양대금', Math.max(0, c.base - c.own)]]).filter(x => x[1] > 0.5).map(([n, x]) => [n, mil(x), f(x / (c.base || 1) * 100, 1) + '%']));
  note(`금융비용을 뺀 사업비 ${eok(c.base)}원 기준.${pub ? '' : ` 최대 대출 잔액 ${eok(c.peak)}원.`}`);

  // ── 4. 수입 ──
  h1(pub ? '이용 수요와 편익' : '수입');
  if (dev) {
    if (c.sale > 0) { h2('1) 분양수입'); unit(); table([['용도', 18], ['전용면적(㎡)', 20, 'r'], ['평균 단가(만원/㎡)', 24, 'r'], ['분양률', 14, 'r'], ['금액', 24, 'r']], [...U.map((n, u) => c.revFull[u] > 0 && [n, f(c.exU[u]), f(c.revFull[u] / c.exU[u]), f(v('sr')) + '%', mil(c.saleU[u])]), { r: ['합계', '', '', '', mil(c.sale)], b: 1 }]); }
    if (c.gross > 0) {
      const n = c.sale > 0 ? 2 : 1; h2(`${n}) 임대 운영(첫해)`); unit();
      table([['항목', 34], ['산출 근거', 42], ['금액', 24, 'r']], [...U.map((q, u) => c.grossU[u] > 0 && [q + ' 임대료', `전용 ${f(c.exU[u])}㎡ × 월 ${f(c.grossU[u] / 12 / c.exU[u], 2)}만원/㎡ × 12개월`, mil(c.grossU[u])]), ['공실', `임대료 × ${f(v('vac'), 1)}%`, mil(c.egi - c.gross)], ['운영비', `공실을 뺀 임대료 × ${f(v('opex'), 1)}%`, mil(-c.opex)], ['재산세', '임대 부분', mil(-c.ptax)], { r: ['순임대수익(NOI)', '', mil(c.noi)], b: 1 }, { r: ['임대 자산가치', `NOI ÷ 환원율 ${f(v('cap'), 1)}%`, mil(c.value)], b: 1 }]);
    }
  } else if (sh) {
    h2('1) 공급 조건'); table([['항목', 50], ['적용값', 50, 'r']], [c.hs[0] > 0 && ['공공분양가', f(v('sp.0')) + '만원/㎡'], c.hs[2] + c.hs[3] > 0 && ['주변 시세', f(v('mkt')) + '만원/㎡'], c.hs[2] + c.hs[3] > 0 && ['전세가율', f(v('jr')) + '%'], c.hs[1] > 0 && ['월세 임대 보증금', f(v('rd'), 1) + '만원/㎡'], c.hs[1] > 0 && ['월세 임대료', f(v('rp.0'), 2) + '만원/㎡·월'], c.hs[3] > 0 && ['분양전환', `준공 ${f(v('cv'))}년 뒤, 시세의 ${f(v('cvR'))}%`], ['공실률', f(v('vac'), 1) + '%'], ['임대료·보증금 상승', `${f(v('growY'))}년마다 ${f(v('grow'), 1)}%`], ['지가 상승률', f(v('landUp'), 1) + '%/년']]);
    h2('2) 첫해 운영'); unit(); table([['항목', 60], ['금액', 40, 'r']], [['임대료', mil(c.gross)], ['공실', mil(c.egi - c.gross)], c.opex > 0 && ['그 밖의 운영비', mil(-c.opex)], c.ptax > 0 && ['재산세', mil(-c.ptax)], ['수선유지비', mil(-c.maintK - c.maintC)], { r: ['운영수지', mil(c.noi)], b: 1 }]);
    note(`준공 때 받는 보증금 ${eok(c.dep)}원은 운영수지에 넣지 않고 현금흐름에 반영.`);
  } else {
    h2('1) 이용 수요'); pairs([['연 이용객', f(c.visits) + '명'], ['하루 평균', f(c.visits / 365) + '명'], ['연면적당 이용객', f(c.visits / (c.gfa + c.bs || 1), 1) + '명/㎡'], ['이용객 증가율', f(v('grow'), 1) + '%/년']]);
    h2('2) 첫해 편익과 운영수지'); unit();
    const an = (q, w) => (s.ov[q] != null ? '직접 입력' : `연면적 ${f(c.gfa + c.bs)}㎡ × ${f(v(w), 2)}만원/㎡`);
    table([['항목', 26], ['산출 근거', 50], ['금액', 24, 'r']], [['입장·부대수입', `${f(c.visits)}명 × ${f(v('ticket') + v('anc'))}원`, mil(c.ticketY)], ['대관·임대 수입', an('rentY', 'rent'), mil(c.rentY)], ['운영비', an('opY', 'op'), mil(-c.opY)], { r: ['운영수지', '', red(mil(c.noi), c.noi)], b: 1 }, { r: ['이용자 편익', `${f(c.visits)}명 × ${f(v('ben'))}원`, mil(c.ben)], b: 1 }]);
    note('이용자 편익은 현금 수입이 아닌 사회적 편익으로, 재무 NPV에서는 제외.');
  }

  }
  // ── 5. 사업성 분석 ──
  h1('사업성 분석'); h2('1) 분석 지표');
  const irr = (x, w) => (x == null ? { t: noIrr(c, w), c: BAD } : pct(x)), P = x => (x ? '충족' : { t: '미달', c: BAD });
  table([['지표', 34], ['결과', 24, 'r'], ['판단 기준', 26, 'c'], ['판단', 16, 'c']], [
    ...(c.rep ? [['비례율', c.rep.prop == null ? '산정 불가' : red(f(c.rep.prop, 1) + '%', c.rep.prop - 99.95), '100% 이상', P(c.rep.prop >= 99.95)], ['평균부담률', f(c.rep.burden, 1) + '%', '50% 이하', P(c.rep.burden <= 50.05)], ['시행자 수지', red(eok(Math.abs(c.gain) < 1 ? 0 : c.gain) + '원', Math.abs(c.gain) < 1 ? 0 : c.gain), '0 이상', P(c.gain >= -0.005 * c.cost)], md === 'ud' && c.con > 0 && ['이익률(총사업비 대비)', red(pct(c.mg), c.mg), `${f(v('goal'))}% 이상`, P(c.mg >= v('goal'))]].filter(Boolean) : dev ? [['이익', red(eok(c.profit) + '원', c.profit), '0 이상', P(c.profit >= 0)], ['이익률(총사업비 대비)', red(pct(c.mg), c.mg), `${f(v('goal'))}% 이상`, P(c.mg >= v('goal'))]] : ud ? [['이익(이자 포함 합계)', red(eok(c.gain) + '원', c.gain), '참고', '-']] : []),
    ['순현재가치(NPV)', red(eok(c.npv) + '원', c.npv), c.rep ? '참고' : '0 이상', c.rep ? '-' : P(c.npv >= 0)], [sh || ud ? '수익성지수(B/C)' : '비용편익비(B/C)', red(f(c.bc, 2), c.bc - 1), c.rep ? '참고' : '1.00 이상', c.rep ? '-' : P(c.bc >= 1)],
    [`${pub ? '경제적 ' : ''}내부수익률(IRR, 연)`, irr(c.irr), c.rep ? '참고' : `할인율 ${f(c.drN, c.infl ? 2 : 1)}% 이상`, c.rep ? '-' : P(c.irr != null && c.irr >= c.drN)],
    pub ? ['재무 NPV(편익 제외)', red(eok(c.npvF) + '원', c.npvF), '참고', '-'] : ['자기자본 수익률(연)', irr(c.eirr, 'ecf'), '참고', '-'],
    ['투자금 회수 시점', c.payback == null ? { t: '분석 기간 내 회수 못 함', c: BAD } : `착수 후 ${f(c.payback, 1)}년`, '참고', '-']]);
  note(c.H ? `준공 후 ${f(c.H)}년 ${dev ? '운영한 뒤 매각하는' : '운영하는'} 현금흐름 기준.${pub ? '' : ' 이자를 빼지 않은 사업 전체 기준이며 자기자본 수익률에만 이자 반영.'}` : ud ? '구역 지정부터 건축 준공까지의 현금흐름 기준. 직접 개발용지의 땅값은 조성사업과 건축사업 사이에서 상쇄. 이자는 자기자본 수익률에만 반영.' : '준공 때 정산하는 현금흐름 기준.');
  if (c.infl) note(`경상가 분석으로 연 ${f(v('gdp'), 1)}% 물가를 금액과 할인율에 함께 반영.`);
  if (c.pvp) {
    h2('2) 현재가치 비교'); unit(); const p = c.pvp, a = [['토지비', p.land], ['건설 사업비', p.dev], [pub ? '운영비' : '수선유지·운영비', p.op], ['보증금 반환', p.back]].filter(x => x[1] > 0.5), b = [['분양수입', p.sale], [pub ? '운영수입' : '임대료', p.rent], ['보증금', p.dep], ['분양전환', p.cv], ['보조금', p.gr], ['이용자 편익', p.ben], ['잔존가치', p.exit]].filter(x => x[1] > 0.5);
    table([['비용', 28], ['금액', 22, 'r'], [B, 28], ['금액', 22, 'r']], [...Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i]?.[0], a[i] ? mil(a[i][1]) : '', b[i]?.[0], b[i] ? mil(b[i][1]) : '']), { r: ['합계', mil(c.pvC), '합계', mil(c.pvB)], b: 1 }]);
  }
  const ys = yearly(c); h2(`${c.pvp ? 3 : 2}) 연도별 현금흐름`, 200);
  {
    const h = 130, a = ys.flatMap(q => [q.net, q.cum]), hi = Math.max(0, ...a), lo = Math.min(0, ...a), sc = h / (hi - lo || 1), y0 = y - 8 - hi * sc, x0 = L + 40, bw = (R - x0) / ys.length, Y = q => y0 + q * sc;
    [hi, 0, lo].filter((q, i, z) => z.indexOf(q) === i && (q === 0 || Math.abs(q) * sc > 12)).forEach(q => { rule(Y(q), q ? 0.4 : 0.9, q ? LINE : INK, x0, R); text(eok(q), x0 - 5, Y(q) - 3, 7.5, { al: 'r', c: MUT }); });
    ys.forEach((q, i) => rect(x0 + i * bw + bw * 0.15, Math.min(y0, Y(q.net)), bw * 0.7, Math.abs(q.net) * sc, q.net < 0 ? P2 : P3));
    ys.forEach((q, i) => { if (i) pg.drawLine({ start: { x: x0 + (i - 0.5) * bw, y: Y(ys[i - 1].cum) }, end: { x: x0 + (i + 0.5) * bw, y: Y(q.cum) }, thickness: 1.6, color: INK }); });
    const step = Math.ceil(ys.length / 12), yb = y - 8 - h - 11; ys.forEach((q, i) => { if (i % step === 0) text(`${q.y + 1}`, x0 + (i + 0.5) * bw, yb, 7.5, { al: 'c', c: MUT }); });
    rect(x0, yb - 15, 8, 7, P3); text('연간 순현금', x0 + 12, yb - 14.5, 8, { c: MUT }); pg.drawLine({ start: { x: x0 + 70, y: yb - 11.5 }, end: { x: x0 + 86, y: yb - 11.5 }, thickness: 1.6, color: INK }); text('누적', x0 + 90, yb - 14.5, 8, { c: MUT }); text('가로축: 착수 후 연차', R, yb - 14.5, 8, { c: MUT, al: 'r' }); y = yb - 26;
  }
  unit(); table([['착수 후', 16], [pub ? '수입·편익' : '유입', 21, 'r'], ['유출', 21, 'r'], ['순현금', 21, 'r'], ['누적', 21, 'r']], ys.map(q => [`${q.y + 1}년차`, mil(q.inn), mil(q.out), red(mil(q.net), q.net), red(mil(q.cum), q.cum)]), { z: 8 });

  // ── 6. 위험 검토 ──
  h1('위험 검토'); h2('1) 한계값');
  table([['다른 조건이 같을 때', 34], ['현재', 22, 'r'], [c.rep ? '비례율 100%' : dev ? '손익분기' : 'NPV 0', 22, 'r'], ...(dev && !c.rep ? [[`목표 ${f(v('goal'))}%`, 22, 'r']] : [])], limits(s, c).map(([n, now, r]) => [n, now, ...r]));
  h2(`2) ${c.rep ? '환지계획 확정 뒤 여건이 나빠질 때의 시행자 수지' : `여건이 나빠질 때의 ${dev ? '이익' : 'NPV'}`}`, 190);
  { const a = [['현재', c.profit], ...sens(s, c)], mn = Math.min(0, ...a.map(q => q[1])), mx = Math.max(0, ...a.map(q => q[1])), x0 = L + 130, w = CW - 130 - 62, X = q => x0 + (q - mn) / (mx - mn || 1) * w; a.forEach(([n, q], i) => { text(n, L, y - 12, 9); rect(Math.min(X(0), X(q)), y - 15, Math.abs(X(q) - X(0)), 12, i ? (q < 0 ? BAD : P2) : HOT, i ? {} : { borderColor: INK, borderWidth: 0.4 }); text(eok(q), R, y - 12, 9, { al: 'r', b: 1, c: q < 0 ? BAD : INK }); y -= 20; }); pg.drawLine({ start: { x: X(0), y: y + a.length * 20 }, end: { x: X(0), y }, thickness: 1, color: INK }); y -= 8; }
  if (dev && c.noi > 0) { h2('3) NOI와 환원율에 따른 임대 자산가치'); unit('(단위: 억원)'); table([['NOI', 22], ...CAPS.map(x => [`${f(v('cap') + x, 1)}%`, 15.6, 'r'])], NOIS.map(n => { const r = calc(s, { noi: n }); return [n === 1 ? '현재' : `${n > 1 ? '+' : '−'}${f(Math.abs(n - 1) * 100)}%`, ...CAPS.map(x => ({ t: v('cap') + x > 0 ? f(r.noi / (v('cap') + x) * 100 / 1e4, 1) : '-', fill: n === 1 && !x ? HOT : null }))]; })); }
  if (!dev && !c.rep) { h2(`3) ${pub ? '이용객과 할인율에 따른 B/C' : ud ? '분양가·매각가와 할인율에 따른 NPV' : '시세·임대료와 할인율에 따른 NPV'}`); if (!pub) unit('(단위: 억원)'); table([[pub ? '이용객' : ud ? '분양가·매각가' : '시세·임대료', 22], ...DRS.map(x => [`할인율 ${f(Math.max(0, v('dr') + x), 1)}%`, 15.6, 'r'])], grid(s).map(([n, a]) => [n === 1 ? '현재' : `${n > 1 ? '+' : '−'}${f(Math.abs(n - 1) * 100)}%`, ...a.map((q, i) => ({ t: pub ? f(q.bc, 2) : f(q.npv / 1e4, 1), c: q.npv < 0 ? BAD : INK, fill: n === 1 && i === 2 ? HOT : null }))])); }

  // ── 7. 대안 비교 ──
  if (alts.length) {
    h1('대안 비교'); const A = [{ n: '현재 안', s }, ...alts], Q = A.map((a, i) => (i ? calc(a.s) : c)), row = (n, fn) => [n, ...Q.map((q, i) => fn(q, A[i].s))];
    table([['구분', 22], ...A.map(a => [a.n, 78 / A.length, 'r'])], [row('사업 유형', (_, x) => kindOf(x).nm), row('용도지역', (_, x) => zoneOf(x).nm), row('지상 연면적', q => f(q.gfa) + '㎡'), row('총사업비', q => eok(q.cost) + '원'), A.some(a => ['dev', 'ud'].includes(modeOf(a.s))) && row('이익률', q => (['dev', 'ud'].includes(q.md) ? red(pct(q.mg), q.mg) : '-')), Q.some(q => q.rep) && row('비례율', q => (q.rep?.prop != null ? red(f(q.rep.prop, 1) + '%', q.rep.prop - 99.95) : '-')), row('B/C', q => red(f(q.bc, 2), q.bc - 1)), row('NPV', q => red(eok(q.npv) + '원', q.npv)), row('IRR(연)', q => (q.irr == null ? noIrr(q) : pct(q.irr))), row('최대 대출', q => eok(q.peak) + '원'), { r: row('판정', (q, x) => (q.rep ? W_UD : WORD[q.md])[verdict(x, q)]), b: 1 }]);
  }

  // ── 적용 기준 ──
  h1('적용 기준과 확인할 사항');
  const ZS = [s.zone, ...(ud ? c.lots.map(x => x.l.zone) : [])], inZ = q => ZS.some(z => q.startsWith(`zones.${z}.`));
  const G = groupsFor(s), used = G.filter(g => !(pub && g.table === (c.gen ? 'supervG' : 'supervN')) && !(g.t.startsWith('용적률') && !g.items.some(i => inZ(i[0]))) && !(g.t.startsWith('공사비 단가:') && !(csOf(s) !== 'own' && (csOf(s) === 'avg' || g.t.endsWith(CS[csOf(s)])))) && !(g.t === '부담금 물가 연동' && ciOf(s) === 'own') && !(g.t.endsWith('(앱의 처음 값)') && csOf(s) !== 'own')), diff = g => g.table ? JSON.stringify(s.std[g.table]) !== JSON.stringify(DEF[g.table]) : g.items.some(([q]) => (!q.startsWith('zones.') || inZ(q)) && !(q.startsWith('px.') && s.std.px.ym !== DEF.px.ym) && !(q.startsWith('ix.') && s.std.ix.ym !== DEF.ix.ym) && getAt(s.std, q) !== getAt(DEF, q));
  h2('1) 확정 전 확인할 사항');
  const reg0 = c.charges.filter(x => x.on && !x.edited && REGION.includes(x.id)).map(x => x.nm), chk = used.filter(g => g.st === 'chk').map(g => g.t);
  if (reg0.length) para(`${reg0.join(', ')}: 지역과 연도별 고시 단가 확인 필요.`);
  if (chk.length) para(`${chk.join(', ')}: 원문을 확인하지 못한 기준값으로, 확정 전 근거 확인 필요.`);
  if (pub) para('이용객, 이용자 편익, 운영비: 수요조사와 유사시설 실적으로 보완 필요.');
  if (ud) { const n = udLegal(s, c).filter(r => ['bad', 'may'].includes(r.st)).map(r => `${r.nm}${r.tip ? `(${r.tip})` : ''}`); if (n.length) para(`법정 기준: ${n.join(', ')}.`); para('조성비 단가, 용지 매각가, 분양가: 설계 견적과 감정평가로 보완 필요.'); para(c.rep ? '평면환지 기준의 개략 계획으로 조성 전·후 땅값은 감정평가와 토지평가협의회 심의로 확정 필요. 체비지 취득세, 토지소유자의 세금과 건축비 미반영. 지방자치단체 조례와 지정권자 협의 결과 반영 필요.' : '전면 매수 방식 기준. 지방자치단체 조례와 지정권자 협의 결과 반영 필요.'); }
  if (sh) para('SH 관리비율, 기금 조건, 임대료 상승률: 해당 연도 내부 기준 확인 필요.');
  para('용도지역별 허용 용도, 높이, 일조, 지구단위계획 등 건축 제한 별도 검토 필요.');
  if (s.ex) para('본 보고서는 예시 값으로 작성되어 실제 대지 조건 반영 필요.');
  { // 프로젝트에서 직접 넣은 값
    const NM = { cars: ['주차 대수', '대'], designR: ['설계비 요율', '%'], supervR: ['감리비 요율', '%'], auxR: ['시설부대비 요율', '%'], intR: ['설계의도 구현 요율', '설계비 %'], pm: ['사업관리·부대비', '%'], dem: ['철거 연면적', '㎡'], visits: ['연 이용객', '명'], opY: ['연 운영비', '만원'], rentY: ['대관·임대 수입', '만원/년'], grade: ['설계도서 등급', ''], cls: ['건축물 종별', ''], sup: ['감리 방식', ''], civF: ['건설공사 분야', ''], civA: ['건설공사비', '억원'], exhA: ['전시공사비', '억원'] };
    for (const g of GROUPS) if (g.items && g.m.includes(md) && (!g.k || g.k === s.kind)) for (const [q, n, u] of g.items) NM[g.k ? q.split('.').slice(2).join('.') : q.replace(/^(sh|pub|udp?)\./, '')] ??= [n, u];
    const TX = { grade: ['기본', '중급', '상급'], cls: ['자동', ...CLS.slice(1)], sup: SUP, civF: CIV };
    const n = (q, x) => (TX[q] ? TX[q][x] ?? '' : f(x, Number.isInteger(+x.toFixed(3)) ? 0 : 2)), a = Object.entries(s.ov).filter(([q, x]) => NM[q] && x !== stdOf(s, q) && !(q === 'civF' && !c.civ)), i = a.map(([q, x]) => [NM[q][0], n(q, x), stdOf(s, q) == null ? '자동 계산' : n(q, stdOf(s, q)), NM[q][1]]);
    if (i.length) { h2('2) 직접 입력한 조건'); table([['항목', 40], ['적용값', 20, 'r'], ['기준값', 20, 'r'], ['단위', 20]], i); }
    h2(`${i.length ? 3 : 2}) 기준값의 근거`);
  }
  const show = g => { if (g.table && ud) return '용지별 공사비 구간에 따라 적용'; if (g.table === 'auxT' || g.table === 'intT') return c.parts ? `${g.table === 'intT' && c.mix ? '건축공사비' : '공사비'} ${eok((g.table === 'intT' ? c.bld : c.con) / 1.1)}원(부가세 제외) 구간 ${f(g.table === 'auxT' ? c.auxR : c.intR, 2)}%` : '직접 입력한 비율 적용'; if (g.table === 'civT') return `건설공사비 ${eok(c.civ / 1.1)}원(부가세 제외) 구간 ${CIV[civOf(s)]} ${f(c.civR, 2)}%`; if (g.table) return g.table === 'supervN' || g.table === 'superv' || g.table === 'supervG' ? `공사비 ${eok(c.con / vatOf(s))}원${vatOf(s) > 1 ? '(부가세 제외)' : ''} 구간 ${f(c.supervR, 2)}%` : `${c.mix ? '건축공사비' : '공사비'} ${eok(c.bld / vatOf(s))}원${vatOf(s) > 1 ? '(부가세 제외)' : ''} 구간 ${f(c.designR, 2)}%`; const it = g.items.filter(([q]) => (!q.startsWith('zones.') || inZ(q)) && (q.startsWith('px.') || csPrice(s, q.replace(/^ud\./, '')) == null)); return it.slice(0, ud && g.t.startsWith('용적률') ? 12 : 6).map(([q, n, u]) => { const x = getAt(s.std, q); return `${n} ${f(x, Number.isInteger(x) ? 0 : 2)}${u ? ' ' + u : ''}`; }).join(', ') + (it.length > (ud && g.t.startsWith('용적률') ? 12 : 6) ? ` 외 ${it.length - 6}개` : ''); };
  table([['기준', 22], ['상태', 12, 'c'], ['출처', 28], ['기준값', 38]], used.map(g => [g.t, diff(g) ? { t: '직접 수정', b: 1 } : { t: ST[g.st], c: g.st === 'chk' ? BAD : INK }, diff(g) ? '사용자 입력' : (g.src || '-').replace('예전 앱', '기존 검토 자료'), show(g)].map((x, i) => (i ? x : x.replace(' (앱의 처음 값)', '')))), { z: 7.8 });
  note(`원문 확인일 ${CHECKED}. 요율표는 공사비 구간 사이를 직선보간하여 적용.`);
  note('본 검토는 기획 단계의 개략 분석으로 감정평가, 예비타당성조사, 투자심사를 대신하지 않음.');

  // 표지의 목차와 쪽 머리·바닥글은 쪽수가 정해진 뒤에 쓴다
  const N = doc.getPages(); let yy = tocY - 12;
  toc.forEach(([t, n]) => { text(t, L + 5, yy, 9.5, { page: N[0] }); text(String(n), R - 5, yy, 9.5, { page: N[0], al: 'r' }); yy -= 15.5; });
  const short = (() => { let q = name; while (wid(q, 8) > CW * 0.6) q = q.slice(0, -2) + '…'; return q; })();
  N.forEach((p, i) => { if (!i) return; pg = p; text(short, L, H - 44, 8, { c: MUT }); text('사업성 검토 보고서', R, H - 44, 8, { c: MUT, al: 'r' }); rule(H - 52); text(`${i + 1} / ${N.length}`, W / 2, 34, 8, { c: MUT, al: 'c' }); });
  return doc.save();
}
