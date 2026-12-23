import test from 'node:test';
import assert from 'node:assert/strict';
import { calc, designTable, irrY, stdOf, supervTable, sum, verdict, yearly } from './engine.js';
import { DEF, ZONES, example, clean, setKind, groupsFor, getAt } from './model.js';
import { KIND, modeOf } from './kinds.js';

const near = (a, b, d = 1) => assert.ok(Math.abs(a - b) <= d, `${a} ≠ ${b}`);
const sh = o => ({ ...example({}, 'sh'), ...o }), lib = o => ({ ...example({}, 'library'), ...o });

for (const k in KIND) test(`${KIND[k].nm}: 현금흐름과 합계가 맞는다`, () => {
  const s = example({}, k), c = calc(s);
  for (const x of ['cost', 'mg', 'npv', 'bc']) assert.ok(Number.isFinite(c[x]), x);
  near(sum(yearly(c).map(y => y.net)), sum(c.flow.map(x => x.net)));
  if (c.pvp) { const p = c.pvp; near(p.land + p.dev + p.op + p.back, c.pvC); near(p.sale + p.rent + p.dep + p.gr + p.cv + p.ben + p.exit, c.pvB); }
  for (const g of groupsFor(s)) for (const [path] of g.items ?? []) assert.equal(typeof getAt(s.std, path), 'number', path);
});
test('공공주택: 받은 보증금은 모두 돌려준다', () => near(sum(calc(sh()).flow.map(x => x.depIn)), 0));
test('공공주택: 모두 분양하면 임대 현금흐름이 없다', () => { const c = calc(sh({ ht: [100, 0, 0, 0], sm: [1, 1, 0, 0, 0] })); near(c.gross, 0); near(c.dep, 0); near(c.landEnd, 0); assert.equal(c.H, 0); });
test('공공주택: 기금 비율은 자체자금을 뺀 만큼을 넘지 않는다', () => { const c = calc(sh({ ov: { eq: 60, fundR: 80 } })); assert.equal(c.fundR, 40); near(c.rate0, stdOf(sh(), 'fundI'), 1e-9); });
test('공공주택: 분양전환 시점이 운영 기간보다 길면 끝날 때 전환한다', () => { const c = calc(sh({ ht: [0, 0, 0, 100], ov: { cv: 50, hold: 20 } })); assert.equal(c.Tc, c.T); assert.ok(c.flow.at(-1).cv > 0); });
test('공공건축: 편익은 재무 NPV에 넣지 않는다', () => { const c = calc(lib()); near(c.npv - c.pvp.ben, c.npvF); near(calc(lib(), { ben: 2 }).npvF, c.npvF); });
test('공공건축: 이용객이 늘면 B/C가 오른다', () => assert.ok(calc(lib(), { vis: 1.5 }).bc > calc(lib()).bc));
test('공공건축: 국비 비율은 B/C를 바꾸지 않는다', () => near(calc(lib({ ov: { grant: 50 } })).bc, calc(lib()).bc, 1e-9));
test('공공 판정은 NPV와 B/C로 한다', () => { const s = lib({ ov: { ben: 60000 } }); assert.equal(verdict(s, calc(s)), 'good'); assert.equal(verdict(lib(), calc(lib())), 'hard'); });
test('회수하지 못하는 흐름은 IRR이 없다', () => { assert.equal(irrY([-100, 10, 10]), null); near(irrY([-100, 0, 0, 0, 110]), 10, 1e-6); });
test('유형을 바꿔도 땅은 남는다', () => { const s = example({}, 'apt'); s.area = 4321; s.ex = 0; setKind(s, 'museum'); assert.equal(s.area, 4321); assert.equal(modeOf(s), 'pub'); assert.equal(s.w[4], 100); });
test('유형이 없던 저장본은 복합개발로 연다', () => { const s = example({}, 'mix'), old = JSON.parse(JSON.stringify(s)); delete old.kind; delete old.ht; delete old.v; old.w = old.w.slice(0, 4); old.sm = old.sm.slice(0, 4); const x = clean(old); assert.equal(x.kind, 'mix'); assert.equal(x.w.length, 5); near(calc(x).profit, calc(s).profit); });
test('공공은 시설에 맞는 설계·감리 요율표를 쓴다', () => { const t = k => { const s = example({}, k); return [designTable(s) === s.std.design3, supervTable(s)[3][1]]; }; assert.deepEqual(t('museum'), [true, 8.97]); assert.deepEqual(t('library'), [true, 8.14]); assert.deepEqual(t('etc'), [false, 8.14]); assert.deepEqual(t('sh'), [false, 8.14]); assert.deepEqual(t('apt'), [false, 1.54]); });
test('기준 화면에는 그 시설이 쓰는 설계 요율표만 나온다', () => { const n = k => groupsFor(example({}, k)).filter(g => g.t.startsWith('설계비')).map(g => g.table); assert.deepEqual(n('museum'), ['design3']); assert.deepEqual(n('etc'), ['design']); assert.deepEqual(n('mix'), ['design']); });
test('용도지역은 갈래마다 한 번씩 나온다', () => { assert.deepEqual(ZONES.flatMap(z => z[2]).sort(), Object.keys(DEF.zones).sort()); for (const [, d, l] of ZONES) assert.ok(l.includes(d)); });
test('용도지역을 늘리기 전 저장본도 새 지역을 고를 수 있다', () => { const o = JSON.parse(JSON.stringify(example({}, 'apt'))); o.std.zones = { z3: { nm: '제3종일반주거', far: 240, bcr: 50 } }; const s = clean(o); assert.equal(s.std.zones.z3.far, 240); assert.equal(s.std.zones.gn.far, 50); });
test('어느 용도지역에서나 계산이 된다', () => { for (const k in KIND) for (const z in DEF.zones) { const c = calc({ ...example({}, k), zone: z, far: null }); for (const x of ['cost', 'npv', 'bc']) assert.ok(Number.isFinite(c[x]), k + z + x); } });
