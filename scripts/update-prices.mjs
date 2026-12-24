// 공사비 단가 갱신: npm run prices
// 조달청 공사비정보광장의 유형별 공사비 통계와 건설공사비지수를 읽어 src/steps/prices.js를 새로 쓴다.
// 서울시 가이드라인은 격년 책자라 자동으로 읽을 수 없다. 새 책자가 나오면 아래 SEOUL만 고친다.
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const YEARS = 4;                                          // 최근 몇 해의 공사를 쓸지
// 신축 평균(만원/㎡, 부가가치세 포함). ym: 책자의 물가 기준 달
const SEOUL = { ed: 2024, ym: 202403, v: { gov: 417.5, expo: 466.4, cult: 491.2, lib: 436, gym: 421.5 } };
// 앱의 이름 → 조달청 시설물 유형 번호의 앞자리
const TYPES = { gov: '0101', expo: '0110', lib: '0108', gym: '010902' };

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
const seoul = Object.fromEntries(Object.entries(SEOUL.v).map(([k, v]) => [k, r1(v * last / idx[SEOUL.ym])]));
const all = [...Object.values(pps), ...Object.values(seoul)];
if (!all.every(x => x > 100 && x < 2000) || !Object.values(n).every(x => x > 0)) throw new Error('읽은 값이 이상해 파일을 고치지 않았습니다: ' + JSON.stringify({ pps, n, seoul }));

const px = { ym, pps, seoul }, at = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
writeFileSync(new URL('../src/steps/prices.js', import.meta.url), `// npm run prices가 쓰는 파일. 손으로 고치지 않는다. 단위 만원/㎡, 부가가치세 포함, ${ym}의 물가
export const PX = ${JSON.stringify(px)};
// n: 조달청 공사 건수, from~to: 공고 연도, ed·base: 서울시 책자의 판과 물가 기준, idx: 비주거용건물 건설공사비지수
export const PXI = ${JSON.stringify({ at, from, to: now, n, ed: SEOUL.ed, base: SEOUL.ym, raw: SEOUL.v, idx: [idx[SEOUL.ym], last] })};
`);
console.log({ at, ym, 지수: last, 조달청: pps, 건수: n, 서울시: seoul });
