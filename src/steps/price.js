// 공사비 단가의 출처 고르기. 두 자료 모두 지하까지 더한 연면적으로 나눈 평균이다.
import { modeOf } from './kinds.js';
import { PXI } from './prices.js';
import { SEOUL } from './seoul.js';
export const CS = { avg: '둘의 평균', pps: '조달청 실적', seoul: '서울시 가이드라인', own: '앱의 처음 값' };
export const csOf = s => (s.cs && s.cs !== 'own' && ['pub', 'dev', 'ud', 'udp'].includes(modeOf(s)) ? s.cs : 'own');
// 시설마다 견줄 유형 [조달청, 서울시]. 조달청에는 문화회관 유형이 없어 복합문화시설이 들어 있는 전시시설을 쓴다
const KEY = { museum: ['expo', 'expo'], exhibit: ['expo', 'expo'], library: ['lib', 'lib'], gym: ['gym', 'gym'], culture: ['expo', 'cult'], etc: ['gov', 'gov'] };
export const suFor = k => KEY[k]?.[1] ?? null;            // 유형마다 처음에 고를 서울시 용도
// 규모 구간을 고를 연면적. 지하 주차장은 뺀다
const sizeOf = s => (s.fl ? s.fl.reduce((a, r) => a + r.g, 0) : s.area * (s.far ?? Math.min(s.std.fac[s.kind].far, s.std.zones[s.zone].far)) / 100);
const g = x => x.toLocaleString('ko-KR');
export const bandNm = (b, i) => (b[i][0] ? `${i ? g(b[i - 1][0]) + '~' : ''}${g(b[i][0])}㎡${i ? '' : ' 미만'}` : `${g(b[i - 1][0])}㎡ 초과`);
// 공공건축의 서울시 단가: 용도와 규모 구간의 원문 값에 보정률을 곱한다. 용도가 없으면(전에 저장한 프로젝트) null
export function seoulOf(s) {
  if (modeOf(s) !== 'pub' || !SEOUL[s.su]) return null;
  const [nm, b, avg] = SEOUL[s.su], A = sizeOf(s), auto = b.findIndex(x => !x[0] || A < x[0]), i = s.sb ?? auto, all = i >= b.length, raw = all ? avg : b[i][1], adj = s.sadj ?? s.std.px.adj;
  return { nm, b, auto, all, raw, adj, size: all ? '평균' : bandNm(b, i), v: Math.round(raw * adj * 100) / 1e4 };
}
export const TNM = { gov: ['공공청사', '공공업무사무소'], expo: ['전시시설', '전시·박물관'], lib: ['도서관', '도서관'], gym: ['체육시설', '체육관'], cult: ['', '문화예술회관'] };
// 용도 u에 견줄 수 있는 두 단가. 없으면 null
export function pairOf(s, u) {
  const k = modeOf(s) === 'pub' ? (u === 4 ? KEY[s.kind] : null) : [2, 4].includes(u) && modeOf(s) !== 'sh' ? KEY.etc : null, x = s.std.px;
  if (!k) return null;
  const q = seoulOf(s), S = q?.v ?? x.seoul[k[1]];
  return { pps: x.pps[k[0]], seoul: S, avg: Math.round((x.pps[k[0]] + S) * 5) / 10, q, nm: [TNM[k[0]][0], q?.nm ?? TNM[k[1]][1]], n: PXI.n[k[0]] };
}
// 고른 출처의 단가. 공공건축은 지하에도 같은 단가를 쓴다
export function csPrice(s, k) {
  const c = csOf(s); if (c === 'own' || !(k.startsWith('cu.') || k === 'cb')) return undefined;
  return k === 'cb' ? (modeOf(s) === 'pub' ? pairOf(s, 4)[c] : undefined) : pairOf(s, +k.slice(3))?.[c];
}
export const qNm = q => `${Math.floor(q / 10)}년 ${q % 10}분기`;
// 서울시 단가를 어느 물가로 맞췄는지. q가 없으면 예전에 건설공사비지수로 맞춘 저장본
export const adjNm = s => (s.std.px.q ? `건설투자 디플레이터 ${qNm(s.std.px.q)}` : `건설공사비지수 ${ymNm(s.std.px.ym)}`);
export const ymNm = ym => `${Math.floor(ym / 100)}년 ${ym % 100}월`;
// 보고서와 엑셀에 적는 출처. 쓰지 않으면 null
export function csNote(s, us) {
  const c = csOf(s), a = us.map(u => [u, pairOf(s, u)]).filter(x => x[1]); if (c === 'own' || !a.length) return null;
  const p = a[0][1], P = `조달청 공사비정보광장 ${p.nm[0]} ${p.n}건(${PXI.from}~${PXI.to}년 공고)`, S = `서울시 ${PXI.ed}년 공사비 가이드라인 ${p.nm[1]}${p.q && !p.q.all ? `(${p.q.size})` : ''}`;
  return `${{ pps: P + ' 평균', seoul: S + (p.q && !p.q.all ? '' : ' 평균'), avg: `${P}과 ${S}의 평균` }[c]}, ${p.q && c === 'seoul' ? `원문 ${p.q.raw}만원/㎡ × 보정 ${Math.round(p.q.adj * 100) / 100}%${s.sadj == null ? `(${adjNm(s)})` : ''}` : `${c === 'seoul' ? adjNm(s) : c === 'pps' || !s.std.px.q ? ymNm(s.std.px.ym) : `${ymNm(s.std.px.ym)}, ${qNm(s.std.px.q)}`} 물가 환산`}${a.some(([u]) => s.ov['cu.' + u] != null) ? ', 사업 조건에 맞춰 단가 조정' : ''}`;
}
