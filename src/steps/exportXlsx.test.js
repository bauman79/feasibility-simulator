import { test } from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { build } from './exportXlsx.js';
import { calc } from './engine.js';
import { example } from './model.js';
test('엑셀은 모든 시트를 산식으로 채운다', async () => {
  const s = example(), wb = new ExcelJS.Workbook(); await wb.xlsx.load(await build(s));
  assert.deepEqual(wb.worksheets.map(w => w.name), ['결과표', '입력·기준', '면적·수입', '사업비', '현금흐름', 'NOI 민감도']);
  let n = 0; wb.eachSheet(w => w.eachRow(r => r.eachCell(c => { if (c.formula) { n++; assert.ok(!/undefined|NaN|\{/.test(c.formula), c.formula); } })));
  assert.ok(n > 1000); const row = wb.getWorksheet('결과표').getColumn(1).values.indexOf('이익'); assert.ok(Math.abs(wb.getWorksheet('결과표').getCell(row, 2).result - calc(s).profit) < 1);
});
