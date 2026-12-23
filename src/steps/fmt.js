export const f = (x, d = 0) => (Math.abs(x) < 0.5 / 10 ** d ? 0 : x).toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−');
// 금액의 기본 단위는 만원. 작은 금액은 소수 한 자리까지 보여 준다.
export const eok = x => f(x / 1e4, Math.abs(x) < 1e5 && Math.abs(x) >= 500 ? 1 : 0) + '억';
export const pct = (x, d = 1) => (x == null ? '계산 불가' : f(x, d) + '%');
export const floorNm = n => (n < 0 ? `지하 ${-n}층` : `${n}층`);
