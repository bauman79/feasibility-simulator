// 부담금 단가의 물가 연동. 고시한 지 오래된 단가에 그때부터 지금까지의 물가 상승을 곱해 앞으로의 고시를 어림한다.
import { ymNm } from './price.js';
import { IXI } from './prices.js';
export const CI = { own: '고시값 그대로', ppi: '생산자물가 연동', gdp: 'GDP 디플레이터 연동' };
export const ciOf = s => (s.ci in CI ? s.ci : 'own');
// 해마다 새로 고시하는 하수도 단가와 과밀부담금 표준건축비는 올해 값이라 뺀다
const KEY = { 'chg.stdHouse': 'house', stdDev: 'dev', 'ud.stdDev': 'dev', 'chg.water': 'etc', 'chg.heat': 'etc', 'chg.gas': 'etc' };
export const linked = (s, k, x) => { const c = ciOf(s), b = KEY[k]; return c === 'own' || !b || x == null ? x : Math.round(x * s.std.ix[c][b] / 100) * 100; };
export const qNm = q => `${Math.floor(q / 10)}년 ${q % 10}분기`;
export const whenOf = s => (ciOf(s) === 'gdp' ? qNm(s.std.ix.q) : ymNm(s.std.ix.ym));
const BASE = { house: ymNm(IXI.base.house) + ' 고시', dev: ymNm(IXI.base.dev) + ' 고시', etc: `${IXI.base.etc}년 값으로 봄` };
// 엑셀 비고와 보고서 문구. 연동하지 않으면 null
export const ciNote = (s, k) => { const c = ciOf(s), b = KEY[k]; return c === 'own' || !b ? null : `${BASE[b]}, ${CI[c].replace(' 연동', '')}로 ${whenOf(s)}까지 ${s.std.ix[c][b]}배`; };
