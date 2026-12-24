// 공사비 단가의 출처 고르기. 두 자료 모두 지하까지 더한 연면적으로 나눈 평균이다.
import { modeOf } from './kinds.js';
import { PXI } from './prices.js';
export const CS = { avg: '둘의 평균', pps: '조달청 실적', seoul: '서울시 가이드라인', own: '앱의 처음 값' };
export const csOf = s => (s.cs && s.cs !== 'own' && ['pub', 'dev', 'ud', 'udp'].includes(modeOf(s)) ? s.cs : 'own');
// 시설마다 견줄 유형 [조달청, 서울시]. 조달청에는 문화회관 유형이 없어 복합문화시설이 들어 있는 전시시설을 쓴다
const KEY = { museum: ['expo', 'expo'], exhibit: ['expo', 'expo'], library: ['lib', 'lib'], gym: ['gym', 'gym'], culture: ['expo', 'cult'], etc: ['gov', 'gov'] };
export const TNM = { gov: ['공공청사', '공공업무사무소'], expo: ['전시시설', '전시·박물관'], lib: ['도서관', '도서관'], gym: ['체육시설', '체육관'], cult: ['', '문화예술회관'] };
// 용도 u에 견줄 수 있는 두 단가. 없으면 null
export function pairOf(s, u) {
  const k = modeOf(s) === 'pub' ? (u === 4 ? KEY[s.kind] : null) : [2, 4].includes(u) && modeOf(s) !== 'sh' ? KEY.etc : null, x = s.std.px;
  return k && { pps: x.pps[k[0]], seoul: x.seoul[k[1]], avg: Math.round((x.pps[k[0]] + x.seoul[k[1]]) * 5) / 10, nm: [TNM[k[0]][0], TNM[k[1]][1]], n: PXI.n[k[0]] };
}
// 고른 출처의 단가. 공공건축은 지하에도 같은 단가를 쓴다
export function csPrice(s, k) {
  const c = csOf(s); if (c === 'own' || !(k.startsWith('cu.') || k === 'cb')) return undefined;
  return k === 'cb' ? (modeOf(s) === 'pub' ? pairOf(s, 4)[c] : undefined) : pairOf(s, +k.slice(3))?.[c];
}
export const ymNm = ym => `${Math.floor(ym / 100)}년 ${ym % 100}월`;
// 보고서와 엑셀에 적는 출처. 쓰지 않으면 null
export function csNote(s, us) {
  const c = csOf(s), a = us.map(u => [u, pairOf(s, u)]).filter(x => x[1]); if (c === 'own' || !a.length) return null;
  const p = a[0][1], P = `조달청 공사비정보광장 ${p.nm[0]} ${p.n}건(${PXI.from}~${PXI.to}년 공고)`, S = `서울시 ${PXI.ed}년 공사비 가이드라인 ${p.nm[1]}`;
  return `${{ pps: P + ' 평균', seoul: S + ' 평균', avg: `${P}과 ${S}의 평균` }[c]}, ${ymNm(s.std.px.ym)} 물가 환산${a.some(([u]) => s.ov['cu.' + u] != null) ? ', 사업 조건에 맞춰 단가 조정' : ''}`;
}
