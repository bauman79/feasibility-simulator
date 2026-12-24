import { U, calc } from './engine.js';
import { DEF, copy } from './model.js';
import { PXI } from './prices.js';
import { CS, csOf, pairOf, seoulOf, bandNm, ymNm, qNm, adjNm } from './price.js';
import { SEOUL } from './seoul.js';
import { modeOf } from './kinds.js';
import { Chips, NumIn } from './ui.jsx';
import { f, eok } from './fmt.js';
// 공사비 단가의 출처를 고르고 두 자료를 나란히 견준다
export function Basis({ s, up, us, end }) {
  const m = modeOf(s); if (m === 'sh') return null;
  const rows = us.map(u => [u, pairOf(s, u)]).filter(r => r[1]), none = us.filter(u => !pairOf(s, u)).map(u => U[u]), cur = csOf(s), old = s.std.px.ym < DEF.px.ym || s.std.px.q < DEF.px.q;
  if (!rows.length) return <p className="note bs">조달청과 서울시 자료에는 {none.join('·')} 단가가 없어 앱의 처음 값에서 시작합니다.</p>;
  const pick = v => up(x => { x.cs = v; for (const u of us) delete x.ov['cu.' + u]; delete x.ov.cb; }), on = k => (cur === k ? 'cur' : ''),
    ov = { ...s.ov }; for (const u of us) delete ov['cu.' + u]; delete ov.cb; const con = k => eok(calc({ ...s, cs: k, ov }).con),
    q = seoulOf(s), free = x => { for (const u of us) delete x.ov['cu.' + u]; delete x.ov.cb; }, set = fn => up(x => { fn(x); free(x); });
  return <div className="bs"><div className="lb">단가 기준</div><Chips list={Object.entries(CS)} cur={cur} on={pick} />
    {m === 'pub' && <div className="two">
      <div className="f sm"><label htmlFor="su"><span>서울시 단가의 용도</span></label><div className="box"><select id="su" value={s.su ?? ''} onChange={e => set(x => { x.su = e.target.value || null; x.sb = null; })}>{!q && <option value="">전체 평균</option>}{Object.entries(SEOUL).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select></div></div>
      {q && <div className="f sm"><label htmlFor="sb"><span>연면적 구간</span><small>{s.sb == null ? '자동' : '직접 고름'}</small></label><div className="box"><select id="sb" value={s.sb ?? ''} onChange={e => set(x => { x.sb = e.target.value === '' ? null : +e.target.value; })}><option value="">{bandNm(q.b, q.auto)}</option>{q.b.map((_, i) => <option key={i} value={i}>{bandNm(q.b, i)}</option>)}<option value={q.b.length}>평균</option></select></div></div>}
      {q && <div className="f sm"><label htmlFor="sadj"><span>물가 보정률</span>{s.sadj == null ? <small>{s.std.px.q ? '디플레이터' : '공사비지수'}</small> : <button type="button" className="lk" onClick={() => set(x => { x.sadj = null; })}>{f(s.std.px.adj, 1)}%로</button>}</label><div className="box"><NumIn id="sadj" value={q.adj} on={v => up(x => { x.sadj = v || null; free(x); }, 'sadj')} end={end} /><span>%</span></div></div>}</div>}
    <div className="scroll"><table className="px"><thead><tr><th>만원/㎡</th><th>조달청</th><th>서울시</th><th>평균</th></tr></thead><tbody>{rows.map(([u, p]) => <tr key={u}><th>{rows.length > 1 || m !== 'pub' ? U[u] : '신축'}</th><td className={on('pps')}>{f(p.pps, 1)}</td><td className={on('seoul')}>{f(p.seoul, 1)}</td><td className={on('avg')}>{f(p.avg, 1)}</td></tr>)}<tr><th>전체 공사비</th>{['pps', 'seoul', 'avg'].map(k => <td key={k} className={on(k)}>{con(k)}</td>)}</tr></tbody></table></div>
    <p className="note">조달청은 {ymNm(s.std.px.ym)} 물가로 맞춘 {rows[0][1].nm[0]} {rows[0][1].n}건({PXI.from}~{PXI.to}년)의 평균이고, 서울시는 {PXI.ed}년 가이드라인의 {rows[0][1].nm[1]} {q && !q.all ? q.size : '평균'}{q ? ` ${f(q.raw, 1)}만원에 ${f(q.adj, 1)}%를 곱한 값` : ''}입니다. {s.sadj == null && s.std.px.q ? `보정률은 건설투자 디플레이터 ${qNm(s.std.px.q)} ${f(PXI.cid[1], 1)} ÷ ${PXI.ed}년 ${f(PXI.cid[0], 1)}입니다.` : s.sadj == null ? `보정률은 ${adjNm(s)} 기준입니다.` : ''} {m === 'pub' ? '지하까지 더한 면적의 평균이라 지하에도 같은 단가를 씁니다.' : `공공 건물의 단가이고, 그 밖의 용도와 지하는 앱의 처음 값을 그대로 씁니다.`}</p>
    {old && <p className="note"><button type="button" className="lk" onClick={() => up(x => { x.std.px = copy(DEF.px); })}>{qNm(DEF.px.q)} 최신 단가로 바꾸기</button></p>}</div>;
}
