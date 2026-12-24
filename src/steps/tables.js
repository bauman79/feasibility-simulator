// 결과 화면과 PDF 보고서가 함께 쓰는 판정, 문장, 표. 화면과 무관한 값만 만든다.
import { U, calc, solve, val, zoneOf, verdict, sum, noIrr } from './engine.js';
import { HT, OWN, CIV, civOf, kindOf, modeOf } from './kinds.js';
import { f, eok, pct } from './fmt.js';
import { METRO, WAY, howNm, isRep, lotNm, repPlan, udLegal } from './ud.js';

export const isOver = (s, c) => !c.lots && c.far > zoneOf(s).far + 0.05;
export const VERDICT = { good: '사업 가능', maybe: '조건부', hard: '어려움' };
// 환지: 계획을 다시 세울 때 비례율이 z%가 되는 값
export function solveProp(s, k, z, lo, hi) {
  const h = x => (repPlan(s, { [k]: x }).prop ?? 0) - z, b = h(hi); if (h(lo) * b > 0) return null;
  for (let i = 0; i < 26; i++) { const q = (lo + hi) / 2; if ((h(q) > 0) === (b > 0)) hi = q; else lo = q; }
  return (lo + hi) / 2;
}
function whyRep(s, c) {
  const r = c.rep, bad = udLegal(s, c).filter(q => q.st === 'bad').map(q => q.nm), end = bad.length ? ` 법정 기준에 못 미치는 항목이 있습니다: ${bad.join(', ')}.` : '';
  if (r.prop == null) return '조성 전 땅값을 넣지 않아 비례율을 계산하지 못했습니다.' + end;
  const p = solveProp(s, 'price', 100, 0.05, 6), h = `조성한 땅 ${eok(r.V)}에서 사업비 ${eok(r.C)}을 빼고 ${eok(r.R)}을 토지소유자에게 돌려줍니다. 조성 전 땅값 ${eok(r.O)}의 ${f(r.prop, 1)}%입니다. `;
  const e = r.prop < 100 ? (p ? `비례율 100%가 되려면 조성한 땅값이 ${f((p - 1) * 100, 1)}% 올라야 합니다.` : '조성비를 줄이거나 팔 수 있는 땅을 늘려야 합니다.') : p ? `조성한 땅값이 ${f((1 - p) * 100, 1)}% 낮아져도 비례율 100%를 지킵니다.` : '';
  return h + e + (c.con ? ` 시행자가 체비지에 직접 지어 ${eok(c.gain2)}이 ${c.gain2 < 0 ? '모자랍니다' : '남습니다'}.` : '') + (c.md === 'ud' && c.con && r.prop >= 100 && c.mg < val(s, 'goal') ? ` 직접 개발까지 더한 이익률은 ${pct(c.mg)}로 목표 ${f(val(s, 'goal'))}%에 못 미칩니다.` : '') + end;
}
function whyUd(s, c) {
  const g = val(s, 'goal'), pri = c.md === 'ud', t = pri ? g : 0, big = [['토지비', c.land + c.tax + c.comp], ['조성비', c.devC], ['건축공사비', c.con]].sort((a, b) => b[1] - a[1])[0], p = solve(s, 'price', t, 0.1, 6), l = s.land ? solve(s, 'land', t, 0, 6) : null, bad = udLegal(s, c).filter(r => r.st === 'bad').map(r => r.nm);
  const w = '분양가와 용지 매각가', h = `${f(c.units)}세대를 넣고 총사업비 ${eok(c.cost)} 가운데 ${big[0]}가 ${f(big[1] / (c.cost || 1) * 100)}%입니다. 조성사업에서 ${eok(c.gain1)}, 건축사업에서 ${eok(c.gain2)}이 남습니다. `;
  const e = verdict(s, c) === 'good' ? (p ? `${w}가 ${f((1 - p) * 100, 1)}% 떨어져도 기준을 지킵니다.` : '') : pri && c.mg >= g ? `이익률은 목표를 넘지만 NPV가 ${eok(c.npv)}입니다. 기간을 줄이거나 초기 투입을 낮춰야 합니다.` : `기준에 닿으려면 ${p ? `${w}를 ${f((p - 1) * 100, 1)}% 올리` : '수입을 크게 늘리'}${l ? `거나, 토지를 ${f(s.land * l)}만원/㎡에 사야` : '고 비용도 줄여야'} 합니다.`;
  return (s.land ? '' : '토지 매입 단가를 넣지 않아 땅값을 뺀 결과입니다. ') + h + e + (bad.length ? ` 법정 기준에 못 미치는 항목이 있습니다: ${bad.join(', ')}.` : '');
}
export function why(s, c) {
  if (c.rep) return whyRep(s, c);
  if (c.lots) return whyUd(s, c);
  const g = val(s, 'goal'), v = verdict(s, c), big = [['토지비', c.land + c.tax], ['공사비', c.con]].sort((a, b) => b[1] - a[1])[0];
  if (c.md !== 'dev') {
    const pub = c.md === 'pub', z = solve(s, pub ? 'vis' : 'price', 0, 0, 20), y = solve(s, 'con', 0, 0, 6);
    const h = `${f(val(s, 'hold'))}년을 현재가치로 보면 비용은 ${eok(c.pvC)}, ${pub ? '편익' : '수입'}은 ${eok(c.pvB)}입니다. `, w = pub ? '이용객이' : '분양가와 시세·임대료가';
    if (c.npv >= 0) return h + (z ? `${w} ${f((1 - z) * 100, 1)}% 줄어도 기준을 지킵니다.` : '');
    const up = `${w} ${f((z - 1) * 100, 1)}% 늘`, dn = `공사비를 ${eok(c.con * y)}까지 낮춰야 합니다.`;
    return h + (z && y ? `기준에 닿으려면 ${up}거나, ${dn}` : z ? `기준에 닿으려면 ${up}어야 합니다. 공사비만 낮춰서는 모자랍니다.` : y ? `기준에 닿으려면 ${dn}` : '이용객이나 단가, 공사비 가운데 하나만 바꿔서는 기준에 닿지 않습니다.');
  }
  const head = `총사업비 ${eok(c.cost)} 가운데 ${big[0]}가 ${f(big[1] / (c.cost || 1) * 100)}%로 가장 큽니다. `, p = solve(s, 'price', g, 0.1, 6), l = solve(s, 'land', g, 0, 6);
  if (v === 'good') return head + (p ? `분양가와 임대료가 ${f((1 - p) * 100, 1)}% 떨어져도 목표 이익률을 지킵니다.` : '');
  if (c.mg >= g) return head + `이익률은 목표를 넘지만, 할인율 ${f(val(s, 'dr'), 1)}%로 보면 NPV가 ${eok(c.npv)}입니다. 기간을 줄이거나 초기 투입을 낮춰야 합니다.`;
  return head + `목표에 닿으려면 ${p ? `분양가와 임대료를 ${f((p - 1) * 100, 1)}% 올리` : '수입을 크게 늘리'}${l && s.land ? `거나, 토지를 ${f(s.land * l)}만원/㎡에 사야` : '고 비용도 줄여야'} 합니다.`;
}
export const headline = (s, c) => (!s.area ? `${s.ud ? '구역 면적' : '대지면적'}을 먼저 넣어 주세요` : isOver(s, c) ? '용적률이 상한을 넘었습니다' : c.rep ? { good: '환지 사업이 가능합니다', maybe: '조건부. 환지계획을 더 다듬어야 합니다', hard: c.rep.prop == null ? '조성 전 땅값을 넣어 주세요' : '어려움. 토지소유자에게 돌려줄 땅의 값이 모자랍니다' }[verdict(s, c)] : c.md === 'pub' ? { good: '경제성이 있습니다. B/C가 1을 넘습니다', maybe: '보완이 필요합니다. B/C가 1에 조금 못 미칩니다', hard: '경제성이 부족합니다. 편익이 비용보다 작습니다' }[verdict(s, c)] : ['sh', 'udp'].includes(c.md) ? { good: '재무성이 있습니다. NPV가 0을 넘습니다', maybe: '보완이 필요합니다. NPV가 조금 모자랍니다', hard: '재무성이 부족합니다. 수입이 비용보다 작습니다' }[verdict(s, c)]
  : { good: '사업 가능. 목표 이익률을 넘습니다', maybe: '조건부. 이익은 나지만 기준에 못 미칩니다', hard: '어려움. 지금 조건에서는 손해입니다' }[verdict(s, c)]);
const UDS = s => isRep(s) ? [['땅값·분양가 10% 하락', { price: 0.9 }], ['체비지 값 10% 하락', { lot: 0.9 }], ['조성비 20% 상승', { dev: 1.2 }], ['건축공사비 10% 상승', { con: 1.1 }], ['매각·분양률 10%p 하락', { sr: val(s, 'sr') - 10 }], ['금리 2%p 상승', { rate: 2 }], ['공사 6개월씩 지연', { mon: 6 }]] : [['분양가·매각가 10% 하락', { price: 0.9 }], ['용지 매각가 10% 하락', { lot: 0.9 }], ['조성비 20% 상승', { dev: 1.2 }], ['건축공사비 10% 상승', { con: 1.1 }], ['매각·분양률 10%p 하락', { sr: val(s, 'sr') - 10 }], ['토지비 10% 상승', { land: 1.1 }], ['금리 2%p 상승', { rate: 2 }], ['공사 6개월씩 지연', { mon: 6 }]];
export const SENS = s => ({
  ud: UDS(s), udp: UDS(s),
  dev: [['분양가·임대료 10% 하락', { price: 0.9 }], ['공사비 10% 상승', { con: 1.1 }], ['분양률 10%p 하락', { sr: val(s, 'sr') - 10 }], ['토지비 10% 상승', { land: 1.1 }], ['금리 2%p 상승', { rate: 2 }], ['공사 6개월 지연', { mon: 6 }]],
  sh: [['시세·임대료 10% 하락', { price: 0.9 }], ['공사비 10% 상승', { con: 1.1 }], ['토지비 10% 상승', { land: 1.1 }], ['공실률 5%p 상승', { vac: 5 }], ['할인율 1%p 상승', { dr: 1 }], ['공사 6개월 지연', { mon: 6 }]],
  pub: [['이용객 20% 감소', { vis: 0.8 }], ['편익 단가 20% 하락', { ben: 0.8 }], ['공사비 10% 상승', { con: 1.1 }], ['운영비 10% 상승', { op: 1.1 }], ['할인율 1%p 상승', { dr: 1 }], ['공사 6개월 지연', { mon: 6 }]],
}[modeOf(s)]);
export const NOIS = [0.8, 0.9, 1, 1.1, 1.2], CAPS = [-1, -0.5, 0, 0.5, 1];
const pos = (n, x, d) => x > 0.5 && [n, eok(x), d];
// 핵심 지표: 이름, 값, 음수면 붉게
export const kpis = (s, c) => { if (c.rep) { const r = c.rep; return [['비례율', r.prop == null ? '계산 불가' : f(r.prop, 1) + '%', r.prop == null ? -1 : r.prop - 99.95], ['평균부담률', f(r.burden, 1) + '%', 50.05 - r.burden], ['평균 토지부담률', f(r.landB, 1) + '%', 50.05 - r.landB], ['체비지', f(r.chebiA) + '㎡', 0], ['시행자 수지', eok(Math.abs(c.gain) < 1 ? 0 : c.gain), Math.abs(c.gain) < 1 ? 0 : c.gain], ['총사업비', eok(c.cost), 0]]; } const md = c.md, pub = md === 'pub'; return (pub ? [['B/C', f(c.bc, 2), c.bc - 1], ['NPV', eok(c.npv), c.npv], ['경제적 IRR(연)', (c.irr == null ? noIrr(c) : pct(c.irr)), c.irr ?? -1], ['재무 NPV', eok(c.npvF), c.npvF], ['연 운영수지', eok(c.noi), c.noi], ['총사업비', eok(c.cost), 0]] : ['sh', 'udp'].includes(md) ? [['NPV', eok(c.npv), c.npv], ['수익성지수(B/C)', f(c.bc, 2), c.bc - 1], ['IRR(연)', (c.irr == null ? noIrr(c) : pct(c.irr)), c.irr ?? -1], ['자기자본 수익률(연)', (c.eirr == null ? noIrr(c, 'ecf') : pct(c.eirr)), c.eirr ?? -1], ['회수 시점', c.payback == null ? '회수 못 함' : f(c.payback, 0) + '년', c.payback == null ? -1 : 0], ['총사업비', eok(c.cost), 0]] : [['이익', eok(c.profit), c.profit], ['이익률', pct(c.mg), c.mg], ['B/C', f(c.bc, 2), c.bc - 1], ['NPV', eok(c.npv), c.npv], ['IRR(연)', (c.irr == null ? noIrr(c) : pct(c.irr)), c.irr ?? -1], ['자기자본 수익률(연)', (c.eirr == null ? noIrr(c, 'ecf') : pct(c.eirr)), c.eirr ?? -1]]); };
// 최종 결과표의 묶음. rows: [항목, 값, 덧붙임]
function udSheets(s, c) {
  const r = c.rep, inf = c.inf, A = s.area, ha = x => f(x) + '㎡', p1 = r => f(r, 1) + '%';
  return [
    { cap: '구역 개요', rows: [['사업 유형', `${OWN[kindOf(s).own]} ${kindOf(s).nm}`], ['구역 면적', ha(A), METRO[s.ud.metro]], ['토지 확보', WAY[s.ud.way]], ['지금 용도지역', zoneOf(s).nm], ['세대수', f(c.units) + '세대', c.rent > 0 ? `임대 ${f(c.rent)}` : ''], ['인구', f(c.pop) + '명'], ['지상 연면적', ha(c.gfa)], ['끝날 때까지', f(c.T0 * 3) + '개월']] },
    { cap: '토지이용계획', rows: [['도로', ha(A * inf.road / 100), p1(inf.road)], ['공원·녹지', ha(c.parkArea), p1(inf.park)], ['노외주차장', ha(A * inf.pk / 100), p1(inf.pk)], inf.etc > 0 && ['그 밖의 시설', ha(A * inf.etc / 100), p1(inf.etc)], ...c.lots.map(x => [lotNm(x.l), ha(x.A), `${p1(x.l.r)}, ${howNm(x)}`])], tot: ['합계', p1(inf.sum + sum(c.lots.map(x => x.l.r)))] },
    r && { cap: '환지계획', rows: [['조성 후 땅값 합계', eok(r.V)], ['사업비', eok(r.C), '조성비, 부담금, 이자'], pos('팔지 못할 체비지', r.lose), ['권리가액', eok(r.R)], ['조성 전 땅값', eok(r.O)], ['환지 면적', ha(r.backA)], ['체비지 면적', ha(r.chebiA), eok(r.chebiV)], ['평균부담률', p1(r.burden)], ['평균 토지부담률', p1(r.landB)], pos(r.setl > 0 ? '받을 청산금' : '줄 청산금', Math.abs(r.setl))], tot: ['비례율', r.prop == null ? '계산 불가' : p1(r.prop)] },
    { cap: '수입', rows: [...c.lots.filter(x => x.landIn > 0).map(x => [`${lotNm(x.l)} ${r ? '체비지 ' : ''}매각`, eok(x.landIn)]), ...c.lots.filter(x => x.b?.sale > 0).map(x => [`${lotNm(x.l)} 분양`, eok(x.b.sale)]), pos('임대 자산가치', c.value), pos('청산금 징수', c.setIn)], tot: ['합계', eok(c.all)] },
    { cap: '총사업비', rows: [r ? pos('사들이는 땅', c.land) : ['토지비', eok(c.land)], [r ? '지장물 보상 등' : '취득세·보상 부대비', eok(c.tax + c.comp)], ['조성공사비', eok(c.devC)], ['조성 설계·관리·예비비', eok(c.soft + c.cont1 + c.extra)], pos('건축공사비', c.con), pos('건축 설계·감리·관리·예비비', c.cost2 - c.con - c.sell - c.chg2), ...c.charges.filter(x => x.on && x.val > 0).map(x => [x.nm, eok(x.val)]), pos('분양 경비', c.sell), pos('청산금 교부', c.setOut), ['금융비용', eok(c.fin)]], tot: ['합계', eok(c.cost)] },
    { cap: '사업별 이익', rows: [['조성사업', eok(c.gain1), `조성원가 ${f(c.real)}만원/㎡`], ['건축사업', eok(c.gain2)]], tot: ['합계', eok(c.gain)] },
    { cap: '자금', rows: [[c.md === 'udp' ? '자체자금' : '자기자본', eok(c.own)], ['최대 대출', eok(c.peak)], ['회수 시점', c.payback == null ? '회수 못 함' : f(c.payback, 1) + '년']] },
  ].filter(Boolean);
}
export function sheets(s, c) {
  if (c.lots) return udSheets(s, c);
  const md = c.md, base = md === 'dev', pub = md === 'pub', v0 = c.pvp, B = pub ? '편익' : '수입', dev = base && s.sm.some((m, u) => !m && c.allU[u]);
  return [
    { cap: '사업 개요', rows: [['사업 유형', `${OWN[kindOf(s).own]} ${kindOf(s).nm}`], ['대지면적', f(s.area) + '㎡'], ['용도지역', zoneOf(s).nm], ['용적률', `${f(c.far)}%`, `상한 ${f(zoneOf(s).far)}%`], ['지상 연면적', f(c.gfa) + '㎡'], ['지하 연면적', f(c.bs + c.ug) + '㎡'], c.units > 0 && ['세대수', f(c.units) + '세대'], ...(md === 'sh' ? HT.map((n, i) => s.ht[i] > 0.5 && [n, f(c.units * c.hs[i]) + '세대']) : []), pub && ['연 이용객', f(c.visits) + '명'], ['주차', `${f(c.cars)}대`, `법정 ${f(c.legal)}대`], ['준공까지', f(c.T0 * 3) + '개월']] },
    base && { cap: '수입', rows: [...U.map((n, u) => c.saleU[u] > 0 && [`${n} 분양`, eok(c.saleU[u])]), dev && ['임대 자산가치', eok(c.value), `NOI ${eok(c.noi)} ÷ ${f(val(s, 'cap'), 1)}%`]], tot: ['합계', eok(c.all)] },
    { cap: '총사업비', rows: [['토지비', eok(c.land)], ['토지 취득세', eok(c.tax)], ['지상 공사비', eok(sum(c.conU))], ['지하 공사비', eok(c.conB)], c.civ > 0 && ['건설공사비', eok(c.civ), CIV[civOf(s)]], c.exh > 0 && ['전시공사비', eok(c.exh), '설계 포함'], [c.civ > 0 ? '건축 설계비' : '설계비', eok(c.designB ?? c.design), `${f(c.designR, 2)}%`], c.civ > 0 && ['건설공사 설계비', eok(c.designC), `${f(c.civR, 2)}%`], ['감리비', eok(c.superv), `${pub ? (c.gen ? '일반감리 ' : '책임감리 ') : ''}${f(c.supervR, 2)}%`], ['예비비', eok(c.cont)], ...(c.parts ? c.parts.filter(x => x[2] > 0).map(([n, , x, , r]) => [n, eok(x), `${f(r, 2)}%`]) : [['사업관리·부대비', eok(c.pm)]]), c.demo > 0 && ['철거비', eok(c.demo), '철거설계비 포함'], c.mgmt > 0 && ['일반관리·판매·인건비', eok(c.mgmt)], ...c.charges.filter(x => x.on).map(x => [x.nm, eok(x.val)]), c.sell > 0 && ['분양 경비', eok(c.sell)], !pub && ['금융비용', eok(c.fin), '준공까지']], tot: ['합계', eok(c.cost)] },
    dev && { cap: '첫해 임대 운영', rows: [['임대료', eok(c.gross)], ['공실', eok(c.egi - c.gross)], ['운영비', eok(-c.opex)], ['재산세', eok(-c.ptax)]], tot: ['순임대수익(NOI)', eok(c.noi)] },
    !base && { cap: `${B}의 현재가치`, rows: [pos('분양수입', v0.sale), pos(pub ? '운영수입' : '임대료', v0.rent), pos('보증금 받기', v0.dep), pos('분양전환', v0.cv), pos('보조금', v0.gr), pos('이용자 편익', v0.ben), pos(pub ? '잔존가치' : '토지 잔존가치', v0.exit)], tot: ['합계', eok(c.pvB)] },
    !base && { cap: '비용의 현재가치', rows: [pos('토지비', v0.land), pos('건설 사업비', v0.dev, '이자 제외'), pos(pub ? '운영비' : '수선유지·운영비', v0.op), pos('보증금 돌려주기', v0.back)], tot: ['합계', eok(c.pvC)] },
    !base && { cap: '첫해 운영', rows: pub ? [['입장·부대수입', eok(c.ticketY)], ['대관·임대 수입', eok(c.rentY)], ['운영비', eok(-c.opY)]] : [['임대료', eok(c.gross)], ['공실', eok(c.egi - c.gross)], pos('운영비', c.opex) && ['운영비', eok(-c.opex)], ['수선유지비', eok(-c.maintK - c.maintC)]], tot: ['운영수지', eok(c.noi)] },
    pub ? { cap: '재원', rows: [['국비·시도비', eok(c.grant)], ['자체예산', eok(c.base - c.grant)]] } : { cap: '자금', rows: [[md === 'sh' ? '자체자금' : '자기자본', eok(c.own)], md === 'sh' && ['주택도시기금', eok(c.need * c.fundR / 100)], md === 'sh' && ['공사채', eok(Math.max(0, c.need - c.own - c.need * c.fundR / 100))], pos('보조금', c.grant), ['최대 대출', eok(c.peak)], (dev || c.dep > 0) && ['보증금', eok(c.dep)]] },
  ].filter(Boolean);
}
// 조건이 나빠질 때의 이익(민간) 또는 NPV(공공). 나쁜 순서
export const sens = (s, c) => SENS(s).filter(([n]) => (c.lots ? (c.con || !n.startsWith('건축')) && (c.landIn || !/^(용지|체비지)/.test(n)) : c.sale || !n.startsWith('분양률'))).map(([n, m]) => [n, calc(s, m).profit]).sort((a, b) => a[1] - b[1]);
// 다른 조건은 그대로 두고 하나만 바꿀 때의 한계값: [항목, 지금, [손익분기, 목표]]
export function limits(s, c) {
  if (c.lots) {
    const rp = c.rep, goals = rp ? [100] : c.md === 'ud' ? [0, val(s, 'goal')] : [0], big = c.lots.reduce((a, x) => (x.A > (a?.A ?? -1) ? x : a), null), id = big?.l.id, go = k => (id ? k + id : 'lu'), H = sum(c.lots.filter(x => ['apt', 'mix', 'house'].includes(x.l.t)).map(x => x.l.r));
    // 끝값에서도 넘으면 '여유', 못 미치면 '불가'
    const one = (n, k, lo, hi, now, show, to) => [n, now, goals.map(z => { const at = x => (rp ? repPlan(s, { [k]: x }).prop ?? 0 : calc(s, { [k]: x }).mg), r = (rp ? solveProp : solve)(s, k, z, lo, hi); return r == null ? (at(lo) >= z && at(hi) >= z ? '제한 없음' : '이것만으로는 불가') : show(r); }), to], pc = z => (z >= 1 ? '+' : '') + f((z - 1) * 100, 1) + '%';
    if (rp) return rp.prop == null ? [] : [one('조성 후 땅값', 'price', 0.05, 6, '기준', pc, go('b')), one('조성 전 땅값(만원/㎡)', 'land', 0.01, 20, f(s.land), z => f(s.land * z), 'land'), one('조성공사비(만원/㎡)', 'dev', 0, 20, f(val(s, 'dev')), z => f(val(s, 'dev') * z), 'dev'), H > 0 && one('주거용지 비율', 'res', 0.1, Math.max(1.01, sum(c.lots.map(x => x.l.r)) / H), f(H, 1) + '%', z => f(H * z, 1) + '%', 'lu')].filter(Boolean);
    return [
      one('분양가와 용지 매각가', 'price', 0.1, 6, '기준', pc, go('b')), c.landIn > 0 && one('용지 매각 단가만', 'lot', 0.01, 6, '기준', pc, 'b' + (c.lots.find(x => x.landIn > 0)?.l.id)),
      s.land > 0 && one('토지 매입 단가(만원/㎡)', 'land', 0, 6, f(s.land), z => f(s.land * z), 'land'), one('조성공사비(만원/㎡)', 'dev', 0, 10, f(val(s, 'dev')), z => f(val(s, 'dev') * z), 'dev'), c.con > 0 && one('건축공사비', 'con', 0, 6, eok(c.con), z => eok(c.con * z), 'con'),
      c.con > 0 && one('용지 평균 용적률', 'far', 0.1, 3, f(c.far) + '%', z => f(c.far * z) + '%', go('p')), H > 0 && one('주거용지 비율', 'res', 0.1, Math.max(1.01, sum(c.lots.map(x => x.l.r)) / H), f(H, 1) + '%', z => f(H * z, 1) + '%', 'lu'),
    ].filter(Boolean);
  }
  const base = c.md === 'dev', pub = c.md === 'pub';
  const lim = (n, k, lo, hi, now, show, none = '불가') => [n, now, (base ? [0, val(s, 'goal')] : [0]).map(z => { const r = solve(s, k, z, lo, hi); return r == null ? none : show(r); })];
  return [
    ...(pub ? [lim('연 이용객(명)', 'vis', 0, 20, f(c.visits), z => f(c.visits * z)), lim('이용자 편익(원/명)', 'ben', 0, 20, f(val(s, 'ben')), z => f(val(s, 'ben') * z)), lim('연 운영비', 'op', 0, 20, eok(c.opY), z => eok(c.opY * z))]
      : [lim(base ? '분양가·임대료' : '분양가·시세·임대료', 'price', 0.1, 6, '기준', z => (z >= 1 ? '+' : '') + f((z - 1) * 100, 1) + '%')]),
    s.land > 0 && lim('토지 단가(만원/㎡)', 'land', 0, 6, f(s.land), z => f(s.land * z)),
    lim('공사비', 'con', 0, 6, eok(c.con), z => eok(c.con * z)),
    base && c.sale > 0 && lim('분양률', 'sr', 0, 100, f(val(s, 'sr')) + '%', z => f(z, 1) + '%', '100%도 부족'),
  ].filter(Boolean);
}
// 공공: 이용객(시세·임대료)과 할인율을 함께 바꾼 결과
export const DRS = [-1, -0.5, 0, 0.5, 1];
export const grid = s => [0.8, 0.9, 1, 1.1, 1.2].map(k => [k, DRS.map(d => calc(s, { [modeOf(s) === 'pub' ? 'vis' : 'price']: k, dr: d }))]);
