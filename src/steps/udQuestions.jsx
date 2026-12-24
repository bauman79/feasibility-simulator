/* eslint-disable react-refresh/only-export-components */
// 도시개발사업의 질문. 구역 → 토지이용 → 용지마다 규모 → 전체 확인 → 용지마다 사업성 → 자금
import { useId } from 'react';
import { U, val, stdOf } from './engine.js';
import { ZONES } from './model.js';
import { modeOf } from './kinds.js';
import { Basis } from './Basis.jsx';
import { LOT, HOW, METRO, WAY, isRep, heldOf, howNm, howsOf, newLot, lotNm, lotFar, lotBcr, luSum, udLegal, lotLegal, balance, fitPark, parkRule } from './ud.js';
import { f, eok } from './fmt.js';
import { NumIn, Field, Chips } from './ui.jsx';

export const UD_STEPS = ['유형', '구역', '토지이용', '용지별 규모', '용지별 사업성', '자금', '결과'];
const B = ({ children }) => <strong>{children}</strong>;
const lotOf = (s, id) => s.ud.lots.find(l => l.id === id);
const same = (a, b) => Math.abs(a - b) < 0.05;

// ── 법정 기준을 막대와 꼬리표로 견준다 ──
const n1 = (x, u) => f(x, u === '%' && !Number.isInteger(+x.toFixed(2)) ? 1 : 0) + u;
export function tagOf(r) {
  if (r.st === 'info') return [r.need ? '필요량' : '필요', 'i'];
  if (r.st === 'may') return ['확인', 'w'];
  if (r.st === 'bad') return [r.plan == null || r.need == null ? '미달' : r.max || (r.eq && r.plan > r.need) ? `${n1(r.plan - r.need, r.u)} 초과` : `${n1(r.need - r.plan, r.u)} 부족`, 'b'];
  if (r.max || r.eq || !r.need || r.plan == null) return ['적정', 'g'];
  const d = r.plan - r.need; return [d > r.need * 0.1 ? `${n1(d, r.u)} 여유` : '적정', 'g'];
}
export function Legal({ rows, title = '법정 기준과 견주기', act }) {
  if (!rows.length) return null;
  return <section className="lg" aria-label={title}><h2>{title}</h2>{rows.map(r => {
    const [t, k] = tagOf(r), mx = Math.max(r.plan || 0, r.need || 0) * 1.15 || 1, bar = r.plan != null && r.need > 0;
    return <div className="lr" key={r.nm}><div className="lh"><b>{r.nm}</b><i className={k}>{t}</i></div>
      {bar && <div className="lb0" aria-hidden="true"><s className={k} style={{ width: r.plan / mx * 100 + '%' }} /><u style={{ left: r.need / mx * 100 + '%' }} /></div>}
      <p>{r.plan != null && <span>계획 {n1(r.plan, r.u)}</span>}{r.need > 0 && <span>{r.max ? '상한' : '기준'} {n1(r.need, r.u)}</span>}{r.tip && <span>{r.tip}</span>}</p>{r.law && <small>{r.law}</small>}{act?.(r)}</div>;
  })}</section>;
}

// 값이 없으면 자동 값을 보여 주고, 비우면 자동으로 돌아가는 칸
function Num({ l, u, v, auto, on, end, hint = '자동' }) {
  const id = useId();
  return <div className="f sm"><label htmlFor={id}><span>{l}</span>{auto == null ? null : v == null ? <small>{hint}</small> : <button type="button" className="lk" onClick={() => on(null)}>{hint}으로</button>}</label><div className="box"><NumIn id={id} value={v ?? auto} on={on} end={end} /><span>{u}</span></div></div>;
}
const Jump = ({ s, id, to, jump, label }) => <div className="chips tabs" role="group" aria-label={label}>{s.ud.lots.map(l => <button type="button" key={l.id} aria-pressed={l.id === id} onClick={() => jump(to + l.id)}>{lotNm(l)}</button>)}</div>;

// ── 토지이용계획 ──
function LandUse({ s, c, up, end }) {
  const rule = parkRule(s), pk = val(s, 'lotpk'), A = s.area, i = c.inf;
  const row = (k, nm, r, set, sub, del) => <div className="lu" key={k}><label htmlFor={'lu' + k}>{nm}{sub && <small>{sub}</small>}</label>
    <div className="box"><NumIn id={'lu' + k} value={Math.round(A * r / 100)} on={v => up(x => { set(x, v == null || !A ? null : Math.min(100, v / A * 100)); }, 'lu' + k)} end={end} /><span>㎡</span></div>
    <div className="box pc"><NumIn aria-label={nm + ' 비율'} value={Math.round(r * 100) / 100} on={v => up(x => { set(x, v == null ? null : Math.min(100, v)); }, 'lp' + k)} end={end} /><span>%</span></div>
    {del ? <button type="button" className="lk" aria-label={nm + ' 삭제'} onClick={del}>삭제</button> : <span />}</div>;
  const add = t => up(x => { const L = x.ud.lots, id = Math.max(0, ...L.map(l => l.id)) + 1, n = L.filter(l => l.t === t).length; L.push(newLot(t, Math.max(0, Math.min(5, 100 - luSum(x))), id, n ? `${LOT[t].nm} ${n + 1}` : '', modeOf(x) === 'udp' ? 'pub' : 'pri')); });
  return <><div className="lb">기반시설</div>
    {row('road', '도로', i.road, (x, v) => { x.ud.inf.road = v ?? 20; })}
    {row('park', '공원·녹지', i.park, (x, v) => { x.ud.inf.park = v; }, `법정 ${f(rule[2])}% 또는 1인당 ${f(rule[1])}㎡`)}
    {row('pk', '노외주차장', i.pk, (x, v) => { x.ud.inf.pk = v; }, `법정 ${f(pk, 1)}% 이상`)}
    {row('etc', '그 밖의 시설', i.etc, (x, v) => { x.ud.inf.etc = v ?? 0; }, '하천, 저류지, 광장')}
    <div className="lb" style={{ marginTop: 18 }}>팔거나 지을 용지</div>
    {s.ud.lots.map(l => row('l' + l.id, lotNm(l), l.r, (x, v) => { lotOf(x, l.id).r = v ?? 0; }, lotNm(l) !== LOT[l.t].nm && !lotNm(l).startsWith(LOT[l.t].nm) ? LOT[l.t].nm : null, () => up(x => { x.ud.lots = x.ud.lots.filter(y => y.id !== l.id); })))}
    <details><summary>용지 추가하기</summary><div className="chips">{Object.entries(LOT).map(([t, x]) => <button type="button" key={t} onClick={() => add(t)}>{x.nm}</button>)}</div></details></>;
}

// ── 용지 하나의 규모 ──
function LotPlan({ s, c, up, end, jump, id }) {
  const x = c.lots.find(y => y.l.id === id), l = lotOf(s, id), D = LOT[l.t], set = (fn, tag) => up(y => fn(lotOf(y, id)), tag && tag + id), R = D.us.includes(0), z = s.std.zones[l.zone];
  const share = l.ty.filter(t => t.n == null).reduce((a, t) => a + t.r, 0);
  return <><Jump {...{ s, id, jump }} to="p" label="용지 고르기" />
    <div className="two"><div className="f sm"><label htmlFor="lnm"><span>용지 이름</span></label><div className="box"><input id="lnm" maxLength={30} autoComplete="off" value={l.nm} placeholder={D.nm} onChange={e => set(y => { y.nm = e.target.value; }, 'nm')} onBlur={end} /></div></div>
      <div className="f sm"><label htmlFor="lz"><span>용도지역</span></label><div className="box"><select id="lz" value={l.zone} onChange={e => set(y => { y.zone = e.target.value; y.far = null; y.bcr = null; })}>{ZONES.map(([g,, ks]) => <optgroup key={g} label={g}>{ks.map(k => <option key={k} value={k}>{s.std.zones[k].nm}</option>)}</optgroup>)}</select></div></div>
      <Num l="용적률" u="%" v={l.far} auto={lotFar(s, l)} on={v => set(y => { y.far = v; }, 'far')} end={end} hint="처음 값" /><Num l="건폐율" u="%" v={l.bcr} auto={lotBcr(s, l)} on={v => set(y => { y.bcr = v || null; }, 'bcr')} end={end} hint="처음 값" /></div>
    <input type="range" min={Math.min(50, z.far / 5)} max={z.far} step={5} value={Math.min(z.far, lotFar(s, l))} aria-label="용적률 조절" onChange={e => set(y => { y.far = +e.target.value; }, 'far')} onPointerUp={end} onBlur={end} />
    {l.t === 'house' && <Num l="한 필지 면적" u="㎡" v={l.ph} on={v => set(y => { y.ph = v || 0; }, 'ph')} end={end} />}
    {R && <><div className="lb">세대유형 <small>세대수를 비우면 비율로 자동 배분</small></div><div className="ty hd" aria-hidden="true"><span>전용</span><span>비율</span><span>세대수</span><span>공급</span><span /></div>
      {l.ty.map((t, i) => { const w = x.ty.find(q => q.a === t.a && q.k === t.k && q.n === t.n) || x.ty[i], n = t.a > 0 ? x.ty[l.ty.slice(0, i).filter(q => q.a > 0).length]?.n ?? w?.n ?? 0 : 0; return <div className="ty" key={i}>
        <div className="box"><NumIn aria-label={`${i + 1}번 유형 전용면적`} value={t.a} on={v => set(y => { y.ty[i].a = v || 0; }, 'ta' + i + '-')} end={end} /><span>㎡</span></div>
        {t.n == null ? <div className="box"><NumIn aria-label={`${i + 1}번 유형 비율`} value={share ? Math.round(t.r / share * 1000) / 10 : t.r} on={v => set(y => { const T = y.ty.filter((q, j) => j !== i && q.n == null).reduce((a, q) => a + q.r, 0), r = Math.min(100, v || 0); if (T > 0) y.ty.forEach((q, j) => { if (j !== i && q.n == null) q.r = q.r / T * (100 - r); }); y.ty[i].r = T > 0 ? r : 100; }, 'tr' + i + '-')} end={end} /><span>%</span></div> : <span className="off">고정</span>}
        <div className={'box' + (t.n == null ? ' au' : '')}><NumIn aria-label={`${i + 1}번 유형 세대수`} value={n} on={v => set(y => { y.ty[i].n = v == null ? null : Math.floor(v); }, 'tn' + i + '-')} end={end} /><span>세대</span></div>
        <select aria-label={`${i + 1}번 유형 공급 방식`} value={t.k} onChange={e => set(y => { y.ty[i].k = +e.target.value; })}><option value={0}>분양</option><option value={1}>임대</option></select>
        <button type="button" className="lk" aria-label={`${i + 1}번 유형 삭제`} onClick={() => set(y => { y.ty.splice(i, 1); })}>삭제</button></div>; })}
      <div className="chips" style={{ margin: '10px 0 18px' }}>{[39, 49, 59, 74, 84, 101].map(a => <button type="button" key={a} onClick={() => set(y => { const T = y.ty.reduce((q, t) => q + (t.n == null ? t.r : 0), 0) || 100; y.ty.push({ a, r: T / 5, n: null, k: 0 }); })}>{a}㎡ 추가</button>)}</div></>}
    {D.us.some(u => u > 0) && <><div className="lb">{R ? '함께 넣을 용도' : '용도별 연면적'}</div><div className="two">{D.us.filter(u => u > 0).map(u => <Num key={u} l={U[u]} u="㎡" v={l.g[u]} auto={Math.round(x.g[u])} on={v => set(y => { y.g[u] = v; }, 'g' + u + '-')} end={end} />)}</div></>}
    {l.t !== 'house' && l.t !== 'edu' && <details><summary>주차 {f(x.cars)}대{R ? `, 주민공동시설 ${f(x.com)}㎡` : ''}</summary><p>비워 두면 법정 최소로 넣습니다.</p><div className="two"><Num l="주차 대수" u="대" v={l.cars} auto={x.legal} on={v => set(y => { y.cars = v; }, 'cars')} end={end} hint="법정" />{R && <Num l="주민공동시설" u="㎡" v={l.com} auto={Math.round(x.comNeed)} on={v => set(y => { y.com = v; }, 'com')} end={end} hint="법정" />}</div></details>}</>;
}

// ── 용지 하나의 사업성 ──
function LotBiz({ s, c, up, end, jump, id }) {
  const x = c.lots.find(y => y.l.id === id), l = lotOf(s, id), set = (fn, tag) => up(y => fn(lotOf(y, id)), tag && tag + id), P = (k, u) => l[k][u] ?? val(s, `${k}.${u}`), py = v => `평당 ${f(v * 3.3058)}만원`;
  return <><Jump {...{ s, id, jump }} to="b" label="용지 고르기" />
    <div className="lb">어떻게 처리하나요?</div><Chips list={howsOf(l).map(k => [k, isRep(s) && k !== 'give' ? { sell: '체비지 매각', build: '체비지에 직접 개발' }[k] : HOW[k]])} cur={l.how} on={v => set(y => { y.how = v; })} />
    {l.how !== 'give' && <Num l={isRep(s) ? '조성한 뒤 땅값' : l.how === 'sell' ? '매각 단가' : '땅값으로 볼 단가'} u="만원/㎡" v={l.lp} auto={x.auto} on={v => set(y => { y.lp = v; }, 'lp')} end={end} hint={x.atCost ? '조성원가' : '기준값'} />}
    {isRep(s) && l.how !== 'give' && <p className="note" style={{ margin: '-8px 0 16px' }}>환지를 돌려줄 때의 평가액이면서 체비지를 넘기는 값입니다. 지금 계획은 {f(x.back * 100)}%를 토지소유자에게 돌려주고 체비지 {f(x.own)}㎡를 남깁니다. 비율은 뒤의 환지계획에서 정합니다.</p>}
    {l.how === 'build' && <>{!isRep(s) && <p className="note" style={{ margin: '-8px 0 16px' }}>조성사업이 건축사업에 땅을 넘기는 값입니다. 두 사업의 손익을 나눠 보고 개발부담금을 어림할 때 쓰며, 합계에서는 상쇄됩니다.</p>}
      {x.ex[0] > 0 && <div className="two"><Num l="아파트 분양가" u="만원/㎡" v={l.sp[0]} auto={val(s, 'sp.0')} on={v => set(y => { y.sp[0] = v; }, 'sp0-')} end={end} hint="기준값" />{x.rent > 0 && <Num l="임대주택 인수가" u="만원/㎡" v={l.spR} auto={val(s, 'spR')} on={v => set(y => { y.spR = v; }, 'spR')} end={end} hint="기준값" />}</div>}
      {[1, 2, 3].filter(u => x.g[u] > 0).map(u => { const k = l.sm[u] ? 'sp' : 'rp'; return <div className="way" key={u}><b>{U[u]}</b><Chips list={[[1, '분양'], [0, '임대']]} cur={l.sm[u]} on={v => set(y => { y.sm[u] = v; })} /><div className="box"><NumIn aria-label={U[u] + ' 단가'} value={P(k, u)} on={v => set(y => { y[k][u] = v; }, k + u + '-')} end={end} /><span>만원/㎡{l.sm[u] ? '' : '·월'}</span></div></div>; })}
      {x.ex[0] > 0 && <p className="note">전용면적 기준이고 분양가는 {py(P('sp', 0))}입니다. 상가는 1층 단가입니다.</p>}</>}</>;
}
const repText = x => (x.how === 'give' ? <>수입 없이 넘기는 땅입니다. 토지소유자가 함께 부담합니다.</> : x.back >= 0.9995 ? <>모두 토지소유자에게 돌려주는 땅이라 시행자의 수입은 없습니다.</> : x.how === 'sell' ? <>체비지 <B>{f(x.own)}㎡</B>를 {eok(x.landIn)}에 팔아 사업비를 댑니다.</> : <>체비지 {f(x.own)}㎡에 지어 건축 이익 <B>{eok(x.gain2)}</B>입니다.</>);
export const gainText = x => (x.back != null ? repText(x) : x.how === 'give' ? <>수입 없이 넘깁니다. 이 땅의 조성비는 다른 용지가 나누어 집니다.</> : x.how === 'sell' ? <>{eok(x.landIn)}에 팔아 조성원가를 빼면 <B>{eok(x.gain1)}</B> {x.gain1 < 0 ? '손해' : '이익'}입니다.</> : <>조성 이익 {eok(x.gain1)}, 건축 이익 {eok(x.gain2)}으로 모두 <B>{eok(x.gain)}</B>입니다.</>);

const LV = [[0.9, '절감'], [1, '보통'], [1.15, '고급']];
const landUse = {
  id: 'lu', s: 2, k: '토지이용계획', h: '땅을 어떻게 나눌까요?', p: '도로와 공원, 주차장을 먼저 떼고 남은 땅을 용지로 나눕니다. 공원은 우선 법정 비율로 넣고, 세대수가 정해지면 다시 견줍니다.', hot: 'lu',
  b: x => <LandUse {...x} />, side: ({ s, c }) => <Legal rows={udLegal(s, c).filter(r => ['site', 'lu'].includes(r.go))} />,
  a: ({ s, c, up }) => { const t = luSum(s); if (!s.ud.lots.length) return { bad: '팔거나 지을 용지를 하나 이상 넣어 주세요.' }; return same(t, 100) ? <>팔거나 지을 용지는 <B>{f(c.net)}㎡</B>로 구역의 {f(c.net / (s.area || 1) * 100, 1)}%입니다.</> : { bad: t > 100 ? `합계가 ${f(t, 1)}%라 구역보다 ${f(s.area * (t - 100) / 100)}㎡ 많습니다.` : `아직 정하지 않은 땅이 ${f(s.area * (100 - t) / 100)}㎡(${f(100 - t, 1)}%) 있습니다.`, fix: ['공동주택용지로 맞추기', () => up(balance)] }; },
  l: ({ s, c }) => `용지 ${s.ud.lots.length}개, ${f(c.net / (s.area || 1) * 100)}%`,
};
const planQ = l => ({
  id: 'p' + l.id, s: 3, k: lotNm(l), h: `${lotNm(l)}에 무엇을 얼마나 짓나요?`, p: `${LOT[l.t].nm}입니다. 고칠 것이 없으면 그대로 넘어가세요.`, hot: 'lot' + l.id,
  b: x => <LotPlan {...x} id={l.id} />, side: ({ s, c }) => <Legal rows={lotLegal(s, c.lots.find(y => y.l.id === l.id))} title={`${lotNm(l)} 법정 기준`} />,
  a: ({ c, up }) => { const x = c.lots.find(y => y.l.id === l.id); return x.far > x.zone.far + 0.05 ? { bad: `용적률이 ${f(x.far, 1)}%로 ${x.zone.nm} 상한 ${f(x.zone.far)}%를 넘었습니다.`, fix: ['상한에 맞추기', () => up(y => { const q = lotOf(y, l.id); if (lotFar(y, q) > x.zone.far) q.far = null; if (q.g.some(g => g != null) || q.ty.some(t => t.n != null)) { q.g = q.g.map(() => null); for (const t of q.ty) t.n = null; } })] } : <>면적 {f(x.A)}㎡에 {x.units > 0 && <><B>{f(x.units)}세대</B>{x.rent > 0 && `(임대 ${f(x.rent)})`}, </>}연면적 <B>{f(x.gfa)}㎡</B>, 어림 {f(x.fl)}층입니다.</>; },
  l: ({ c }) => { const x = c.lots.find(y => y.l.id === l.id); return x.units ? f(x.units) + '세대' : f(x.gfa) + '㎡'; },
});
const checkQ = {
  id: 'chk', s: 3, k: '전체 규모', h: '구역 전체로 기준에 맞나요?', p: '용지마다 넣은 세대수를 더해 인구와 공원 면적을 다시 계산했습니다.', hot: 'lu',
  b: ({ s, c, up, jump }) => <><table className="tot3"><tbody>{[['세대수', f(c.units) + '세대', c.rent > 0 && `임대 ${f(c.rent)}세대`], ['인구', f(c.pop) + '명', `세대당 ${f(val(s, 'pph'), 1)}명`], ['연면적', f(c.gfa) + '㎡', `용지 평균 용적률 ${f(c.far)}%`], ['필요한 공원·녹지', f(c.parkNeed) + '㎡', `계획 ${f(c.parkArea)}㎡`]].map(([a, b, d]) => <tr key={a}><th>{a}{d && <small> {d}</small>}</th><td>{b}</td></tr>)}</tbody></table>
    <Legal rows={udLegal(s, c)} act={r => (r.st === 'ok' ? null : r.fix === 'park' && r.st === 'bad' ? <button type="button" className="lk" onClick={() => up(fitPark)}>공원을 늘리고 주거용지 줄이기</button> : r.go === 'lu' ? <button type="button" className="lk" onClick={() => jump('lu')}>토지이용계획 고치기</button> : r.go === 'rep' ? <button type="button" className="lk" onClick={() => jump('rep')}>환지계획 고치기</button> : r.go === 'lot' ? <button type="button" className="lk" onClick={() => jump('p' + ((c.lots.find(x => lotLegal(s, x).some(y => y.st === 'bad')) || c.lots.find(x => x.l.ty.length) || c.lots[0]).l.id))}>용지별 규모 고치기</button> : null)} /></>,
  a: ({ s, c, up }) => { const bad = udLegal(s, c).filter(r => r.st === 'bad'), p = bad.find(r => r.fix === 'park'); return bad.length ? { bad: `${bad.map(r => r.nm).join(', ')} 기준에 못 미칩니다. 이대로도 사업성은 볼 수 있습니다.`, fix: p ? ['공원을 늘리고 주거용지 줄이기', () => up(fitPark)] : null } : <>모두 <B>{f(c.units)}세대, {f(c.pop)}명</B>입니다. {udLegal(s, c).some(r => r.st === 'may') ? `모자라는 기준은 없고, ${udLegal(s, c).filter(r => r.st === 'may').map(r => r.nm).join(', ')} 항목은 협의나 확인이 필요합니다.` : '법정 기준을 지킵니다.'}</>; },
  l: ({ c }) => `${f(c.units)}세대, ${f(c.pop)}명`,
};
const bizQ = l => ({
  id: 'b' + l.id, s: 4, k: lotNm(l) + ' 사업성', h: `${lotNm(l)}, 팔까요, 직접 지을까요?`, p: ({ s }) => (isRep(s) ? '토지소유자에게 돌려주고 남긴 체비지를 어떻게 쓸지 정합니다. 팔면 매각 수입만, 지으면 분양과 임대 수입까지 계산합니다.' : '그대로 팔면 용지 매각 수입만, 직접 지으면 분양과 임대 수입까지 계산합니다.'), hot: 'lot' + l.id,
  b: x => <LotBiz {...x} id={l.id} />, a: ({ c }) => gainText(c.lots.find(y => y.l.id === l.id)), l: ({ c }) => { const x = c.lots.find(y => y.l.id === l.id); return x.back == null ? `${HOW[x.how]}, ${eok(x.gain)}` : howNm(x); },
});
const siteQ = q => ({ ...q, k: '구역', h: '어떤 땅을 개발하나요?', p: '구역 이름과 면적, 지역을 넣으세요. 지역에 따라 부담금과 임대주택 기준이 달라집니다.',
  b: x => <>{q.b(x)}<div className="lb">지역</div><Chips list={Object.entries(METRO)} cur={x.s.ud.metro} on={v => x.up(y => { y.ud.metro = v; })} /></>, side: ({ s, c }) => (s.area ? <Legal rows={udLegal(s, c).filter(r => r.go === 'site')} /> : null) });
const LAND = [
  { id: 'land', s: 1, k: '토지 확보', h: '땅을 어떻게 마련하나요?', p: ({ s }) => (isRep(s) ? '땅을 사지 않고, 조성한 땅을 토지소유자에게 돌려줍니다. 사업비는 남겨 둔 땅(체비지)을 팔거나 지어서 댑니다.' : '구역 전체를 사들여 조성합니다. 땅값이 비싸 사들이기 어려우면 환지를 고르세요.'), hot: 'land',
    side: ({ s, c }) => { const r = udLegal(s, c).filter(q => q.go === 'own'); return r.length ? <Legal rows={r} /> : null; },
    b: ({ s, up, put, end }) => <><Chips list={Object.entries(WAY)} cur={s.ud.way} on={v => up(x => { x.ud.way = v; })} /><div className="f"><label htmlFor="ld"><span>{isRep(s) ? '조성 전 땅값(종전 평가액)' : '평균 매입 단가'}</span><small>평당 {f(s.land * 3.3058)}만원</small></label><div className="box"><NumIn id="ld" value={s.land} on={v => up(x => { x.land = v || 0; }, 'land')} end={end} /><span>만원/㎡</span></div></div><Field {...{ s, put, end }} k="comp" l={isRep(s) ? '건물 등 지장물 보상·이주대책' : '보상 부대비·이주대책'} u={isRep(s) ? '땅값 %' : '토지비 %'} sm />
      {isRep(s) && <details><summary>시행자가 사들이는 땅이나 기존 도로가 있나요?</summary><p>모두 환지라면 0으로 두세요. 사들이는 땅은 매입비로, 무상으로 넘어오는 기존 도로·하천은 돌려줄 땅에서 뺍니다.</p><div className="two">{[['own', '시행자가 사들이는 땅'], ['old', '무상귀속되는 기존 공공용지']].map(([k, n]) => <Num key={k} l={n} u="구역 %" v={s.ud[k]} on={v => up(x => { x.ud[k] = Math.min(95, v || 0); }, k)} end={end} />)}</div></details>}</>,
    a: ({ s, c }) => (isRep(s) ? (!s.land ? { bad: '조성 전 땅값을 넣어 주세요. 돌려줄 땅의 비례율을 이 값으로 계산합니다.' } : <>토지소유자의 땅은 <B>{f(s.area * heldOf(s).rest)}㎡, {eok(c.O)}</B>입니다. {c.land > 0 && `사들이는 땅은 ${eok(c.land)}입니다. `}이 값보다 많이 돌려주어야 사업에 동의를 얻을 수 있습니다.</>) : !s.land ? { bad: '매입 단가를 넣어 주세요. 0이면 땅값 없이 계산해 이익이 크게 나옵니다.' } : <>보상 부대비와 취득세를 더해 <B>{eok(c.land + c.tax + c.comp)}</B>입니다.</>), l: ({ s, c }) => (!s.land ? '미입력' : isRep(s) ? `환지, 조성 전 ${f(s.land)}만원/㎡` : eok(c.land)) },
];
const COST = [
  { id: 'dev', s: 4, k: '조성비', h: '땅을 만드는 데 얼마나 드나요?', p: '토공과 도로, 상하수도 같은 기반시설 공사비입니다. 처음 값은 공개된 단가가 없어 어림한 것이니 견적이 있으면 바꾸세요.', hot: 'dev',
    b: ({ s, put, end }) => <><Field {...{ s, put, end }} k="dev" l="조성공사비(구역 면적당)" u="만원/㎡" range={[10, 100, 1]} /><div className="two"><Field {...{ s, put, end }} k="soft" l="조사·설계·관리" u="조성비 %" sm /><Field {...{ s, put, end }} k="cont" l="예비비" u="%" sm /><Field {...{ s, put, end }} k="extra" l="구역 밖 시설·그 밖의 비용" u="만원" sm /></div></>,
    a: ({ c }) => <>용지 1㎡를 만드는 조성원가는 {c.rep && '조성 전 땅값까지 더해 '}<B>{f(c.unitC)}만원</B>입니다. 공공용지는 이 값으로 넘깁니다.</>, l: ({ c }) => `${eok(c.devC)}, 원가 ${f(c.unitC)}만원/㎡` },
];
// ── 환지계획 ── 용지마다 돌려줄 비율. 비우면 사업비만큼만 체비지로 남긴다
const repQ = {
  id: 'rep', s: 4, k: '환지계획', h: '토지소유자에게 얼마나 돌려주나요?', p: '비워 두면 사업비만큼만 체비지로 남기고 나머지를 모두 돌려줍니다. 특정 용지를 모두 돌려주려면 100%, 모두 체비지로 쓰려면 0%를 넣으세요.', hot: 'rep',
  b: ({ s, c, up, put, end }) => <><div className="lb">용지별로 돌려줄 비율</div>{c.lots.map(x => (x.how === 'give' ? null : <div className="lu" key={x.l.id}><span>{lotNm(x.l)}<small>환지 {f(x.A - x.own)}㎡, 체비지 {f(x.own)}㎡</small></span><span /><div className="box pc"><NumIn aria-label={lotNm(x.l) + ' 환지 비율'} value={Math.round(x.back * 1000) / 10} on={v => up(y => { lotOf(y, x.l.id).back = v == null ? null : Math.min(100, v); }, 'bk' + x.l.id + '-')} end={end} /><span>%</span></div>{x.l.back == null ? <small className="off">자동</small> : <button type="button" className="lk" aria-label={lotNm(x.l) + ' 자동으로'} onClick={() => up(y => { lotOf(y, x.l.id).back = null; })}>자동으로</button>}</div>))}
    <details><summary>시행 이윤</summary><p>토지소유자 조합이 시행하면 0으로 두고, 민간이 대행하며 이윤을 남기면 넣으세요. 그만큼 체비지가 늘어납니다.</p><Field {...{ s, put, end }} k="repM" l="시행 이윤" u="사업비 %" sm /></details></>,
  side: ({ s, c }) => <><RepTable s={s} c={c} /><Legal rows={udLegal(s, c).filter(r => ['rep', 'own'].includes(r.go))} /></>,
  a: ({ s, c, up }) => { const r = c.rep, fix = s.ud.lots.some(l => l.back != null) ? ['모두 자동으로 맞추기', () => up(x => { x.ud.lots.forEach(l => { l.back = null; }); })] : null; return r.prop == null ? { bad: '조성 전 땅값이 없어 비례율을 계산하지 못합니다.' } : r.prop < 99.95 ? { bad: `비례율이 ${f(r.prop, 1)}%라 토지소유자의 땅 가치가 줄어듭니다. 조성비나 땅값, 토지이용을 다시 보세요.`, fix } : Math.abs(r.setl) > r.R * 0.05 ? { bad: `돌려주는 땅이 권리보다 ${eok(Math.abs(r.setl))} ${r.setl > 0 ? '많아 토지소유자에게 청산금을 받아야' : '적어 토지소유자에게 청산금을 주어야'} 합니다.`, fix } : <>비례율 <B>{f(r.prop, 1)}%</B>, 평균부담률 <B>{f(r.burden, 1)}%</B>입니다. 체비지는 {f(r.chebiA)}㎡입니다.</>; },
  l: ({ c }) => (c.rep.prop == null ? '조성 전 땅값 없음' : `비례율 ${f(c.rep.prop, 1)}%, 체비지 ${f(c.rep.chebiA)}㎡`),
};
// 토지소유자가 보는 표
export function RepTable({ s, c }) {
  const r = c.rep, own = s.area * heldOf(s).rest, n = r.prop == null ? null : r.prop / 100;
  return <table className="tot3"><tbody>{[['조성 후 땅값 합계', eok(r.V)], ['사업비', eok(r.C), s.ov.repM ? '이윤 포함' : null], r.lose > 0 && ['팔지 못할 체비지', eok(r.lose), `매각률 ${f(val(s, 'sr'))}%`], ['권리가액', eok(r.R), '돌려받을 땅의 값'], ['조성 전 땅값', eok(r.O)], n != null && ['비례율', f(r.prop, 1) + '%'], own > 0 && ['조성 전 100㎡를 내면', `평균 ${f(r.backA / own * 100, 1)}㎡`, n != null ? `${eok(s.land * 100)}이 ${eok(s.land * 100 * Math.max(0, n))}으로` : null], Math.abs(r.setl) > 1 && [r.setl > 0 ? '받을 청산금' : '줄 청산금', eok(Math.abs(r.setl))]].filter(Boolean).map(([a, b, d]) => <tr key={a}><th>{a}{d && <small> {d}</small>}</th><td>{b}</td></tr>)}</tbody></table>;
}
const conQ = {
  id: 'con', s: 4, k: '건축공사비', h: '직접 짓는 건물의 공사비는요?', p: '직접 개발하는 용지에 함께 쓰는 단가입니다.', hot: 'con',
  b: ({ s, c, up, put, end }) => { const us = [0, 1, 2, 3, 4].filter(u => c.lots.some(x => x.b && x.g[u] > 0)); return <><Basis {...{ s, up, us, end }} /><div className="lb">수준</div><Chips list={LV} cur={LV.find(([v]) => us.every(u => val(s, 'cu.' + u) === (v === 1 ? stdOf(s, 'cu.' + u) : Math.round(stdOf(s, 'cu.' + u) * v))))?.[0]} on={v => up(x => { for (const k of ['cu.0', 'cu.1', 'cu.2', 'cu.3', 'cu.4', 'cb']) if (v === 1) delete x.ov[k]; else x.ov[k] = Math.round(stdOf(x, k) * v); })} />
    <div className="two">{us.map(u => <Field key={u} {...{ s, put, end }} k={'cu.' + u} l={U[u]} u="만원/㎡" sm />)}<Field {...{ s, put, end }} k="cb" l="지하" u="만원/㎡" sm /><Field {...{ s, put, end }} k="pm" l="사업관리·부대비" u="%" sm /></div></>; },
  a: ({ c }) => <>공사비 {eok(c.con)}, 설계·감리와 부담금까지 건축비는 <B>{eok(c.cost2)}</B>입니다.</>, l: ({ c }) => eok(c.con),
};
const MONEY = [
  { id: 'time', s: 5, k: '기간', h: '얼마나 걸리나요?', p: '구역 지정과 보상, 조성공사, 건축공사가 차례로 이어지는 것으로 봅니다.', hot: 'fin',
    b: ({ s, c, put, end }) => <><Field {...{ s, put, end }} k="pre" l="구역 지정·보상" u="개월" range={[6, 72, 3]} /><Field {...{ s, put, end }} k="monD" l="조성공사" u="개월" range={[6, 72, 3]} />{c.n2 > 0 && <Field {...{ s, put, end }} k="mon" l="건축공사" u="개월" range={[12, 60, 3]} />}</>,
    a: ({ c }) => <>끝까지 <B>{f(c.T0 * 3)}개월</B>, 이자와 수수료는 {eok(c.fin)}입니다.</>, l: ({ c }) => `${f(c.T0 * 3)}개월` },
  { id: 'fund', s: 5, k: '자금', h: '내 돈은 얼마나 넣나요?', p: ({ s }) => (modeOf(s) === 'udp' ? '자체자금을 먼저 쓰고 모자라면 공사채 등으로 빌립니다. 용지와 분양 대금이 들어오면 갚습니다.' : '자기자본을 먼저 쓰고 모자라면 대출을 받습니다. 용지와 분양 대금이 들어오면 갚습니다.'), hot: 'fin',
    b: ({ s, put, end }) => <><Field {...{ s, put, end }} k="eq" l={modeOf(s) === 'udp' ? '자체자금 비율' : '자기자본 비율'} u="%" range={[0, 100, 5]} /><div className="two"><Field {...{ s, put, end }} k="rate" l="금리" u="%" sm /><Field {...{ s, put, end }} k="fee" l="수수료" u="%" sm /><Field {...{ s, put, end }} k="sr" l="매각·분양률" u="%" sm /></div></>,
    a: ({ c }) => <>넣는 돈은 <B>{eok(c.own)}</B>, 최대 대출은 {eok(c.peak)}입니다.</>, l: ({ s, c }) => `${f(val(s, 'eq'))}%, ${eok(c.own)}` },
  { id: 'goal', s: 5, k: '목표', h: '어떤 기준으로 판단하나요?', p: ({ s }) => (isRep(s) ? '환지는 비례율 100% 이상, 평균부담률 50% 이하이고 시행자가 손해를 보지 않으면 가능하다고 봅니다. 민간이 직접 짓는 땅이 있으면 목표 이익률도 봅니다.' : modeOf(s) === 'udp' ? '공공은 NPV가 0 이상이면 재무성이 있다고 봅니다.' : '총사업비 대비 이익률이 목표를 넘고 NPV가 0 이상이면 사업 가능으로 봅니다.'), hot: 'gap',
    b: ({ s, put, end }) => <>{modeOf(s) === 'ud' && <Field {...{ s, put, end }} k="goal" l="목표 이익률" u="%" range={[0, 30, 1]} />}<Field {...{ s, put, end }} k="dr" l="할인율" u="%" range={[1, 15, 0.5]} /></>,
    a: ({ s, c }) => (c.rep ? <>비례율 <B>{c.rep.prop == null ? '계산 불가' : f(c.rep.prop, 1) + '%'}</B>, 시행자의 수지 <B>{eok(c.gain)}</B>입니다.</> : modeOf(s) === 'udp' ? <>B/C <B>{f(c.bc, 2)}</B>, NPV <B>{eok(c.npv)}</B>입니다.</> : <>이익 <B>{eok(val(s, 'goal') / 100 * c.cost)}</B>이 기준이고, 지금은 {eok(c.profit)}입니다.</>), l: ({ s }) => (modeOf(s) === 'udp' ? '' : `이익률 ${f(val(s, 'goal'))}%, `) + `할인율 ${f(val(s, 'dr'), 1)}%` },
];
// common: 사업 유형, 프로젝트, 용도지역, 부담금, 결과 질문(다른 유형과 함께 쓴다)
export function udQs(s, { kind, site, zone, charge, result }) {
  const L = s.ud.lots, any = L.some(l => l.how === 'build');
  return [kind, siteQ(site), { ...zone, k: '지금 용도지역', h: '지금 용도지역은 무엇인가요?', p: '구역을 지정할 수 있는 최소 면적이 여기서 정해집니다. 개발한 뒤의 용도지역은 용지마다 따로 고릅니다.', side: ({ s: q, c }) => <Legal rows={udLegal(q, c).filter(r => r.go === 'site')} />, a: ({ s: q, c }) => <>구역 지정 최소 면적은 <B>{f(udLegal(q, c).find(r => r.go === 'site').need)}㎡</B>입니다.</> },
    ...LAND, landUse, ...L.map(planQ), checkQ, ...COST, ...L.map(bizQ), ...(isRep(s) ? [repQ] : []), ...(any ? [conQ] : []), { ...charge, s: 4, p: '구역 조성과 용지별 건축에 붙는 부담금을 모았습니다. 고지받은 금액이 있으면 바꾸세요.' }, ...MONEY, result];
}
