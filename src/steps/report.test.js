import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PDFDocument } from 'pdf-lib';
import { buildReport, reportName, summary, noun } from './report.js';
import { calc, transCut } from './engine.js';
import { example, blank, copy } from './model.js';
import { KIND } from './kinds.js';
const font = n => fs.readFileSync(new URL(`../assets/fonts/report-${n}.ttf`, import.meta.url)), fonts = { regular: font('regular'), bold: font('bold') };

test('모든 유형의 보고서를 A4로 만든다', async () => {
  for (const k of Object.keys(KIND)) {
    const s = example({}, k), d = await PDFDocument.load(await buildReport(s, [{ n: '1안', s }], fonts)), n = d.getPageCount();
    assert.ok(n >= 6 && n <= 14, `${k} ${n}쪽`); assert.ok(d.getPages().every(p => Math.round(p.getWidth()) === 595 && Math.round(p.getHeight()) === 842));
    assert.ok(d.getTitle().endsWith('사업성 검토 보고서'));
    assert.ok(!summary(s, calc(s)).some(t => /NaN|undefined|니다/.test(t)), summary(s, calc(s)).join('\n'));
  }
});
test('값이 비거나 이름에 없는 글자가 있어도 보고서를 만든다', async () => {
  const a = blank(); a.kind = 'mix'; const b = example({}, 'off'); b.nm = '😀 大田 ' + '가'.repeat(200); b.land = 0;
  for (const s of [a, b]) assert.ok((await buildReport(s, [], fonts, { by: '가나다😀' })).length > 10000);
});
test('보고서 파일명과 문체', () => {
  assert.equal(reportName({ nm: 'A/B [안]' }, new Date(2026, 0, 5)), '(260105)[A B  안]사업성검토보고서.pdf');
  for (const k of Object.keys(KIND)) { const c = calc(example({}, k)); for (const x of c.charges) assert.ok(!/니다|세요/.test(noun(x.why)), noun(x.why)); }
});
// 글자 데이터 길이가 홀수면 PDF에 넣을 때 위치가 어긋나 글자가 사라진다
test('보고서 글꼴의 글자 데이터는 4바이트로 맞춰져 있다', () => {
  for (const b of Object.values(fonts)) { const t = {}; for (let i = 0; i < b.readUInt16BE(4); i++) t[b.toString('latin1', 12 + i * 16, 16 + i * 16)] = b.readUInt32BE(20 + i * 16); assert.equal(b.readInt16BE(t.head + 50), 1); const n = b.readUInt16BE(t.maxp + 4); for (let i = 0; i <= n; i++) assert.equal(b.readUInt32BE(t.loca + i * 4) % 4, 0); }
});
test('아주 큰 연면적도 계산이 끝난다', () => { const s = example({}, 'off'); s.area = 1; s.far = 1e11; const c = calc(s); assert.ok(c.gfa > 1e8 && c.rows.length < 2000, `${c.gfa} ${c.rows.length}`); });
test('경상가 NPV는 불변가와 같고 IRR만 높다', () => {
  const a = example({}, 'sh'), b = copy(a); a.real = false; b.real = true; const x = calc(a), y = calc(b);
  assert.ok(y.irr > x.irr); assert.ok(Math.abs(x.npv - y.npv) / x.cost < 0.05, `${x.npv} ${y.npv}`);
});
test('광역교통부담금은 도시지역에서만 절반을 줄인다', () => { const s = example({}, 'apt'); assert.ok(transCut(s) > 0); s.zone = 'ag'; assert.equal(transCut(s), 0); });
test('환지 방식의 보고서도 만든다', async () => {
  for (const k of ['dist', 'distG']) for (const land of [100, 700, 0]) {
    const s = example({}, k); s.ud.way = 'rep'; s.land = land; const d = await PDFDocument.load(await buildReport(s, [{ n: '매수', s: example({}, k) }], fonts)); assert.ok(d.getPageCount() <= 15);
    assert.ok(!summary(s, calc(s)).some(t => /NaN|undefined|니다/.test(t)), summary(s, calc(s)).join('\n'));
  }
});
