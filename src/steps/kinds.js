// 사업 유형. m: 계산 방식(dev 민간 개발 · ud 민간 도시개발 · udp 공공 도시개발 · sh 공공주택 재무성 · pub 공공건축 경제성), us: 먼저 보여 줄 용도, w: 처음 용도 비율, sm: 분양 1 임대 0
// 용도 번호: 0 주거 · 1 상가 · 2 업무 · 3 숙박 · 4 공공시설
export const KIND = {
  apt: { own: 'pri', nm: '공동주택', d: '아파트와 단지 상가', m: 'dev', us: [0, 1], w: [92, 8, 0, 0, 0], sm: [1, 1, 0, 0, 0], ex: { nm: '예시 공동주택', area: 6000, land: 1200, zone: 'z3' } },
  mix: { own: 'pri', nm: '복합시설', d: '주거·상가·업무·숙박 섞기', m: 'dev', us: [0, 1, 2, 3], w: [60, 15, 25, 0, 0], sm: [1, 1, 0, 0, 0], ex: { nm: '예시 대지', area: 2000, land: 1900, zone: 'zj' } },
  off: { own: 'pri', nm: '업무시설', d: '사옥, 임대 오피스', m: 'dev', us: [2, 1], w: [0, 15, 85, 0, 0], sm: [1, 0, 0, 0, 0], ex: { nm: '예시 업무시설', area: 1500, land: 1500, zone: 'cg' } },
  shop: { own: 'pri', nm: '상업시설', d: '근린생활시설, 판매시설', m: 'dev', us: [1, 2], w: [0, 100, 0, 0, 0], sm: [1, 0, 0, 0, 0], ex: { nm: '예시 상업시설', area: 800, land: 1000, zone: 'zj' } },
  hotel: { own: 'pri', nm: '숙박시설', d: '호텔, 생활숙박', m: 'dev', us: [3, 1], w: [0, 10, 0, 90, 0], sm: [1, 0, 0, 0, 0], ex: { nm: '예시 숙박시설', area: 1500, land: 1500, zone: 'cg' } },
  dist: { own: 'pri', nm: '도시개발사업', d: '토지이용계획부터 용지별 사업성까지', m: 'ud', us: [0, 1, 2], w: [100, 0, 0, 0, 0], sm: [1, 1, 1, 1, 0], ex: { nm: '예시 도시개발구역', area: 120000, land: 100, zone: 'gn' } },
  sh: { own: 'pub', nm: '공동주택(SH 재무성분석)', d: '공공분양·공공임대·장기전세', m: 'sh', us: [0, 1], w: [96, 4, 0, 0, 0], sm: [1, 0, 0, 0, 0], ex: { nm: '예시 공공주택', area: 10000, land: 700, zone: 'z3' } },
  distG: { own: 'pub', nm: '도시개발사업', d: '용지 매각과 공공주택을 함께 검토', m: 'udp', us: [0, 1, 2], w: [100, 0, 0, 0, 0], sm: [1, 1, 1, 1, 0], ex: { nm: '예시 공공 도시개발구역', area: 120000, land: 100, zone: 'gn' } },
  museum: { own: 'pub', nm: '박물관', m: 'pub', ex: { nm: '예시 박물관', area: 8000, land: 0, zone: 'z2' } },
  exhibit: { own: 'pub', nm: '전시관', m: 'pub', ex: { nm: '예시 전시관', area: 6000, land: 0, zone: 'z2' } },
  library: { own: 'pub', nm: '도서관', m: 'pub', ex: { nm: '예시 도서관', area: 4500, land: 0, zone: 'z2' } },
  gym: { own: 'pub', nm: '체육관', m: 'pub', ex: { nm: '예시 체육관', area: 9000, land: 0, zone: 'z2' } },
  culture: { own: 'pub', nm: '문화센터', m: 'pub', ex: { nm: '예시 문화센터', area: 5000, land: 0, zone: 'z2' } },
  etc: { own: 'pub', nm: '그 밖의 공공시설', d: '청사, 복지관, 주민센터', m: 'pub', ex: { nm: '예시 공공시설', area: 4000, land: 0, zone: 'z2' } },
};
export const FAC = ['museum', 'exhibit', 'library', 'gym', 'culture', 'etc'];
for (const k of FAC) Object.assign(KIND[k], { us: [4], w: [0, 0, 0, 0, 100], sm: [0, 0, 0, 0, 0] });
// hard: 설계 대가기준의 제3종(복잡), hardS: 책임감리 요율의 복잡한 공종
for (const k of ['museum', 'exhibit', 'library', 'gym', 'culture']) KIND[k].hard = 1;
for (const k of ['museum', 'exhibit', 'gym', 'culture']) KIND[k].hardS = 1;
// 건축물 종별(1~3)과 감리 방식. 고르지 않으면 시설에 맞춘다. 종별을 바꾸면 감리 공종(단순·보통·복잡)도 따라간다
export const clsAuto = s => (kindOf(s).hard ? 3 : 2);
export const clsOf = s => ([1, 2, 3].includes(s.ov?.cls) ? s.ov.cls : clsAuto(s));
export const gradeOf = s => (clsOf(s) === clsAuto(s) ? (kindOf(s).hardS ? 3 : 2) : clsOf(s));
// 감리 방식: 0 자동(공사비 기준), 1 일반감리, 2 전면 책임감리
export const supOf = s => ([1, 2].includes(s.ov?.sup) ? s.ov.sup : 0), SUP = ['자동', '일반감리', '전면 책임감리'];
export const CLS = ['', '제1종', '제2종', '제3종'], GRADE = ['', '단순', '보통', '복잡'], CIV = ['도로', '철도', '항만', '상수도', '하천'];
export const civOf = s => Math.min(4, Math.max(0, Math.round(s.ov?.civF ?? 0)));
export const kindOf = s => KIND[s.kind] || KIND.mix;
export const modeOf = s => kindOf(s).m;
export const OWN = { pri: '민간', pub: '공공' };
export const HT = ['공공분양', '월세 임대', '장기전세', '분양전환'];
