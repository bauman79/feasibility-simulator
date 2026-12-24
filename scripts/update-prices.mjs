// 공사비 단가 갱신: npm run prices
// 조달청 공사비정보광장의 유형별 공사비 통계와 건설공사비지수를 읽어 src/steps/prices.js를 새로 쓴다.
// 서울시 가이드라인은 격년 책자라 자동으로 읽을 수 없다. 새 책자가 나오면 src/steps/seoul.js만 고친다.
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SEOUL, SEOUL_ED, SEOUL_YM } from '../src/steps/seoul.js';
import { execFileSync } from 'node:child_process';

const YEARS = 4;                                          // 최근 몇 해의 공사를 쓸지
const AVG = { ed: SEOUL_ED, ym: SEOUL_YM, v: Object.fromEntries(['gov', 'expo', 'cult', 'lib', 'gym'].map(k => [k, SEOUL[k][2]])) };   // 민간 업무시설 등에 쓰는 평균
// 앱의 이름 → 조달청 시설물 유형 번호의 앞자리
const TYPES = { gov: '0101', expo: '0110', lib: '0108', gym: '010902' };
// 부담금 단가를 고시한 달. house: 공공건설임대주택 표준건축비, dev: 광역교통 표준개발비, etc: 상수도·난방·가스(2024년 값으로 본다)
// 새 고시가 나오면 model.js의 stdHouse, stdDev와 여기 달을 함께 고친다
const LEVY = { house: 202302, dev: 202404, etc: 2024 };

const BASE = 'https://pcae.g2b.go.kr:8044', DIR = '/pbs/psa/psa0110/';
const curl = (...a) => execFileSync('curl', ['-sSL', '--fail', '-m', '60', '-A', 'Mozilla/5.0', ...a], { encoding: 'utf8', maxBuffer: 5e7 });
const jar = join(mkdtempSync(join(tmpdir(), 'prices-')), 'c'), page = curl(BASE + DIR + 'popup3.do', '-c', jar), token = page.match(/name="X-CSRF-TOKEN" content="([^"]*)"/)?.[1] ?? '';
const ask = (path, form) => { const r = curl(BASE + DIR + path, '-b', jar, '-e', BASE + DIR + 'popup3.do', '-H', 'X-Requested-With: XMLHttpRequest', '-H', 'dataType: json', '-H', 'Accept: application/json', ...Object.entries({ ...form, 'X-CSRF-TOKEN': token }).flatMap(([k, v]) => ['--data-urlencode', `${k}=${v}`])); let d; try { d = JSON.parse(r); } catch { d = {}; } if (!d.list1) throw new Error(`${path} 응답이 표가 아닙니다: ${r.slice(0, 200)}`); return d; };
const rows = ([h, ...a]) => a.map(r => Object.fromEntries(h.map((k, i) => [k, r[i]]))), sum = a => a.reduce((x, y) => x + y, 0), r1 = x => Math.round(x * 10) / 10;

// 비주거용건물 건설공사비지수. 2023년부터 2020년=100이라 그 전과 바로 견줄 수 없다
const now = new Date().getFullYear(), idx = Object.fromEntries(rows(ask('getIndxList.sjson', { bssYear: now }).list3).filter(x => x.nsoMngItemNm === '비주거용건물' && x.bssDate >= 'M202301').map(x => [+x.bssDate.slice(1), +x.nsoMngItemVal]));
const ym = Math.max(...Object.keys(idx).map(Number)), last = idx[ym], from = Math.max(2023, now - YEARS + 1);
const avg = y => { const a = Object.keys(idx).filter(k => +k.slice(0, 4) === y).map(k => idx[k]); return sum(a) / a.length; };
const stat = rows(ask('getFcltyTyNumCnstcstStatList.sjson', { startBidNtceDate: `${from}0101`, endBidNtceDate: `${now}1231` }).list1);
const pps = {}, n = {};
for (const [k, code] of Object.entries(TYPES)) {
  const a = stat.filter(x => x.cciNo01.startsWith(code) && +x.bssYear >= from && x.unitCnstcstSum > 0);
  n[k] = sum(a.map(x => x.cnstwkNum)); pps[k] = r1(sum(a.map(x => x.unitCnstcstSum * last / avg(+x.bssYear))) / n[k] / 1e4);
}

// 한국은행 경제통계시스템: 생산자물가지수 총지수(월)와 GDP 디플레이터의 건설투자 항목(분기). 공개 시험용 키는 한 번에 10개까지 준다
const ecos = (stat, cyc, a, b, item) => { const d = JSON.parse(curl(`https://ecos.bok.or.kr/api/StatisticSearch/sample/json/kr/1/10/${stat}/${cyc}/${a}/${b}/${item}`)), l = d.StatisticSearch?.row; if (!l?.length) throw new Error(`한국은행 ${stat} ${a}~${b} 값을 읽지 못했습니다: ${JSON.stringify(d).slice(0, 200)}`); return l.map(x => [x.TIME, +x.DATA_VALUE]); };
const back = (y, m, k) => { const i = y * 12 + m - 1 - k; return `${Math.floor(i / 12)}${String(i % 12 + 1).padStart(2, '0')}`; }, mon = new Date().getMonth() + 1, qOf = v => `${String(v).slice(0, 4)}Q${Math.ceil(+String(v).slice(4) / 3)}`;
const ppi = (c, a, b = a) => ecos('404Y014', c, a, b, '*AA'), cid = (c, a, b = a) => ecos('200Y112', c, a, b, '1020111'), pN = ppi('M', back(now, mon, 9), back(now, mon, 0)).at(-1), gN = cid('Q', `${now - 1}Q1`, `${now}Q4`).at(-1);
const ratio = (get, cyc, end, per) => Object.fromEntries(Object.entries(LEVY).map(([k, v]) => [k, Math.round(end / (v > 9999 ? get(cyc, per(v)) : get('A', v))[0][1] * 1000) / 1000]));
const ix = { ym: +pN[0], q: +gN[0].replace('Q', ''), ppi: ratio(ppi, 'M', pN[1], String), cid: ratio(cid, 'Q', gN[1], qOf) };
if (![...Object.values(ix.ppi), ...Object.values(ix.cid)].every(x => x > 0.7 && x < 2)) throw new Error('물가 배율이 이상해 파일을 고치지 않았습니다: ' + JSON.stringify(ix));

// 서울시 단가의 보정률: 가장 최근 분기 ÷ 책자가 나온 해의 연간 건설투자 디플레이터. 한국은행 보도자료처럼 소수 첫째 자리 지수로 나눈다
const cidN = r1(gN[1]), cid0 = r1(cid('A', AVG.ed)[0][1]), adj = Math.round(cidN / cid0 * 1e7) / 1e5, seoul = Object.fromEntries(Object.entries(AVG.v).map(([k, v]) => [k, r1(v * adj / 100)]));
if (![...Object.values(pps), ...Object.values(seoul)].every(x => x > 100 && x < 2000) || !Object.values(n).every(x => x > 0)) throw new Error('읽은 값이 이상해 파일을 고치지 않았습니다: ' + JSON.stringify({ pps, n, seoul }));
const px = { ym, q: ix.q, adj, pps, seoul }, at = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
writeFileSync(new URL('../src/steps/prices.js', import.meta.url), `// npm run prices가 쓰는 파일. 손으로 고치지 않는다. 단위 만원/㎡, 부가가치세 포함
// ym: 조달청 단가의 물가 기준 달(건설공사비지수), q: 서울시 단가의 물가 기준 분기(건설투자 디플레이터)
// adj: 서울시 책자의 물가를 지금으로 바꾸는 보정률(%)
export const PX = ${JSON.stringify(px)};
// n: 조달청 공사 건수, from~to: 공고 연도, ed·base: 서울시 책자의 판과 물가 기준, cid: 건설투자 디플레이터(책자가 나온 해의 연간, 최근 분기)
export const PXI = ${JSON.stringify({ at, from, to: now, n, ed: AVG.ed, base: AVG.ym, raw: AVG.v, cid: [cid0, cidN] })};
// 부담금 단가의 물가 배율(고시한 때 → 지금). ppi: 생산자물가지수, cid: 건설투자 디플레이터. ym·q: 마지막 달과 분기
export const IX = ${JSON.stringify(ix)};
export const IXI = ${JSON.stringify({ base: LEVY })};
`);
console.log({ at, ym, 지수: last, 조달청: pps, 건수: n, 서울시: seoul, 부담금배율: ix, 보정률: adj });
