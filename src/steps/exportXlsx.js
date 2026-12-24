import { ciNote } from './levy.js';
import { csNote } from './price.js';
import ExcelJS from 'exceljs';
import { U, calc, val, zoneOf, farOf, parkPer, supervTable, designTable, vatOf, auxTable, intTable, civTable, demOf, transCut, sum, SALE_IN, LIM } from './engine.js';
import { HT, OWN, CIV, CLS, GRADE, civOf, clsOf, gradeOf, supOf, kindOf } from './kinds.js';
import { floorNm } from './fmt.js';
import { isUd } from './ud.js';
import { buildUd } from './exportUd.js';

// 산식 연동 엑셀. 셀마다 이름을 붙이고 산식의 {이름}을 실제 주소로 바꾼다.
// 붉은 글씨는 고쳐도 되는 입력값이고, 나머지는 산식이다. 금액은 만원.
const FONT = '맑은 고딕', W = '#,##0', P2 = '#,##0.00', LINE = { style: 'thin', color: { argb: 'FFBFBFBF' } };
// 이 유형에서 쓰지 않는 이름은 0으로 채운다.
const ZERO = /^((gfa|bs|ex|sm|sale)[0-4]|mgmt|maintK|maintC)$/, VD = { sh: ['재무성 있음', '재무성 부족'], pub: ['경제성 있음', '경제성 부족'] };
export async function build(s) {
  if (isUd(s)) return buildUd(s);
  const c = calc(s), md = c.md, dev = md === 'dev', sh = md === 'sh', pub = md === 'pub', us = [0, 1, 2, 3, 4].filter(u => c.allU[u] > 0 || (dev && u < 4)), v = k => val(s, k), wb = new ExcelJS.Workbook(), R = {}, late = [];
  wb.calcProperties.fullCalcOnLoad = true;
  const sheet = (n, w) => { const x = wb.addWorksheet(n, { views: [{ showGridLines: false }], pageSetup: { paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } }); x.columns = w.map(width => ({ width })); return x; };
  // {f: 산식, r: 앱에서 계산한 값}. 산식은 모든 주소가 정해진 뒤 채운다.
  const put = (x, a, y, o = {}) => {
    const e = x.getCell(a), isF = y && typeof y === 'object';
    if (isF) late.push([e, y]); else e.value = y;
    e.font = { name: FONT, size: 10, bold: !!o.b, color: { argb: o.in ? 'FFC00000' : 'FF111111' } };
    if (o.fmt) e.numFmt = o.fmt;
    e.alignment = { vertical: 'middle', horizontal: o.al || (isF || typeof y === 'number' ? 'right' : 'left'), wrapText: !!o.wrap };
    if (o.line !== false) e.border = { bottom: LINE };
    if (o.key) R[o.key] = `'${x.name}'!${a.replace(/([A-Z]+)(\d+)/, '$$$1$$$2')}`;
    return e;
  };
  const title = (x, t, n) => { put(x, 'A1', t, { b: 1, line: false }).font = { name: FONT, size: 15, bold: true }; if (n) put(x, 'A2', n, { line: false }).font = { name: FONT, size: 9, color: { argb: 'FF666666' } }; };
  const head = (x, r, arr) => arr.forEach((t, i) => { const e = put(x, x.getCell(r, i + 1).address, t, { b: 1, al: i ? 'center' : 'left' }); e.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFEFEB' } }; e.border = { top: { style: 'medium' }, bottom: LINE }; });
  const at = r => Object.fromEntries('ABCDEFGHIJKLMNOPQRS'.split('').map(l => [l, l + r]));
  const F = (f, r) => ({ f, r });

  const S0 = sheet('결과표', [30, 18, 40]), S1 = sheet('입력·기준', [34, 16, 12, 34, 4, 14, 12, 14, 12]), S2 = sheet('면적·수입', [10, 10, 14, 10, 14, 10, 14, 10, 14, 16, 16]), S3 = sheet('사업비', [30, 18, 14, 46]), S4 = sheet('현금흐름', [8, ...Array(18).fill(13)]), S5 = sheet(dev ? 'NOI 민감도' : '할인율 민감도', [20, ...Array(6).fill(16)]);

  // ── 입력·기준 ──
  title(S1, '입력과 기준', '붉은 글씨를 고치면 모든 시트가 다시 계산됩니다. 금액은 만원, 면적은 ㎡입니다.');
  let r = 4;
  const grp = t => { head(S1, r, [t, '값', '단위', '비고']); r++; };
  const inp = (nm, key, x, u = '', note = '') => { const a = at(r); put(S1, a.A, nm); put(S1, a.B, x, { in: typeof x === 'number', key, fmt: typeof x === 'number' ? '#,##0.###' : '#,##0.000' }); put(S1, a.C, u); put(S1, a.D, note); r++; };
  grp('대지'); inp('대지면적', 'area', s.area, '㎡'); inp('토지 단가', 'landP', s.land, '만원/㎡'); inp('용적률', 'far', s.fl ? F('{gfa}/{area}*100', c.far) : farOf(s), '%', `${zoneOf(s).nm} 상한 ${zoneOf(s).far}%`);
  r++; grp('용도별'); us.forEach(u => {
    const n = U[u];
    if (!s.fl) inp(`${n} 비율`, `w${u}`, s.w[u], '%');
    inp(`${n} 방식`, `sm${u}`, s.sm[u], '', pub ? '공공시설은 0' : sh && !u ? '공급 방식은 아래 비율로 나눕니다' : '분양 1, 임대 0'); inp(`${n} 전용률`, `eff${u}`, v(`eff.${u}`), '%'); if (!pub) { inp(`${n} 분양가`, `sp${u}`, v(`sp.${u}`), '만원/㎡', '전용면적 기준'); inp(`${n} 월 임대료`, `rp${u}`, v(`rp.${u}`), '만원/㎡', '전용면적 기준'); } inp(`${n} 공사비`, `cu${u}`, v(`cu.${u}`), '만원/㎡', csNote(s, [u]) || '');
    inp(`${n} 하루 오수량`, `sew${u}`, v(`chg.sew.${u}`), 'L/㎡'); if (u) inp(`${n} 주차 기준`, `park${u}`, v(`park.${u}`), '㎡/대');
  });
  if (!pub) { inp('주거 1세대 전용면적', 'unit', v('unit'), '㎡'); inp('주거 주차 기준', 'parkH', parkPer(s), '대/세대', '1세대 전용면적에 맞는 값'); inp('주거 1대당 전용면적 합계', 'hm2', v('park.hm2'), '㎡'); }
  if (sh) { r++; grp('공급 방식'); HT.forEach((n, i) => inp(n, `ht${i}`, s.ht[i], '%')); HT.forEach((n, i) => inp(`${n} 적용 비율`, `hs${i}`, F(`IF({ht0}+{ht1}+{ht2}+{ht3}>0,{ht${i}}/({ht0}+{ht1}+{ht2}+{ht3}),${i ? 0 : 1})`, c.hs[i]))); }
  r++; grp('공사비'); [['지하 공사비', 'cb', '만원/㎡'], ['법정 대비 계획 대수', 'pk', '%'], ['1대당 지하면적', 'car', '㎡'], ['예비비', 'cont', '%'], ...(c.parts ? [['조사설계비', 'svy', '공사비 %'], ['설계공모 보상', 'cmp', '설계비 %'], ['설계공모 보상 한도', 'cmpMax', '만원'], ['설계의도 구현 대상 설계비', 'intMin', '만원']] : [['사업관리·부대비', 'pm', '%']]), ...(pub ? [['철거할 연면적', 'dem', '㎡']] : []), ...(sh ? [['일반관리비', 'mg', '%'], ['판매비', 'ms', '%'], ['직접인건비', 'ml', '%']] : [])].forEach(([n, k, u]) => inp(n, k, v(k), u));
  if (pub && !supOf(s) && s.ov.supervR == null) inp('일반감리로 보는 공사비 상한', 'genMax', v('genMax'), '억원', '부가세 뺀 공사비가 이보다 적으면 일반감리');
  if (c.civ) inp('건설공사비', 'civE', v('civA'), '억원', `${CIV[civOf(s)]}. 설계는 건설부문 요율`); if (c.exh) inp('전시공사비', 'exhE', v('exhA'), '억원', '전시 설계 포함. 설계비 계산에서 뺌');
  if (pub) { const d = demOf(s), n = `서울시 가이드라인 ${d.nm}`; inp('철거비 단가', 'demC', d.c, '만원/㎡', n); inp('철거설계비 단가', 'demD', d.d, '만원/㎡', n); inp('철거비 물가 보정률', 'demJ', d.adj, '%', '서울시 공사비 단가와 같은 보정률'); }
  const list = a => a.forEach(([n, k, u]) => inp(n, k, v(k), u));
  r++; grp(pub ? '이용과 운영' : '분양·임대 운영');
  if (dev) list([['분양률', 'sr', '%'], ['분양 경비', 'sell', '%'], ['공실률', 'vac', '%'], ['운영비', 'opex', '%'], ['보증금', 'dep', '개월분'], ['임대료 상승률', 'grow', '%'], ['상승 주기', 'growY', '년'], ['보유 기간', 'hold', '년'], ['환원율(Cap Rate)', 'cap', '%']]);
  if (sh) list([['주변 시세', 'mkt', '만원/㎡'], ['전세가율', 'jr', '%'], ['월세 임대 보증금', 'rd', '만원/㎡'], ['분양전환 시점', 'cv', '년'], ['분양전환가', 'cvR', '시세 %'], ['분양률', 'sr', '%'], ['분양 경비', 'sell', '%'], ['공실률', 'vac', '%'], ['그 밖의 운영비', 'opex', '%'], ['수선유지비', 'maint', '건축비 %/년'], ['상가 보증금', 'dep', '개월분'], ['임대료·보증금 상승률', 'grow', '%'], ['운영비용 상승률', 'growC', '%'], ['상승 주기', 'growY', '년'], ['운영 기간', 'hold', '년'], ['지가 상승률', 'landUp', '%/년'], ['토지 잔존가치', 'landRes', '%']]);
  if (sh) inp('물가 반영', 'infl', s.real ? v('gdp') : 0, '%/년', '불변가는 0, 할인율에도 함께 적용');
  if (pub) { list([['연 이용객', 'vis', '명/㎡'], ['입장료', 'ticket', '원/명'], ['부대수입', 'anc', '원/명'], ['이용자 편익', 'ben', '원/명'], ['대관·임대 수입', 'rent', '만원/㎡·년'], ['운영비', 'op', '만원/㎡·년'], ['이용객 증가율', 'grow', '%'], ['운영비 증가율', 'growC', '%'], ['증가 주기', 'growY', '년'], ['운영 기간', 'hold', '년'], ['건물 잔존가치', 'res', '공사비 %'], ['토지 잔존가치', 'landRes', '%']]); inp('분양률', 'sr', 100, '%', '쓰지 않음'); inp('분양 경비', 'sell', 0, '%', '쓰지 않음'); }
  r++; grp('일정·자금'); list([['인허가·준비', 'pre', '개월'], ['공사', 'mon', '개월']]);
  if (dev) list([['자기자본 비율', 'eq', '%'], ['대출 금리', 'rate', '%'], ['대출 수수료', 'fee', '%'], ['할인율', 'dr', '%'], ['목표 이익률', 'goal', '%']]);
  if (sh) { list([['자체자금', 'eq', '%'], ['주택도시기금', 'fundR', '%'], ['기금 금리', 'fundI', '%'], ['공사채 금리', 'bondI', '%'], ['수수료', 'fee', '%'], ['보조금', 'grant', '만원/세대'], ['할인율', 'dr', '%']]); inp('평균 금리', 'rate', F('IF({eq}<100,(MIN({fundR},100-{eq})*{fundI}+(100-{eq}-MIN({fundR},100-{eq}))*{bondI})/(100-{eq}),0)', c.rate0), '%', '기금과 공사채의 평균'); }
  if (pub) { list([['국비·시도비', 'grant', '%'], ['할인율', 'dr', '%']]); inp('자체예산', 'eq', 100, '%', '대출 없음'); inp('대출 금리', 'rate', 0, '%', '쓰지 않음'); inp('대출 수수료', 'fee', 0, '%', '쓰지 않음'); }
  r++; grp('세금'); [['토지 취득세', 'tax.land'], ['건물 취득세', 'tax.build'], ['건물 과표 비율', 'tax.baseB'], ['건물 재산세율', 'tax.holdB'], ['토지 과표 비율', 'tax.baseL'], ['토지 재산세율', 'tax.holdL']].forEach(([n, k]) => inp(n, k, v(k), '%'));
  r++; grp('부담금'); [['하수도 단가', 'sewer', '원/㎥'], ['상수도 단가', 'water', '원/㎡'], ['광역교통 표준건축비', 'stdHouse', '원/㎡'], ['광역교통 부과율', 'transR', '%'], ['광역교통 경감', 'transCut', '%'], ['학교용지 요율', 'schoolR', '%'], ['과밀·미술작품 표준건축비', 'stdCrowd', '원/㎡'], ['과밀 업무·복합 기준면적', 'crowdMinO', '㎡'], ['과밀 판매 기준면적', 'crowdMinS', '㎡'], ['과밀 기초공제', 'crowdFree', '㎡'], ['과밀 기준면적까지', 'crowdLo', '%'], ['과밀 기준면적 초과', 'crowdR', '%'], ['미술작품 공동주택', 'artH', '%'], ['미술작품 비주거 2만㎡까지', 'artN', '%'], ['미술작품 비주거 초과', 'artN2', '%'], ['미술작품 국가·지자체', 'artP', '%'], ['지역난방', 'heat', '원/㎡'], ['도시가스', 'gas', '원/㎡']].forEach(([n, k, u]) => inp(n, 'chg.' + k, k === 'transCut' ? transCut(s) : v('chg.' + k), u, ciNote(s, 'chg.' + k) || ''));
  // 요율표
  ['공사비(억원)', '설계(%)', '공사비(억원)', '감리(%)'].forEach((t, i) => { const e = put(S1, 'FGHI'[i] + 4, t, { b: 1, al: 'center' }); e.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFEFEB' } }; });
  // 감리 방식이 자동이면 두 요율표를 모두 넣어 엑셀에서도 공사비에 따라 바뀌게 한다
  const auto = pub && !supOf(s) && s.ov.supervR == null, dt = designTable(s), st = supervTable(s, !auto && c.gen), sn = auto ? supervTable(s, true) : [], t0 = 5;
  dt.forEach((x, i) => { put(S1, `F${t0 + i}`, x[0], { fmt: '#,##0.#', in: 1 }); put(S1, `G${t0 + i}`, x[1 + v('grade')], { fmt: '0.00', in: 1 }); });
  st.forEach((x, i) => { put(S1, `H${t0 + i}`, x[0], { fmt: '#,##0.#', in: 1 }); put(S1, `I${t0 + i}`, x[1], { fmt: '0.00', in: 1 }); });
  put(S1, `F${t0 + dt.length}`, `${CLS[clsOf(s)]}, 설계도서 ${['기본', '중급', '상급'][v('grade')]}`, { line: false }); put(S1, `H${t0 + st.length}`, dev ? '비상주 감리' : !auto && c.gen ? `일반감리 ${CLS[clsOf(s)]}` : `전면 책임감리(${GRADE[gradeOf(s)]})`, { line: false });
  if (auto) { ['공사비(억원)', '일반감리(%)'].forEach((t, i) => { const e = put(S1, 'PQ'[i] + 4, t, { b: 1, al: 'center' }); e.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFEFEB' } }; S1.getColumn('PQ'[i]).width = 15; }); sn.forEach((x, i) => { put(S1, `P${t0 + i}`, x[0], { fmt: '#,##0.#', in: 1 }); put(S1, `Q${t0 + i}`, x[1], { fmt: '0.00', in: 1 }); }); put(S1, `P${t0 + sn.length}`, `일반감리 ${CLS[clsOf(s)]}`, { line: false }); }
  if (c.civ) { ['공사비(억원)', '건설 설계(%)'].forEach((t, i) => { const e = put(S1, 'NO'[i] + 4, t, { b: 1, al: 'center' }); e.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFEFEB' } }; S1.getColumn('NO'[i]).width = 15; }); civTable(s).forEach((x, i) => { put(S1, `N${t0 + i}`, x[0], { fmt: '#,##0.#', in: 1 }); put(S1, `O${t0 + i}`, x[1], { fmt: '0.00', in: 1 }); }); put(S1, `N${t0 + civTable(s).length}`, `${CIV[civOf(s)]}, 기본조사설계 + 실시설계`, { line: false }); }
  if (c.parts) {
    ['공사비(억원)', '시설부대비(%)', '공사비(억원)', '설계의도 구현(%)'].forEach((t, i) => { const e = put(S1, 'JKLM'[i] + 4, t, { b: 1, al: 'center' }); e.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFEFEB' } }; S1.getColumn('JKLM'[i]).width = 15; });
    [[auxTable(s), 'J', 'K'], [intTable(s), 'L', 'M']].forEach(([a, X, Y]) => a.forEach((x, i) => { put(S1, `${X}${t0 + i}`, x[0], { fmt: '#,##0.#', in: 1 }); put(S1, `${Y}${t0 + i}`, x[1], { fmt: '0.00', in: 1 }); }));
  }
  const fee = (X, Y, n, B = 'con') => { const t1 = t0 + n - 1, q = "'입력·기준'!", T = l => `${q}$${l}$${t0}:$${l}$${t1}`, x = `({${B}}/${vatOf(s) * 1e4})`, m = `MATCH(${x},${T(X)},1)`, g = (l, d) => `INDEX(${T(l)},${m}${d})`; return `IF(${x}<=${q}$${X}$${t0},${q}$${Y}$${t0},IF(${x}>=${q}$${X}$${t1},${q}$${Y}$${t1},${g(Y, '')}+(${g(Y, '+1')}-${g(Y, '')})*(${x}-${g(X, '')})/(${g(X, '+1')}-${g(X, '')})))`; };

  // ── 면적·수입 ──
  title(S2, '면적과 수입', s.fl ? '층별로 직접 넣은 면적입니다.' : '연면적은 대지면적, 용적률, 용도 비율로 계산하고 층마다 나눕니다.');
  head(S2, 4, ['층', '용도', '연면적(㎡)', '전용률(%)', '전용면적(㎡)', '분양 여부', '기준 단가', '층 비율(%)', '적용 단가', '분양수입(만원)', '연 임대료(만원)']);
  const q0 = 5, q1 = Math.max(q0, q0 + c.rows.length - 1), col = l => `$${l}$${q0}:$${l}$${q1}`;
  c.rows.forEach((x, i) => {
    const y = q0 + i, a = at(y), u = x.u, own = s.fp[`${s.sm[u] ? 's' : 'r'}${x.f}-${u}`];
    put(S2, a.A, floorNm(x.f)); put(S2, a.B, U[u]);
    if (s.fl) put(S2, a.C, x.g, { fmt: W, in: 1 }); else put(S2, a.C, F(`{area}*{far}/100*{w${u}}/100*${x.g / (c.gfaU[u] || 1)}`, x.g), { fmt: W });
    put(S2, a.D, F(`{eff${u}}`, v(`eff.${u}`)), { fmt: P2 }); put(S2, a.E, F(`${a.C}*${a.D}/100`, x.ex), { fmt: W }); put(S2, a.F, F(`{sm${u}}`, s.sm[u]), { fmt: '0' });
    put(S2, a.G, pub ? 0 : F(`IF(${a.F}=1,{sp${u}},{rp${u}})`, v(`${s.sm[u] ? 'sp' : 'rp'}.${u}`)), { fmt: '#,##0.##' });
    put(S2, a.H, x.auto / (v(`${s.sm[u] ? 'sp' : 'rp'}.${u}`) || 1) * 100 || 100, { fmt: '0.##', in: 1 });
    if (own == null) put(S2, a.I, F(`${a.G}*${a.H}/100`, x.price), { fmt: '#,##0.##' }); else put(S2, a.I, own, { fmt: '#,##0.##', in: 1 });
    put(S2, a.J, F(`IF(${a.F}=1,${a.E}*${a.I},0)`, s.sm[u] ? x.ex * x.price : 0), { fmt: W }); put(S2, a.K, F(`IF(${a.F}=1,0,${a.E}*${a.I}*12)`, s.sm[u] || pub ? 0 : x.ex * x.price * 12), { fmt: W });
  });
  let y = q1 + 3; head(S2, y, ['용도', '', '지상(㎡)', '', '지하(㎡)', '', '전용(㎡)', '', '분양수입', '법정 주차', '연 임대료']); y++;
  const y0 = y, sf = (l, u, g) => `SUMIFS(${col(l)},${col('B')},"${U[u]}"${g ? `,${col('A')},"${g}"` : ''})`;
  us.forEach(u => {
    const n = U[u], a = at(y); put(S2, a.A, n); put(S2, a.C, F(sf('C', u, '<>지하*'), c.gfaU[u]), { fmt: W, key: `gfa${u}` }); put(S2, a.E, F(sf('C', u, '지하*'), c.bsU[u]), { fmt: W, key: `bs${u}` }); put(S2, a.G, F(sf('E', u), c.exU[u]), { fmt: W, key: `ex${u}` });
    put(S2, a.I, F(`${sf('J', u)}*{sr}/100${sh && !u ? '*{hs0}' : ''}`, c.saleU[u]), { fmt: W, key: `sale${u}` });
    put(S2, a.J, F(u ? `IF({park${u}}>0,({gfa${u}}+{bs${u}})/{park${u}},0)` : `IF({units}>0,MAX({units}*{parkH},IF({hm2}>0,{ex0}/{hm2},0)),0)`, c.legalU[u]), { fmt: P2 }); put(S2, a.K, F(sh && !u ? '{ex0}*{hs1}*{rp0}*12' : pub ? '{visits}*({ticket}+{anc})/10000+{rentY}' : sf('K', u), c.grossU[u]), { fmt: W }); y++;
  });
  { const a = at(y); put(S2, a.A, '합계', { b: 1 }); for (const [l, k, x] of [['C', 'gfa', c.gfa], ['E', 'bs', c.bs], ['G', '', c.exU.reduce((m, n) => m + n, 0)], ['I', 'sale', c.sale], ['J', 'legal', c.legalU.reduce((m, n) => m + n, 0)], ['K', 'gross', c.gross]]) put(S2, a[l], F(`SUM(${l}${y0}:${l}${y - 1})`, x), { b: 1, fmt: l === 'J' ? P2 : W, key: k || undefined }); }
  y += 2;
  const line = (x, row, nm, key, f, res, fmt = W, note = '', o = {}) => { const a = at(row); put(x, a.A, nm, { b: o.b }); put(x, a.B, f, { key, fmt, b: o.b, in: o.in }); if (o.unit !== undefined) put(x, a.C, o.unit); put(x, o.unit !== undefined ? a.D : a.C, note, { line: true }); };
  [['세대수', 'units', pub ? 0 : F('IF({unit}>0,INT({ex0}/{unit}+0.000000001),0)', c.units)], ['주차 대수', 'cars', s.ov.cars == null ? F('ROUNDUP({legal}*{pk}/100-0.000000001,0)', c.cars) : s.ov.cars], ['지하 주차 면적', 'ug', F('{cars}*{car}', c.ug)], ['전체 연면적', 'tot', F('{gfa}+{bs}+{ug}', c.tot)],
    ...(pub ? [['연 이용객(명)', 'visits', s.ov.visits ?? F('({gfa}+{bs})*{vis}', c.visits)], ['대관·임대 수입', 'rentY', s.ov.rentY ?? F('({gfa}+{bs})*{rent}', c.rentY)], ['첫해 이용자 편익', 'benA', F('{visits}*{ben}/10000', c.ben)]] : []),
    ['유효 수입(공실 제외)', 'egi', F(pub ? '{gross}' : '{gross}*(1-{vac}/100)', c.egi)], ['운영비', 'opexA', pub ? s.ov.opY ?? F('({gfa}+{bs})*{op}', c.opY) : F('{egi}*{opex}/100', c.opex)], ['재산세', 'ptax', pub ? 0 : F(`IF({gross}>0,(${sh ? '({keepR}+{convR})*({gfa}+{bs})' : us.map(u => `IF({sm${u}}=1,0,{gfa${u}}+{bs${u}})`).join('+')})/({gfa}+{bs})*({con}*{tax.baseB}/100*{tax.holdB}/100+{land}*{tax.baseL}/100*{tax.holdL}/100),0)`, c.ptax)], ...(sh ? [['계속 갖는 비율', 'keepR', F(`(({gfa0}+{bs0})*({hs1}+{hs2})+${us.filter(u => u).map(u => `IF({sm${u}}=1,0,{gfa${u}}+{bs${u}})`).join('+') || 0})/({gfa}+{bs})`, c.keepR), 'r'], ['분양전환 비율', 'convR', F('({gfa0}+{bs0})*{hs3}/({gfa}+{bs})', c.convR), 'r'],
      ['계속 갖는 부분의 보증금', 'depK', F('{ex0}*({hs1}*{rd}+{hs2}*{mkt}*{jr}/100)*(1-{vac}/100)+({gross}-{ex0}*{hs1}*{rp0}*12)/12*{dep}', c.depK)], ['분양전환 부분의 보증금', 'depC', F('{ex0}*{hs3}*{mkt}*{jr}/100*(1-{vac}/100)', c.depC)], ['분양전환 수입', 'conv', F('{ex0}*{hs3}*{mkt}*{cvR}/100', c.conv)],
      ['수선유지비(계속 갖는 부분)', 'maintK', F('{con}*{maint}/100*{keepR}', c.maintK)], ['수선유지비(분양전환 부분)', 'maintC', F('{con}*{maint}/100*{convR}', c.maintC)]] : []),
    [dev ? '순임대수익(NOI)' : '첫해 운영수지', 'noi', F('{egi}-{opexA}-{ptax}-{maintK}-{maintC}', c.noi)], ...(dev ? [['임대 자산가치', 'value', F('IF({cap}>0,MAX({noi},0)/({cap}/100),0)', c.value)]] : [['운영 종료 때 잔존가치', 'landEnd', F(sh ? '{land}*{keepR}*{landRes}/100*(1+{landUp}/100)^({T}/4)' : `{land}*{landRes}/100+{${c.mix ? 'bld' : 'con'}}*{res}/100`, c.landEnd)]]), ['보증금', 'depA', pub ? 0 : F(sh ? '{depK}+{depC}' : '{gross}/12*{dep}', c.dep)],
  ].forEach(([n, k, f, z]) => { const a = at(y); put(S2, a.A, n); put(S2, a.B, ''); put(S2, a.C, f, { fmt: z ? '0.0000' : W, key: k, in: typeof f === 'number' }); y++; });

  // ── 사업비 ──
  title(S3, '사업비', '금액은 만원입니다. 부담금의 적용 칸을 1이나 0으로 바꾸면 넣거나 뺄 수 있습니다.');
  y = 4; head(S3, y++, ['항목', '금액(만원)', '요율(%)', '산식']);
  const cost = (n, k, f, note, rate) => { const a = at(y); put(S3, a.A, n); put(S3, a.B, f, { fmt: W, key: k, in: typeof f === 'number' }); put(S3, a.C, rate ? rate[1] : '', { fmt: P2, key: rate?.[0], in: typeof rate?.[1] === 'number' }); put(S3, a.D, note); y++; };
  const c0 = y, BL = c.mix ? 'bld' : 'con';
  cost('토지비', 'land', F('{area}*{landP}', c.land), '대지면적 × 단가'); cost('토지 취득세', 'taxL', F('{land}*{tax.land}/100', c.tax), '토지비 × 세율');
  cost('지상 공사비', 'conA', F(us.map(u => `{gfa${u}}*{cu${u}}`).join('+'), c.bld - c.conB), '용도별 연면적 × 단가'); cost('지하 공사비', 'conB', F('({ug}+{bs})*{cb}', c.conB), '지하 면적 × 단가');
  if (c.civ) cost('건설공사비', 'civ', F('{civE}*10000', c.civ), '직접 입력'); if (c.exh) cost('전시공사비', 'exh', F('{exhE}*10000', c.exh), '직접 입력(전시 설계 포함)');
  cost(c.civ ? '건축 설계비' : '설계비', 'designB', F(`{${BL}}*{designR}/100`, c.designB), dev || sh ? '공사비 × 대가요율(직선보간)' : '공사비 × 대가요율(부가세 뺀 공사비 구간, 직선보간)', ['designR', s.ov.designR ?? F(fee('F', 'G', dt.length, BL), c.designR)]); if (c.civ) cost('건설공사 설계비', 'designC', F('{civ}*{civR}/100', c.designC), '건설공사비 × 요율(부가세 뺀 공사비 구간, 직선보간)', ['civR', F(fee('N', 'O', civTable(s).length, 'civ'), c.civR)]); cost('감리비', 'superv', F('{con}*{supervR}/100', c.superv), dev || sh ? '공사비 × 대가요율(직선보간)' : '공사비 × 대가요율(부가세 뺀 공사비 구간, 직선보간)', ['supervR', s.ov.supervR ?? F(auto ? `IF({con}/11000<{genMax},${fee('P', 'Q', sn.length)},${fee('H', 'I', st.length)})` : fee('H', 'I', st.length), c.supervR)]);
  if (sh) cost('일반관리·판매·인건비', 'mgmt', F('({land}+{con}+{DSG}+{superv})*({mg}+{ms}+{ml})/100', c.mgmt), '토지, 공사, 설계, 감리의 합계 × 비율'); cost('예비비', 'contA', F(dev ? '{con}*{cont}/100' : `({land}+{con}+{DSG}+{superv}+{pmA}+{mgmt}${pub ? '+{demoA}' : ''})*{cont}/100`, c.cont), dev ? '공사비 × 비율' : '위 비용의 합계 × 비율'); 
  if (c.parts) {
    const [a1, a2, a3, a4] = c.parts.map(x => x[2]), T = '공사비 × 요율(부가세 뺀 공사비 구간, 직선보간)';
    cost('조사설계비', 'svyA', F(`{${BL}}*{svy}/100`, a1), c.mix ? '건축공사비 × 비율' : '공사비 × 비율'); cost('시설부대비', 'auxA', F('{con}*{auxR}/100', a2), T, ['auxR', s.ov.auxR ?? F(fee('J', 'K', auxTable(s).length), c.auxR)]);
    cost('설계의도 구현 대가', 'intA', F('{designB}*{intR}/100', a3), '설계비 × 요율. 설계비(부가세 제외)가 기준보다 적으면 0', ['intR', s.ov.intR ?? F(`IF({designB}/1.1>={intMin},${fee('L', 'M', intTable(s).length, BL)},0)`, c.intR)]); cost('설계공모 보상', 'cmpA', F('MIN({designB}*{cmp}/100,{cmpMax})', a4), '설계비 × 비율, 한도까지');
  } else cost('사업관리·부대비', 'pmA', F('{con}*{pm}/100', c.pm), '공사비 × 비율');
  if (pub) cost('철거비', 'demoA', F('{dem}*({demC}+{demD})*{demJ}/100', c.demo), '철거할 연면적 × (철거비 + 철거설계비) × 보정률');
  cost('분양 경비', 'sellA', F('{sale}*{sell}/100', c.sell), '분양수입 × 비율'); cost('부담금과 건물 취득세', 'chg', F('{chgMid}+{chgEnd}', c.chg), '아래 표의 합계');
  { const a = at(y); put(S3, a.A, '금융비용 전 사업비', { b: 1 }); put(S3, a.B, F(`SUM(B${c0}:B${y - 1})`, c.base), { fmt: W, key: 'base', b: 1 }); y++; }
  cost('금융비용', 'fin', F('{finSum}', c.fin), '준공까지 이자와 대출 수수료');
  { const a = at(y); put(S3, a.A, '총사업비', { b: 1 }); put(S3, a.B, F('{base}+{fin}', c.cost), { fmt: W, key: 'cost', b: 1 }); y += 2; }
  if (c.parts) cost('조사·부대·공모비 합계', 'pmA', F('{svyA}+{auxA}+{intA}+{cmpA}', c.pm), '위 네 항목의 합계');
  if (c.mix) cost('건축공사비 합계', 'bld', F('{conA}+{conB}', c.bld), '건축 설계비와 조사설계비의 기준'); cost('공사비 합계', 'con', F(c.mix ? `{bld}${c.civ ? '+{civ}' : ''}${c.exh ? '+{exh}' : ''}` : '{conA}+{conB}', c.con), c.mix ? '감리비와 시설부대비의 기준' : '요율을 곱하는 기준');
  if (!dev) cost('보조금', 'grantA', F(sh ? '{units}*{grant}' : '{base}*MIN(100,{grant})/100', c.grant), sh ? '세대수 × 단가' : '사업비 × 비율. 경제성에는 넣지 않음'); cost('조달할 사업비', 'need', F(sh ? 'MAX(0,{base}-{grantA})' : '{base}', c.need), '');
  y++; head(S3, y++, ['부담금', '금액(만원)', '적용(1/0)', '산식과 근거']);
  const N = '({gfa}+{bs}-{gfa0}-{bs0})', off = '({gfa1}+{bs1}+{gfa2}+{bs2})', M = 'IF({gfa1}+{bs1}>{gfa2}+{bs2},{chg.crowdMinS},{chg.crowdMinO})', un = '{chg.stdCrowd}/10000';
  const sew = `((${us.map(u => `({gfa${u}}+{bs${u}})*{sew${u}}`).join('+')})/1000)`, isCrowd = `AND(${off}>MAX({gfa0}+{bs0},{gfa3}+{bs3},{gfa4}+{bs4}),{tot}>=${M})`;
  const FX = {
    build: ['({con}+{DSG}+{superv})*{tax.build}/100', pub ? '0' : '1'], sewer: [`${sew}*{chg.sewer}/10000`, `IF(${sew}>=10,1,0)`], water: ['{tot}*{chg.water}/10000', '1'],
    trans: ['{gfa0}*{chg.stdHouse}/10000*{chg.transR}/100*(1-{chg.transCut}/100)', 'IF({units}>=20,1,0)'], school: ['IF({sr}>0,{sale0}/({sr}/100),0)*{chg.schoolR}/100', `IF(AND({sm0}=1,${sh ? 'ROUND({units}*{hs0},0)' : '{units}'}>=300),1,0)`],
    crowd: [`IF(${isCrowd},IF({ug}+{chg.crowdFree}>${M},MAX(0,{tot}-{ug}-{chg.crowdFree})*{chg.crowdR},(${M}-{ug}-{chg.crowdFree})*{chg.crowdLo}+MAX(0,{tot}-${M})*{chg.crowdR})/100*${un},0)`, `IF(${isCrowd},1,0)`],
    art: [pub ? `({gfa}+{bs})*{chg.artP}/100*${un}` : `(({gfa0}+{bs0})*{chg.artH}+MIN(${N},20000)*{chg.artN}+MAX(0,${N}-20000)*{chg.artN2})/100*${un}`, 'IF({gfa}+{bs}>=10000,1,0)'], heat: ['{gfa}*{chg.heat}/10000', '0'], gas: ['{gfa}*{chg.gas}/10000', '0'], dev: ['0', '0'],
  };
  const g0 = y;
  c.charges.forEach(x => {
    const a = at(y), [f, on] = FX[x.id], ov = s.ch[x.id]?.on;
    put(S3, a.A, x.nm); put(S3, a.C, ov == null && on.length > 1 ? F(on, x.on ? 1 : 0) : x.on ? 1 : 0, { fmt: '0', in: ov != null || on.length === 1 });
    put(S3, a.B, x.edited ? F(`${a.C}*${s.ch[x.id].amt}`, x.val) : F(`${a.C}*(${f})`, x.val), { fmt: W, in: x.edited, key: x.id === 'build' ? 'chgEnd' : undefined }); put(S3, a.D, `${x.law}. ${x.edited ? '직접 넣은 금액' : x.why}`); y++;
  });
  put(S3, `A${y}`, '건물 취득세를 뺀 부담금', { b: 1 }); put(S3, `B${y}`, F(`SUM(B${g0 + 1}:B${y - 1})`, c.chgMid), { fmt: W, key: 'chgMid', b: 1 });

  // ── 현금흐름 ──
  title(S4, '현금흐름(3개월 단위, 만원)', '자기자본을 먼저 쓰고 모자라면 대출을 받습니다. 준공 뒤에는 대출을 갚고 남는 돈을 자기자본에 돌려줍니다.');
  [['착공 전 기간', 'Tp', F(`ROUND(MIN(${LIM.mon},{pre})/3,0)`, c.pre)], ['공사 기간', 'Tn', F(`MAX(1,ROUND(MIN(${LIM.mon},{mon})/3,0))`, c.n)], ['준공 시점', 'T0', F('{Tp}+{Tn}', c.T0)], ['운영 연수', 'H', F(`IF(${pub ? '1' : sh ? '{gross}+{depA}' : '{gross}'}>0,ROUND(MIN(${LIM.hold},{hold}),0),0)`, c.H)], ['마지막 시점', 'T', F('{T0}+4*{H}', c.T)], ['자기자본', 'own', F('{need}*MIN(100,{eq})/100', c.own)], ['임대료 상승 주기', 'per', F('MAX(1,ROUND({growY},0))', Math.max(1, Math.round(v('growY'))))], ...(sh ? [['분양전환 시점', 'Tc', F('{T0}+4*MIN({H},ROUND({cv},0))', c.Tc)]] : [])].forEach(([n, k, f], i) => { const l = 'ACEGIKMO'[i], m = 'BDFHJLNP'[i]; put(S4, l + 3, n); put(S4, m + 3, f, { fmt: W, key: k }); });
  const h = 5, a0 = 6, rows = Math.max(c.T + 25, 60), a1 = a0 + rows - 1;
  head(S4, h, ['분기', '분양수입', pub ? '운영수입' : '임대수입', '보증금', dev ? '자산 매각' : '잔존가치', '사업비', '운영비용', '유입', '유출', '이자', '대출 수수료', '순현금', '자기자본 투입', '대출 잔액', '현금 잔액', '자기자본 회수', '자기자본 흐름', ...(sh ? ['보조금·분양전환'] : pub ? ['이용자 편익', '편익 뺀 순현금'] : [])]);
  for (let t = 0; t < rows; t++) {
    const i = a0 + t, a = at(i), z = c.flow[t] || {}, pv = l => (t ? l + (i - 1) : '0'), b = `AND(${a.A}>{Tp},${a.A}<={T0})`, op = `AND(${a.A}>{T0},${a.A}<={T})`, gw = (k, d) => `(1+{${k}}/100)^INT(INT((${a.A}-{T0}-${d})/4)/{per})`, up = gw('grow', 1), upC = dev ? up : gw('growC', 1), q = sh ? `*(1+{infl}/100)^(${a.A}/4)` : '', ext = dev ? '' : `+${a.R}`;
    const c1 = (l, f, x) => put(S4, a[l], F(f, x ?? 0), { fmt: W });
    put(S4, a.A, t, { fmt: '0', al: 'center' });
    c1('B', `{sale}*(IF(${a.A}={Tp},${SALE_IN[0]},0)+IF(${b},${SALE_IN[1]}/{Tn},0)+IF(${a.A}={T0},${SALE_IN[2]},0))${q}`, z.saleIn); c1('C', `IF(${op},{egi}/4*${up},0)${q}`, z.rentIn); c1('D', sh ? `IF({H}>0,IF(${a.A}={T0},{depA},0)+IF(${op},{depK}*(${up}-IF(${a.A}>{T0}+1,${gw('grow', 2)},1)),0)-IF(${a.A}={Tc},{depC},0)-IF(${a.A}={T},{depK}*${up},0),0)${q}` : `IF({H}>0,IF(${a.A}={T0},{depA},0)-IF(${a.A}={T},{depA},0),0)`, z.depIn); c1('E', !dev ? `IF(${a.A}={T},{landEnd},0)${q}` : `IF(${a.A}={T},{value}*IF({H}>0,(1+{grow}/100)^INT({H}/{per}),1),0)`, z.exit);
    c1('F', `(IF(${a.A}=0,{land}+{taxL},0)+IF(${a.A}<={Tp},{DSG}/({Tp}+1),0)+IF(${b},({con}+{superv}+{contA})/{Tn},0)+IF(${a.A}<={T0},({pmA}+{mgmt})/({T0}+1),0)+IF(${a.A}={Tp},{chgMid}${pub ? '+{demoA}' : ''},0)+IF(${a.A}={T0},{chgEnd},0))${q}+${a.B}*{sell}/100`, z.dev); c1('G', `IF(${op},({opexA}+{ptax}+{maintK}${sh ? `+IF(${a.A}<={Tc},{maintC},0)` : ''})/4*${upC},0)${q}`, z.rentOut);
    c1('H', `${a.B}+${a.C}+${a.E}+MAX(${a.D},0)${ext}`, z.inn); c1('I', `${a.F}+${a.G}+MAX(-${a.D},0)`, z.out); c1('J', `IF(${a.A}<={T},${pv('N')}*{rate}/400,0)`, z.int); c1('K', `IF(${a.A}={Tp},({need}-{own})*{fee}/100,0)`, z.fee); c1('L', `${a.H}-${a.I}`, z.net);
    if (sh) c1('R', `(IF(${b},{grantA}/{Tn},0)+IF(AND({H}>0,${a.A}={Tc}),{conv},0))${q}`, z.ext); if (pub) { c1('R', `IF(${op},{benA}/4*${up},0)`, z.bn); c1('S', `${a.L}-${a.R}`, (z.net ?? 0) - (z.bn ?? 0)); }
    const X = `(${a.I}+${a.J}+${a.K}-${a.H}${pub ? ext : ''})`, used = t ? `SUM(M$${a0}:M${i - 1})` : '0';
    c1('M', `IF(${a.A}>{T},0,${pub ? `IF(${a.A}>{T0},MAX(${X},0)-MIN(${pv('O')},MAX(${X},0)),` : ''}MIN({own}-${used},MAX(${X},0)-MIN(${pv('O')},MAX(${X},0))))${pub ? ')' : ''}`, z.eq); c1('N', `IF(${a.A}>{T},0,${pv('N')}+MAX(${X},0)-MIN(${pv('O')},MAX(${X},0))-${a.M}-MIN(${pv('N')},MAX(-${X},0)))`, z.debt);
    const cash = `(${pv('O')}+MAX(-${X},0)-MIN(${pv('N')},MAX(-${X},0))-MIN(${pv('O')},MAX(${X},0)))`;
    c1('P', `IF(${a.A}>{T},0,IF(${a.A}={T},${cash}-${a.N},IF(AND(${a.A}>={T0},${a.N}<0.000001),${cash},0)))`, z.dist); c1('O', `IF(OR(${a.A}>={T},AND(${a.A}>={T0},${a.N}<0.000001)),0,${cash})`, z.cash); c1('Q', `${a.P}-${a.M}`, z.ecf);
  }
  const g = l => `'현금흐름'!$${l}$${a0}:$${l}$${a1}`;
  R.finSum = null;
  S4.views = [{ state: 'frozen', xSplit: 1, ySplit: h, showGridLines: false }];

  // ── 민감도 ──
  const PV = (x, dr = '{dr}') => `SUMPRODUCT(${x}/((1+${dr}/100)${sh ? '*(1+{infl}/100)' : ''})^(${g('A')}/4))`;
  if (dev) {
  title(S5, 'NOI 민감도', '준공 시점의 임대 자산가치(만원)입니다.');
  const caps = [-1, -0.5, 0, 0.5, 1]; head(S5, 4, ['NOI 변화', 'NOI', '', '', '', '', '']); put(S5, 'A5', '환원율(%)'); put(S5, 'B5', '');
  caps.forEach((x, i) => put(S5, 'CDEFG'[i] + 5, F(`{cap}+${x}`, v('cap') + x), { fmt: '0.00', b: 1 }));
  [-0.2, -0.1, 0, 0.1, 0.2].forEach((x, j) => { const i = 6 + j; put(S5, `A${i}`, x, { fmt: '+0%;-0%;0%', in: 1 }); put(S5, `B${i}`, F(`{noi}*(1+A${i})`, c.noi * (1 + x)), { fmt: W }); caps.forEach((k, m) => { const l = 'CDEFG'[m], cp = v('cap') + k; put(S5, l + i, F(`IF(${l}$5>0,$B${i}/(${l}$5/100),0)`, cp > 0 ? c.noi * (1 + x) / cp * 100 : 0), { fmt: W }); }); });
  } else {
    title(S5, '할인율 민감도', '현금흐름은 그대로 두고 할인율만 바꾼 값입니다. 금액은 만원입니다.'); head(S5, 4, ['할인율(%)', '유입 현재가치', '유출 현재가치', 'NPV', 'B/C']);
    [-1, -0.5, 0, 0.5, 1].forEach((x, i) => { const y = 5 + i, k = calc(s, { dr: x }); put(S5, 'A' + y, F(`MAX(0,{dr}+${x})`, Math.max(0, v('dr') + x)), { fmt: '0.0' }); put(S5, 'B' + y, F(PV(g('H'), `$A${y}`), k.pvB), { fmt: W }); put(S5, 'C' + y, F(PV(g('I'), `$A${y}`), k.pvC), { fmt: W }); put(S5, 'D' + y, F(`B${y}-C${y}`, k.npv), { fmt: W }); put(S5, 'E' + y, F(`IF(C${y}>0,B${y}/C${y},0)`, k.bc), { fmt: '0.000' }); });
  }

  const IR = l => `IF(SUM(${g(l)})<0,"회수 못 함",IFERROR(((1+IRR(${g(l)},0.02))^4-1)*100,"계산 불가"))`, irT = (x, f) => x ?? (sum(c.flow.map(f)) < 0 ? '회수 못 함' : '계산 불가');
  // ── 결과표 ──
  title(S0, `${s.nm || '사업성 검토'} 최종 결과표`, `${new Date().toLocaleDateString('ko-KR')} 작성. 금액은 만원이고 ${dev ? '부가가치세, 법인세, 종합부동산세는 넣지 않았습니다.' : '공사비 단가에는 부가가치세가 들어 있습니다.'}`);
  put(S0, 'A3', `${OWN[kindOf(s).own]} ${kindOf(s).nm}`, { line: false });
  y = 4; const sec = t => { head(S0, y, [t, '', '']); y++; }, res = (n, k, f, x, fmt = W, note = '', b) => { line(S0, y, n, k, F(f, x), x, fmt, note, { b }); y++; };
  sec('판정'); put(S0, `A${y}`, '판정', { b: 1 }); put(S0, `B${y}`, !dev ? F(`IF({npv}>=0,"${VD[md][0]}",IF({bc}>=0.9,"보완 필요","${VD[md][1]}"))`, c.npv >= 0 ? VD[md][0] : c.bc >= 0.9 ? '보완 필요' : VD[md][1]) : F('IF({mg}<0,"어려움",IF(AND({mg}>={goal},{npv}>=0),"사업 가능","조건부"))', c.mg < 0 ? '어려움' : c.mg >= v('goal') && c.npv >= 0 ? '사업 가능' : '조건부'), { b: 1 }); put(S0, `C${y}`, dev ? '이익률이 목표 이상이고 NPV가 0 이상이면 사업 가능' : 'NPV가 0 이상이면 충족, B/C 0.9 이상이면 보완 필요'); y++;
  if (dev) { res('이익', 'profit', '{all}-{cost}', c.profit, W, '수입 − 총사업비', 1); res('이익률(%)', 'mg', 'IF({cost}>0,{profit}/{cost}*100,0)', c.mg, P2, '이익 ÷ 총사업비'); } res('B/C', 'bc', `IF({pvC}>0,{pvB}/{pvC},0)`, c.bc, '0.000', '편익 현재가치 ÷ 비용 현재가치'); res('NPV', 'npv', '{pvB}-{pvC}', c.npv);
  res('IRR(연, %)', 'irr', IR('L'), irT(c.irr, x => x.net), P2, '이자를 빼지 않은 사업 전체'); if (pub) { res('재무 NPV', '', `{npv}-${PV(g('R'))}`, c.npvF, W, '이용자 편익 제외'); res('재무 IRR(연, %)', '', IR('S'), irT(c.irrF, x => x.net - x.bn), P2); } else res('자기자본 수익률(연, %)', 'eirr', IR('Q'), irT(c.eirr, x => x.ecf), P2, '이자를 반영한 자기자본');
  if (dev) {
  y++; sec('수입'); us.forEach(u => res(`${U[u]} 분양`, '', `{sale${u}}`, c.saleU[u])); res('임대 자산가치', '', '{value}', c.value, W, 'NOI ÷ 환원율'); res('수입 합계', 'all', '{sale}+{value}', c.all, W, '', 1);
  } else {
    y++; sec(pub ? '편익의 현재가치' : '수입의 현재가치'); const p = c.pvp;
    if (sh) { res('분양수입', '', PV(g('B')), p.sale); res('보증금 받기', '', PV(`(${g('D')}>0)*${g('D')}`), p.dep); res('보조금·분양전환', '', PV(g('R')), p.gr + p.cv); }
    res(pub ? '운영수입' : '임대료', '', PV(g('C')), p.rent); if (pub) res('이용자 편익', '', PV(g('R')), p.ben); res('잔존가치', '', PV(g('E')), p.exit); res('합계', '', '{pvB}', c.pvB, W, '', 1);
    y++; sec('비용의 현재가치'); res('토지와 건설 사업비', '', PV(g('F')), p.land + p.dev, W, '이자 제외'); res('운영비', '', PV(g('G')), p.op); if (sh) res('보증금 돌려주기', '', PV(`(${g('D')}<0)*-${g('D')}`), p.back); res('합계', '', '{pvC}', c.pvC, W, '', 1);
  }
  y++; sec('총사업비'); [['토지비와 취득세', '{land}+{taxL}', c.land + c.tax], ['공사비와 예비비', '{con}+{contA}', c.con + c.cont], ['설계비·감리비', '{DSG}+{superv}', c.design + c.superv], [pub ? '조사·부대·공모비, 철거비' : '사업관리·분양 경비', pub ? '{pmA}+{demoA}' : '{pmA}+{mgmt}+{sellA}', c.pm + c.mgmt + c.sell + c.demo], ['부담금과 건물 취득세', '{chg}', c.chg], ['금융비용', '{fin}', c.fin]].forEach(([n, f, x]) => res(n, '', f, x)); res('총사업비 합계', '', '{cost}', c.cost, W, '', 1);
  y++; sec('규모'); [['대지면적(㎡)', '{area}', s.area], ['용적률(%)', '{far}', c.far], ['지상 연면적(㎡)', '{gfa}', c.gfa], ['지하 연면적(㎡)', '{bs}+{ug}', c.bs + c.ug], ['세대수', '{units}', c.units], ['주차 대수', '{cars}', c.cars]].forEach(([n, f, x]) => res(n, '', f, x));
  y++; sec('자금과 운영'); [[dev ? '순임대수익(NOI)' : '첫해 운영수지', '{noi}', c.noi], ...(pub ? [['연 이용객(명)', '{visits}', c.visits]] : []), ['자기자본', '{own}', c.own], ['최대 대출', `MAX(${g('N')})`, c.peak]].forEach(([n, f, x]) => res(n, '', f, x)); res('편익 현재가치', 'pvB', PV(g('H')), c.pvB); res('비용 현재가치', 'pvC', PV(g('I')), c.pvC);
  put(S0, `A${y}`, '표 길이 확인'); put(S0, `B${y}`, F(`IF({T}<=${rows - 1},"정상","기간이 표보다 깁니다")`, '정상')); put(S0, `C${y}`, '기간을 크게 늘리면 앱에서 다시 내보내세요');

  // 준공까지의 이자와 수수료
  const fin = `SUMIFS(${g('J')},${g('A')},"<="&{T0})+SUM(${g('K')})`;
  const fill = f => f.replaceAll('{DSG}', c.civ ? '({designB}+{designC})' : '{designB}').replace(/\{([\w.]+)\}/g, (_, k) => { if (k === 'finSum') return fill(fin); if (!R[k] && ZERO.test(k)) return '0'; if (!R[k]) throw new Error('엑셀 산식에 없는 이름: ' + k); return R[k]; });
  for (const [e, x] of late) e.value = { formula: fill(x.f), result: x.r };
  return wb.xlsx.writeBuffer();
}
