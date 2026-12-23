import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calc, solve, feeRate, autoFloors, sum, val } from './engine.js';
import { example, blank, clean, makeStd, DEF, GROUPS, getAt } from './model.js';
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
const mk = o => ({ ...example(), ...o }), item = (c, id) => c.charges.find(x => x.id === id);

test('층별 면적의 합은 용적률 면적과 같다', () => { const s = mk(); near(sum(autoFloors(s).map(r => r.g)), 8000); near(calc(s).far, 400); });
test('사업비와 이익 항등식', () => { const c = calc(mk()); near(c.cost, c.land + c.tax + c.con + c.design + c.superv + c.cont + c.pm + c.chg + c.sell + c.fin); near(c.profit, c.sale + c.value - c.cost); });
test('현금흐름의 유출은 사업비와 같다', () => { const c = calc(mk()); near(sum(c.flow.map(x => x.dev)), c.base); near(sum(c.flow.map(x => x.saleIn)), c.sale); near(sum(c.flow.map(x => x.depIn)), 0, 1e-3); });
test('자기자본 흐름의 합은 전체 순현금에서 이자를 뺀 값이다', () => { for (const o of [{}, { sm: [1, 1, 1, 1] }, { sm: [0, 0, 0, 0] }, { land: 100 }]) { const c = calc(mk(o)); near(sum(c.flow.map(x => x.ecf)), sum(c.flow.map(x => x.net - x.int - x.fee)), 1e-6); } });
test('자기자본 100%면 이자와 수수료가 없다', () => near(calc(mk({ ov: { eq: 100 } })).fin, 0));
test('0을 넣으면 0으로 계산한다', () => { const c = calc(mk({ ov: { cont: 0, pm: 0, designR: 0, supervR: 0 } })); assert.equal(c.cont + c.pm + c.design + c.superv, 0); });
test('금리가 오르면 자기자본 수익률이 떨어진다', () => assert.ok(calc(mk({ land: 800 }), { rate: 2 }).eirr < calc(mk({ land: 800 })).eirr));
test('손익분기에서 이익률이 0이다', () => { const s = mk(); for (const [k, lo, hi] of [['price', 0.1, 6], ['land', 0, 6], ['con', 0, 6]]) near(calc(s, { [k]: solve(s, k, 0, lo, hi) }).mg, 0, 1e-6); });
test('설계 요율은 구간 사이를 직선보간한다', () => { near(feeRate([[100, 4.22], [200, 4.1]], 150e4), 4.16); near(calc(mk({ ov: { designR: 5 } })).designR, 5); });
test('법정 주차', () => { const c = calc(mk({ w: [0, 0, 100, 0] })); assert.equal(c.cars, 80); });
test('상가는 층에 따라 단가가 다르고 직접 고칠 수 있다', () => { const s = mk({ w: [0, 100, 0, 0], sm: [1, 1, 1, 1], fp: { 's2-1': 999 } }), r = calc(s).rows; near(r[0].price, 2100); near(r[1].price, 999); near(r[2].price, 1050); });
test('층별 면적을 직접 넣으면 그대로 쓴다', () => { const c = calc(mk({ fl: [{ f: -1, u: 1, g: 500 }, { f: 1, u: 1, g: 1000 }, { f: 2, u: 2, g: 1000 }] })); near(c.gfa, 2000); near(c.bs, 500); near(c.far, 100); });
test('부담금은 규모에 따라 의무가 바뀐다', () => {
  const a = calc(mk()); assert.equal(item(a, 'trans').on, true); assert.equal(item(a, 'school').on, false); assert.equal(item(a, 'art').on, false); assert.equal(item(a, 'crowd').on, false);
  const b = calc(mk({ area: 12000 })); assert.equal(item(b, 'school').on, true); assert.equal(item(b, 'art').on, true);
  const o = calc(mk({ ch: { trans: { on: false }, gas: { on: true, amt: 5000 } } })); assert.equal(item(o, 'trans').val, 0); assert.equal(item(o, 'gas').val, 5000);
});
test('과밀부담금은 별표 2 산식을 따른다', () => {
  const s = mk({ area: 10000, w: [0, 0, 100, 0], ov: { cars: 0 } }), c = calc(s);         // 연면적 40,000㎡, 주차 0
  near(item(c, 'crowd').val, ((25000 - 5000) * 0.05 + 15000 * 0.1) * 239.2);
  near(item(calc({ ...s, ov: { cars: 600 } }), 'crowd').val, (64000 - 24000 - 5000) * 0.1 * 239.2);
});
test('빈 프로젝트도 오류 없이 계산한다', () => { const c = calc(blank()); assert.ok(Number.isFinite(c.cost)); assert.ok(Number.isFinite(c.mg)); assert.equal(c.irr, null); });
test('용도와 방식을 바꿔도 숫자가 깨지지 않는다', () => { for (const w of [[100, 0, 0, 0], [0, 100, 0, 0], [0, 0, 0, 100], [25, 25, 25, 25]]) for (const sm of [[1, 1, 1, 1], [0, 0, 0, 0]]) for (const ov of [{}, { mon: 0, pre: 0, hold: 0 }, { cap: 0 }, { vac: 100 }]) { const c = calc(mk({ w, sm, ov })); for (const k of ['cost', 'all', 'npv', 'bc', 'peak', 'noi']) assert.ok(Number.isFinite(c[k]), `${k} ${w} ${sm}`); } });
test('기준 화면의 모든 항목이 실제 기준값을 가리킨다', () => { for (const g of GROUPS) for (const [k] of g.items || []) assert.equal(typeof getAt(DEF, k), 'number', k); assert.equal(makeStd({ 'cu.0': 300, 'x.y': 1 }).cu[0], 300); assert.equal(val(mk({ std: makeStd({ rate: 9 }) }), 'rate'), 9); });
test('저장본을 읽을 때 잘못된 값을 바로잡는다', () => { assert.equal(clean({ a: 1 }), null); assert.equal(clean(null), null); const s = clean({ ...JSON.parse(JSON.stringify(example())), area: 'x', zone: '__proto__x', fl: [{ f: 'a', u: 9, g: -1 }] }); assert.equal(s.area, 0); assert.equal(s.zone, 'zj'); calc(s); near(calc(clean(JSON.parse(JSON.stringify(example())))).profit, calc(example()).profit); });
