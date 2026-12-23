// 기준값과 프로젝트의 모양. 기준은 여기 한 곳에만 두고, 사용자가 고친 값만 따로 저장한다.
const LAW = 'https://www.law.go.kr/';
export const CHECKED = '2026-12-23';
export const DEF = {
  zones: {
    z1: { nm: '제1종일반주거', far: 150, bcr: 60 }, z2: { nm: '제2종일반주거', far: 200, bcr: 60 }, z3: { nm: '제3종일반주거', far: 250, bcr: 50 },
    zj: { nm: '준주거', far: 400, bcr: 60 }, zi: { nm: '준공업', far: 400, bcr: 60 }, cn: { nm: '근린상업', far: 600, bcr: 60 }, cg: { nm: '일반상업', far: 800, bcr: 60 }, cc: { nm: '중심상업', far: 1000, bcr: 60 },
  },
  eff: [75, 60, 55, 55], unit: 59, footR: 80,
  park: { h30: 0.5, h60: 0.8, h: 1, hm2: 75, 1: 134, 2: 100, 3: 134 }, pk: 100, car: 40,
  cu: [290, 260, 300, 360], cb: 210, cont: 5, pm: 3,
  grade: 1,                                               // 도서 등급 0 기본 · 1 중급 · 2 상급
  // 공사비(억원), 기본, 중급, 상급. 주거·근생·판매·업무가 드는 제2종(보통)
  design: [[0.5, 7.61, 9.51, 11.41], [1, 6.95, 8.69, 10.43], [2, 6.05, 7.57, 9.08], [3, 5.26, 6.57, 7.88], [5, 4.79, 5.98, 7.18], [10, 4.26, 5.32, 6.39], [20, 3.77, 4.72, 5.66], [30, 3.58, 4.48, 5.38], [50, 3.46, 4.33, 5.20], [100, 3.38, 4.22, 5.07], [200, 3.28, 4.10, 4.92], [300, 3.23, 4.03, 4.84], [500, 3.18, 3.98, 4.77], [1000, 3.12, 3.90, 4.68], [2000, 3.07, 3.84, 4.60], [3000, 3.03, 3.79, 4.55], [5000, 2.99, 3.73, 4.48]],
  superv: [[0.5, 2.24], [1, 2.11], [2, 1.68], [3, 1.54], [5, 1.43], [10, 1.23], [20, 1.13], [30, 1.09], [50, 1.07], [100, 1.04], [200, 1.01], [300, 1.00], [500, 0.98], [1000, 0.97], [2000, 0.95], [3000, 0.94], [5000, 0.93]],
  sp: [1800, 2100, 1500, 1700], rp: [3.2, 5.5, 3.4, 5], shopF: { b: 60, f2: 60, f3: 50, f4: 45 },
  sr: 95, sell: 4, vac: 5, opex: 15, cap: 4.5, dep: 10, grow: 3, growY: 2, hold: 10,
  pre: 9, mon: 27, eq: 20, rate: 6.5, fee: 1, dr: 8, goal: 10,
  tax: { land: 4.6, build: 3.16, baseB: 50, holdB: 0.25, baseL: 50, holdL: 0.4 },
  chg: {
    sewer: 928000, sew: [5, 30, 15, 20], water: 2500, stdHouse: 1120000, transR: 4, transCut: 50, schoolR: 0.4,
    stdCrowd: 2392000, crowdFree: 5000, crowdMinO: 25000, crowdMinS: 15000, crowdLo: 5, crowdR: 10, artH: 0.1, artN: 0.7, artN2: 0.5, heat: 25000, gas: 3000,
  },
};
// 근거 상태: ok 원문 확인 · chk 확인 필요 · asm 사업마다 다른 가정
export const GROUPS = [
  { t: '용적률·건폐율', st: 'ok', src: '서울특별시 도시계획 조례 제44조, 제48조', url: LAW + '자치법규/서울특별시도시계획조례', note: '서울도심과 지구단위계획구역은 상한이 다릅니다.', items: Object.keys(DEF.zones).flatMap(z => [[`zones.${z}.far`, `${DEF.zones[z].nm} 용적률`, '%'], [`zones.${z}.bcr`, `${DEF.zones[z].nm} 건폐율`, '%']]) },
  { t: '법정 주차', st: 'ok', src: '서울특별시 주차장 설치 및 관리 조례 별표 2', url: LAW + '자치법규/서울특별시주차장설치및관리조례', note: '상가는 근린생활시설 기준입니다. 판매시설이면 100㎡로 바꾸세요.', items: [['park.1', '상가 1대당 시설면적', '㎡'], ['park.2', '업무 1대당 시설면적', '㎡'], ['park.3', '숙박 1대당 시설면적', '㎡'], ['park.h30', '주거 전용 30㎡ 이하', '대/세대'], ['park.h60', '주거 전용 60㎡ 이하', '대/세대'], ['park.h', '주거 전용 60㎡ 초과', '대/세대']] },
  { t: '주차 보조 기준', st: 'chk', src: '주택건설기준 등에 관한 규정 제27조', url: LAW + '법령/주택건설기준등에관한규정', note: '전용면적당 대수표는 그림이라 값을 직접 확인하지 못했습니다.', items: [['park.hm2', '주거 1대당 전용면적 합계', '㎡'], ['pk', '법정 대비 계획 대수', '%'], ['car', '1대당 지하면적', '㎡']] },
  { t: '설계비 요율 (제2종)', st: 'ok', src: '건축사 업무범위와 대가기준 별표 4', url: LAW + '행정규칙/공공발주사업에대한건축사의업무범위와대가기준', note: '공공발주 기준입니다. 민간 계약은 협의로 정합니다. 구간 사이는 직선보간합니다.', table: 'design', head: ['공사비(억원)', '기본', '중급', '상급'] },
  { t: '감리비 요율 (제2종)', st: 'ok', src: '건축사 업무범위와 대가기준 별표 5', url: LAW + '행정규칙/공공발주사업에대한건축사의업무범위와대가기준', note: '비상주 공사감리 요율입니다. 상주감리나 주택법 감리 대상이면 더 큽니다.', table: 'superv', head: ['공사비(억원)', '요율'] },
  { t: '취득세', st: 'chk', src: '지방세법 제11조', url: LAW + '법령/지방세법', note: '본세(토지 4%, 신축 2.8%)는 원문에서 확인했고, 지방교육세와 농어촌특별세를 더한 합계는 확인이 필요합니다. 법인 중과는 넣지 않았습니다.', items: [['tax.land', '토지', '%'], ['tax.build', '신축 건물', '%']] },
  { t: '과밀부담금', st: 'ok', src: '수도권정비계획법 시행령 제17조, 별표 2', url: LAW + '법령/수도권정비계획법시행령', note: '업무·판매가 주용도인 신축 건물의 산식입니다. 표준건축비는 2026년 값입니다.', items: [['chg.stdCrowd', '표준건축비', '원/㎡'], ['chg.crowdMinO', '업무·복합 기준면적', '㎡'], ['chg.crowdMinS', '판매 기준면적', '㎡'], ['chg.crowdFree', '기초공제', '㎡'], ['chg.crowdLo', '기준면적까지 요율', '%'], ['chg.crowdR', '기준면적 초과 요율', '%']] },
  { t: '학교용지부담금', st: 'ok', src: '학교용지 확보 등에 관한 특례법 제5조의2', url: LAW + '법령/학교용지확보등에관한특례법', items: [['chg.schoolR', '분양가 대비', '%']] },
  { t: '미술작품', st: 'ok', src: '서울시 건축물 미술작품 안내', url: 'https://news.seoul.go.kr/culture/archives/529821', note: '비주거는 2만㎡를 넘는 부분에 낮은 비율을 씁니다.', items: [['chg.artH', '공동주택', '%'], ['chg.artN', '비주거 2만㎡까지', '%'], ['chg.artN2', '비주거 2만㎡ 초과', '%']] },
  { t: '광역교통시설부담금', st: 'chk', src: '광역교통법 제11조의2·3, 시행령 제16조의2', url: LAW + '법령/대도시권광역교통관리에관한특별법', note: '부과율과 도시지역 경감은 확인했습니다. 표준건축비는 최신 고시로 바꾸세요.', items: [['chg.stdHouse', '표준건축비', '원/㎡'], ['chg.transR', '부과율', '%'], ['chg.transCut', '도시지역 경감', '%']] },
  { t: '상하수도·난방·가스', st: 'chk', src: '서울시 공고와 공급사 기준', note: '하수도는 2025년 난지 단가를 인용한 자료의 값이고, 나머지는 예전 앱의 값입니다. 해당 지역의 올해 단가로 바꾸세요.', items: [['chg.sewer', '하수도 원인자부담금', '원/㎥'], ...['주거', '상가', '업무', '숙박'].map((n, u) => [`chg.sew.${u}`, `${n} 하루 오수량`, 'L/㎡']), ['chg.water', '상수도', '원/㎡'], ['chg.heat', '지역난방', '원/㎡'], ['chg.gas', '도시가스', '원/㎡']] },
  { t: '재산세', st: 'chk', src: '지방세법', url: LAW + '법령/지방세법', note: '임대하는 부분에만 매깁니다. 종합부동산세는 넣지 않았습니다.', items: [['tax.baseB', '건물 과표 비율', '%'], ['tax.holdB', '건물 세율', '%'], ['tax.baseL', '토지 과표 비율', '%'], ['tax.holdL', '토지 세율', '%']] },
  { t: '공사비', st: 'asm', items: [...['주거', '상가', '업무', '숙박'].map((n, u) => [`cu.${u}`, n, '만원/㎡']), ['cb', '지하', '만원/㎡'], ['cont', '예비비', '%'], ['pm', '사업관리·부대비', '%']] },
  { t: '면적', st: 'asm', items: [...['주거', '상가', '업무', '숙박'].map((n, u) => [`eff.${u}`, `${n} 전용률`, '%']), ['unit', '주거 1세대 전용', '㎡'], ['footR', '건폐율 사용 비율', '%']] },
  { t: '분양·임대', st: 'asm', note: '상가 단가는 1층 기준이고, 다른 층은 비율로 낮춥니다.', items: [...['주거', '상가', '업무', '숙박'].flatMap((n, u) => [[`sp.${u}`, `${n} 분양가`, '만원/㎡'], [`rp.${u}`, `${n} 월 임대료`, '만원/㎡']]), ['shopF.b', '상가 지하층', '%'], ['shopF.f2', '상가 2층', '%'], ['shopF.f3', '상가 3층', '%'], ['shopF.f4', '상가 4층 이상', '%'], ['sr', '분양률', '%'], ['sell', '분양 경비', '%']] },
  { t: '임대 운영', st: 'asm', items: [['vac', '공실률', '%'], ['opex', '운영비', '%'], ['dep', '보증금', '개월분'], ['grow', '임대료 상승률', '%'], ['growY', '상승 주기', '년'], ['hold', '보유 기간', '년'], ['cap', '환원율(Cap Rate)', '%']] },
  { t: '일정·자금·판정', st: 'asm', items: [['pre', '인허가·준비', '개월'], ['mon', '공사', '개월'], ['eq', '자기자본 비율', '%'], ['rate', '대출 금리', '%'], ['fee', '대출 수수료', '%'], ['dr', '할인율', '%'], ['goal', '목표 이익률', '%']] },
];
export const ST = { ok: '원문 확인', chk: '확인 필요', asm: '사업 가정' };

export const copy = x => JSON.parse(JSON.stringify(x));
export const getAt = (o, k) => k.split('.').reduce((x, p) => x?.[p], o);
export function putAt(o, k, v) { const p = k.split('.'), l = p.pop(), t = p.reduce((x, i) => x?.[i], o); if (t && l in t && typeof t[l] === 'number') t[l] = v; return o; }
// my: 사용자가 고친 기준 { 'cu.0': 300 }
export const makeStd = (my = {}) => Object.entries(my).reduce((o, [k, v]) => (Number.isFinite(v) ? putAt(o, k, v) : o), copy(DEF));
export const blank = my => ({ v: 1, nm: '', area: 0, land: 0, zone: 'zj', far: null, w: [60, 15, 25, 0], sm: [1, 1, 0, 0], fl: null, fp: {}, ov: {}, ch: {}, ex: false, std: makeStd(my) });
export const example = my => ({ ...blank(my), nm: '예시 대지', area: 2000, land: 1900, ex: true });

const num = (x, d = 0) => (Number.isFinite(x) && x >= 0 ? Math.min(x, 1e9) : d);
const nums = (x, d) => d.map((v, i) => num(x?.[i], v));
const merge = (d, x) => (typeof d === 'number' ? num(x, d) : typeof d === 'string' ? d : Array.isArray(d) ? d.map((v, i) => merge(v, x?.[i])) : Object.fromEntries(Object.entries(d).map(([k, v]) => [k, merge(v, x?.[k])])));
const flat = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, v]) => Number.isFinite(v) && v >= 0));
// 저장본과 파일은 모양이 어긋날 수 있으니 읽을 때마다 바로잡는다. 프로젝트가 아니면 null.
export function clean(x) {
  if (!x || typeof x !== 'object' || !Array.isArray(x.w) || !Array.isArray(x.sm)) return null;
  const b = blank();
  return {
    ...b, nm: String(x.nm ?? '').slice(0, 60), area: num(x.area), land: num(x.land), zone: DEF.zones[x.zone] ? x.zone : b.zone, far: Number.isFinite(x.far) ? num(x.far) : null,
    w: nums(x.w, b.w), sm: x.sm.slice(0, 4).map(v => (v ? 1 : 0)).concat(0, 0, 0, 0).slice(0, 4),
    fl: Array.isArray(x.fl) ? x.fl.slice(0, 200).map(r => ({ f: Math.max(-10, Math.min(120, Math.round(r?.f) || 1)), u: [0, 1, 2, 3].includes(r?.u) ? r.u : 0, g: num(r?.g) })) : null,
    fp: flat(x.fp), ov: flat(x.ov), ex: !!x.ex, std: merge(DEF, x.std),
    ch: Object.fromEntries(Object.entries(x.ch && typeof x.ch === 'object' ? x.ch : {}).map(([k, v]) => [k, { ...(typeof v?.on === 'boolean' ? { on: v.on } : {}), ...(Number.isFinite(v?.amt) ? { amt: num(v.amt) } : {}) }])),
  };
}
