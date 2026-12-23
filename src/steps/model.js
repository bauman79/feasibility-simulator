// 기준값과 프로젝트의 모양. 기준은 여기 한 곳에만 두고, 사용자가 고친 값만 따로 저장한다.
import { KIND, FAC, kindOf } from './kinds.js';
const LAW = 'https://www.law.go.kr/';
export const CHECKED = '2026-12-23';
export const DEF = {
  zones: {
    e1: { nm: '제1종전용주거', far: 100, bcr: 50 }, e2: { nm: '제2종전용주거', far: 120, bcr: 40 },
    z1: { nm: '제1종일반주거', far: 150, bcr: 60 }, z2: { nm: '제2종일반주거', far: 200, bcr: 60 }, z3: { nm: '제3종일반주거', far: 250, bcr: 50 },
    zj: { nm: '준주거', far: 400, bcr: 60 },
    cn: { nm: '근린상업', far: 600, bcr: 60 }, cg: { nm: '일반상업', far: 800, bcr: 60 }, cc: { nm: '중심상업', far: 1000, bcr: 60 }, cd: { nm: '유통상업', far: 600, bcr: 60 },
    zi: { nm: '준공업', far: 400, bcr: 60 }, ig: { nm: '일반공업', far: 200, bcr: 60 }, ie: { nm: '전용공업', far: 200, bcr: 60 },
    gn: { nm: '자연녹지', far: 50, bcr: 20 }, gp: { nm: '생산녹지', far: 50, bcr: 20 }, gc: { nm: '보전녹지', far: 50, bcr: 20 },
    mp: { nm: '계획관리', far: 100, bcr: 40 }, mg: { nm: '생산관리', far: 80, bcr: 20 }, mc: { nm: '보전관리', far: 80, bcr: 20 }, ag: { nm: '농림', far: 80, bcr: 20 }, na: { nm: '자연환경보전', far: 80, bcr: 20 },
  },
  eff: [75, 60, 55, 55, 70], unit: 59, footR: 80,
  park: { h30: 0.5, h60: 0.8, h: 1, hm2: 75, 1: 134, 2: 100, 3: 134, 4: 100 }, pk: 100, car: 40,
  cu: [290, 260, 300, 360, 380], cb: 210, cont: 5, pm: 3,
  grade: 1,                                               // 도서 등급 0 기본 · 1 중급 · 2 상급
  // 공사비(억원), 기본, 중급, 상급. 주거·근생·판매·업무가 드는 제2종(보통)
  design: [[0.5, 7.61, 9.51, 11.41], [1, 6.95, 8.69, 10.43], [2, 6.05, 7.57, 9.08], [3, 5.26, 6.57, 7.88], [5, 4.79, 5.98, 7.18], [10, 4.26, 5.32, 6.39], [20, 3.77, 4.72, 5.66], [30, 3.58, 4.48, 5.38], [50, 3.46, 4.33, 5.20], [100, 3.38, 4.22, 5.07], [200, 3.28, 4.10, 4.92], [300, 3.23, 4.03, 4.84], [500, 3.18, 3.98, 4.77], [1000, 3.12, 3.90, 4.68], [2000, 3.07, 3.84, 4.60], [3000, 3.03, 3.79, 4.55], [5000, 2.99, 3.73, 4.48]],
  superv: [[0.5, 2.24], [1, 2.11], [2, 1.68], [3, 1.54], [5, 1.43], [10, 1.23], [20, 1.13], [30, 1.09], [50, 1.07], [100, 1.04], [200, 1.01], [300, 1.00], [500, 0.98], [1000, 0.97], [2000, 0.95], [3000, 0.94], [5000, 0.93]],
  sp: [1800, 2100, 1500, 1700, 0], rp: [3.2, 5.5, 3.4, 5, 0], shopF: { b: 60, f2: 60, f3: 50, f4: 45 },
  sr: 95, sell: 4, vac: 5, opex: 15, cap: 4.5, dep: 10, grow: 3, growY: 2, hold: 10,
  pre: 9, mon: 27, eq: 20, rate: 6.5, fee: 1, dr: 8, goal: 10,
  tax: { land: 4.6, build: 3.16, baseB: 50, holdB: 0.25, baseL: 50, holdL: 0.4 },
  chg: {
    sewer: 928000, sew: [5, 30, 15, 20, 10], water: 2500, stdHouse: 1120000, transR: 4, transCut: 50, schoolR: 0.4,
    stdCrowd: 2392000, crowdFree: 5000, crowdMinO: 25000, crowdMinS: 15000, crowdLo: 5, crowdR: 10, artH: 0.1, artN: 0.7, artN2: 0.5, artP: 1, heat: 25000, gas: 3000,
  },
  // 제3종(복잡): 문화·집회, 도서관, 운동시설. 공사비(억원), 기본, 중급, 상급
  design3: [[0.5, 8.36, 10.46, 12.55], [1, 7.65, 9.56, 11.48], [2, 6.66, 8.33, 9.99], [3, 5.78, 7.23, 8.68], [5, 5.26, 6.58, 7.90], [10, 4.68, 5.86, 7.03], [20, 4.15, 5.19, 6.22], [30, 3.94, 4.93, 5.91], [50, 3.81, 4.76, 5.72], [100, 3.72, 4.65, 5.58], [200, 3.61, 4.51, 5.42], [300, 3.55, 4.44, 5.32], [500, 3.50, 4.38, 5.25], [1000, 3.43, 4.29, 5.14], [2000, 3.38, 4.22, 5.06], [3000, 3.34, 4.17, 5.01], [5000, 3.28, 4.11, 4.93]],
  // 전면 책임감리(감독 권한대행) 요율. 공사비(억원), 보통, 복잡. 공공 사업에 쓴다
  supervG: [[50, 13.10, 14.44], [70, 11.65, 12.81], [100, 10.73, 11.80], [200, 8.14, 8.97], [300, 6.92, 7.62], [400, 6.09, 6.70], [500, 5.52, 6.07], [700, 4.87, 5.35], [1000, 4.36, 4.79], [1500, 3.82, 4.21], [2000, 3.45, 3.79]],
  // 공공주택(SH 재무성분석). 여기 있는 값이 위의 같은 이름보다 먼저다
  sh: {
    cu: [251.4, 192], cb: 123.3, cont: 10, pm: 1.35, mg: 5.62, ms: 0.38, ml: 2, sell: 0,
    sp: [1300, 1500], rp: [0.64, 3.5], mkt: 1600, jr: 80, rd: 102, cv: 20, cvR: 100, sr: 100,
    vac: 3, opex: 0, maint: 0.5, grow: 3, growY: 2, growC: 3, hold: 40, landRes: 100, landUp: 3.1, gdp: 3.1,
    eq: 10, fundR: 60, fundI: 2.3, bondI: 3.09, fee: 0, grant: 0, dr: 4.5, tax: { holdB: 0, holdL: 0 },
  },
  // 공공건축(박물관·도서관 등) 공통
  pub: { cont: 10, pm: 3, eq: 100, rate: 0, fee: 0, sell: 0, grow: 1, growY: 1, growC: 2, hold: 30, landRes: 100, res: 10, dr: 4.5, grant: 0, tax: { land: 0, build: 0, holdB: 0, holdL: 0 } },
  // 시설별: 용적률, 공사비(만원/㎡), 연 이용객(명/㎡), 입장료·부대수입·편익(원/명), 대관·임대수입과 운영비(만원/㎡·년)
  fac: {
    museum: { far: 120, cu: { 4: 466.4 }, park: { 4: 100 }, vis: 21.4, ticket: 2000, anc: 2500, ben: 12000, rent: 0, op: 22.1, mon: 36 },
    exhibit: { far: 120, cu: { 4: 466.4 }, park: { 4: 100 }, vis: 13.6, ticket: 2000, anc: 1800, ben: 9000, rent: 0.83, op: 21.5, mon: 36 },
    library: { far: 115, cu: { 4: 436 }, park: { 4: 200 }, vis: 60.2, ticket: 0, anc: 300, ben: 3874, rent: 0, op: 40.9, mon: 24 },
    gym: { far: 95, cu: { 4: 421.5 }, park: { 4: 100 }, vis: 26, ticket: 3500, anc: 1000, ben: 5000, rent: 1.41, op: 19.4, mon: 24 },
    culture: { far: 120, cu: { 4: 491.2 }, park: { 4: 100 }, vis: 5.3, ticket: 1200, anc: 0, ben: 7000, rent: 0.6, op: 19.2, mon: 24 },
    etc: { far: 120, cu: { 4: 417.5 }, park: { 4: 200 }, vis: 30, ticket: 0, anc: 0, ben: 6000, rent: 0.5, op: 20, mon: 24 },
  },
};
// 용도지역 갈래. 첫 값은 갈래를 눌렀을 때 먼저 고를 지역
export const ZONES = [['주거', 'z2', ['e1', 'e2', 'z1', 'z2', 'z3', 'zj']], ['상업', 'cg', ['cn', 'cg', 'cc', 'cd']], ['공업', 'zi', ['zi', 'ig', 'ie']], ['녹지', 'gn', ['gn', 'gp', 'gc']], ['관리·농림', 'mp', ['mp', 'mg', 'mc', 'ag', 'na']]];
const zoneItems = l => l.flatMap(z => [[`zones.${z}.far`, `${DEF.zones[z].nm} 용적률`, '%'], [`zones.${z}.bcr`, `${DEF.zones[z].nm} 건폐율`, '%']]);
const CITY = ZONES.slice(0, 4).flatMap(z => z[2]);
// 근거 상태: ok 원문 확인 · ref 보도자료·기사로 확인 · chk 확인 필요 · asm 사업마다 다른 가정
export const GROUPS = [
  { t: '용적률·건폐율', st: 'ok', src: '서울특별시 도시계획 조례 제44조, 제48조', url: LAW + '자치법규/서울특별시도시계획조례', note: '서울도심의 상업지역은 더 낮습니다(중심 800, 일반 600, 근린·유통 500%). 지구단위계획구역이나 다른 시·군이면 그곳의 값으로 바꾸세요.', items: zoneItems(CITY) },
  { t: '용적률·건폐율 (관리·농림)', st: 'ok', src: '국토의 계획 및 이용에 관한 법률 시행령 제84조, 제85조', url: LAW + '법령/국토의계획및이용에관한법률시행령', note: '서울에는 없는 지역이라 시행령의 최대한도를 넣었습니다. 실제 상한은 시·군 조례에서 이보다 낮게 정할 수 있습니다.', items: zoneItems(ZONES[4][2]) },
  { t: '법정 주차', st: 'ok', src: '서울특별시 주차장 설치 및 관리 조례 별표 2', url: LAW + '자치법규/서울특별시주차장설치및관리조례', note: '상가는 근린생활시설 기준입니다. 판매시설이면 100㎡로 바꾸세요.', items: [['park.1', '상가 1대당 시설면적', '㎡'], ['park.2', '업무 1대당 시설면적', '㎡'], ['park.3', '숙박 1대당 시설면적', '㎡'], ['park.h30', '주거 전용 30㎡ 이하', '대/세대'], ['park.h60', '주거 전용 60㎡ 이하', '대/세대'], ['park.h', '주거 전용 60㎡ 초과', '대/세대']] },
  { t: '주차 보조 기준', st: 'chk', src: '주택건설기준 등에 관한 규정 제27조', url: LAW + '법령/주택건설기준등에관한규정', note: '전용면적당 대수표는 그림이라 값을 직접 확인하지 못했습니다.', items: [['park.hm2', '주거 1대당 전용면적 합계', '㎡'], ['pk', '법정 대비 계획 대수', '%'], ['car', '1대당 지하면적', '㎡']] },
  { t: '설계비 요율 (제2종)', on: k => !k.hard, st: 'ok', src: '건축사 업무범위와 대가기준 별표 4', url: LAW + '행정규칙/공공발주사업에대한건축사의업무범위와대가기준', note: '공공발주 기준입니다. 민간 계약은 협의로 정합니다. 구간 사이는 직선보간합니다.', table: 'design', head: ['공사비(억원)', '기본', '중급', '상급'] },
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
// 유형에 따라 보여 줄 기준. 적지 않은 묶음은 모든 유형에 쓴다.
const DEV = ['임대 운영', '감리비 요율 (제2종)', '재산세', '공사비', '분양·임대', '일정·자금·판정'], HOUSE = ['학교용지부담금', '광역교통시설부담금'];
for (const g of GROUPS) g.m = DEV.includes(g.t) ? ['dev'] : HOUSE.includes(g.t) || ['과밀부담금', '취득세'].includes(g.t) ? ['dev', 'sh'] : ['dev', 'sh', 'pub'];
GROUPS.find(g => g.t === '미술작품').items.push(['chg.artP', '국가·지자체 건축', '%']);
GROUPS.find(g => g.t === '상하수도·난방·가스').items.push(['chg.sew.4', '공공시설 하루 오수량', 'L/㎡']);
const OLD = '공개된 원문을 찾지 못해 예전 앱의 값을 그대로 넣었습니다. ';
const GUIDE = { src: '서울시 2024년 공공건축물 건립 공사비 책정 가이드라인', url: 'https://www.scribd.com/document/1077768071/' };
const PRE = { src: '예비타당성조사 수행 총괄지침(2026. 5. 29. 시행)', url: LAW + '행정규칙/예비타당성조사수행총괄지침' };
// 가이드라인의 신축 단가(만원/㎡). DEF에는 평균을 넣고, 규모별 값은 설명에 적는다
const SIZE = {
  museum: '전시·박물관 평균입니다. 3천㎡ 미만 488.0, 5천㎡까지 471.2, 1만㎡까지 464.3, 그보다 크면 458.3입니다. 전시물 설치비는 빠져 있습니다.',
  library: '도서관 평균입니다. 1,500㎡ 미만 446.5, 2천㎡까지 442.8, 6천㎡까지 435.4, 그보다 크면 423.0입니다.',
  gym: '체육관 평균입니다. 3,500㎡ 미만 435.2, 5천㎡까지 431.3, 1만㎡까지 422.2, 그보다 크면 412.7입니다.',
  culture: '문화예술회관·문화집회시설 평균입니다. 3천㎡ 미만 508.4, 4천㎡까지 502.5, 1만㎡까지 491.6, 그보다 크면 481.4입니다.',
  etc: '공공업무사무소 평균입니다. 동청사는 406.1, 복합청사는 390.2, 종합사회복지관은 419.2입니다.',
};
SIZE.exhibit = SIZE.museum;
// 2025 전국 문화기반시설 총람(2024년 실적)을 공립 시설의 중앙값으로 집계한 항목과 설명
const STAT = { src: '2025 전국 문화기반시설 총람(문화체육관광부)', url: 'https://www.mcst.go.kr/site/s_policy/dept/deptView.jsp?pCurrentPage=1&pType=02&pTab=01&pSeq=2078&pDataCD=0417000000&pSearchType=01&pSearchWord=' };
const USE = {
  museum: [['vis', 'ticket'], '공립박물관 376곳의 2024년 중앙값입니다. 절반은 10.9~36.8명 사이이고, 서울 24곳은 28.7명입니다. 입장료는 돈을 받는 119곳의 어른 요금 중앙값이고, 셋 중 둘은 무료입니다.'],
  exhibit: [['vis', 'ticket'], '공립미술관 79곳의 2024년 중앙값입니다. 절반은 9.8~28.2명 사이입니다. 입장료는 돈을 받는 24곳의 어른 요금 중앙값입니다.'],
  library: [['vis', 'op'], '지자체·교육청 공공도서관 약 1,260곳의 2024년 중앙값입니다. 서울 약 200곳은 이용객 150.8명, 운영비 61.2만원으로 훨씬 높으니 서울 사업이면 바꾸세요. 운영비에는 인건비와 자료구입비가 들어 있습니다.'],
  culture: [['vis', 'ticket', 'anc', 'rent', 'op'], '문예회관 약 280곳의 2024년 중앙값입니다. 서울 29곳은 이용객 7.3명, 운영비 20만원입니다. 입장료는 기획 공연·전시·교육 수입을 이용객으로 나눈 값이고, 부대수입은 대관·임대 수입에 들어 있습니다. 공연장이 없는 생활문화센터는 이용객 10.8명, 운영비 14.3만원입니다.'],
};
GROUPS.push(
  { t: '설계비 요율 (제3종)', m: ['pub'], on: k => k.hard, st: 'ok', src: '건축사 업무범위와 대가기준 별표 4', url: LAW + '행정규칙/공공발주사업에대한건축사의업무범위와대가기준', note: '문화·집회시설, 도서관, 운동시설에 씁니다. 구간 사이는 직선보간합니다.', table: 'design3', head: ['공사비(억원)', '기본', '중급', '상급'] },
  { t: '감리비 요율 (전면 책임감리)', m: ['sh', 'pub'], st: 'ok', src: '2026년도 인천시교육청 예산편성 기본지침 107쪽', url: 'https://www.ice.go.kr/upload/people/na/bbs_1656/2025/11/eb415349116a398231afa18b853d3308.pdf', note: '2025년 신규 발주부터 쓰는 요율입니다. 박물관·전시관·체육관·문화센터는 복잡, 나머지는 보통으로 봅니다. 200억원이 안 되는 공사는 의무가 아니니 감리 방식에 맞춰 낮추세요.', table: 'supervG', head: ['공사비(억원)', '보통', '복잡'] },
  { t: '공공주택 건축비', m: ['sh'], st: 'ok', src: '기본형건축비(국토교통부고시 제2026-488호)', url: LAW + '행정규칙/분양가상한제적용주택의기본형건축비및가산비용', note: '주거는 16~25층, 전용 50~60㎡의 지상층 단가입니다. 같은 층수에서 60~85㎡는 232.8, 40~50㎡는 237.2입니다. 부가가치세와 설계비 일부가 들어 있어 사업비가 조금 크게 나옵니다.', items: [['sh.cu.0', '주거', '만원/㎡'], ['sh.cb', '지하', '만원/㎡']] },
  { t: '예비비·할인율·토지 잔존가치', m: ['sh'], st: 'ok', ...PRE, note: '제50조와 제55조의 실질 할인율 4.5%, 예비비 10%, 토지는 닳지 않는 자산으로 보는 원칙입니다. SH 내부 기준이 따로 있으면 그 값을 쓰세요.', items: [['sh.cont', '예비비', '%'], ['sh.dr', '할인율', '%'], ['sh.landRes', '토지 잔존가치', '%']] },
  { t: '장기전세 보증금', m: ['sh'], st: 'ok', src: '공공주택 특별법 시행규칙 제30조', url: LAW + '법령/공공주택특별법시행규칙', note: '비슷한 2~3개 단지 전세금 평균의 80%가 상한입니다. 분양전환 보증금에도 같은 비율을 씁니다.', items: [['sh.jr', '전세가율', '%']] },
  { t: '월세 임대 조건', m: ['sh'], st: 'ref', src: 'SH 국민임대 모집(2026년 8월) 보도', url: 'https://www.mt.co.kr/estate/2026/08/20/2026082014034973825', note: '전용 59㎡ 이하 평균인 보증금 6,000만원, 월 38만원을 59㎡로 나눈 값입니다.', items: [['sh.rd', '월세 임대 보증금', '만원/㎡'], ['sh.rp.0', '월세 임대료', '만원/㎡']] },
  { t: 'SH 공사채', m: ['sh'], st: 'ref', src: '서울경제 2026년 7월 보도', url: 'https://www.sedaily.com/article/20065929', note: '금리가 확인된 가장 최근 발행(2025년 12월, 2,000억원)입니다. 용산 사업의 남은 채권 평균은 2.77%입니다.', items: [['sh.bondI', '공사채 금리', '%']] },
  { t: 'GDP 디플레이터', m: ['sh'], st: 'ref', src: '한국은행 2025년 국민소득(잠정)', url: 'https://www.bok.or.kr/portal/bbs/B0000170/view.do?nttId=10096884&menuNo=200060', note: '2025년 한 해의 상승률입니다. 2024년은 4.1%였습니다. 경상가를 골랐을 때만 씁니다.', items: [['sh.gdp', 'GDP 디플레이터', '%/년']] },
  { t: '공공주택 시세·분양가', m: ['sh'], st: 'asm', note: '모두 전용면적 기준입니다. 장기전세와 분양전환의 보증금은 시세에 전세가율을 곱합니다.', items: [['sh.sp.0', '공공분양가', '만원/㎡'], ['sh.mkt', '주변 시세', '만원/㎡'], ['sh.sp.1', '상가 분양가', '만원/㎡'], ['sh.rp.1', '상가 월 임대료', '만원/㎡'], ['sh.sr', '분양률', '%']] },
  { t: 'SH 사업관리 비율', m: ['sh'], st: 'chk', src: '예전 앱(SH 제공값)', note: OLD + '일반관리비·판매비·직접인건비는 토지, 공사, 설계, 감리의 합계에 곱하고, 예비비는 그 전체에 곱합니다.', items: [['sh.cu.1', '상가 공사비', '만원/㎡'], ['sh.pm', '조사·시설부대비', '%'], ['sh.mg', '일반관리비', '%'], ['sh.ms', '판매비', '%'], ['sh.ml', '직접인건비', '%']] },
  { t: 'SH 운영', m: ['sh'], st: 'chk', src: '예전 앱(SH 재무성분석)', note: OLD + '분석 전에 올해 SH 기준으로 바꾸세요.', items: [['sh.cv', '분양전환 시점', '년'], ['sh.cvR', '분양전환가', '시세 %'], ['sh.vac', '공실률', '%'], ['sh.maint', '수선유지비', '건축비 %/년'], ['sh.opex', '그 밖의 운영비', '임대료 %'], ['sh.grow', '임대료·보증금 상승률', '%'], ['sh.growY', '상승 주기', '년'], ['sh.growC', '운영비용 상승률', '%'], ['sh.hold', '운영 기간', '년'], ['sh.landUp', '지가 상승률', '%/년']] },
  { t: 'SH 재원', m: ['sh'], st: 'chk', src: '예전 앱(국토교통부)', note: OLD + '기금 금리와 한도는 주택 유형에 따라 다릅니다. 자체자금과 기금을 뺀 나머지는 공사채로 봅니다.', items: [['sh.eq', '자체자금', '%'], ['sh.fundR', '주택도시기금', '%'], ['sh.fundI', '기금 금리', '%'], ['sh.grant', '보조금', '만원/세대']] },
  ...FAC.flatMap(k => {
    const it = a => a.map(([x, ...b]) => [`fac.${k}.${x}`, ...b]), nm = KIND[k].nm, m = ['pub'], ben = ['ben', '이용자 편익', '원/명'], lib = k === 'library', [use, un] = USE[k] ?? [[]];
    const run = [['vis', '연 이용객', '명/㎡'], ['ticket', '입장료', '원/명'], ['anc', '부대수입', '원/명'], ['rent', '대관·임대 수입', '만원/㎡·년'], ...(lib ? [] : [ben]), ['op', '운영비', '만원/㎡·년']];
    return [
      { t: nm + ' 공사비', m, k, st: 'ok', ...GUIDE, note: SIZE[k] + ' 단위는 만원/㎡이고 2024년 3월 물가에 부가가치세가 들어 있습니다. 그 뒤 공사비지수가 약 7% 올랐으니 예산을 잡을 때는 물가를 더하세요.', items: it([['cu.4', '공사비', '만원/㎡']]) },
      ...(lib ? [{ t: '도서관 이용자 편익', m, k, st: 'ref', src: '인천연구원 2026년 연구 보도', url: 'https://www.kmaeil.com/news/articleView.html?idxno=660433', note: '한 번 이용할 때의 가치입니다. 연구는 이용하지 않는 주민의 가치(1인당 연 14,117원)도 따로 더하는데, 여기에는 넣지 않았습니다.', items: it([ben]) }] : []),
      ...(use.length ? [{ t: nm + ' 이용·운영 실적', m, k, st: 'ok', ...STAT, note: un, items: it(run.filter(x => use.includes(x[0]))) }] : []),
      { t: nm + (use.length ? ' 그 밖의 값' : ' 이용·운영'), m, k, st: 'chk', src: '예전 앱의 시설별 기본값', note: OLD + (['museum', 'exhibit'].includes(k) ? '총람에는 박물관·미술관 운영비가 없습니다. 비슷한 공립문학관 26곳의 중앙값은 19.6만원/㎡입니다. ' : '') + '비슷한 시설의 실적과 수요조사 값으로 바꾸세요.', items: it([['far', '처음 용적률', '%'], ['park.4', '1대당 시설면적', '㎡'], ...run.filter(x => !use.includes(x[0])), ['mon', '공사 기간', '개월']]) },
    ];
  }),
  { t: '공공건축 분석', m: ['pub'], st: 'ok', ...PRE, note: '사회적 할인율 4.5%(제50조), 운영 30년(제49조), 예비비 10%, 토지 잔존가치를 반영하는 원칙(제36조)입니다.', items: [['pub.dr', '사회적 할인율', '%'], ['pub.hold', '운영 기간', '년'], ['pub.cont', '예비비', '%'], ['pub.landRes', '토지 잔존가치', '%']] },
  { t: '공공건축 가정', m: ['pub'], st: 'asm', note: '건물 잔존가치는 내용연수가 운영 기간보다 길 때만 넣습니다. 취득세와 재산세는 국가·지자체 비과세로 보고 0으로 두었습니다.', items: [['cb', '지하 공사비', '만원/㎡'], ['pub.res', '건물 잔존가치', '공사비 %'], ['pub.pm', '사업관리·부대비', '%'], ['pub.grow', '이용객 증가율', '%/년'], ['pub.growC', '운영비 증가율', '%/년'], ['pub.grant', '국비·시도비', '%'], ['pre', '인허가·준비', '개월']] },
);
export const groupsFor = s => {
  const k = kindOf(s), pub = k.m === 'pub', use = n => (pub ? !/^(주거|상가|업무|숙박|공동주택|비주거)/.test(n) : !/^(공공시설|국가)/.test(n));
  return GROUPS.filter(g => g.m.includes(k.m) && (!g.k || KIND[g.k] === k) && (!g.on || g.on(k))).map(g => (g.items ? { ...g, items: g.items.filter(x => use(x[1])) } : g)).filter(g => !g.items || g.items.length);
};
export const ST = { ok: '원문 확인', ref: '보도로 확인', chk: '확인 필요', asm: '사업 가정' };

export const copy = x => JSON.parse(JSON.stringify(x));
export const getAt = (o, k) => k.split('.').reduce((x, p) => x?.[p], o);
export function putAt(o, k, v) { const p = k.split('.'), l = p.pop(), t = p.reduce((x, i) => x?.[i], o); if (t && l in t && typeof t[l] === 'number') t[l] = v; return o; }
// my: 사용자가 고친 기준 { 'cu.0': 300 }
export const makeStd = (my = {}) => Object.entries(my).reduce((o, [k, v]) => (Number.isFinite(v) ? putAt(o, k, v) : o), copy(DEF));
export const blank = my => ({ v: 2, kind: '', nm: '', area: 0, land: 0, zone: 'zj', far: null, w: [60, 15, 25, 0, 0], sm: [1, 1, 0, 0, 0], ht: [30, 40, 30, 0], real: 0, fl: null, fp: {}, ov: {}, ch: {}, ex: false, std: makeStd(my) });
export const example = (my, kind = 'mix') => { const { w, sm, ex } = KIND[kind]; return { ...blank(my), kind, w: [...w], sm: [...sm], ...ex, ex: true }; };
// 유형을 바꾸면 땅은 그대로 두고, 유형마다 다른 값은 그 유형의 기준으로 다시 시작한다.
export function setKind(x, kind) {
  if (x.kind === kind) return x;
  const { w, sm } = KIND[kind];
  if (x.ex) return Object.assign(x, example({}, kind), { std: x.std });
  return Object.assign(x, { kind, w: [...w], sm: [...sm], ht: [30, 40, 30, 0], real: 0, far: null, fl: null, fp: {}, ov: {}, ch: {} });
}

const num = (x, d = 0) => (Number.isFinite(x) && x >= 0 ? Math.min(x, 1e9) : d);
const nums = (x, d) => d.map((v, i) => num(x?.[i], v));
const merge = (d, x) => (typeof d === 'number' ? num(x, d) : typeof d === 'string' ? d : Array.isArray(d) ? d.map((v, i) => merge(v, x?.[i])) : Object.fromEntries(Object.entries(d).map(([k, v]) => [k, merge(v, x?.[k])])));
const flat = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, v]) => Number.isFinite(v) && v >= 0));
// 저장본과 파일은 모양이 어긋날 수 있으니 읽을 때마다 바로잡는다. 프로젝트가 아니면 null.
export function clean(x) {
  if (!x || typeof x !== 'object' || !Array.isArray(x.w) || !Array.isArray(x.sm)) return null;
  const b = blank();
  return {
    ...b, kind: Object.hasOwn(KIND, x.kind) ? x.kind : x.kind === '' ? '' : 'mix', nm: String(x.nm ?? '').slice(0, 60), area: num(x.area), land: num(x.land), zone: Object.hasOwn(DEF.zones, x.zone) ? x.zone : b.zone, far: Number.isFinite(x.far) ? num(x.far) : null,
    w: nums(x.w, b.w), sm: x.sm.slice(0, 5).map(v => (v ? 1 : 0)).concat(0, 0, 0, 0, 0).slice(0, 5),
    ht: nums(x.ht, b.ht), real: x.real ? 1 : 0,
    fl: Array.isArray(x.fl) ? x.fl.slice(0, 200).map(r => ({ f: Math.max(-10, Math.min(120, Math.round(r?.f) || 1)), u: [0, 1, 2, 3, 4].includes(r?.u) ? r.u : 0, g: num(r?.g) })) : null,
    fp: flat(x.fp), ov: flat(x.ov), ex: !!x.ex, std: merge(DEF, x.std),
    ch: Object.fromEntries(Object.entries(x.ch && typeof x.ch === 'object' ? x.ch : {}).map(([k, v]) => [k, { ...(typeof v?.on === 'boolean' ? { on: v.on } : {}), ...(Number.isFinite(v?.amt) ? { amt: num(v.amt) } : {}) }])),
  };
}
