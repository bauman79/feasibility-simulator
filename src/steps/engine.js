// 단계별 화면의 계산. 화면과 무관한 순수 함수만 둔다. 금액 단위는 만원, 면적은 ㎡, 기간은 분기.
import { modeOf, clsOf, gradeOf, supOf, civOf } from './kinds.js';
import { udCalc } from './ud.js';
import { csPrice } from './price.js';
import { linked } from './levy.js';
export const U = ['주거', '상가', '업무', '숙박', '공공시설'];
export const sum = a => a.reduce((s, x) => s + x, 0);
const at = (o, k) => k.split('.').reduce((x, p) => x?.[p], o);
// 기준값. 공공은 시설별 기준, 사업 방식별 기준, 공통 기준 순서로 찾는다.
export const stdOf = (s, k) => { const m = modeOf(s); return linked(s, k, csPrice(s, k) ?? (m === 'pub' ? at(s.std.fac[s.kind], k) : undefined) ?? (m === 'dev' ? undefined : at(s.std[m], k)) ?? (m === 'udp' ? at(s.std.ud, k) : undefined) ?? at(s.std, k)); };
// 프로젝트에서 직접 고친 값이 있으면 그 값, 없으면 기준값.
export const val = (s, k) => s.ov[k] ?? stdOf(s, k);
export const zoneOf = s => s.std.zones[s.zone];
export const farOf = s => s.far ?? (modeOf(s) === 'pub' ? Math.min(stdOf(s, 'far'), zoneOf(s).far) : zoneOf(s).far);
// gen: 일반감리 여부. 공공건축에서 자동이면 calc가 공사비로 정한다
export const supervTable = (s, gen = supOf(s) === 1) => (modeOf(s) === 'dev' ? s.std.superv : gen && modeOf(s) === 'pub' ? s.std.supervN.map(r => [r[0], r[clsOf(s)]]) : s.std.supervG.map(r => [r[0], r[[0, 3, 1, 2][gradeOf(s)]]]));
export const designTable = s => s.std[['', 'design1', 'design', 'design3'][clsOf(s)]];
// 건설공사 설계 요율: 기본조사설계 + 실시설계. 하천의 기본조사설계는 도로를 따른다
export const civTable = s => { const i = civOf(s); return s.std.civT.map(r => [r[0], r[1 + (i < 4 ? i : 0)] + r[5 + i]]); };
// 공공주택의 공급 방식 비율(합계 1): 공공분양, 월세 임대, 장기전세, 분양전환
export const shares = s => { const t = sum(s.ht); return t > 0 ? s.ht.map(x => x / t) : [1, 0, 0, 0]; };
export const LIM = { hold: 60, mon: 240 };               // 표가 끝없이 길어지지 않게 두는 한도(년, 개월)

export const vatOf = s => (modeOf(s) === 'pub' ? 1.1 : 1);
// 공사비(만원)가 요율표 구간 사이면 직선보간한다.
export function feeRate(table, cost) {
  const x = cost / 1e4;                                  // 억원
  if (x <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) if (x <= table[i][0]) { const [a, p] = table[i - 1], [b, q] = table[i]; return p + (q - p) * (x - a) / (b - a); }
  return table.at(-1)[1];
}
// 공공건축의 부대비 요율표와 철거비. 철거비는 서울시 단가와 같은 보정률로 지금 물가에 맞춘다
export const auxTable = s => s.std.auxT, intTable = s => s.std.intT.map(r => [r[0], r[[0, 3, 1, 2][clsOf(s)]]]);
export const DEMF = ['2층 이하', '3~5층', '6층 이상'];
export const demOf = s => { const i = Math.min(2, Math.max(0, Math.round(val(s, 'demF')))), c = stdOf(s, 'demC')[i], d = stdOf(s, 'demD')[i], adj = s.sadj ?? s.std.px.adj; return { nm: DEMF[i], c, d, adj, u: (c + d) * adj / 100 }; };
// 광역교통시설부담금 경감은 도시지역에만 있다
export const transCut = s => (['mp', 'mg', 'mc', 'ag', 'na'].includes(s.zone) ? 0 : val(s, 'chg.transCut'));
export const parkPer = s => { const a = val(s, 'unit'); return val(s, a <= 30 ? 'park.h30' : a <= 60 ? 'park.h60' : 'park.h'); };
// 과밀부담금(시행령 별표 2 제1호가목): 업무·판매가 주용도인 신축. A 연면적, P 주차장, M 기준면적
export function crowding(s, c) {
  const v = k => val(s, 'chg.' + k), { A, P, M } = c.crowd, unit = v('stdCrowd') / 1e4, free = v('crowdFree');
  if (P + free > M) return Math.max(0, A - P - free) * unit * v('crowdR') / 100;
  return ((M - P - free) * v('crowdLo') + Math.max(0, A - M) * v('crowdR')) / 100 * unit;
}

// 용도 비율로 층을 자동으로 채운다. 아래층부터 상가, 업무, 숙박, 주거 순서.
export function autoFloors(s) {
  const gfa = s.area * farOf(s) / 100, foot0 = s.area * zoneOf(s).bcr / 100 * val(s, 'footR') / 100, out = [];
  if (!(gfa > 0) || !(foot0 > 0)) return out;
  const foot = Math.max(foot0, gfa / 200);                // 잘못 넣은 면적 때문에 층이 끝없이 늘지 않게 한다
  let f = 1, room = foot;
  for (const u of [4, 1, 2, 3, 0]) {
    let g = gfa * s.w[u] / 100;
    while (g > 0.01) {
      const a = Math.min(g, room);
      out.push({ f, u, g: a }); g -= a; room -= a;
      if (room < 0.01) { f++; room = foot; }
    }
  }
  return out;
}
export const priceKey = r => `${r.f}-${r.u}`;
export function floorFactor(std, r) {
  if (r.u !== 1) return 1;
  return (r.f < 0 ? std.shopF.b : r.f === 1 ? 100 : r.f === 2 ? std.shopF.f2 : r.f === 3 ? std.shopF.f3 : std.shopF.f4) / 100;
}

// ── 부담금: 규모와 용도로 의무 여부를 정하고 금액을 낸다. status: must 의무 · may 확인 필요 · no 해당 없음 ──
export const CHARGES = [
  { id: 'build', nm: '건물 취득세', law: '지방세법 제11조', st: (c, s) => (modeOf(s) === 'pub' ? ['no', '국가와 지방자치단체는 비과세입니다'] : ['must', '신축 건물은 모두 냅니다']), amt: (c, s) => (c.con + c.design + c.superv) * val(s, 'tax.build') / 100 },
  { id: 'sewer', nm: '하수도 원인자부담금', law: '하수도법 제61조', st: c => c.sewage >= 10 ? ['must', '하루 오수가 10㎥ 이상입니다'] : ['no', '하루 오수가 10㎥ 미만입니다'], amt: (c, s) => c.sewage * val(s, 'chg.sewer') / 1e4 },
  { id: 'water', nm: '상수도 원인자부담금', law: '수도법 제71조', st: () => ['must', '신축 급수공사가 필요합니다'], amt: (c, s) => c.tot * val(s, 'chg.water') / 1e4 },
  { id: 'trans', nm: '광역교통시설부담금', law: '광역교통법 제11조', st: c => c.units >= 20 ? ['must', '주택이 20세대 이상입니다'] : ['no', '주택이 20세대 미만입니다'], amt: (c, s) => c.gfaU[0] * val(s, 'chg.stdHouse') / 1e4 * val(s, 'chg.transR') / 100 * (1 - transCut(s) / 100) },
  { id: 'school', nm: '학교용지부담금', law: '학교용지법 제5조', st: (c, s) => !s.sm[0] || !c.saleUnits ? ['no', '분양하는 주택이 없습니다'] : c.saleUnits >= 300 ? ['must', '분양 주택이 300세대 이상입니다'] : ['no', '300세대 미만입니다'], amt: (c, s) => c.revFull[0] * val(s, 'chg.schoolR') / 100 },
  { id: 'crowd', nm: '과밀부담금', law: '수도권정비계획법 제12조', st: c => c.crowd.A >= c.crowd.M ? ['must', `업무·판매가 주용도이고 연면적이 ${c.crowd.M.toLocaleString('ko-KR')}㎡ 이상입니다`] : ['no', '업무·판매가 주용도인 대형 건물이 아닙니다'], amt: (c, s) => (c.crowd.A >= c.crowd.M ? crowding(s, c) : 0) },
  { id: 'art', nm: '미술작품 설치', law: '문화예술진흥법 제9조', st: c => c.gfa + c.bs >= 10000 ? ['must', '주차장을 뺀 연면적이 1만㎡ 이상입니다'] : ['no', '주차장을 뺀 연면적이 1만㎡ 미만입니다'], amt: (c, s) => { const n = c.gfa + c.bs - c.allU[0], v = k => val(s, 'chg.' + k); return modeOf(s) === 'pub' ? (c.gfa + c.bs) * v('artP') / 100 * v('stdCrowd') / 1e4 : (c.allU[0] * v('artH') + Math.min(n, 20000) * v('artN') + Math.max(0, n - 20000) * v('artN2')) / 100 * v('stdCrowd') / 1e4; } },
  { id: 'heat', nm: '지역난방 시설분담금', law: '집단에너지사업법 제18조', st: () => ['may', '지역난방 공급지역이면 고르세요'], amt: (c, s) => c.gfa * val(s, 'chg.heat') / 1e4 },
  { id: 'gas', nm: '도시가스 시설분담금', law: '도시가스사업법 제19조의2', st: () => ['may', '도시가스를 쓰면 고르세요'], amt: (c, s) => c.gfa * val(s, 'chg.gas') / 1e4 },
  { id: 'dev', nm: '개발부담금', law: '개발이익환수법 제5조', st: () => ['may', '지목변경이 따르는 개발이면 확인하세요. 금액은 직접 넣습니다'], amt: () => 0 },
];
export const SALE_IN = [0.1, 0.6, 0.3];                  // 계약금·중도금·잔금

export function calc(s, m = {}) {
  if (s.ud && ['ud', 'udp'].includes(modeOf(s))) return udCalc(s, m);
  const v = k => val(s, k), std = s.std, md = modeOf(s), sh = md === 'sh', pub = md === 'pub', hs = sh ? shares(s) : [1, 0, 0, 0], P = m.price ?? 1, L = m.land ?? 1, K = m.con ?? 1;
  // 면적
  const rows = (s.fl || autoFloors(s)).map(r => {
    const base = v(`${s.sm[r.u] ? 'sp' : 'rp'}.${r.u}`), auto = base * floorFactor(std, r), ex = r.g * v(`eff.${r.u}`) / 100;
    return { ...r, ex, auto, price: s.fp[`${s.sm[r.u] ? 's' : 'r'}${priceKey(r)}`] ?? auto };
  });
  const by = f => U.map((_, u) => sum(rows.filter(r => r.u === u).map(f)));
  const gfaU = by(r => (r.f > 0 ? r.g : 0)), bsU = by(r => (r.f < 0 ? r.g : 0)), allU = gfaU.map((x, u) => x + bsU[u]), exU = by(r => r.ex);
  const gfa = sum(gfaU), bs = sum(bsU), far = s.area ? gfa / s.area * 100 : 0;
  const units = v('unit') ? Math.floor(exU[0] / v('unit') + 1e-9) : 0;
  const legalU = [units ? Math.max(units * parkPer(s), v('park.hm2') ? exU[0] / v('park.hm2') : 0) : 0, ...[1, 2, 3, 4].map(u => (v(`park.${u}`) ? allU[u] / v(`park.${u}`) : 0))];
  const legal = Math.ceil(sum(legalU) - 1e-9), cars = s.ov.cars ?? Math.ceil(sum(legalU) * v('pk') / 100 - 1e-9), ug = cars * v('car'), tot = gfa + bs + ug;
  // 사업비
  const land = s.area * s.land * L, tax = land * v('tax.land') / 100;
  const conU = gfaU.map((x, u) => x * v(`cu.${u}`) * K), conB = (ug + bs) * v('cb') * K, bld = sum(conU) + conB;
  // 공공건축에 함께 넣는 건설(토목)공사와 전시공사. 전시는 설계비가 들어 있는 금액이라 설계비를 셈할 때 뺀다
  const civ = pub ? v('civA') * 1e4 * K : 0, exh = pub ? v('exhA') * 1e4 * K : 0, con = bld + civ + exh;
  // 공공건축 단가에는 부가가치세가 들어 있으니 요율은 뺀 금액의 구간에서 찾는다. 요율을 곱한 대가에는 부가가치세가 다시 들어간다
  // 민감도로 공사비를 바꿀 때(K)는 감리 방식을 그대로 둔다
  const gen = pub && (supOf(s) === 1 || (!supOf(s) && (K ? con / K : 0) / vatOf(s) < v('genMax') * 1e4 - 1e-3));
  const net = con / vatOf(s), netB = bld / vatOf(s), designR = s.ov.designR ?? feeRate(designTable(s).map(r => [r[0], r[1 + v('grade')]]), netB), supervR = s.ov.supervR ?? feeRate(supervTable(s, gen), net);
  const designB = bld * designR / 100, civR = civ ? feeRate(civTable(s), civ / vatOf(s)) : 0, designC = civ * civR / 100, design = designB + designC, superv = con * supervR / 100, split = pub && s.ov.pm == null, mgmt = sh ? (land + con + design + superv) * (v('mg') + v('ms') + v('ml')) / 100 : 0;
  // 공공건축은 부대비를 항목별로 셈한다. 전에 비율을 직접 넣은 프로젝트(ov.pm)는 그 비율을 그대로 쓴다
  const auxR = split ? s.ov.auxR ?? feeRate(auxTable(s), net) : 0, intR = split ? s.ov.intR ?? (designB / 1.1 >= v('intMin') ? feeRate(intTable(s), netB) : 0) : 0;
  const mix = civ + exh > 0, bN = mix ? '건축공사비' : '공사비', dN = civ ? '건축 설계비' : '설계비';
  const parts = split ? [['조사설계비', 'svy', bld * v('svy') / 100, bN, v('svy')], ['시설부대비', 'aux', con * auxR / 100, '공사비', auxR], ['설계의도 구현 대가', 'int', designB * intR / 100, dN, intR], ['설계공모 보상', 'cmp', Math.min(designB * v('cmp') / 100, v('cmpMax')), dN, v('cmp')]] : null;
  const pm = parts ? sum(parts.map(x => x[2])) : con * v('pm') / 100, demo = pub ? v('dem') * demOf(s).u : 0;
  const cont = (md === 'dev' ? con : land + con + design + superv + pm + mgmt + demo) * v('cont') / 100;
  const sr = Math.max(0, Math.min(100, m.sr ?? v('sr'))) / 100;
  const saleUnits = units ? Math.round(units * hs[0]) : 0, revFull = by(r => (s.sm[r.u] && !pub ? r.ex * r.price * P * (r.u ? 1 : hs[0]) : 0)), saleU = revFull.map(x => x * sr), sale = sum(saleU), sell = sale * v('sell') / 100;
  const sewage = sum(allU.map((x, u) => x * v(`chg.sew.${u}`))) / 1000;
  const off = allU[1] + allU[2], main = off > Math.max(allU[0], allU[3], allU[4]), crowd = { A: main ? tot : 0, P: ug, M: allU[1] > allU[2] ? v('chg.crowdMinS') : v('chg.crowdMinO') };
  const c = { rows, gfaU, bsU, allU, exU, gfa, bs, far, units, legalU, legal, cars, ug, tot, land, tax, conU, conB, bld, civ, exh, mix, gen, con, civR, designB, designC, designR, supervR, design, superv, cont, pm, parts, auxR, intR, demo, mgmt, hs, saleUnits, md, revFull, saleU, sale, sell, sewage, crowd };
  c.charges = CHARGES.map(d => {
    const [st, why] = d.st(c, s), o = s.ch[d.id] || {}, on = o.on ?? st === 'must', auto = Math.max(0, d.amt(c, s)) || 0;
    return { ...d, st, why, on, auto, val: on ? o.amt ?? auto : 0, edited: o.amt != null };
  });
  const chg = sum(c.charges.map(x => x.val)), chgEnd = c.charges[0].val, chgMid = chg - chgEnd;
  // 임대
  const area = gfa + bs || 1, vac = Math.min(100, v('vac') + (m.vac || 0)) / 100;
  const visits = pub ? (s.ov.visits ?? (gfa + bs) * v('vis')) * (m.vis ?? 1) : 0, ticketY = visits * (pub ? v('ticket') + v('anc') : 0) / 1e4, rentY = pub ? s.ov.rentY ?? (gfa + bs) * v('rent') : 0, ben = pub ? visits * v('ben') / 1e4 * (m.ben ?? 1) : 0, opY = pub ? (s.ov.opY ?? (gfa + bs) * v('op')) * (m.op ?? 1) : 0;
  const grossU = by(r => (s.sm[r.u] || pub ? 0 : r.ex * r.price * P * 12)); if (sh) grossU[0] = exU[0] * hs[1] * v('rp.0') * P * 12; if (pub) grossU[4] = ticketY + rentY;
  const gross = sum(grossU), egi = pub ? gross : gross * (1 - vac), opex = pub ? opY : egi * v('opex') / 100;
  // 공공주택: 계속 갖는 부분(keepR)과 분양전환하는 부분(convR)의 면적 비율, 보증금, 전환 수입, 수선유지비
  const keepR = sh ? (allU[0] * (hs[1] + hs[2]) + sum([1, 2, 3].map(u => (s.sm[u] ? 0 : allU[u])))) / area : 0, convR = sh ? allU[0] * hs[3] / area : 0, jeon = sh ? v('mkt') * P * v('jr') / 100 * (1 - vac) : 0;
  const depK = sh ? exU[0] * (hs[1] * v('rd') * P * (1 - vac) + hs[2] * jeon) + (gross - grossU[0]) / 12 * v('dep') : 0, depC = sh ? exU[0] * hs[3] * jeon : 0, conv = sh ? exU[0] * hs[3] * v('mkt') * P * v('cvR') / 100 : 0;
  const maintK = sh ? con * v('maint') / 100 * keepR : 0, maintC = sh ? con * v('maint') / 100 * convR : 0;
  const holdR = sh ? keepR + convR : tot ? sum(allU.map((x, u) => (s.sm[u] ? 0 : x))) / area : 0;
  const ptax = gross ? holdR * (con * v('tax.baseB') / 100 * v('tax.holdB') / 100 + land * v('tax.baseL') / 100 * v('tax.holdL') / 100) : 0;
  const noi = (egi - opex - ptax - maintK - maintC) * (m.noi ?? 1), cost1 = egi - noi - maintC, cap = Math.max(0, v('cap') + (m.cap || 0)) / 100, value = md === 'dev' && cap ? Math.max(0, noi) / cap : 0, dep = sh ? depK + depC : pub ? 0 : gross / 12 * v('dep');
  // 자금
  const base = land + tax + con + design + superv + cont + pm + mgmt + demo + chg + sell, grant = sh ? units * v('grant') : pub ? base * Math.min(100, v('grant')) / 100 : 0;
  const need = Math.max(0, base - (sh ? grant : 0)), eq = Math.min(100, v('eq')), own = need * eq / 100, fee = (need - own) * v('fee') / 100, fundR = sh ? Math.min(v('fundR'), 100 - eq) : 0;
  const rate0 = sh ? (eq < 100 ? (fundR * v('fundI') + (100 - eq - fundR) * v('bondI')) / (100 - eq) : 0) : v('rate');
  const pre = Math.round(Math.min(LIM.mon, v('pre')) / 3), n = Math.max(1, Math.round((Math.min(LIM.mon, v('mon')) + (m.mon || 0)) / 3)), T0 = pre + n, H = pub || gross > 0 || dep > 0 ? Math.round(Math.min(LIM.hold, v('hold'))) : 0, T = T0 + 4 * H, Tc = T0 + 4 * Math.min(H, sh ? Math.round(v('cv')) : 0);
  const infl = sh && s.real ? v('gdp') / 100 : 0, landEnd = sh ? land * keepR * v('landRes') / 100 * (1 + v('landUp') / 100) ** (T / 4) : pub ? land * v('landRes') / 100 + bld * v('res') / 100 : 0;
  const rate = (rate0 + (m.rate || 0)) / 400, grow = v('grow') / 100, growC = md === 'dev' ? grow : v('growC') / 100, per = Math.max(1, Math.round(v('growY')));
  let D = 0, C = 0, E = own, fin = 0, peak = 0;
  const flow = [];
  for (let t = 0; t <= T; t++) {
    const b = t > pre && t <= T0, op = t > T0, yr = op ? Math.floor((t - T0 - 1) / 4) : 0, g = (1 + grow) ** Math.floor(yr / per), gc = (1 + growC) ** Math.floor(yr / per), q = (1 + infl) ** (t / 4);
    const saleIn = q * sale * ((t === pre ? SALE_IN[0] : 0) + (b ? SALE_IN[1] / n : 0) + (t === T0 ? SALE_IN[2] : 0));
    const rentIn = op ? q * egi / 4 * g : 0, rentOut = op ? q * (cost1 + (t <= Tc ? maintC : 0)) / 4 * gc : 0;
    // 보증금: 민간은 처음 금액 그대로, 공공주택은 임대료와 함께 오른다. 분양전환 보증금은 전환할 때 돌려준다.
    const g0 = t > T0 + 1 ? (1 + grow) ** Math.floor(Math.floor((t - T0 - 2) / 4) / per) : 1;
    const depIn = !H ? 0 : sh ? q * ((t === T0 ? dep : 0) + (op ? depK * (g - g0) : 0) - (t === Tc ? depC : 0) - (t === T ? depK * g : 0)) : (t === T0 ? dep : 0) - (t === T ? dep : 0);
    // 그 밖의 유입: 공공주택은 보조금과 분양전환, 공공건축은 이용자 편익
    const gr = sh && b ? q * grant / n : 0, cv = H && t === Tc ? q * conv : 0, bn = op ? ben / 4 * g : 0, ext = gr + cv + bn;
    const exit = t === T ? (md === 'dev' ? value * (H ? (1 + grow) ** Math.floor(H / per) : 1) : q * landEnd) : 0;
    const dev = q * ((t ? 0 : land + tax) + (t <= pre ? design / (pre + 1) : 0) + (b ? (con + superv + cont) / n : 0) + (t <= T0 ? (pm + mgmt) / (T0 + 1) : 0) + (t === pre ? chgMid + demo : 0) + (t === T0 ? chgEnd : 0)) + saleIn * v('sell') / 100;
    const inn = saleIn + rentIn + ext + exit + Math.max(0, depIn), out = dev + rentOut + Math.max(0, -depIn);
    const int = D * rate, f = t === pre ? fee : 0, X = out + int + f - inn + bn;            // 편익은 현금이 아니다
    if (t <= T0) fin += int + f;
    const fc = Math.min(C, Math.max(X, 0)), ops = pub && op, e = Math.min(ops ? Infinity : E, Math.max(X, 0) - fc), pay = Math.min(D, Math.max(-X, 0));
    D += Math.max(X, 0) - fc - e - pay; C += Math.max(-X, 0) - pay - fc; if (!ops) E -= e;
    peak = Math.max(peak, D);
    const dist = t === T ? C - D : t >= T0 && D < 1e-6 ? C : 0;
    if (t === T || dist > 0) C = 0;
    flow.push({ t, saleIn, rentIn, depIn, gr, cv, bn, ext, exit, dev, rentOut, inn, out, int, fee: f, net: inn - out, eq: e, debt: D, cash: C, dist, ecf: dist - e });
  }
  const cost = base + fin, all = sale + value, dr = (1 + Math.max(0, v('dr') + (m.dr || 0)) / 100) * (1 + infl) - 1;   // 경상가는 할인율에도 물가를 넣는다
  const pv = f => sum(flow.map(x => (typeof f === 'string' ? x[f] : f(x)) / (1 + dr) ** (x.t / 4))), pvB = pv('inn'), pvC = pv('out'), npv = pvB - pvC;
  // 공공은 현재가치로 이익을 본다
  const profit = md === 'dev' ? all - cost : npv, mg = md === 'dev' ? (cost ? profit / cost * 100 : 0) : pvC ? npv / pvC * 100 : 0;
  const pvp = md === 'dev' ? null : { land: land + tax, dev: pv('dev') - land - tax, op: pv('rentOut'), back: pv(x => Math.max(0, -x.depIn)), sale: pv('saleIn'), rent: pv('rentIn'), dep: pv(x => Math.max(0, x.depIn)), gr: pv('gr'), cv: pv('cv'), ben: pv('bn'), exit: pv('exit') };
  let cum = 0, payback = null; for (const x of flow) { cum += x.net; if (cum >= 0) { payback ??= x.t / 4; } else payback = null; }
  const npvF = npv - (pvp?.ben || 0), irrF = pub ? irrY(flow.map(x => x.net - x.bn)) : null;
  const irr = irrY(flow.map(x => x.net)), eirr = irrY(flow.map(x => x.ecf));
  return { ...c, chg, chgMid, chgEnd, grossU, gross, egi, opex, holdR, ptax, noi, cost1, value, dep, base, own, need, fundR, rate0, grant, fee, fin, cost, all, profit, mg, npv, npvF, irrF, pvp, payback, visits, ticketY, rentY, ben, opY, keepR, convR, depK, depC, conv, maintK, maintC, landEnd, growC, infl, Tc, bc: pvC ? pvB / pvC : 0, pvB, pvC, drN: dr * 100, irr, eirr, peak, pre, n, T0, T, H, flow };
}
// 분기 현금흐름의 연 환산 내부수익률(%). 넣은 돈을 끝까지 회수하지 못하면 null.
// 0 이상에서만 찾는다. 음수 구간에는 보증금 반환 때문에 뜻 없는 해가 하나 더 생길 수 있다.
export function irrY(cf) {
  if (!cf.some(x => x < -1e-9) || sum(cf) < -0.5) return null;
  const f = r => cf.reduce((a, x, t) => a + x / (1 + r) ** t, 0);
  let lo = 0, hi = 1;
  if (f(hi) > 0) return null;
  for (let i = 0; i < 70; i++) { const z = (lo + hi) / 2; if (f(z) <= 0) hi = z; else lo = z; }
  return ((1 + lo) ** 4 - 1) * 100;
}
// 다른 조건은 그대로 두고 이익률이 goal%가 되는 값
export function solve(s, k, goal, lo, hi) {
  const h = x => calc(s, { [k]: x }).mg - goal;
  const a = h(lo), b = h(hi);
  if (a * b > 0) return null;
  for (let i = 0; i < 45; i++) { const z = (lo + hi) / 2; if ((h(z) > 0) === (b > 0)) hi = z; else lo = z; }
  return (lo + hi) / 2;
}
// 민간은 이익률, 공공은 현재가치로 판정한다. 공공에서 B/C 0.9 이상 1 미만이면 보완 검토로 본다.
// 환지는 비례율, 평균부담률, 시행자의 수지로 판정한다. 직접 짓는 땅이 있는 민간은 목표 이익률도 본다.
const verdictRep = (s, c) => { const r = c.rep, short = c.gain < -0.005 * c.cost; return r.prop == null || r.prop < 90 || c.gain < -0.1 * c.cost ? 'hard' : r.prop >= 99.95 && r.burden <= 50.05 && !short && (c.md === 'udp' || !c.con || c.mg >= val(s, 'goal')) ? 'good' : 'maybe'; };
export const verdict = (s, c) => c.rep ? verdictRep(s, c) : !['dev', 'ud'].includes(c.md) ? (c.npv >= 0 && c.pvC > 0 ? 'good' : c.bc >= 0.9 ? 'maybe' : 'hard') : c.mg < 0 ? 'hard' : c.mg >= val(s, 'goal') && c.npv >= 0 ? 'good' : 'maybe';
// 분기 현금흐름을 해마다 묶는다.
export const yearly = c => { const o = []; for (const x of c.flow) { const y = Math.floor(x.t / 4), a = o[y] ||= { y, inn: 0, out: 0, net: 0 }; a.inn += x.inn; a.out += x.out; a.net += x.net; } let k = 0; for (const a of o) a.cum = k += a.net; return o; };
// IRR이 없을 때 화면에 적을 말. net: 사업 전체, ecf: 자기자본
export const noIrr = (c, k = 'net') => (sum(c.flow.map(x => x[k])) < 0 ? '회수 못 함' : '계산 불가');
// 지하 주차장까지 더한 전체 연면적이 t가 되도록 지상 면적과 주차 대수를 함께 맞춘다
export function fitTotal(x, t) {
  delete x.ov.cars; if (!(t > 0) || !x.area) { x.far = null; return; }
  const per = val(x, 'car'), at = n => { x.far = Math.max(0, t - per * n) / x.area * 100; return calc(x).cars; };
  let n = 0; for (let i = 0; i < 60; i++) { const k = at(n); if (k <= n) break; n = k; }
  while (n > 0 && at(n - 1) <= n - 1) n--;
  if (at(n) !== n) x.ov.cars = n;
}
