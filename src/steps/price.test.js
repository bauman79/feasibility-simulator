import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calc, val, fitTotal } from './engine.js';
import { SEOUL } from './seoul.js';
import { ciNote } from './levy.js';
import { example, blank, clean, copy, setKind, DEF } from './model.js';
import { FAC } from './kinds.js';
import { PXI } from './prices.js';
import { csNote, pairOf } from './price.js';
import { build } from './exportXlsx.js';
const near = (a, b, e = 0.06) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
test('단가 자료: 값이 말이 되고 서울시 값은 건설투자 디플레이터로 환산한 값이다', () => { const x = DEF.px; for (const v of [...Object.values(x.pps), ...Object.values(x.seoul)]) assert.ok(v > 100 && v < 2000); for (const [k, v] of Object.entries(PXI.raw)) near(x.seoul[k], v * PXI.cid[1] / PXI.cid[0]); for (const n of Object.values(PXI.n)) assert.ok(n >= 5); });
test('공공건축은 두 자료의 평균에서 시작하고 지하에도 같은 단가를 쓴다', () => { for (const k of FAC) { const s = example({}, k), p = pairOf(s, 4); assert.equal(s.cs, 'avg'); near(p.avg, (p.pps + p.seoul) / 2); assert.equal(val(s, 'cu.4'), p.avg); assert.equal(val(s, 'cb'), p.avg); s.cs = 'pps'; assert.equal(val(s, 'cu.4'), p.pps); s.cs = 'own'; assert.equal(val(s, 'cu.4'), DEF.fac[k].cu[4]); assert.equal(val(s, 'cb'), DEF.cb); } });
test('민간은 업무와 공공시설만 바뀌고 주거·상가·지하는 그대로다', () => { for (const k of ['mix', 'dist', 'distG']) { const s = example({}, k), a = ['cu.0', 'cu.1', 'cu.3', 'cb'].map(q => val(s, q)); assert.equal(s.cs, 'own'); s.cs = 'seoul'; assert.deepEqual(['cu.0', 'cu.1', 'cu.3', 'cb'].map(q => val(s, q)), a); assert.equal(val(s, 'cu.2'), DEF.px.seoul.gov); assert.equal(val(s, 'cu.4'), DEF.px.seoul.gov); assert.ok(calc(s).con > 0); } });
test('직접 넣은 단가가 먼저이고, SH는 바뀌지 않는다', () => { const s = example({}, 'museum'); s.ov['cu.4'] = 600; assert.equal(val(s, 'cu.4'), 600); const h = example({}, 'sh'), v = val(h, 'cu.0'); h.cs = 'pps'; assert.equal(val(h, 'cu.0'), v); assert.equal(csNote(h, [0, 1]), null); });
test('전에 저장한 프로젝트는 단가가 바뀌지 않는다', () => { const s = copy(example({}, 'museum')); delete s.cs; delete s.std.px; const y = clean(s); assert.equal(y.cs, 'own'); assert.equal(val(y, 'cu.4'), 466.4); const z = copy(example({}, 'gym')); z.std.px.pps.gym = 400; z.cs = 'pps'; assert.equal(val(clean(z), 'cu.4'), 400); });
test('유형을 바꾸면 그 유형의 단가 기준으로 시작한다', () => { const s = blank(); setKind(s, 'library'); assert.equal(s.cs, 'avg'); setKind(s, 'apt'); assert.equal(s.cs, 'own'); });
test('출처 문구와 엑셀', async () => { for (const k of [...FAC, 'off', 'dist']) for (const cs of ['pps', 'seoul', 'avg']) { const s = example({}, k); s.cs = cs; const t = csNote(s, [2, 4]); assert.ok(t && !/undefined|NaN|니다/.test(t), t); assert.ok((await build(s)).byteLength > 5000); } });
test('서울시 용도·규모별 단가: 동청사 1,950㎡', () => {
  const s = blank(); setKind(s, 'etc'); Object.assign(s, { area: 1500, cs: 'seoul', su: 'dong' }); fitTotal(s, 1950);
  const c = calc(s); near(c.tot, 1950, 1e-6); near(val(s, 'cu.4'), 406.7 * DEF.px.adj / 100, 0.006); near(c.con, 1950 * val(s, 'cu.4'), 0.01);
  s.sb = 9; assert.equal(clean(copy(s)).sb, null); s.sb = null; s.sadj = 106.8; near(calc(s).con / 1e4, 1950 * 406.7 * 1.068 / 1e4, 0.01); assert.equal(clean(copy(s)).sadj, 106.8);
  s.sb = SEOUL.dong[1].length; near(val(s, 'cu.4'), 406.1 * 1.068, 0.006);
});
test('전체 연면적을 넣으면 지상과 주차를 맞춘다', () => { for (const k of FAC) for (const t of [300, 1001, 1950, 2020, 5555, 40000]) { const s = blank(); setKind(s, k); s.area = 2000; fitTotal(s, t); const c = calc(s); near(c.tot, t, 1e-6); assert.ok(c.cars >= c.legal && c.cars <= c.legal + 1); } });
test('구간 단가는 규모가 커질수록 높아지지 않는다', () => { for (const [nm, b, avg] of Object.values(SEOUL)) { assert.equal(b.at(-1)[0], 0, nm); for (let i = 1; i < b.length; i++) assert.ok(b[i][1] <= b[i - 1][1], nm); assert.ok(avg > 200 && avg < 600); } });
test('부담금 연동: 오래된 고시에만 배율을 곱하고 처음에는 고시값이다', () => {
  for (const [k, q] of [['mix', 'chg.stdHouse'], ['sh', 'chg.stdHouse'], ['museum', 'chg.water'], ['dist', 'stdDev'], ['distG', 'stdDev']]) {
    const s = example({}, k), a = val(s, q), b = val(s, 'chg.sewer'), x = calc(s).chg; assert.equal(s.ci, 'own'); assert.equal(ciNote(s, q), null);
    s.ci = 'ppi'; assert.ok(a < val(s, q)); assert.ok(x < calc(s).chg, k); s.ci = 'cid'; assert.ok(a < val(s, q)); assert.ok(x < calc(s).chg, k); assert.equal(val(s, 'chg.sewer'), b); assert.ok(!/undefined|NaN/.test(ciNote(s, q)));
    s.ov[q] = 5; assert.equal(val(s, q), 5); s.ci = 'gdp'; assert.equal(clean(copy(s)).ci, 'cid');
  }
});
// 요율은 부가세를 뺀 공사비 구간에서 찾고, 대가에는 부가세가 다시 들어간다
test('비용산정: 면적, 공사비, 설계비, 감리비를 손으로 셈한 값과 견준다', () => {
  const s = blank(); setKind(s, 'etc'); Object.assign(s, { area: 1000, cs: 'seoul', su: 'dong' }); fitTotal(s, 1950);
  const c = calc(s), con = 1950 * 406.7 * PXI.cid[1] / PXI.cid[0], x = con / 1.1 / 1e4; near(c.tot, 1950, 1e-6); near(DEF.px.adj, PXI.cid[1] / PXI.cid[0] * 100, 0.001); near(c.con, con, 1);
  near(c.design, con * (4.33 - 0.11 * (x - 50) / 50) / 100, 0.1); near(c.superv, con * (11.65 - 0.92 * (x - 70) / 30) / 100, 0.1);
});
test('건설공사비지수로 보정하던 저장본은 단가가 그대로다', () => { const s = copy(example({}, 'etc')); s.cs = 'seoul'; delete s.std.px.q; s.std.px.adj = 106.3; const y = clean(s); assert.equal(y.std.px.q, 0); assert.equal(y.std.px.adj, 106.3); assert.ok(/건설공사비지수/.test(csNote(y, [4]))); });
test('공공건축 부대비와 철거비를 항목별로 셈한다', () => {
  const s = blank(); setKind(s, 'etc'); Object.assign(s, { area: 1000, land: 100, cs: 'seoul', su: 'dong' }); fitTotal(s, 1950); s.ov.dem = 1000;
  const c = calc(s), x = c.con / 1.1 / 1e4, P = Object.fromEntries(c.parts.map(p => [p[1], p[2]]));
  near(P.svy, c.con / 100); near(P.aux, c.con * (0.27 - 0.02 * (x - 50) / 50) / 100); near(P.int, c.design * (8.72 - 0.22 * (x - 50) / 50) / 100); near(P.cmp, c.design / 10);
  near(c.demo, 1000 * 10.2 * DEF.px.adj / 100); near(c.pm, P.svy + P.aux + P.int + P.cmp); near(c.cont, (c.land + c.con + c.design + c.superv + c.pm + c.demo) / 10);
  near(c.cost, c.land + c.con + c.design + c.superv + c.pm + c.demo + c.cont + c.chg); near(c.flow.reduce((a, r) => a + r.dev, 0), c.cost, 0.5);
  s.ov.demF = 2; near(calc(s).demo, 1000 * 10.65 * DEF.px.adj / 100);
});
test('부대비 경계: 작은 설계비, 공모 한도, 전에 넣은 비율', () => {
  const s = blank(); setKind(s, 'etc'); Object.assign(s, { area: 300, cs: 'seoul' }); fitTotal(s, 300); let c = calc(s); assert.ok(c.design / 1.1 < 1e4); assert.equal(c.intR, 0);
  const b = example({}, 'museum'); b.area = 40000; c = calc(b); assert.equal(c.parts[3][2], 10000);
  b.ov.pm = 2; c = calc(clean(copy(b))); assert.equal(c.parts, null); near(c.pm, c.con * 0.02);
  for (const k of ['mix', 'sh']) { const y = calc(example({}, k)); assert.equal(y.parts, null); assert.equal(y.demo, 0); }
});
test('종별과 감리 방식을 고르면 요율이 함께 바뀐다', () => {
  const s = blank(); setKind(s, 'etc'); Object.assign(s, { area: 1000, cs: 'own' }); fitTotal(s, 2000); s.ov['cu.4'] = s.ov.cb = 330; s.ov.dem = 0;   // 66억원, 부가세 제외 60억원
  const mid = (a, b, r) => a + (b - a) * r, c2 = calc(s); near(c2.designR, mid(4.33, 4.22, 0.2), 1e-9);
  s.ov.cls = 2; assert.equal(calc(s).cost, c2.cost); s.ov.cls = 1; let c = calc(s); near(c.designR, mid(3.9, 3.8, 0.2), 1e-9); near(c.supervR, mid(11.75, 10.49, 0.5), 1e-9); near(c.intR, mid(7.84, 7.64, 0.2), 1e-9);
  s.ov.cls = 3; c = calc(s); near(c.designR, mid(4.76, 4.65, 0.2), 1e-9); near(c.supervR, mid(14.44, 12.81, 0.5), 1e-9); near(c.intR, mid(9.59, 9.34, 0.2), 1e-9);
  s.ov.sup = 1; near(calc(s).supervR, mid(1.18, 1.14, 0.2), 1e-9); assert.deepEqual(clean(copy(s)).ov, s.ov);
  const l = example({}, 'library'), a = calc(l).cost; l.ov.cls = 3; assert.equal(calc(l).cost, a);
});
test('건설공사와 전시공사: 설계는 나눠 셈하고 감리와 부대비에는 모두 넣는다', async () => {
  const s = blank(); setKind(s, 'etc'); Object.assign(s, { area: 1000, cs: 'own' }); fitTotal(s, 2000); s.ov['cu.4'] = s.ov.cb = 330;
  const a = calc(s); Object.assign(s.ov, { exhA: 20 }); let c = calc(s); near(c.design, a.design); assert.equal(c.parts[0][2], a.parts[0][2]); near(c.parts[2][2], a.parts[2][2]); near(c.con, a.con + 2e5); assert.equal(c.landEnd, a.landEnd);
  near(c.superv, c.con * (10.73 + (11.65 - 10.73) * (100 - 860000 / 11000) / 30) / 100, 0.1);
  Object.assign(s.ov, { civA: 33 }); c = calc(s); near(c.designC, 330000 * (1.88 + 3.54) / 100); near(c.designB, a.design); near(c.con, a.con + 5.3e5); near(c.flow.reduce((x, r) => x + r.dev, 0), c.cost, 0.5);
  s.ov.civF = 4; near(calc(s).civR, 1.88 + 3.39, 1e-9); assert.ok((await build(s)).byteLength > 5000);
  s.ov.civA = s.ov.exhA = 0; assert.equal(calc(s).cost, a.cost);
  const old = copy(s); delete old.std.civT; delete old.std.design1; delete old.std.supervN; old.std.supervG = old.std.supervG.map(r => r.slice(0, 3)); assert.deepEqual(clean(old).std, s.std);
});
test('감리 방식 자동: 부가세를 뺀 공사비가 50억원보다 적으면 일반감리다', async () => {
  const s = blank(); setKind(s, 'etc'); Object.assign(s, { area: 1000, cs: 'own' }); s.fl = [{ f: 1, u: 4, g: 1000 }]; s.ov.cars = 0;
  s.ov['cu.4'] = 550; let c = calc(s); assert.equal(c.gen, false); near(c.supervR, 13.1, 1e-9);
  s.ov['cu.4'] = 549; c = calc(s); assert.equal(c.gen, true); near(c.supervR, 1.07, 0.001); assert.equal(calc(s, { con: 1.1 }).gen, true); assert.ok((await build(s)).byteLength > 5000);
  s.ov.exhA = 1; assert.equal(calc(s).gen, false); s.ov.exhA = 0;
  s.ov.sup = 2; near(calc(s).supervR, 13.1, 1e-9); s.ov.sup = 1; s.ov['cu.4'] = 900; assert.equal(calc(s).gen, true); delete s.ov.sup; assert.equal(calc(s).gen, false);
  s.std.pub.genMax = 100; assert.equal(calc(s).gen, true); s.ov.supervR = 5; assert.equal(calc(s).supervR, 5);
  const old = copy(s); delete old.std.pub.genMax; assert.equal(clean(old).std.pub.genMax, 50); for (const k of ['mix', 'sh']) assert.equal(calc(example({}, k)).gen, false);
});
