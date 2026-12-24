// 도시개발사업: 토지이용계획 → 용지별 규모 → 조성사업과 건축사업의 손익. 화면과 무관한 순수 함수만 둔다.
// 금액 만원, 면적 ㎡, 기간은 분기. 건물 한 동의 공사비·분양수입은 engine의 calc를 용지마다 돌려 얻는다.
import { calc, val, sum, irrY, CHARGES, SALE_IN, LIM } from './engine.js';
import { OWN, kindOf, modeOf } from './kinds.js';

export const isUd = s => modeOf(s) === 'ud' || modeOf(s) === 'udp';
// us: 넣을 수 있는 용도, m: 나머지 면적을 채우는 주된 용도, w: 처음 비율, how: 처음 방식
export const LOT = {
  apt: { nm: '공동주택용지', zone: 'z2', far: 200, us: [0, 1], m: 0, w: [97, 3, 0, 0, 0], bcr: 20, how: 'build' },
  mix: { nm: '주상복합용지', zone: 'zj', far: 400, us: [0, 1, 2], m: 0, w: [80, 15, 5, 0, 0], bcr: 50, how: 'build' },
  house: { nm: '단독주택용지', zone: 'z1', far: 150, us: [], m: 0, w: [100, 0, 0, 0, 0], how: 'sell' },
  com: { nm: '상업용지', zone: 'cn', far: 400, us: [1, 2, 3], m: 1, w: [0, 70, 30, 0, 0], how: 'sell' },
  off: { nm: '업무용지', zone: 'zj', far: 350, us: [2, 1], m: 2, w: [0, 10, 90, 0, 0], how: 'sell' },
  ind: { nm: '도시지원시설용지', zone: 'zi', far: 350, us: [2, 1], m: 2, w: [0, 10, 90, 0, 0], how: 'sell' },
  edu: { nm: '학교용지', zone: 'z2', far: 100, us: [4], m: 4, w: [0, 0, 0, 0, 100], how: 'sell' },
  pub: { nm: '공공청사·복지용지', zone: 'z2', far: 150, us: [4], m: 4, w: [0, 0, 0, 0, 100], how: 'sell' },
};
export const HOW = { sell: '용지 매각', build: '직접 개발', give: '무상 공급' };
export const howsOf = l => (l.t === 'house' ? ['sell', 'give'] : l.t === 'edu' ? ['sell', 'give'] : ['sell', 'build', 'give']);
export const METRO = { seoul: '서울', cap: '서울 밖 수도권', big: '수도권 밖 광역시', etc: '그 밖의 지역' };
const TY = { apt: [[59, 50, 0], [84, 30, 0], [59, 20, 1]], mix: [[59, 40, 0], [84, 60, 0]] };
export function newLot(t, r, id, nm, own = 'pri') {
  const d = LOT[t];
  return { id, t, nm: nm || d.nm, r, zone: d.zone, far: null, how: t === 'edu' && own === 'pub' ? 'give' : d.how, bcr: null, ty: (TY[t] || []).map(([a, q, k]) => ({ a, r: q, n: null, k })), g: [null, null, null, null, null], sm: [1, 1, 1, 1, 0], sp: [null, null, null, null, null], rp: [null, null, null, null, null], spR: null, lp: null, back: null, com: null, cars: null, ph: 250 };
}
export const newUd = (own = 'pri') => ({
  metro: 'cap', way: 'buy', own: 0, old: 0, inf: { road: 20, park: null, pk: null, etc: 0 },
  lots: [newLot('apt', 28, 1, '공동주택용지 1', own), newLot('apt', 18, 2, '공동주택용지 2', own), newLot('mix', 8, 3, '', own), newLot('house', 8, 4, '', own), newLot('com', 5, 5, '', own), newLot('off', 4.4, 6, '', own), newLot('pub', 3, 7, '', own)],
});
// 환지 방식: 토지소유자의 땅을 사지 않고 조성한 땅으로 돌려준다. own 시행자가 사들이는 땅 %, old 무상귀속되는 기존 공공용지 %
export const WAY = { buy: '모두 사들이기', rep: '환지로 돌려주기' };
export const isRep = s => s.ud?.way === 'rep';
export const heldOf = s => { const own = Math.min(95, s.ud.own), old = Math.min(95 - own, s.ud.old); return { own: own / 100, old: old / 100, rest: 1 - (own + old) / 100 }; };
export const backable = l => l.how !== 'give' && !['edu', 'pub'].includes(l.t);   // 자동으로 돌려줄 수 있는 용지
// 용지의 처리를 한마디로. x는 계산한 용지
export const howNm = x => { const n = x.back == null ? HOW[x.how] : { sell: '체비지 매각', build: '체비지 개발', give: HOW.give }[x.how], p = Math.round((x.back || 0) * 100); return !p || x.how === 'give' ? n : p >= 100 ? '환지' : `환지 ${p}%, ${n}`; };
export const lotNm = l => l.nm || LOT[l.t].nm;
export const areaOf = (s, l) => s.area * l.r / 100;
export const lotBcr = (s, l) => l.bcr ?? Math.min(LOT[l.t].bcr ?? 1e9, s.std.zones[l.zone].bcr);
export const lotFar = (s, l) => l.far ?? Math.min(LOT[l.t].far, s.std.zones[l.zone].far);

// 공원·녹지: 면적 구간마다 [면적부터, 1인당 ㎡, 비율 %]. 비율과 1인당 면적 가운데 큰 쪽
export const parkRule = s => { const t = val(s, 'grn'); return t.filter(x => s.area >= x[0]).at(-1) || t[0]; };
export function infOf(s) {
  const i = s.ud.inf, p = { road: i.road, park: i.park ?? parkRule(s)[2], pk: i.pk ?? val(s, 'lotpk'), etc: i.etc };
  return { ...p, sum: p.road + p.park + p.pk + p.etc };
}
export const luSum = s => infOf(s).sum + sum(s.ud.lots.map(l => l.r));

const perCar = (s, a) => val(s, a <= 30 ? 'park.h30' : a <= 60 ? 'park.h60' : 'park.h');
// 용지 하나의 규모. k는 한계값을 찾을 때 규모를 한꺼번에 키우는 배율
export function plan(s, l, k = 1) {
  const D = LOT[l.t], A = areaOf(s, l), zone = s.std.zones[l.zone], bcr = lotBcr(s, l), fl = g => (A && bcr ? Math.max(g > 0 ? 1 : 0, Math.ceil(g / (A * bcr / 100) - 1e-9)) : 0), G = A * lotFar(s, l) / 100 * k, eff = Math.max(1, val(s, 'eff.0')) / 100, g = [0, 0, 0, 0, 0], ex = [0, 0, 0, 0, 0];
  if (l.t === 'house') {
    const units = l.ph > 0 ? Math.floor(A / l.ph + 1e-9) : 0; g[0] = G;
    return { l, A, zone, bcr, fl: fl(G), g, ex, ty: [], units, rent: 0, u60: 0, u85: units, gfa: G, far: A ? G / A * 100 : 0, com: 0, comNeed: 0, legal: units, cars: units, rs: 0, green: 0, open: 0 };
  }
  for (const u of D.us) if (u !== D.m) g[u] = (l.g[u] ?? A * lotFar(s, l) / 100 * D.w[u] / 100) * k;
  const rest = Math.max(0, G - sum(g)); let ty = [], com = 0, comNeed = 0;
  if (D.m) g[D.m] = l.g[D.m] != null ? l.g[D.m] * k : rest;
  else {
    const T = l.ty.filter(t => t.a > 0), fix = sum(T.map(t => (t.n == null ? 0 : Math.floor(t.n * k) * t.a / eff))), R = sum(T.map(t => (t.n == null ? t.r : 0)));
    // 주민공동시설은 세대수로 정해지고 다시 주거 면적을 줄이므로 몇 번 되풀이해 맞춘다
    for (let i = 0; i < 4; i++) {
      const N = R > 0 ? Math.max(0, rest - fix - com) / sum(T.map(t => (t.n == null ? t.r / R * t.a / eff : 0))) : 0;
      ty = T.map(t => ({ ...t, auto: t.n == null, n: t.n == null ? Math.floor(N * t.r / (R || 1) + 1e-9) : Math.floor(t.n * k) }));
      const n = sum(ty.map(t => t.n)); comNeed = n >= 1000 ? val(s, 'com2') + n * val(s, 'com3') : n >= 100 ? n * val(s, 'com1') : 0;
      com = l.com ?? comNeed;
    }
    ex[0] = sum(ty.map(t => t.n * t.a)); g[0] = ex[0] / eff + (ex[0] ? com : 0);
  }
  for (const u of [1, 2, 3, 4]) ex[u] = g[u] * val(s, `eff.${u}`) / 100;
  const q = f => sum(ty.filter(f).map(t => t.n)), gfa = sum(g), units = q(() => 1), rent = q(t => t.k), e = f => sum(ty.filter(f).map(t => t.n * t.a));
  const hm = (a, b) => (b ? a / b : 0), ph = Math.max(sum(ty.map(t => t.n * perCar(s, t.a))), hm(e(t => t.a <= 85), val(s, 'park.hm2')) + hm(e(t => t.a > 85), val(s, 'hm3')));
  const legal = l.t === 'edu' ? 0 : Math.ceil(ph + sum([1, 2, 3, 4].map(u => hm(g[u], val(s, `park.${u}`)))) - 1e-9), off = g[1] + g[2] + g[3];
  return {
    l, A, zone, bcr, fl: fl(gfa), g, ex, ty, units, rent, u60: q(t => t.a <= 60), u85: q(t => t.a <= 85), gfa, far: A ? gfa / A * 100 : 0, com: ex[0] ? com : 0, comNeed, legal, cars: l.cars ?? legal, rs: ex[0] ? e(t => t.k) / ex[0] : 0,
    green: A >= 200 ? A * (gfa >= 2000 ? 15 : gfa >= 1000 ? 10 : 5) / 100 / (l.t === 'edu' ? 2 : 1) : 0, open: off >= 5000 ? A * 0.1 : 0,
  };
}
// 건물 한 용지의 공사비, 부담금, 분양수입. 땅값은 조성사업에서 따지므로 0으로 둔다
const KEYS = ['eff.1', 'eff.2', 'eff.3', 'eff.4', 'cb', 'car', 'cont', 'pm', 'grade', 'vac', 'opex', 'cap', 'dep', 'sr', 'sell', 'cu.0', 'cu.1', 'cu.2', 'cu.3', 'cu.4', 'tax.build', 'tax.holdB', 'tax.holdL'];
function building(s, p, m, school) {
  const l = p.l, ov = { hold: 0, unit: p.units ? sum(p.ty.map(t => t.n * t.a)) / p.units * 0.9999 : 1, footR: p.zone.bcr ? p.bcr / p.zone.bcr * 100 : 100, 'eff.0': p.g[0] ? p.ex[0] / p.g[0] * 100 : 1, cars: p.cars };
  for (const k of KEYS) ov[k] = val(s, k);
  ov['sp.0'] = (l.sp[0] ?? val(s, 'sp.0')) * (1 - p.rs) + (l.spR ?? val(s, 'spR')) * p.rs;
  for (const u of [1, 2, 3, 4]) { ov[`sp.${u}`] = l.sp[u] ?? val(s, `sp.${u}`); ov[`rp.${u}`] = l.rp[u] ?? val(s, `rp.${u}`); }
  const ch = {}; for (const d of CHARGES) if (typeof s.ch[d.id]?.on === 'boolean') ch[d.id] = { on: s.ch[d.id].on };
  ch.trans = ch.dev = { on: false }; ch.school ??= { on: school }; if (s.ud.metro !== 'seoul') ch.crowd = { on: false };
  return calc({ kind: 'mix', area: p.A, land: 0, zone: l.zone, far: p.far, w: p.g.map(x => (p.gfa ? x / p.gfa * 100 : 0)), sm: [1, ...l.sm.slice(1)], ht: [100, 0, 0, 0], real: 0, fl: null, fp: {}, ov, ch, ci: s.ci, std: s.std }, { price: (m.price ?? 1), con: (m.con ?? 1), vac: m.vac, cap: m.cap, sr: m.sr });
}

// 체비지로 남긴 만큼만 시행자가 짓고 판다
const part = (b, k) => { if (!b || k === 1) return b; if (k <= 0) return null; const o = { ...b, saleU: b.saleU.map(x => x * k), charges: b.charges.map(x => ({ ...x, auto: x.auto * k, val: x.val * k })) }; for (const q of ['con', 'design', 'superv', 'cont', 'pm', 'sell', 'sale', 'value', 'noi', 'tot']) o[q] = b[q] * k; return o; };

// 환지계획: 사업비만큼 체비지를 남기고 나머지를 돌려준다. 금융비용이 체비지 수입에 따라 달라져 되풀이해 맞춘다
const memo = new Map();
export function repPlan(s, m = {}) {
  const key = JSON.stringify([s, m]), hit = memo.get(key); if (hit) return hit;
  const L = s.ud.lots, sr = Math.max(0, Math.min(100, val(s, 'sr'))) / 100, H = heldOf(s), A = s.area; let back = L.map(l => (l.how === 'give' ? 0 : l.back != null ? Math.min(100, l.back) / 100 : backable(l) ? 0.5 : 0)), c, C, V, sold;
  const sg = x => (x.how === 'sell' && !(x.atCost && x.l.lp == null) ? sr : 1), vOf = x => (x.how === 'give' ? 0 : x.price * x.A), auto = i => L[i].back == null && backable(L[i]);
  for (let i = 0; i < 12; i++) {
    c = core(s, m, { back, setl: 0 }); C = (c.D1 + c.fin1 + c.levy.val) * (1 + val(s, 'repM') / 100); V = c.lots.map(vOf); sold = c.lots.map(sg);
    const fix = sum(V.map((v, j) => (auto(j) ? 0 : v * sold[j] * (1 - back[j])))), cap = sum(V.map((v, j) => (auto(j) ? v * sold[j] : 0))), k = cap ? Math.max(0, Math.min(1, (C - fix) / cap)) : 0, nx = back.map((b, j) => (auto(j) ? 1 - k : b)), d = Math.max(0, ...nx.map((b, j) => Math.abs(b - back[j])));
    if (d < 1e-10) break; back = nx;
  }
  const all = sum(V), Vb = sum(V.map((v, j) => v * back[j])), lose = sum(V.map((v, j) => v * (1 - back[j]) * (1 - sold[j]))), R = all - C - lose, cv = all - Vb, O = c.O, cA = sum(c.lots.map((x, j) => (x.how === 'give' ? 0 : x.A * (1 - back[j])))), gA = sum(c.lots.map(x => (x.how === 'give' ? x.A : 0))), held = A * (H.own + H.old), pubA = A * c.inf.sum / 100 + gA;
  // 비례율과 평균부담률은 시행규칙 제26조, 평균 토지부담률은 제29조의 산식
  const r = { back, C, V: all, Vb, R: Math.max(0, R), O, chebiV: cv, chebiA: cA, backA: sum(c.lots.map((x, j) => x.A * back[j])), pubA, lose, setl: Math.abs(Vb - Math.max(0, R)) < 1 ? 0 : Vb - Math.max(0, R), prop: O > 0 ? R / O * 100 : null, burden: Math.max(0, R) + cv > 0 ? C / (Math.max(0, R) + cv) * 100 : 0, landB: A > held ? Math.max(0, pubA + cA - held) / (A - held) * 100 : 0 };
  if (memo.size > 60) memo.clear(); memo.set(key, r); return r;
}

// 주거용지를 k배로 늘리고(줄이고) 나머지 용지를 그만큼 줄인다(늘린다)
const isH = l => ['apt', 'mix', 'house'].includes(l.t);
function shift(L, k) {
  const a = JSON.parse(JSON.stringify(L)), H = sum(a.filter(isH).map(l => l.r)), O = sum(a.filter(l => !isH(l)).map(l => l.r)), n = Math.min(H + O, H * k);
  for (const l of a) resize(l, l.r * (isH(l) ? (H ? n / H : 1) : O ? (H + O - n) / O : 1));
  return a;
}

export const udCalc = (s, m = {}) => core(s, m, isRep(s) ? repPlan(s) : null);
function core(s, m, rp) {
  const v = k => val(s, k), pub = modeOf(s) === 'udp', L = m.land ?? 1, A = s.area, inf = infOf(s), P = (m.res == null ? s.ud.lots : shift(s.ud.lots, m.res)).map(l => plan(s, l, m.far ?? 1)), S = f => sum(P.map(f));
  const units = S(p => p.units), rent = S(p => p.rent), pop = Math.round(units * v('pph')), rule = parkRule(s), parkNeed = Math.max(A * rule[2] / 100, pop * rule[1]);
  // 조성사업의 비용
  const held = rp ? heldOf(s) : { own: 1, old: 0, rest: 0 }, land = A * held.own * s.land * L, O = A * held.rest * s.land * L, tax = land * v('tax.land') / 100, comp = (land + O) * v('comp') / 100, dev = A * v('dev') * (m.dev ?? 1), soft = dev * v('soft') / 100, cont1 = dev * v('cont') / 100, extra = v('extra');
  const sr = Math.max(0, Math.min(100, m.sr ?? v('sr'))) / 100, net = S(p => (p.l.how === 'give' ? 0 : p.A)), free = P.some(p => p.l.t === 'edu' && p.l.how === 'give');
  // 광역교통시설부담금: 표준개발비 × 부과율 × 개발면적 × 용적률/200. 무상 귀속, 국민주택규모 이하 임대, 학교·청사 용지는 뺀다
  const H = P.filter(p => isH(p.l)), hA = sum(H.map(p => p.A)), hFar = hA ? Math.min(500, sum(H.map(p => p.far * p.A)) / hA) : 0, out = ['mp', 'mg', 'mc', 'ag', 'na'].includes(s.zone);
  const metro = s.ud.metro, tA = sum(P.filter(p => p.l.how !== 'give' && !['edu', 'pub'].includes(p.l.t)).map(p => p.A * (1 - p.rs))), tR = metro === 'seoul' || metro === 'cap' ? v('transM') : v('transL'), tCut = out ? 0 : v('chg.transCut');
  const transAuto = v('stdDev') / 1e4 * tR / 100 * tA * hFar / 200 * (1 - tCut / 100);
  const ch = (id, st, why, auto) => { const d = CHARGES.find(x => x.id === id), o = s.ch[id] || {}, on = o.on ?? st === 'must'; return { ...d, st, why, on, auto, val: on ? o.amt ?? auto : 0, edited: o.amt != null }; };
  const trans = ch('trans', metro === 'etc' ? 'may' : hA ? 'must' : 'may', metro === 'etc' ? '대도시권에 드는 시·군이면 고르세요' : '대도시권의 도시개발사업입니다', transAuto);
  // 용지별 건물
  const sh = P.map((p, i) => 1 - (rp?.back[i] ?? 0)), B = P.map((p, i) => (p.l.how === 'build' && p.gfa > 0 ? part(building(s, p, m, units >= 300 && !free), sh[i]) : null));
  const lotCh = CHARGES.filter(d => !['trans', 'dev'].includes(d.id)).map(d => {
    const a = B.map(b => b?.charges.find(x => x.id === d.id)), hit = a.filter(Boolean), top = hit.find(x => x.st === 'must') || hit.find(x => x.st === 'may') || hit[0]; if (!top) return null;
    const o = s.ch[d.id] || {}, st = d.id === 'crowd' && metro !== 'seoul' ? 'no' : d.id === 'school' ? (units >= 300 && !free ? 'must' : 'no') : top.st, on = hit.some(x => x.on), auto = sum(hit.map(x => (x.on ? x.auto : 0))), amt = on ? o.amt ?? auto : 0, g = sum(B.map(b => b?.tot || 0));
    return { ...d, st, why: d.id === 'crowd' && metro !== 'seoul' ? '서울이 아닙니다' : d.id === 'school' ? (free ? '학교용지를 무상으로 공급합니다' : units >= 300 ? '구역 전체 주택이 300세대 이상입니다' : '300세대 미만입니다') : top.why, on, auto, val: amt, edited: o.amt != null, by: a.map((x, i) => (!x || !on ? 0 : auto > 0 ? amt * (x.on ? x.auto : 0) / auto : amt * B[i].tot / (g || 1))) };
  }).filter(Boolean);
  const D1 = land + tax + comp + dev + soft + cont1 + extra + trans.val;
  // 일정: 인허가·보상 → 조성공사 → 건축공사
  const q = (k, lo) => Math.max(lo, Math.round((Math.min(LIM.mon, v(k)) + (lo ? m.mon || 0 : 0)) / 3)), pre = q('pre', 0), n1 = q('monD', 1), T1 = pre + n1, n2 = B.some(Boolean) ? q('mon', 1) : 0, T0 = T1 + n2;
  const eq = Math.min(100, v('eq')), rate = Math.max(0, v('rate') + (m.rate || 0)) / 400;
  // 공급가격을 정할 때 쓰는 조성원가. 자본비용은 조성 기간의 평균 잔액으로 어림한다
  const capC = D1 * (1 - eq / 100) * rate * n1 / 2, unitC = net ? (D1 + capC + O) / net : 0, up = m.lot ?? 1, PR = m.price ?? 1;
  const lots = P.map((p, i) => {
    const l = p.l, b = B[i], how = l.how, atCost = l.t === 'pub' || (l.t === 'edu' && pub), base = v(`lp.${l.t}`);
    const auto = atCost ? unitC : base * (1 - p.rs) + Math.min(base, unitC) * p.rs, price = l.lp != null ? l.lp * up * PR : atCost ? unitC : base * up * PR * (1 - p.rs) + Math.min(base * up * PR, unitC) * p.rs;
    const full = how === 'give' ? 0 : price * p.A * sh[i], landIn = how === 'sell' ? full * (atCost && l.lp == null ? 1 : sr) : 0, move = how === 'build' ? full : 0;
    const chg = sum(lotCh.map(x => x.by[i])), chgEnd = lotCh.find(x => x.id === 'build')?.by[i] || 0;
    const cost2 = b ? b.con + b.design + b.superv + b.cont + b.pm + b.sell + chg : 0, in2 = b ? b.sale + b.value : 0;
    return { ...p, b, how, back: rp ? rp.back[i] : null, own: p.A * sh[i], atCost, auto, price, landIn, move, chg, chgEnd, cost2, in2 };
  });
  const Z = f => sum(lots.map(f)), landIn = Z(x => x.landIn), move = Z(x => x.move), sale = Z(x => x.b?.sale || 0), value = Z(x => x.b?.value || 0), con = Z(x => x.b?.con || 0), dsg = Z(x => (x.b ? x.b.design : 0)), run = Z(x => (x.b ? x.b.con + x.b.superv + x.b.cont + x.b.pm : 0)), sell = Z(x => x.b?.sell || 0), chg2 = Z(x => x.chg), chgE = Z(x => x.chgEnd), cost2 = Z(x => x.cost2);
  const setl = rp?.setl || 0, setIn = Math.max(0, setl), setOut = Math.max(0, -setl), base0 = D1 + cost2, own = base0 * eq / 100, fee = (base0 - own) * v('fee') / 100;
  let E = own, D = 0, C = 0, fin1 = 0, fin2 = 0, peak = 0, levy = null; const flow = [];
  for (let t = 0; t <= T0; t++) {
    const a = t > pre && t <= T1, b = t > T1, first = t === pre + 1, int = D * rate, fe = t === pre ? fee : 0;
    if (t <= T1) fin1 += int + fe; else fin2 += int;
    let lv = 0;
    if (t === T1) { levy = ch('dev', rp ? 'no' : pub ? 'may' : 'must', rp ? '환지 방식의 도시개발사업은 부과 대상에서 빠집니다' : pub ? '공공 시행자의 감면 여부를 확인하세요' : '조성 이익이 생기는 도시개발사업입니다', Math.max(0, landIn + move + setl - D1 - fin1) * v('levy') / 100); lv = levy.val; }
    const landQ = landIn * ((first ? SALE_IN[0] : 0) + (a ? SALE_IN[1] / n1 : 0) + (t === T1 ? SALE_IN[2] : 0)), saleQ = sale * ((t === T1 + 1 && n2 ? SALE_IN[0] : 0) + (b ? SALE_IN[1] / n2 : 0) + (n2 && t === T0 ? SALE_IN[2] : 0)), exit = n2 && t === T0 ? value : 0, settle = t === T1 ? setIn : 0;
    const devQ = (t === pre ? land + tax + comp + extra : 0) + (t <= T1 ? soft / (T1 + 1) : 0) + (a ? (dev + cont1) / n1 : 0) + (t === Math.min(T1, pre + 4) ? trans.val : 0) + lv + (t === T1 ? setOut : 0), conQ = (t === T1 ? dsg + (n2 ? chg2 - chgE : 0) : 0) + (b ? run / n2 : 0) + (n2 && t === T0 ? chgE : 0) + (sale ? sell * saleQ / sale : 0);
    const inn = landQ + saleQ + exit + settle, cash = devQ + conQ, X = cash + int + fe - inn, fc = Math.min(C, Math.max(X, 0)), e = Math.min(E, Math.max(X, 0) - fc), pay = Math.min(D, Math.max(-X, 0));
    D += Math.max(X, 0) - fc - e - pay; C += Math.max(-X, 0) - pay - fc; E -= e; peak = Math.max(peak, D);
    const dist = t === T0 ? C - D : 0;
    flow.push({ t, landIn: landQ, saleIn: saleQ, exit, settle, inn, dev: devQ, con: conQ, out: cash, int, fee: fe, net: inn - cash, eq: e, debt: D, cash: C, dist, ecf: dist - e });
  }
  const fin = fin1 + fin2, base = base0 + levy.val + setOut, cost = base + fin, all = landIn + sale + value + setIn, dr = Math.max(0, v('dr') + (m.dr || 0)) / 100, pv = k => sum(flow.map(x => x[k] / (1 + dr) ** (x.t / 4))), pvB = pv('inn'), pvC = pv('out'), npv = pvB - pvC;
  // 실제 조성원가로 용지마다 조성 이익과 건축 이익을 나눈다. 합치면 전체 이익이 된다
  const sum1 = D1 + fin1 + levy.val - setl, real = net ? (D1 + fin1 + levy.val + O) / net : 0, wt = rp ? Z(x => (x.how === 'give' ? 0 : x.price * x.own)) : 0;
  for (const x of lots) { x.cost1 = x.how === 'give' ? 0 : !rp ? real * x.A : wt ? sum1 * x.price * x.own / wt : 0; x.gain1 = x.landIn + x.move - x.cost1; x.fin2 = cost2 ? fin2 * x.cost2 / cost2 : 0; x.gain2 = x.b ? x.in2 - x.cost2 - x.move - x.fin2 : 0; x.gain = x.gain1 + x.gain2; }
  const lost = (rp ? wt : net) ? 0 : sum1, gain = all - cost, bs = Z(x => x.cars * v('car') * (x.b ? 1 : 0));
  const c = {
    md: pub ? 'udp' : 'ud', lots, rep: rp && rp.V != null ? rp : null, O, setl, setIn, setOut, inf, units, rent, pop, rule, parkNeed, parkArea: A * inf.park / 100, land, tax, comp, devC: dev, soft, cont1, extra, D1, trans, levy, capC, unitC, real, net, hFar, tA, tR, tCut, landIn, move, sale, value, con, cost2, sell, chg2, fin1, fin2, fin, base, own, need: base0, fee, peak, cost, all, gain, lost,
    gain1: Z(x => x.gain1) - lost, gain2: Z(x => x.gain2), charges: [trans, levy, ...lotCh], chg: trans.val + levy.val + chg2, npv, pvB, pvC, bc: pvC ? pvB / pvC : 0, irr: irrY(flow.map(x => x.net)), eirr: irrY(flow.map(x => x.ecf)), pre, n1, n2, T1, T0, T: T0, n: n1 + n2, H: 0, infl: 0, drN: dr * 100, flow, pvp: null,
    gfa: Z(x => x.gfa), bs: 0, ug: bs, tot: Z(x => x.gfa) + bs, allU: [0, 1, 2, 3, 4].map(u => Z(x => x.g[u])), noi: Z(x => x.b?.noi || 0), rows: [],
  };
  c.far = net ? sum(lots.map(x => x.gfa)) / sum(lots.map(x => x.A)) * 100 : 0;
  c.profit = pub && !rp ? npv : gain; c.mg = pub && !rp ? (pvC ? npv / pvC * 100 : 0) : cost ? gain / cost * 100 : 0;
  let cum = 0; c.payback = null; for (const x of flow) { cum += x.net; if (cum >= 0) c.payback ??= x.t / 4; else c.payback = null; }
  return c;
}

// ── 법정 기준 견주기 ── st: ok 충족 · bad 부족/초과 · may 확인 · info 필요한 양만 알림
const row = (nm, plan0, need, u, ok, tip, law, more = {}) => ({ nm, plan: plan0, need, u, st: ok === true ? 'ok' : ok === false ? 'bad' : ok, tip, law, ...more });
export function lotLegal(s, x) {
  const l = x.l, o = [], cap = x.zone.far; if (!(x.A > 0)) return o;
  o.push(row('용적률', x.far, cap, '%', x.far <= cap + 0.05, x.far > cap + 0.05 ? '상한 초과' : cap - x.far >= 1 ? `${(cap - x.far).toFixed(0)}%p 여유` : '', '도시계획 조례', { max: 1 }));
  o.push(row('건폐율', x.bcr, x.zone.bcr, '%', x.bcr <= x.zone.bcr + 0.05, x.bcr <= x.zone.bcr + 0.05 ? `어림 ${x.fl}층` : '상한 초과', '도시계획 조례', { max: 1 }));
  if (l.t === 'house') return o.concat(row('주차', x.cars, x.legal, '대', 'info', '필지마다 1대로 어림', '주차장 조례'));
  if (x.legal) o.push(row('주차', x.cars, x.legal, '대', x.cars >= x.legal, '', '주차장 조례, 주택건설기준 제27조'));
  if (x.units >= 100) {
    o.push(row('주민공동시설', x.com, x.comNeed, '㎡', x.com >= x.comNeed - 0.5, '', '주택건설기준 제55조의2'));
    if (x.units >= 150) o.push(row('꼭 넣을 시설', null, null, '', 'info', x.units >= 500 ? '경로당, 어린이놀이터, 어린이집, 주민운동시설, 작은도서관, 다함께돌봄센터' : x.units >= 300 ? '경로당, 어린이놀이터, 어린이집' : '경로당, 어린이놀이터', '주택건설기준 제55조의2'));
  }
  if (x.green) o.push(row('대지 안 조경', null, x.green, '㎡', 'info', `대지의 ${(x.green / x.A * 100).toFixed(1)}%`, '서울시 건축 조례 제24조'));
  if (x.open) o.push(row('공개공지', null, x.open, '㎡', 'info', '판매·업무·숙박 5,000㎡ 이상이면 대지의 10%', '서울시 건축 조례 제26조'));
  return o;
}
export function areaMin(s) { const z = s.zone; return ['mp', 'mg', 'mc', 'ag', 'na'].includes(z) ? 300000 : ['ig', 'ie', 'zi'].includes(z) ? 30000 : 10000; }
export function udLegal(s, c) {
  const A = s.area, o = [], min = areaMin(s), ha = c.lots.filter(x => ['apt', 'mix'].includes(x.l.t)), hA = sum(ha.map(x => x.A)), big = ['seoul', 'cap', 'big'].includes(s.ud.metro), P = x => x.toFixed(1), tot = luSum(s);
  o.push(row('토지이용 합계', tot, 100, '%', Math.abs(tot - 100) < 0.05, Math.abs(tot - 100) < 0.05 ? '' : tot > 100 ? '구역 면적을 넘음' : '정하지 않은 땅이 있음', '', { eq: 1, go: 'lu' }));
  o.push(row('구역 지정 면적', A, min, '㎡', A >= min ? true : min === 300000 && A >= 100000 ? 'may' : false, min === 300000 && A < min && A >= 100000 ? '아파트를 짓고 초등학교와 도로 요건을 갖추면 10만㎡부터 가능' : s.zone === 'gp' ? '생산녹지가 구역의 30% 이하일 때만 가능' : s.zone === 'gc' ? '보전녹지는 지정 대상에 없어 확인 필요' : '', '도시개발법 시행령 제2조', { go: 'site' }));
  if (s.zone === 'gc' && o.at(-1).st === 'ok') o.at(-1).st = 'may';
  o.push(row('공원·녹지', c.parkArea, c.parkNeed, '㎡', c.parkArea >= c.parkNeed - 1, c.pop * c.rule[1] > A * c.rule[2] / 100 ? `인구 기준: ${c.pop.toLocaleString('ko-KR')}명 × ${c.rule[1]}㎡` : `면적 기준: 구역의 ${c.rule[2]}%`, '도시공원법 시행규칙 별표 2', { fix: 'park', go: 'lu' }));
  const pk = val(s, 'lotpk'); o.push(row('노외주차장', A * c.inf.pk / 100, A * pk / 100, '㎡', c.inf.pk >= pk - 1e-6, `구역의 ${pk}%`, '서울시 주차장 조례 제17조', { go: 'lu' }));
  const R = c.lots.reduce((a, x) => { const r = ['com'].includes(x.l.t) ? [25, 35] : x.l.t === 'ind' ? [8, 20] : [15, 30]; return [a[0] + r[0] * x.A, a[1] + r[1] * x.A, a[2] + x.A]; }, [0, 0, 0]);
  if (R[2]) o.push(row('도로', c.inf.road, R[0] / R[2], '%', c.inf.road >= R[0] / R[2] - 0.05 ? true : 'may', `용지 구성으로 보면 ${P(R[0] / R[2])}~${P(R[1] / R[2])}%`, '도시계획시설규칙 제11조', { go: 'lu' }));
  if (c.units >= 300) { const has = c.lots.some(x => x.l.t === 'edu' && x.A > 0), n = Math.floor(c.units / 4000); o.push(row('학교용지', has ? sum(c.lots.filter(x => x.l.t === 'edu').map(x => x.A)) : 0, null, '㎡', has ? true : n ? false : 'may', n ? `4,000~6,000세대마다 초등학교 1곳` : '300세대 이상이면 개발계획에 학교용지 계획 포함, 교육청 협의', '학교용지법 제3조, 도시계획시설규칙 제89조', { go: 'lu', add: has ? null : 'edu' })); }
  const rep = isRep(s), r0 = c.rep;
  if (hA > 0) {
    if (A >= 100000 && !rep) { const q = sum(ha.map(x => x.A * (x.units ? x.u85 / x.units : 1))) / hA * 100, need = val(s, 'hs85'); o.push(row('85㎡ 이하 주택용지', q, need, '%', q >= need - 0.05, '공동주택용지 가운데', '도시개발업무지침 2-8-5-3', { go: 'lot' })); }
    const u = sum(ha.map(x => x.units)), pub = modeOf(s) === 'udp', r = sum(ha.map(x => x.A * x.rs)) / hA * 100, need = big && (pub || A >= 1e6) ? val(s, 'rentA') : val(s, 'rentB'), small = u ? sum(ha.map(x => x.u60)) * val(s, 'pph') / (c.pop || 1) * 100 : 0;
    const off = A < (rep ? 300000 : 100000) ? `${rep ? '환지 방식은 30' : '10'}만㎡ 미만이라 의무 없음` : c.pop <= (rep ? 5000 : 3000) ? `수용인구 ${rep ? '5,000' : '3,000'}명 이하라 의무 없음` : small >= (big ? 50 : 40) ? `60㎡ 이하 주택의 인구가 ${big ? 50 : 40}% 이상이라 의무 없음` : '';
    o.push(row('임대주택용지', r, off ? 0 : need, '%', r >= need - 0.05 || !!off, off || '공동주택용지 가운데 85㎡ 이하 임대. 지정권자가 5%p 안에서 조정', '도시개발업무지침 2-8-5-3', { go: 'lot' }));
  }
  if (r0) {
    o.push(row('평균부담률', r0.burden, 50, '%', r0.burden <= 50.05 ? true : 'may', r0.burden > 50.05 ? '50%를 넘으면 토지소유자 3분의 2 이상의 동의 필요' : '총사업비가 조성 후 땅값에서 차지하는 비율', '도시개발법 시행규칙 제26조, 제27조의2', { max: 1, go: 'rep' }));
    o.push(row('평균 토지부담률', r0.landB, 50, '%', r0.landB <= 50.05 ? true : 'may', r0.landB > 60.05 ? '60%를 넘으면 토지소유자 3분의 2 이상의 동의 필요' : r0.landB > 50.05 ? '지정권자가 인정하면 60%까지 가능' : '면적식 환지의 기준. 공공시설용지와 체비지의 비율', '도시개발법 시행규칙 제29조', { max: 1, go: 'rep' }));
    o.push(row('토지소유자 동의', null, null, '', 'info', '면적의 3분의 2 이상, 소유자 수의 2분의 1 이상. 국가나 지방자치단체가 시행하면 필요 없음', '도시개발법 제4조', { go: 'own' }));
  }
  const bad = c.lots.filter(x => lotLegal(s, x).some(y => y.st === 'bad')); if (bad.length) o.push(row('용지별 기준', null, null, '', false, bad.map(x => lotNm(x.l)).join(', ') + ' 확인 필요', '', { go: 'lot' }));
  return o;
}

// ── 한 번에 맞추기 ── 모두 넘겨받은 프로젝트를 직접 고친다
const resize = (l, r) => { const k = l.r ? r / l.r : 1; l.r = r; for (const t of l.ty) if (t.n != null) t.n = Math.floor(t.n * k); l.g = l.g.map(x => (x == null ? x : x * k)); if (l.cars != null) l.cars = Math.ceil(l.cars * k); };
export function balance(s) {
  const d = 100 - luSum(s), H = s.ud.lots.filter(l => l.t === 'apt' || l.t === 'mix'), l = (H.length ? H : s.ud.lots).reduce((a, x) => (!a || x.r > a.r ? x : a), null);
  if (!l || Math.abs(d) < 1e-9) return s;
  if (l.r + d >= 1) resize(l, l.r + d);
  else { const t = sum(s.ud.lots.map(x => x.r)), k = Math.max(0, t + d) / (t || 1); s.ud.lots.forEach(x => resize(x, x.r * k)); }
  return s;
}
export function fitPark(s) {
  for (let i = 0; i < 40; i++) { const c = udCalc(s), need = c.parkNeed / s.area * 100; if (c.inf.park >= need - 1e-6 && Math.abs(luSum(s) - 100) < 1e-6) break; s.ud.inf.park = Math.min(60, Math.max(c.inf.park, Math.ceil(need * 100) / 100)); balance(s); }
  return s;
}
export const udTitle = s => `${OWN[kindOf(s).own]} ${kindOf(s).nm}`;

// 저장본 바로잡기
const num = (x, d = 0) => (Number.isFinite(x) && x >= 0 ? Math.min(x, 1e9) : d), opt = x => (Number.isFinite(x) && x >= 0 ? Math.min(x, 1e9) : null), five = x => [0, 1, 2, 3, 4].map(i => opt(x?.[i]));
export function cleanUd(x, zones, own) {
  if (!x || !Array.isArray(x.lots)) return newUd(own);
  const seen = new Set();
  return {
    metro: Object.hasOwn(METRO, x.metro) ? x.metro : 'cap', way: x.way === 'rep' ? 'rep' : 'buy', own: Math.min(95, num(x.own)), old: Math.min(95, num(x.old)), inf: { road: Math.min(100, num(x.inf?.road, 20)), park: opt(x.inf?.park), pk: opt(x.inf?.pk), etc: Math.min(100, num(x.inf?.etc)) },
    lots: x.lots.slice(0, 30).filter(l => Object.hasOwn(LOT, l?.t)).map((l, i) => {
      const d = newLot(l.t, 0, 0, '', own); let id = num(l.id, i + 1); while (seen.has(id)) id++; seen.add(id);
      return { ...d, id, nm: String(l.nm ?? d.nm).slice(0, 30), r: Math.min(100, num(l.r)), zone: Object.hasOwn(zones, l.zone) ? l.zone : d.zone, far: opt(l.far), bcr: opt(l.bcr) || null, how: howsOf(l).includes(l.how) ? l.how : d.how, ty: (Array.isArray(l.ty) ? l.ty : d.ty).slice(0, 12).map(t => ({ a: num(t?.a, 59), r: num(t?.r), n: opt(t?.n), k: t?.k ? 1 : 0 })), g: five(l.g), sm: [0, 1, 2, 3, 4].map(u => (u === 0 ? 1 : l.sm?.[u] ?? d.sm[u] ? 1 : 0)), sp: five(l.sp), rp: five(l.rp), spR: opt(l.spR), lp: opt(l.lp), back: opt(l.back) == null ? null : Math.min(100, l.back), com: opt(l.com), cars: opt(l.cars), ph: num(l.ph, 250) };
    }),
  };
}
