// 도시개발사업의 산식 연동 엑셀. 붉은 글씨가 입력값이고 나머지는 산식이다. 금액은 만원, 면적은 ㎡.
import { ciNote } from './levy.js';
import { csNote } from './price.js';
import ExcelJS from 'exceljs';
import { U, calc, val, sum, verdict, SALE_IN } from './engine.js';
import { HOW, LOT, WAY, heldOf, howNm, lotNm, lotLegal, udLegal, udTitle } from './ud.js';

const FONT = '맑은 고딕', W = '#,##0', P2 = '#,##0.00', LINE = { style: 'thin', color: { argb: 'FFBFBFBF' } }, GREY = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFEFEB' } };
export async function buildUd(s) {
  const c = calc(s), v = k => val(s, k), pub = c.md === 'udp', rp = c.rep, Hd = heldOf(s), wb = new ExcelJS.Workbook(), R = {}, late = []; wb.calcProperties.fullCalcOnLoad = true;
  const sheet = (n, w) => { const x = wb.addWorksheet(n, { views: [{ showGridLines: false }], pageSetup: { paperSize: 9, orientation: w.length > 6 ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } }); x.columns = w.map(width => ({ width })); return x; };
  const F = (f, r) => ({ f, r }), abs = a => a.replace(/([A-Z]+)(\d+)/, '$$$1$$$2');
  const put = (x, a, y, o = {}) => { const e = x.getCell(a), isF = y && typeof y === 'object'; if (isF) late.push([e, y]); else e.value = y ?? ''; e.font = { name: FONT, size: 10, bold: !!o.b, color: { argb: o.in ? 'FFC00000' : 'FF111111' } }; if (o.fmt) e.numFmt = o.fmt; e.alignment = { vertical: 'middle', horizontal: o.al || (isF || typeof y === 'number' ? 'right' : 'left'), wrapText: !!o.wrap }; if (o.line !== false) e.border = { bottom: LINE }; if (o.key) R[o.key] = `'${x.name}'!${abs(a)}`; return e; };
  const title = (x, t, n) => { put(x, 'A1', t, { line: false }).font = { name: FONT, size: 15, bold: true }; put(x, 'A2', n, { line: false }).font = { name: FONT, size: 9, color: { argb: 'FF666666' } }; };
  const col = i => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26);
  const row = (x, r, arr, o = {}) => arr.forEach((y, i) => { const [q, p] = Array.isArray(y) ? y : [y, {}]; const e = put(x, col(i) + r, q, { ...(typeof q === 'number' || (q && typeof q === 'object') ? { fmt: W } : {}), ...o, ...p }); if (o.head) { e.fill = GREY; e.alignment = { vertical: 'middle', horizontal: i ? 'center' : 'left', wrapText: true }; e.border = { top: { style: 'medium' }, bottom: LINE }; } });
  const head = (x, r, arr) => row(x, r, arr, { b: 1, head: 1 });
  const S0 = sheet('결과표', [32, 18, 46]), S1 = sheet('입력·기준', [34, 16, 14, 44]), S2 = sheet('토지이용계획', [26, 12, 16, 16, 40]), S3 = sheet('세대유형', [24, 12, 12, 10, 14, 14, 14, 16, 16]), S4 = sheet('용지별 규모', [24, 13, 11, 11, ...U.map(() => 13), 13, 12, 11, 11]), S5 = sheet('용지별 사업성', [24, 12, 13, 13, 15, 15, 14, 14, 14, 14, 14, 14, 14, 15, 15, 15]), SR = rp ? sheet('환지계획', [26, 14, 13, 14, 14, 14, 18, 18, 18]) : null, S6 = sheet('조성비·부담금', [32, 18, 54]), S7 = sheet('법정 기준', [24, 15, 15, 14, 52]), S8 = sheet('현금흐름', [8, ...Array(18).fill(13)]);

  // ── 입력·기준 ──
  title(S1, '입력과 기준', '붉은 글씨를 고치면 모든 시트가 다시 계산됩니다. 금액은 만원, 면적은 ㎡입니다.'); let r = 4;
  const grp = t => head(S1, r++, [t, '값', '단위', '비고']), inp = (n, key, x, u, note = '') => { row(S1, r, [n, [x, { in: typeof x === 'number', key, fmt: '#,##0.###' }], u, note]); r++; };
  grp('구역'); inp('구역 면적', 'area', s.area, '㎡'); inp(rp ? '조성 전 땅값' : '토지 매입 단가', 'landP', s.land, '만원/㎡'); if (rp) { row(S1, r++, ['토지 확보', WAY.rep, '', '사업비는 체비지로 충당']); inp('시행자가 사들이는 땅', 'ownR', Hd.own * 100, '구역 %'); inp('무상귀속되는 기존 공공용지', 'oldR', Hd.old * 100, '구역 %'); inp('시행 이윤', 'repM', v('repM'), '사업비 %'); } inp('세대당 인구', 'pph', v('pph'), '명'); inp('공원·녹지 1인당', 'grn1', c.rule[1], '㎡', '도시공원법 시행규칙 별표 2'); inp('공원·녹지 비율', 'grn2', c.rule[2], '%', '두 기준 가운데 큰 쪽'); inp('노외주차장 비율', 'lotpk', v('lotpk'), '%', '서울시 주차장 조례 제17조');
  r++; grp('조성비'); [['조성공사비', 'dev', '만원/㎡'], ['조사·설계·관리', 'soft', '조성비 %'], ['예비비', 'cont', '%'], ['보상 부대비·이주대책', 'comp', '토지비 %'], ['구역 밖 시설 등', 'extra', '만원'], ['토지 취득세', 'tax.land', '%']].forEach(([n, k, u]) => inp(n, k, v(k), u));
  r++; grp('건축비'); U.forEach((n, u) => inp(`${n} 공사비`, 'cu' + u, v('cu.' + u), '만원/㎡', csNote(s, [u]) || '')); [['지하 공사비', 'cb', '만원/㎡'], ['1대당 지하면적', 'car', '㎡'], ['사업관리·부대비', 'pm', '%'], ['분양 경비', 'sell', '%'], ['매각·분양률', 'sr', '%']].forEach(([n, k, u]) => inp(n, k, v(k), u)); U.forEach((n, u) => inp(`${n} 전용률`, 'eff' + u, v('eff.' + u), '%'));
  r++; grp('광역교통시설부담금과 개발부담금'); inp('표준개발비', 'stdDev', v('stdDev'), '원/㎡', ciNote(s, 'stdDev') || ''); inp('부과율', 'tR', c.tR, '%'); inp('경감률', 'tCut', c.tCut, '%'); inp('개발부담금 부담률', 'levyR', v('levy'), '%');
  r++; grp('일정·자금'); inp('구역 지정·보상', 'pre', c.pre * 3, '개월', '3개월 단위'); inp('조성공사', 'monD', c.n1 * 3, '개월'); inp('건축공사', 'mon', c.n2 * 3, '개월', '직접 개발하는 용지가 없으면 0'); [['자기자본 비율', 'eq', '%'], ['금리', 'rate', '%'], ['수수료', 'fee', '%'], ['할인율', 'dr', '%'], ...(pub ? [] : [['목표 이익률', 'goal', '%']])].forEach(([n, k, u]) => inp(n, k, v(k), u));
  [['T0a', 'ROUND({pre}/3,0)', c.pre], ['N1', 'MAX(1,ROUND({monD}/3,0))', c.n1], ['T1', '{T0a}+{N1}', c.T1], ['N2', 'ROUND({mon}/3,0)', c.n2], ['T0', '{T1}+{N2}', c.T0]].forEach(([k, q, x], i) => { row(S1, r, [['보상까지(분기)', '조성 기간(분기)', '조성 준공(분기)', '건축 기간(분기)', '끝나는 시점(분기)'][i], [F(q, x), { key: k }], '분기', '']); r++; });

  // ── 토지이용계획 ──
  title(S2, '토지이용계획', '면적은 구역 면적에 비율을 곱합니다.'); head(S2, 4, ['구분', '비율(%)', '면적(㎡)', '처리', '비고']); let y = 5; const lu0 = y;
  [['도로', c.inf.road, 'road'], ['공원·녹지', c.inf.park, 'park'], ['노외주차장', c.inf.pk, 'pk'], ['그 밖의 시설', c.inf.etc, 'etc']].forEach(([n, x, k]) => { row(S2, y, [n, [x, { in: 1, fmt: '0.00##', key: 'r_' + k }], [F(`{area}*B${y}/100`, s.area * x / 100), { key: 'a_' + k }], '기반시설', '']); y++; });
  c.lots.forEach((x, i) => { row(S2, y, [lotNm(x.l), [x.l.r, { in: 1, fmt: '0.00##' }], [F(`{area}*B${y}/100`, x.A), { key: 'A' + i }], howNm(x), LOT[x.l.t].nm + ', ' + x.zone.nm]); y++; });
  row(S2, y, ['합계', [F(`SUM(B${lu0}:B${y - 1})`, c.inf.sum + sum(c.lots.map(x => x.l.r))), { fmt: P2 }], F(`SUM(C${lu0}:C${y - 1})`, s.area * (c.inf.sum + sum(c.lots.map(x => x.l.r))) / 100), '', '100%가 되어야 합니다'], { b: 1 });

  // ── 세대유형 ──
  title(S3, '세대유형', '세대수를 고치면 연면적, 분양수입, 인구와 공원 기준이 바뀝니다. 임대는 공공에 넘기는 값입니다.'); head(S3, 4, ['용지', '전용(㎡)', '세대수', '공급', '전용면적(㎡)', '인구(명)', '단가(만원/㎡)', '분양·인수 금액(만원)', '비고']); y = 5;
  c.lots.forEach((x, i) => { const a = y; if (x.l.t === 'house') { row(S3, y, [lotNm(x.l), '', [x.units, { in: 1 }], '단독', '', F(`C${y}*{pph}`, x.units * v('pph')), '', '', '한 필지에 1세대']); R['n' + i] = `'세대유형'!$C$${y}`; y++; return; }
    x.ty.forEach(t => { const p = t.k ? x.l.spR ?? v('spR') : x.l.sp[0] ?? v('sp.0'), sold = x.how === 'build'; row(S3, y, [lotNm(x.l), [t.a, { in: 1, fmt: '0.##' }], [t.n, { in: 1 }], t.k ? '임대' : '분양', F(`B${y}*C${y}`, t.a * t.n), F(`C${y}*{pph}`, t.n * v('pph')), sold ? [p, { in: 1 }] : '', sold ? F(`E${y}*G${y}*{sr}/100`, t.a * t.n * p * v('sr') / 100) : '', sold ? '' : '용지로 매각']); y++; });
    if (y > a) { R['n' + i] = `SUM('세대유형'!$C$${a}:$C$${y - 1})`; R['ex' + i] = `SUM('세대유형'!$E$${a}:$E$${y - 1})`; R['hs' + i] = `SUM('세대유형'!$H$${a}:$H$${y - 1})`; R['rx' + i] = `SUMIF('세대유형'!$D$${a}:$D$${y - 1},"임대",'세대유형'!$E$${a}:$E$${y - 1})`; } });
  row(S3, y, ['합계', '', [y > 5 ? F(`SUM(C5:C${y - 1})`, c.units) : 0, { key: 'units' }], '', '', [y > 5 ? F(`ROUND(C${y}*{pph},0)`, c.pop) : 0, { key: 'pop' }], '', '', ''], { b: 1 });

  // ── 용지별 규모 ──
  title(S4, '용지별 규모', '주거 연면적은 전용면적을 전용률로 나누고 주민공동시설을 더합니다. 나머지 용도의 면적은 직접 고칠 수 있습니다.'); head(S4, 4, ['용지', '면적(㎡)', '용적률(%)', '상한(%)', ...U.map(n => n + '(㎡)'), '연면적(㎡)', '공동시설(㎡)', '법정 주차', '계획 주차']); y = 5; const g0 = y;
  c.lots.forEach((x, i) => { const hx = x.ex[0] > 0; row(S4, y, [lotNm(x.l), F(`{A${i}}`, x.A), [F(`IF(B${y}>0,J${y}/B${y}*100,0)`, x.far), { fmt: '0.0', key: 'far' + i }], [x.zone.far, { in: 1 }], ...x.g.map((g, u) => [!u && hx ? F(`{ex${i}}/{eff0}*100+K${y}`, g) : g, { in: u || !hx, key: `g${i}_${u}` }]), [F(`SUM(E${y}:I${y})`, x.gfa), { key: 'G' + i }], [x.com, { in: 1 }], x.legal, [x.cars, { in: 1, key: 'cars' + i }]]); y++; });
  if (c.lots.length) row(S4, y, ['합계', F(`SUM(B${g0}:B${y - 1})`, sum(c.lots.map(x => x.A))), '', '', ...[4, 5, 6, 7, 8, 9].map(k => F(`SUM(${col(k)}${g0}:${col(k)}${y - 1})`, k === 9 ? c.gfa : c.allU[k - 4])), '', '', F(`SUM(M${g0}:M${y - 1})`, sum(c.lots.map(x => x.cars)))], { b: 1 });

  // ── 용지별 사업성 ──
  title(S5, '용지별 사업성', '직접 개발하는 용지의 땅값은 조성사업의 수입이면서 건축사업의 비용입니다. 처리는 용지 매각, 직접 개발, 무상 공급 가운데 하나를 적습니다.');
  head(S5, 4, ['용지', '처리', rp ? '체비지 면적(㎡)' : '면적(㎡)', '단가(만원/㎡)', rp ? '체비지 매각' : '용지 매각', '땅값(내부)', '공사비', '설계·감리', '예비·관리·경비', '부담금', '주택 분양', '상가 등 분양', '임대 자산가치', '조성 이익', '건축 이익', '합계']); y = 5; const b0 = y;
  c.lots.forEach((x, i) => {
    const b = x.b, sale1 = b ? b.saleU[0] : 0, sale2 = b ? b.sale - b.saleU[0] : 0, dsR = b?.con ? (b.design + b.superv) / b.con * 100 : 0, on = f => `IF(B${y}="${HOW.build}",${f},0)`, auto = x.l.lp == null, cost = auto && x.atCost, mix = auto && !x.atCost && x.rs > 0;
    const base = v('lp.' + x.l.t);
    row(S5, y, [lotNm(x.l), [HOW[x.how], { in: 1 }], rp ? F(`{A${i}}*(1-{bk${i}}/100)`, x.own) : F(`{A${i}}`, x.A), cost ? F('{unitC}', x.price) : mix ? F(`${base}*(1-{rx${i}}/{ex${i}})+MIN(${base},{unitC})*{rx${i}}/{ex${i}}`, x.price) : [x.price, { in: 1, fmt: '#,##0.##' }],
      F(`IF(B${y}="${HOW.sell}",C${y}*D${y}${cost ? '' : '*{sr}/100'},0)`, x.landIn), F(on(`C${y}*D${y}`), x.move),
      F(on(rp ? `(${U.map((_, u) => `{g${i}_${u}}*{cu${u}}`).join('+')}+{cars${i}}*{car}*{cb})*(1-{bk${i}}/100)` : `${U.map((_, u) => `{g${i}_${u}}*{cu${u}}`).join('+')}+{cars${i}}*{car}*{cb}`), b?.con || 0), [F(`G${y}*${+dsR.toFixed(6)}/100`, b ? b.design + b.superv : 0), {}], F(`G${y}*({cont}+{pm})/100+(K${y}+L${y})*{sell}/100`, b ? b.cont + b.pm + b.sell : 0), [b ? x.chg : 0, { in: 1 }],
      R['hs' + i] ? F(on(rp ? `{hs${i}}*(1-{bk${i}}/100)` : `{hs${i}}`), sale1) : 0, [b ? sale2 : 0, { in: 1 }], [b ? b.value : 0, { in: 1 }],
      F(rp ? `E${y}+F${y}-IF(OR(B${y}="${HOW.give}",{wt}=0),0,{sum1}*C${y}*D${y}/{wt})` : `E${y}+F${y}-IF(B${y}="${HOW.give}",0,C${y}*{realC})`, x.gain1), F(`K${y}+L${y}+M${y}-F${y}-SUM(G${y}:J${y})-IF({cost2}>0,{fin2}*SUM(G${y}:J${y})/{cost2},0)`, x.gain2), F(`N${y}+O${y}`, x.gain)]); y++; });
  const b1 = Math.max(b0, y - 1), q = l => `'용지별 사업성'!$${l}$${b0}:$${l}$${b1}`;
  row(S5, y, ['합계', '', ...'CDEFGHIJKLMNOP'.split('').map((l, i) => (l === 'D' ? '' : F(`SUM(${l}${b0}:${l}${b1})`, [sum(c.lots.map(x => (rp ? x.own : x.A))), 0, c.landIn, c.move, c.con, sum(c.lots.map(x => (x.b ? x.b.design + x.b.superv : 0))), sum(c.lots.map(x => (x.b ? x.b.cont + x.b.pm + x.b.sell : 0))), c.chg2, sum(c.lots.map(x => x.b?.saleU[0] || 0)), sum(c.lots.map(x => (x.b ? x.b.sale - x.b.saleU[0] : 0))), c.value, c.gain1 + c.lost, c.gain2, c.gain + c.lost][i])))], { b: 1 });
  put(S5, `A${y + 1}`, '설계·감리 요율은 앱에서 정한 값을 곱했습니다. 부담금, 상가 등 분양, 임대 자산가치는 앱에서 계산한 값이라 규모를 크게 바꾸면 앱에서 다시 내보내세요.', { line: false });

  // ── 조성비·부담금 ──
  title(S6, '조성비와 부담금', '조성원가는 조성비 합계를 팔거나 지을 용지 면적으로 나눈 값입니다.'); head(S6, 4, ['항목', '금액(만원)', '산출 근거']); y = 5; const line = (n, k, fx, x, note = '', o = {}) => { row(S6, y, [n, [F(fx, x), { key: k, ...o }], note]); y++; };
  line('토지비', 'land', rp ? '{area}*{ownR}/100*{landP}' : '{area}*{landP}', c.land, rp ? '사들이는 땅만' : '구역 면적 × 매입 단가'); if (rp) line('토지소유자 땅의 조성 전 가액', 'O', '{area}*(1-({ownR}+{oldR})/100)*{landP}', c.O, '사업비에 넣지 않음'); line('토지 취득세', 'taxL', '{land}*{tax.land}/100', c.tax); line('보상 부대비·이주대책', 'compA', rp ? '({land}+{O})*{comp}/100' : '{land}*{comp}/100', c.comp); line('조성공사비', 'devA', '{area}*{dev}', c.devC, '구역 면적 × 단가'); line('조사·설계·관리', 'softA', '{devA}*{soft}/100', c.soft); line('예비비', 'contA', '{devA}*{cont}/100', c.cont1); line('구역 밖 시설 등', 'extraA', '{extra}', c.extra);
  const H = c.lots.map((x, i) => [x, i]).filter(([x]) => ['apt', 'mix', 'house'].includes(x.l.t)), T = c.lots.map((x, i) => [x, i]).filter(([x]) => x.how !== 'give' && !['edu', 'pub'].includes(x.l.t));
  line('주택용지 평균 용적률(%)', 'hFar', H.length ? `MIN(500,(${H.map(([, i]) => `{far${i}}*{A${i}}`).join('+')})/(${H.map(([, i]) => `{A${i}}`).join('+')}))` : '0', c.hFar, '면적 가중평균', { fmt: '0.0' });
  line('부담금을 매기는 개발면적(㎡)', 'tA', T.length ? T.map(([x, i]) => (x.ex[0] ? `{A${i}}*(1-{rx${i}}/{ex${i}})` : `{A${i}}`)).join('+') : '0', c.tA, '공공용지, 학교, 임대주택용지 제외');
  const tr = c.trans; if (tr.on && !tr.edited) line('광역교통시설부담금', 'trans', '{stdDev}/10000*{tR}/100*{tA}*{hFar}/200*(1-{tCut}/100)', tr.val, '표준개발비 × 부과율 × 개발면적 × 용적률÷200 × (1 − 경감률)'); else { row(S6, y, ['광역교통시설부담금', [tr.val, { in: 1, key: 'trans' }], tr.on ? '직접 입력' : '제외']); y++; }
  line('조성비 소계', 'D1', '{land}+{taxL}+{compA}+{devA}+{softA}+{contA}+{extraA}+{trans}', c.D1, '금융비용과 개발부담금 제외', { b: 1 }); line('조성 이자와 수수료', 'fin1', '{sumFin1}', c.fin1, '조성 준공까지');
  const lv = c.levy; if (lv.on && !lv.edited) line('개발부담금', 'levy', '{sumLevy}', lv.val, '(용지 수입 − 조성비 − 이자) × 부담률. 어림값, 현금흐름 시트에서 계산'); else { row(S6, y, ['개발부담금', [lv.val, { in: 1, key: 'levy' }], lv.on ? '직접 입력' : '제외']); y++; }
  const giveA = c.lots.length ? `SUMIF(${q('B')},"<>${HOW.give}",${rp ? q('C').replaceAll('용지별 사업성', '환지계획').replaceAll('$C$', '$B$') : q('C')})` : '0'; line('팔거나 지을 면적(㎡)', 'net', giveA, c.net, '무상 공급 제외'); line('공급가격용 조성원가(만원/㎡)', 'unitC', `IF({net}>0,({D1}+{D1}*(1-{eq}/100)*{rate}/400*{N1}/2${rp ? '+{O}' : ''})/{net},0)`, c.unitC, '자본비용은 조성 기간 평균 잔액으로 어림', { fmt: '0.0' }); line('실제 조성원가(만원/㎡)', 'realC', `IF({net}>0,({D1}+{fin1}+{levy}${rp ? '+{O}' : ''})/{net},0)`, c.real, rp ? '조성 전 땅값, 이자 포함' : '이자와 개발부담금 포함', { fmt: '0.0' });
  const S = l => (c.lots.length ? `SUM(${q(l)})` : '0'); line('용지 매각 수입', 'landInA', S('E'), c.landIn); line('내부 땅값', 'moveA', S('F'), c.move, '합계에서 상쇄'); line('건축비 합계', 'cost2', c.lots.length ? `SUM('용지별 사업성'!$G$${b0}:$J$${b1})` : '0', c.cost2); line('분양수입', 'saleA', `${S('K')}+${S('L')}`, c.sale); line('임대 자산가치', 'valueA', S('M'), c.value);
  // 건물 취득세는 준공 때 낸다
  row(S6, y, ['건축비 가운데 건물 취득세', [sum(c.lots.map(x => x.chgEnd)), { in: 1, key: 'chgE' }], '준공 때 지출']); y++; line('분양 경비', 'sellA', '{saleA}*{sell}/100', c.sell); line('자기자본', 'own', '({D1}+{cost2})*{eq}/100', c.own); line('대출 수수료', 'feeA', '({D1}+{cost2}-{own})*{fee}/100', c.fee); line('건축 이자', 'fin2', '{sumFin2}', c.fin2, '조성 준공 뒤');

  // ── 환지계획 ── 용지별 사업성과 줄을 맞춘다
  if (rp) {
    title(SR, '환지계획', '용지별로 토지소유자에게 돌려줄 비율을 고칠 수 있습니다. 청산금은 앱에서 정한 값이라 비율을 바꾸면 아래의 새 청산금을 붉은 칸에 옮기세요.'); head(SR, 4, ['용지', '면적(㎡)', '환지 비율(%)', '환지 면적(㎡)', '체비지 면적(㎡)', '조성 후 단가(만원/㎡)', '조성 후 땅값', '환지 땅값', '팔지 못할 체비지']); let z = 5;
    c.lots.forEach((x, i) => { const gv = `'용지별 사업성'!B${z}="${HOW.give}"`, sold = x.how === 'sell' && !(x.atCost && x.l.lp == null), V = x.how === 'give' ? 0 : x.price * x.A; row(SR, z, [lotNm(x.l), F(`{A${i}}`, x.A), [x.back * 100, { in: 1, fmt: '0.0#', key: 'bk' + i }], F(`B${z}*C${z}/100`, x.A * x.back), F(`B${z}-D${z}`, x.own), F(`'용지별 사업성'!D${z}`, x.price), F(`IF(${gv},0,B${z}*F${z})`, V), F(`G${z}*C${z}/100`, V * x.back), sold ? F(`IF('용지별 사업성'!B${z}="${HOW.sell}",(G${z}-H${z})*(1-{sr}/100),0)`, V * (1 - x.back) * (1 - v('sr') / 100)) : 0]); z++; });
    const last = Math.max(5, z - 1), T = l => `'환지계획'!$${l}$5:$${l}$${last}`; if (c.lots.length) row(SR, z, ['합계', F(`SUM(B5:B${last})`, sum(c.lots.map(x => x.A))), '', F(`SUM(D5:D${last})`, rp.backA), F(`SUM(E5:E${last})`, sum(c.lots.map(x => x.own))), '', F(`SUM(G5:G${last})`, rp.V), F(`SUM(H5:H${last})`, rp.Vb), F(`SUM(I5:I${last})`, rp.lose)], { b: 1 }); z += 2;
    const ln = (n, k, fx, x, note, o = {}) => { row(SR, z, [n, [F(fx, x), { key: k, ...o }], note]); z++; }; head(SR, z++, ['비례율과 부담률', '값', '산출 근거']);
    ln('조성 후 땅값 합계', 'rV', `SUM(${T('G')})`, rp.V, '무상 공급 제외'); ln('사업비', 'rC', '({D1}+{fin1}+{levy})*(1+{repM}/100)', rp.C, '조성비, 부담금, 조성 이자와 시행 이윤'); ln('권리가액', 'rR', `MAX(0,{rV}-{rC}-SUM(${T('I')}))`, rp.R, '조성 후 땅값 − 사업비 − 팔지 못할 체비지');
    ln('비례율(%)', 'prop', `IF({O}>0,({rV}-{rC}-SUM(${T('I')}))/{O}*100,0)`, rp.prop ?? 0, '시행규칙 제26조. 권리가액 ÷ 조성 전 땅값', { fmt: '0.0', b: 1 }); ln('평균부담률(%)', 'burden', `IF({rR}+{rV}-SUM(${T('H')})>0,{rC}/({rR}+{rV}-SUM(${T('H')}))*100,0)`, rp.burden, '시행규칙 제26조. 사업비 ÷ (권리가액 + 체비지 땅값). 50% 이하', { fmt: '0.0', b: 1 });
    const giv = c.lots.length ? `SUMIF(${q('B')},"${HOW.give}",${T('B')})` : '0', chA = c.lots.length ? `SUMIF(${q('B')},"<>${HOW.give}",${T('E')})` : '0', hd = '{area}*({ownR}+{oldR})/100';
    ln('평균 토지부담률(%)', 'landB', `IF({area}>0,MAX(0,{a_road}+{a_park}+{a_pk}+{a_etc}+${giv}+${chA}-${hd})/({area}-${hd})*100,0)`, rp.landB, '시행규칙 제29조. 50% 이하, 지정권자가 인정하면 60%까지', { fmt: '0.0', b: 1 });
    ln('다시 계산한 청산금', 'setN', `SUM(${T('H')})-{rR}`, rp.setl, '더하기는 받을 돈, 빼기는 줄 돈'); row(SR, z, ['적용한 청산금', [Math.abs(rp.setl) < 0.01 ? 0 : rp.setl, { in: 1, key: 'setl' }], '현금흐름에 넣는 값. 환지처분 때 정산']); z++;
    R.wt = c.lots.length ? `SUMPRODUCT((${q('B')}<>"${HOW.give}")*${q('C')}*${q('D')})` : '0'; R.sum1 = '({D1}+{fin1}+{levy}-{setl})';
  }

  // ── 현금흐름 ── 여유 있게 40분기를 더 둔다
  title(S8, '분기별 현금흐름', '만원. 이자는 앞 분기 대출 잔액에 매깁니다.'); head(S8, 4, ['분기', '용지 매각', '분양', '임대 자산가치', '유입 합계', '조성비', '건축비', '유출 합계', '이자', '수수료', '순현금(이자 전)', '자기자본', '대출 잔액', '여유 현금', '배당', '자기자본 흐름', '현재가치', '누적 이자·수수료', '개발부담금']); const h0 = 5, n = c.T0 + 1 + 40, h1 = h0 + n - 1, g = l => `'현금흐름'!$${l}$${h0}:$${l}$${h1}`;
  for (let t = 0; t < n; t++) {
    const k = h0 + t, x = c.flow[t] || {}, p = k - 1, z = q => x[q] || 0, P = l => (t ? `${l}${p}` : '0'), need = `(H${k}+I${k}+J${k}-E${k})`, fc = `MIN(${P('N')},MAX(${need},0))`, pay = `MIN(${P('M')},MAX(-${need},0))`, dr = 1 + v('dr') / 100;
    const devB = z('dev'), sIn = (cond, b, len, last) => `(IF(${cond},${SALE_IN[0]},0)+IF(${b},${SALE_IN[1]}/${len},0)+IF(${last},${SALE_IN[2]},0))`;
    row(S8, k, [[t, { fmt: '0' }],
      F(`{landInA}*${sIn(`A${k}={T0a}+1`, `AND(A${k}>{T0a},A${k}<={T1})`, '{N1}', `A${k}={T1}`)}`, z('landIn')), F(`{saleA}*IF({N2}>0,${sIn(`A${k}={T1}+1`, `AND(A${k}>{T1},A${k}<={T0})`, 'MAX(1,{N2})', `A${k}={T0}`)},0)`, z('saleIn')), F(`IF(AND({N2}>0,A${k}={T0}),{valueA},0)`, z('exit')), F(`B${k}+C${k}+D${k}${rp ? `+IF(A${k}={T1},MAX(0,{setl}),0)` : ''}`, z('inn')),
      F(`IF(A${k}={T0a},{land}+{taxL}+{compA}+{extraA},0)+IF(A${k}<={T1},{softA}/({T1}+1),0)+IF(AND(A${k}>{T0a},A${k}<={T1}),({devA}+{contA})/{N1},0)+IF(A${k}=MIN({T1},{T0a}+4),{trans},0)+S${k}${rp ? `+IF(A${k}={T1},MAX(0,-{setl}),0)` : ''}`, devB),
      F(`IF({N2}>0,IF(A${k}={T1},{dsgA}+{chgA}-{chgE},0)+IF(AND(A${k}>{T1},A${k}<={T0}),({cost2}-{dsgA}-{chgA}-{sellA})/{N2},0)+IF(A${k}={T0},{chgE},0),0)+IF({saleA}>0,{sellA}*C${k}/{saleA},0)`, z('con')), F(`F${k}+G${k}`, z('out')),
      F(`IF(A${k}>{T0},0,${P('M')}*{rate}/400)`, z('int')), F(`IF(A${k}={T0a},{feeA},0)`, z('fee')), F(`E${k}-H${k}`, z('net')), F(t ? `MIN({own}-SUM(L$${h0}:L${p}),MAX(${need},0)-${fc})` : `MIN({own},MAX(${need},0))`, z('eq')), F(`${P('M')}+MAX(${need},0)-${fc}-L${k}-${pay}`, z('debt')), F(`IF(A${k}>{T0},0,${P('N')}+MAX(-${need},0)-${pay}-${fc})`, z('cash')), F(`IF(A${k}={T0},N${k}-M${k},0)`, z('dist')), F(`O${k}-L${k}`, z('ecf')), F(`K${k}/(1+{dr}/100)^(A${k}/4)`, z('net') / dr ** (t / 4)),
      F(`${t ? `R${p}+` : ''}I${k}+J${k}`, sum(c.flow.slice(0, t + 1).map(q0 => q0.int + q0.fee))), F(`IF(A${k}={T1},${lv.on && !lv.edited ? `MAX(0,{landInA}+{moveA}${rp ? '+{setl}' : ''}-{D1}-R${k})*{levyR}/100` : '{levy}'},0)`, t === c.T1 ? lv.val : 0)]);
  }
  R.sumFin1 = `(SUMIFS(${g('I')},${g('A')},"<="&{T1})+SUM(${g('J')}))`; R.sumFin2 = `SUMIFS(${g('I')},${g('A')},">"&{T1},${g('A')},"<="&{T0})`; R.chgA = S('J'); R.sumLevy = `SUM(${g('S')})`;
  // 설계비는 착공 때, 감리비는 공사 기간에 쓴다
  { const d = sum(c.lots.map(x => x.b?.design || 0)), a = d + sum(c.lots.map(x => x.b?.superv || 0)); R.dsgA = `(${S('H')}*${a ? +(d / a).toFixed(8) : 0})`; }
  // ── 법정 기준 ──
  title(S7, '법정 기준 확인', '내보낸 때의 판단입니다. 공원·녹지, 노외주차장, 토지이용 합계는 산식으로 다시 계산합니다.'); head(S7, 4, ['항목', '계획', '기준', '판단', '근거']); y = 5; const J = { ok: '충족', bad: '미달·초과', may: '확인 필요', info: '필요량' };
  udLegal(s, c).forEach(x => { const o = { fmt: x.u === '%' ? '0.0' : W }; if (x.nm === '공원·녹지') row(S7, y, [x.nm, [F('{a_park}', x.plan), o], [F('MAX({area}*{grn2}/100,{pop}*{grn1})', x.need), o], F(`IF(B${y}>=C${y}-1,"충족","미달")`, x.st === 'ok' ? '충족' : '미달'), `${x.tip}. ${x.law}`]); else if (x.nm === '노외주차장') row(S7, y, [x.nm, [F('{a_pk}', x.plan), o], [F('{area}*{lotpk}/100', x.need), o], F(`IF(B${y}>=C${y}-0.01,"충족","미달")`, x.st === 'ok' ? '충족' : '미달'), `${x.tip}. ${x.law}`]); else row(S7, y, [x.nm, [x.plan ?? '', o], [x.need || '', o], J[x.st], [x.tip, x.law].filter(Boolean).join('. ')]); y++; });
  c.lots.forEach(x => lotLegal(s, x).forEach(z => { row(S7, y, [`${lotNm(x.l)} ${z.nm}`, [z.plan ?? '', { fmt: z.u === '%' ? '0.0' : W }], [z.need || '', { fmt: z.u === '%' ? '0.0' : W }], J[z.st], [z.tip, z.law].filter(Boolean).join('. ')]); y++; }));

  // ── 결과표 ──
  title(S0, `${s.nm || '사업성 검토'} 최종 결과표`, `${new Date().toLocaleDateString('ko-KR')} 작성. 금액은 만원이고 부가가치세와 법인세는 넣지 않았습니다.`); put(S0, 'A3', udTitle(s), { line: false }); y = 4;
  const sec = t => head(S0, y++, [t, '', '']), res = (n, k, fx, x, fmt = W, note = '', b) => { row(S0, y, [n, [F(fx, x), { key: k, fmt, b }], note]); y++; }, IR = l => `IF(SUM(${g(l)})<-0.5,"회수 못 함",IFERROR(((1+IRR(${g(l)},0.02))^4-1)*100,"계산 불가"))`, ir = (x, k) => x ?? (sum(c.flow.map(z => z[k])) < 0 ? '회수 못 함' : '계산 불가');
  sec('판정'); const word = rp ? { good: '사업 가능', maybe: '조건부', hard: '어려움' }[verdict(s, c)] : pub ? (c.npv >= 0 ? '재무성 있음' : c.bc >= 0.9 ? '보완 필요' : '재무성 부족') : c.mg < 0 ? '어려움' : c.mg >= v('goal') && c.npv >= 0 ? '사업 가능' : '조건부';
  row(S0, y++, ['판정', [F(rp ? `IF(OR({prop}<90,{gain}<-0.1*{cost}),"어려움",IF(AND({prop}>=99.95,{burden}<=50.05,{gain}>=-0.005*{cost}${!pub && c.con ? ',{mg}>={goal}' : ''}),"사업 가능","조건부"))` : pub ? 'IF({npv}>=0,"재무성 있음",IF({bc}>=0.9,"보완 필요","재무성 부족"))' : 'IF({mg}<0,"어려움",IF(AND({mg}>={goal},{npv}>=0),"사업 가능","조건부"))', word), { b: 1 }], rp ? '비례율 100% 이상, 평균부담률 50% 이하, 시행자 수지 0 이상' : pub ? 'NPV가 0 이상이면 재무성 있음' : '이익률이 목표 이상이고 NPV가 0 이상이면 사업 가능']);
  const mg = c.cost ? c.gain / c.cost * 100 : 0; if (rp) { res('비례율(%)', '', '{prop}', rp.prop ?? 0, '0.0', '조성 전 땅값 대비 권리가액', 1); res('평균부담률(%)', '', '{burden}', rp.burden, '0.0'); res('평균 토지부담률(%)', '', '{landB}', rp.landB, '0.0'); } res(rp ? '시행자 수지' : '이익', 'gain', '{all}-{cost}', c.gain, W, '수입 − 총사업비', 1); res('이익률(%)', 'mg', 'IF({cost}>0,{gain}/{cost}*100,0)', mg, P2); const PV = l => `SUMPRODUCT(${g(l)}/(1+{dr}/100)^(${g('A')}/4))`; res('B/C', 'bc', `IF(${PV('H')}>0,${PV('E')}/${PV('H')},0)`, c.bc, '0.000'); res('NPV', 'npv', `SUM(${g('Q')})`, c.npv); res('IRR(연, %)', '', IR('K'), ir(c.irr, 'net'), P2, '이자를 빼지 않은 사업 전체'); res('자기자본 수익률(연, %)', '', IR('P'), ir(c.eirr, 'ecf'), P2);
  y++; sec('사업별 이익'); res('조성사업', '', `${S('N')}-IF(${rp ? '{wt}' : '{net}'}>0,0,${rp ? '{sum1}' : '{D1}+{fin1}+{levy}'})`, c.gain1); res('건축사업', '', S('O'), c.gain2);
  y++; sec('수입'); res('용지 매각', '', '{landInA}', c.landIn); res('분양', '', '{saleA}', c.sale); res('임대 자산가치', '', '{valueA}', c.value); if (rp) res('청산금 징수', '', 'MAX(0,{setl})', c.setIn); res('수입 합계', 'all', `{landInA}+{saleA}+{valueA}${rp ? '+MAX(0,{setl})' : ''}`, c.all, W, '', 1);
  y++; sec('총사업비'); res('토지비와 취득세·보상 부대비', '', '{land}+{taxL}+{compA}', c.land + c.tax + c.comp); res('조성비', '', '{devA}+{softA}+{contA}+{extraA}', c.devC + c.soft + c.cont1 + c.extra); res('건축비', '', '{cost2}', c.cost2, W, '용지별 부담금과 분양 경비 포함'); res('광역교통시설부담금과 개발부담금', '', '{trans}+{levy}', c.trans.val + c.levy.val); res('금융비용', '', '{fin1}+{fin2}', c.fin); if (rp) res('청산금 교부', '', 'MAX(0,-{setl})', c.setOut); res('총사업비 합계', 'cost', `{D1}+{cost2}+{levy}+{fin1}+{fin2}${rp ? '+MAX(0,-{setl})' : ''}`, c.cost, W, '', 1);
  y++; sec('규모와 자금'); res('세대수', '', '{units}', c.units); res('인구', '', '{pop}', c.pop); res('조성원가(만원/㎡)', '', '{realC}', c.real, '0.0'); res('자기자본', '', '{own}', c.own); res('최대 대출', '', `MAX(${g('M')})`, c.peak); row(S0, y, ['표 길이 확인', F(`IF({T0}<=${n - 1},"정상","기간이 표보다 깁니다")`, '정상'), '기간을 크게 늘리면 앱에서 다시 내보내세요']);
  const fill = f0 => f0.replace(/\{([\w.]+)\}/g, (_, k) => { if (R[k] == null) { if (/^(ex|rx|hs|n)\d+$/.test(k)) return '0'; throw new Error('엑셀 산식에 없는 이름: ' + k); } return fill(R[k]); });
  for (const [e, x] of late) e.value = { formula: fill(x.f), result: x.r };
  return wb.xlsx.writeBuffer();
}
