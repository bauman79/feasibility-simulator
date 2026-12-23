/* eslint-disable react-refresh/only-export-components */
import { U, calc, val, farOf, zoneOf, autoFloors, priceKey, sum } from './engine.js';
import { f, eok, floorNm } from './fmt.js';
import { NumIn, Field, Chips } from './ui.jsx';

export const STEP = ['대지', '규모', '공사비', '수입', '일정·자금', '결과'];
const PRE = [['주거 위주', [85, 15, 0, 0]], ['주거+업무', [60, 15, 25, 0]], ['업무 위주', [0, 20, 80, 0]], ['숙박 복합', [0, 20, 20, 60]]];
const LV = [[0.9, '절감'], [1, '보통'], [1.15, '고급']];
const py = x => `평당 ${f(x * 3.3058)}만원`, B = ({ children }) => <strong>{children}</strong>;
const used = c => U.map((_, u) => u).filter(u => c.allU[u] > 0);
const anySale = (s, c) => used(c).some(u => s.sm[u]), anyRent = (s, c) => used(c).some(u => !s.sm[u]);
export const isOver = (s, c) => c.far > zoneOf(s).far + 0.05;
const Way = ({ s, u, up, children }) => <div className="way"><b>{U[u]}</b><Chips list={[[1, '분양'], [0, '임대']]} cur={s.sm[u]} on={v => up(x => { x.sm[u] = v; })} />{children}</div>;

function Floors({ s, c, up, end }) {
  if (!s.fl) return <details><summary>층별로 면적 넣기</summary><p>지금은 비율대로 아래층부터 상가, 업무, 숙박, 주거 순서로 채웁니다. 층마다 면적이 정해져 있으면 직접 넣으세요.</p><button type="button" className="lk" onClick={() => up(x => { x.fl = autoFloors(x).map(r => ({ ...r, g: Math.round(r.g) })); })}>지금 배치를 불러와 고치기</button></details>;
  const add = f0 => up(x => { x.fl.push({ f: f0, u: 1, g: Math.round(x.area * zoneOf(x).bcr / 100 * val(x, 'footR') / 100) }); x.fl.sort((a, b) => a.f - b.f); });
  return <>
    {s.fl.map((r, i) => <div className="fl" key={i}>
      <span>{floorNm(r.f)}</span>
      <select aria-label={`${floorNm(r.f)} 용도`} value={r.u} onChange={e => up(x => { x.fl[i].u = +e.target.value; })} style={{ border: 0, background: 'var(--bg)', minHeight: 44 }}>{U.map((n, u) => <option key={n} value={u}>{n}</option>)}</select>
      <div className="box"><NumIn aria-label={`${floorNm(r.f)} ${U[r.u]} 연면적`} value={r.g} on={v => up(x => { x.fl[i].g = v || 0; }, 'fl' + i)} end={end} /><span>㎡</span></div>
      <button type="button" className="lk" aria-label={`${floorNm(r.f)} ${U[r.u]} 삭제`} onClick={() => up(x => { x.fl.splice(i, 1); })}>삭제</button></div>)}
    <div className="chips" style={{ marginTop: 12 }}><button type="button" onClick={() => add(Math.max(0, ...s.fl.map(r => r.f)) + 1)}>위층 추가</button><button type="button" onClick={() => add(Math.min(0, ...s.fl.map(r => r.f)) - 1)}>지하층 추가</button><button type="button" onClick={() => add(1)}>1층 용도 추가</button><button type="button" onClick={() => up(x => { x.fl = null; })}>비율로 되돌리기</button></div>
    <p className="note" style={{ margin: '0 0 12px' }}>지상 연면적 {f(c.gfa)}㎡, 용적률 {f(c.far)}%</p>
  </>;
}
function FloorPrice({ s, c, up, end }) {
  const rows = c.rows.filter(r => r.u === 1 && r.g > 0).filter((r, i, a) => a.findIndex(x => x.f === r.f) === i);
  if (!rows.length) return null;
  const pre = s.sm[1] ? 's' : 'r', n = rows.filter(r => s.fp[pre + priceKey(r)] != null).length;
  return <details open={n > 0 || undefined}><summary>상가 층별 단가{n ? `, ${n}개 층 직접 입력` : ''}</summary><p>1층 단가에 층별 비율을 곱해 자동으로 넣습니다. 다른 층은 여기서 고치고, 칸을 비우면 자동 값으로 돌아갑니다.</p>
    {rows.map(r => { const k = pre + priceKey(r); return <div className="fl p" key={k}><span>{floorNm(r.f)}</span><div className="box"><NumIn aria-label={`상가 ${floorNm(r.f)} 단가`} value={r.price} on={v => up(x => { if (v == null) delete x.fp[k]; else x.fp[k] = v; }, k)} end={end} /><span>만원/㎡{s.sm[1] ? '' : '·월'}</span></div><small>{s.fp[k] == null ? '자동' : '직접 입력'}</small></div>; })}</details>;
}
function Charges({ c, up, end }) {
  const T = { must: '의무', may: '선택', no: '해당 없음' };
  const row = x => <div className="ck" key={x.id}>
    <input type="checkbox" id={'c-' + x.id} checked={x.on} onChange={e => up(d => { d.ch[x.id] = { ...d.ch[x.id], on: e.target.checked }; })} />
    <label htmlFor={'c-' + x.id}>{x.nm}<i className={x.st}>{T[x.st]}</i><small>{x.why}</small></label>
    {x.on ? <div className="box"><NumIn aria-label={x.nm + ' 금액'} value={Math.round(x.val)} on={v => up(d => { const o = { ...d.ch[x.id] }; if (v == null) delete o.amt; else o.amt = v; d.ch[x.id] = o; }, 'ch' + x.id)} end={end} /><span>만원</span></div> : <span className="off">제외</span>}
  </div>;
  const main = c.charges.filter(x => x.st === 'must' || x.on), rest = c.charges.filter(x => !main.includes(x));
  return <><div style={{ marginBottom: 8 }}>{main.map(row)}</div>{rest.length > 0 && <details><summary>다른 부담금 추가하기</summary>{rest.map(row)}</details>}</>;
}

// 질문 순서. b: 입력, a: 답에 대한 풀이, l: 목록에 보일 짧은 답
export const Q = [
  { s: 0, k: '프로젝트', h: '어떤 땅을 검토하나요?', p: '이름과 대지면적만 있으면 시작할 수 있습니다.', hot: 'site',
    b: ({ s, up, end }) => <><div className="f"><label htmlFor="nm">프로젝트명</label><div className="box"><input id="nm" maxLength={60} autoComplete="off" style={{ fontSize: 21 }} value={s.nm} onChange={e => up(x => { x.nm = e.target.value; }, 'nm')} onBlur={end} /></div></div><div className="f"><label htmlFor="ar">대지면적</label><div className="box"><NumIn id="ar" value={s.area} on={v => up(x => { x.area = v || 0; }, 'area')} end={end} /><span>㎡</span></div></div></>,
    a: ({ s }) => (s.area ? <>약 <B>{f(s.area / 3.3058)}평</B>입니다.</> : { bad: '대지면적을 넣어 주세요.' }), l: ({ s }) => f(s.area) + '㎡' },
  { s: 0, k: '용도지역', h: '용도지역은 무엇인가요?', p: '용적률과 건폐율의 상한을 정합니다. 서울시 도시계획 조례 값입니다.', hot: 'site',
    b: ({ s, up }) => <Chips list={Object.entries(s.std.zones).map(([k, z]) => [k, z.nm])} cur={s.zone} on={v => up(x => { x.zone = v; x.far = null; })} />,
    a: ({ s }) => <>용적률 <B>{f(zoneOf(s).far)}%</B>, 건폐율 <B>{f(zoneOf(s).bcr)}%</B>까지 지을 수 있습니다.</>, l: ({ s }) => zoneOf(s).nm },
  { s: 0, k: '토지비', h: '땅값은 얼마로 보나요?', p: '매입가나 감정가를 넣으세요. 이미 가진 땅이라도 시세를 넣어야 제대로 비교할 수 있습니다.', hot: 'land',
    b: ({ s, up, end }) => <div className="f"><label htmlFor="ld"><span>토지 단가</span><small>{py(s.land)}</small></label><div className="box"><NumIn id="ld" value={s.land} on={v => up(x => { x.land = v || 0; }, 'land')} end={end} /><span>만원/㎡</span></div></div>,
    a: ({ s, c }) => (s.land ? <>취득세를 더해 <B>{eok(c.land + c.tax)}</B>이고, 총사업비의 {f((c.land + c.tax) / (c.cost || 1) * 100)}%입니다.</> : <>토지비 없이 계산하고 있습니다.</>), l: ({ c }) => eok(c.land) },
  { s: 1, k: '용적률', h: '얼마나 크게 지을까요?', p: '용적률을 움직이면 연면적과 층수가 바로 바뀝니다.', hot: 'bld',
    b: ({ s, c, up, end }) => (s.fl ? <p className="note" style={{ margin: '0 0 16px' }}>층별 면적을 직접 넣어 용적률이 {f(c.far)}%로 정해졌습니다. 바꾸려면 다음 질문에서 층별 면적을 고치세요.</p>
      : <div className="f"><label htmlFor="fr"><span>목표 용적률</span><small>{s.far == null ? '상한 적용' : `상한 ${f(zoneOf(s).far)}%`}</small></label><div className="box"><NumIn id="fr" value={farOf(s)} on={v => up(x => { x.far = v; }, 'far')} end={end} /><span>%</span></div><input type="range" min={50} max={zoneOf(s).far} step={5} value={farOf(s)} aria-label="목표 용적률 조절" onChange={e => up(x => { x.far = +e.target.value; }, 'far')} onPointerUp={end} onBlur={end} /></div>),
    a: ({ s, c, up }) => (isOver(s, c) ? { bad: `${zoneOf(s).nm} 상한 ${f(zoneOf(s).far)}%를 넘었습니다.`, fix: s.fl ? null : ['상한으로 낮추기', () => up(x => { x.far = null; })] } : <>지상 연면적 <B>{f(c.gfa)}㎡</B>입니다.</>), l: ({ c }) => f(c.far) + '%' },
  { s: 1, k: '용도·층별', h: '무엇을 얼마나 넣을까요?', p: ({ s }) => (s.fl ? '층마다 용도와 연면적을 넣으세요. 넣은 면적으로 용적률을 다시 계산합니다.' : '지상 연면적을 나누는 비율입니다. 하나를 바꾸면 나머지가 알아서 맞춰집니다.'), hot: 'bld',
    b: ({ s, c, up, end }) => <>{!s.fl && <><Chips list={PRE.map(([n], i) => [i, n])} cur={PRE.findIndex(p => p[1] + '' === s.w + '')} on={i => up(x => { x.w = [...PRE[i][1]]; })} />
      <div style={{ marginBottom: 14 }}>{U.map((n, k) => <div className="mix" key={n}><label htmlFor={'w' + k}>{n}</label><input id={'w' + k} type="range" min={0} max={100} value={s.w[k]} onChange={e => up(x => { const v = +e.target.value, r = 100 - x.w[k]; x.w = x.w.map((y, j) => (j === k ? v : r > 0.01 ? y / r * (100 - v) : j === (k ? 0 : 1) ? 100 - v : 0)); }, 'w' + k)} onPointerUp={end} onBlur={end} /><b>{f(s.w[k])}%</b><span>{f(c.gfaU[k])}㎡</span></div>)}</div></>}<Floors {...{ s, c, up, end }} /></>,
    a: ({ s, c }) => (c.units ? <>전용 {f(val(s, 'unit'))}㎡로 보면 주거 <B>{f(c.units)}세대</B>가 들어갑니다.</> : <>주거 없이 비주거로만 구성합니다.</>), l: ({ c }) => used(c).map(u => `${U[u]} ${f(c.allU[u])}㎡`).join(', ') || '없음' },
  { s: 1, k: '주차·지하', h: '주차는 얼마나 넉넉하게 둘까요?', p: '용도별 법정 대수로 지하 면적을 정합니다. 지하는 공사비에 크게 영향을 줍니다.', hot: 'ug',
    b: ({ s, c, up, put, end }) => <><Chips list={[[100, '법정만큼'], [120, '20% 여유'], [150, '50% 여유']]} cur={s.ov.cars == null ? val(s, 'pk') : null} on={v => up(x => { x.ov.pk = v; delete x.ov.cars; })} /><div className="two"><Field {...{ s, put, end }} k="cars" base={Math.ceil(sum(c.legalU) * val(s, 'pk') / 100 - 1e-9)} l="주차 대수" u="대" sm hint="자동" /><Field {...{ s, put, end }} k="car" l="1대당 지하면적" u="㎡" sm /></div></>,
    a: ({ c }) => (c.cars < c.legal ? { bad: `법정 ${f(c.legal)}대보다 적습니다.` } : <>법정 {f(c.legal)}대, 계획 <B>{f(c.cars)}대</B>이고 지하 주차 면적은 {f(c.ug)}㎡입니다.</>), l: ({ c }) => f(c.cars) + '대' },
  { s: 2, k: '공사비', h: '공사비는 어느 수준인가요?', p: '수준을 고르면 용도별 단가가 한꺼번에 바뀝니다. 견적이 있으면 직접 고치세요.', hot: 'con',
    b: ({ s, c, up, put, end }) => <><Chips list={LV} cur={LV.find(([v]) => [0, 1, 2, 3].every(u => val(s, 'cu.' + u) === Math.round(s.std.cu[u] * v)))?.[0]} on={v => up(x => { for (const k of ['cu.0', 'cu.1', 'cu.2', 'cu.3', 'cb']) if (v === 1) delete x.ov[k]; else x.ov[k] = Math.round((k === 'cb' ? x.std.cb : x.std.cu[k[3]]) * v); })} />
      <div className="two">{used(c).map(u => <Field key={u} {...{ s, put, end }} k={'cu.' + u} l={U[u]} u="만원/㎡" sm />)}<Field {...{ s, put, end }} k="cb" l="지하" u="만원/㎡" sm /></div>
      <details><summary>설계비 {eok(c.design)}, 감리비 {eok(c.superv)} 자동 계산</summary><p>건축사 대가기준의 제2종 요율을 공사비에 맞춰 적용합니다. 상주감리 대상이면 감리 요율을 높이세요.</p><div className="lb">설계도서 등급</div><Chips list={[[0, '기본'], [1, '중급'], [2, '상급']]} cur={val(s, 'grade')} on={v => up(x => { x.ov.grade = v; delete x.ov.designR; })} />
        <div className="two"><Field {...{ s, put, end }} k="designR" base={calc({ ...s, ov: { ...s.ov, designR: undefined } }).designR} l="설계비" u="%" sm hint="자동" /><Field {...{ s, put, end }} k="supervR" base={calc({ ...s, ov: { ...s.ov, supervR: undefined } }).supervR} l="감리비" u="%" sm hint="자동" /><Field {...{ s, put, end }} k="cont" l="예비비" u="%" sm /><Field {...{ s, put, end }} k="pm" l="사업관리·부대비" u="%" sm /></div></details></>,
    a: ({ c }) => <>공사비는 <B>{eok(c.con)}</B>이고, 지상 연면적으로 나누면 {py(c.con / (c.gfa || 1))}입니다.</>, l: ({ c }) => eok(c.con) },
  { s: 2, k: '부담금', h: '내야 할 부담금을 확인하세요', p: '규모와 용도로 의무 항목을 골라 금액까지 넣었습니다. 그대로 두거나, 필요한 것만 고치세요.', hot: 'chg',
    b: x => <Charges {...x} />, a: ({ c }) => { const z = c.charges.find(x => x.on && !x.val); return z ? { bad: `${z.nm} 금액을 넣어 주세요.` } : <>부담금과 건물 취득세는 모두 <B>{eok(c.chg)}</B>입니다. 토지 취득세는 토지비에 넣었습니다.</>; }, l: ({ c }) => eok(c.chg) },
  { s: 3, k: '분양·임대', h: '팔 건가요, 임대할 건가요?', p: '용도마다 고르고 값을 넣으세요. 모두 전용면적 기준이고, 상가는 1층 단가입니다.', hot: 'rev',
    b: x => { const { s, c, up, put, end } = x; return <><div style={{ marginBottom: 14 }}>{used(c).map(u => { const k = (s.sm[u] ? 'sp.' : 'rp.') + u; return <Way key={u} {...{ s, u, up }}><div className="box"><NumIn aria-label={U[u] + ' 단가'} value={val(s, k)} on={v => put(k, v, 1)} end={end} /><span>만원/㎡{s.sm[u] ? '' : '·월'}</span></div></Way>; })}</div><FloorPrice {...x} /></>; },
    a: ({ s, c }) => <>{anySale(s, c) && <>분양수입 <B>{eok(c.sale)}</B>{anyRent(s, c) && ', '}</>}{anyRent(s, c) && <>첫해 임대료 <B>{eok(c.gross)}</B></>}입니다.</>, l: ({ c }) => eok(c.all) },
  { s: 3, k: '분양률·운영', h: '얼마나 팔리고 채워질까요?', p: '팔리지 않은 물량은 수입에서 뺍니다. 보수적으로 넣을수록 결과를 믿을 수 있습니다.', hot: 'rev',
    b: x => { const { s, c } = x, F = (k, l, u) => <Field {...{ s, k, l, u, put: x.put, end: x.end }} sm />; return <>{anySale(s, c) && <Field {...{ s, put: x.put, end: x.end }} k="sr" l="분양률" u="%" range={[0, 100, 1]} />}{anyRent(s, c) && <><div className="two">{F('vac', '공실률', '%')}{F('grow', '임대료 상승률', '%')}</div><details><summary>운영비, 보증금, 보유 기간 고치기</summary><div className="two">{F('growY', '상승 주기', '년')}{F('opex', '운영비', '%')}{F('dep', '보증금', '개월분')}{F('hold', '보유 기간', '년')}{F('cap', '환원율(Cap Rate)', '%')}</div></details></>}</>; },
    a: ({ s, c }) => <>{anySale(s, c) && <>분양률이 10%p 떨어지면 이익이 <B>{eok(c.profit - calc(s, { sr: val(s, 'sr') - 10 }).profit)}</B> 줄어듭니다. </>}{anyRent(s, c) && <>순임대수익(NOI)은 연 <B>{eok(c.noi)}</B>, 자산가치는 <B>{eok(c.value)}</B>입니다.</>}</>,
    l: ({ s, c }) => [anySale(s, c) && `분양률 ${f(val(s, 'sr'))}%`, anyRent(s, c) && `공실 ${f(val(s, 'vac'))}%`].filter(Boolean).join(', ') },
  { s: 4, k: '기간', h: '얼마나 걸리나요?', p: '기간이 길어지면 이자가 늘어납니다. 3개월 단위로 계산합니다.', hot: 'fin',
    b: ({ s, put, end }) => <><Field {...{ s, put, end }} k="pre" l="인허가·준비" u="개월" range={[0, 36, 3]} /><Field {...{ s, put, end }} k="mon" l="공사" u="개월" range={[6, 60, 3]} /></>,
    a: ({ s, c }) => <>준공까지 <B>{f(c.T0 * 3)}개월</B>이고, 공사가 6개월 늦어지면 이익이 {eok(c.profit - calc(s, { mon: 6 }).profit)} 줄어듭니다.</>, l: ({ c }) => f(c.T0 * 3) + '개월' },
  { s: 4, k: '자금', h: '내 돈은 얼마나 넣나요?', p: '자기자본을 먼저 쓰고 모자라면 대출을 받는 것으로 계산합니다.', hot: 'fin',
    b: ({ s, put, end }) => <><Field {...{ s, put, end }} k="eq" l="자기자본 비율" u="%" range={[5, 100, 5]} /><div className="two"><Field {...{ s, put, end }} k="rate" l="대출 금리" u="%" sm /><Field {...{ s, put, end }} k="fee" l="대출 수수료" u="%" sm /></div></>,
    a: ({ c }) => <>자기자본 <B>{eok(c.own)}</B>, 가장 많이 빌릴 때 {eok(c.peak)}, 준공까지 금융비용은 {eok(c.fin)}입니다.</>, l: ({ s }) => `자기자본 ${f(val(s, 'eq'))}%, 금리 ${f(val(s, 'rate'), 1)}%` },
  { s: 4, k: '목표', h: '이익이 얼마나 나야 하나요?', p: '총사업비 대비 이익률이 목표를 넘고 NPV가 0보다 크면 사업 가능으로 봅니다.', hot: 'gap',
    b: ({ s, put, end }) => <><Field {...{ s, put, end }} k="goal" l="목표 이익률" u="%" range={[0, 30, 1]} /><div className="two"><Field {...{ s, put, end }} k="dr" l="할인율" u="%" sm /></div></>,
    a: ({ s, c }) => <>이익 <B>{eok(val(s, 'goal') / 100 * c.cost)}</B>이 기준이고, 지금은 {eok(c.profit)}입니다.</>, l: ({ s }) => `이익률 ${f(val(s, 'goal'))}%, 할인율 ${f(val(s, 'dr'), 1)}%` },
  { s: 5, k: '결과', hot: 'gap' },
];
export const LAST = Q.length - 1;

