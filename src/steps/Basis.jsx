import { U, calc } from './engine.js';
import { DEF, copy } from './model.js';
import { PXI } from './prices.js';
import { CS, csOf, pairOf, ymNm } from './price.js';
import { modeOf } from './kinds.js';
import { Chips } from './ui.jsx';
import { f, eok } from './fmt.js';
// 공사비 단가의 출처를 고르고 두 자료를 나란히 견준다
export function Basis({ s, up, us }) {
  const m = modeOf(s); if (m === 'sh') return null;
  const rows = us.map(u => [u, pairOf(s, u)]).filter(r => r[1]), none = us.filter(u => !pairOf(s, u)).map(u => U[u]), cur = csOf(s), old = s.std.px.ym < DEF.px.ym;
  if (!rows.length) return <p className="note bs">조달청과 서울시 자료에는 {none.join('·')} 단가가 없어 앱의 처음 값에서 시작합니다.</p>;
  const pick = v => up(x => { x.cs = v; for (const u of us) delete x.ov['cu.' + u]; delete x.ov.cb; }), on = k => (cur === k ? 'cur' : ''),
    ov = { ...s.ov }; for (const u of us) delete ov['cu.' + u]; delete ov.cb; const con = k => eok(calc({ ...s, cs: k, ov }).con);
  return <div className="bs"><div className="lb">단가 기준</div><Chips list={Object.entries(CS)} cur={cur} on={pick} />
    <div className="scroll"><table className="px"><thead><tr><th>만원/㎡</th><th>조달청</th><th>서울시</th><th>평균</th></tr></thead><tbody>{rows.map(([u, p]) => <tr key={u}><th>{rows.length > 1 || m !== 'pub' ? U[u] : '신축'}</th><td className={on('pps')}>{f(p.pps, 1)}</td><td className={on('seoul')}>{f(p.seoul, 1)}</td><td className={on('avg')}>{f(p.avg, 1)}</td></tr>)}<tr><th>전체 공사비</th>{['pps', 'seoul', 'avg'].map(k => <td key={k} className={on(k)}>{con(k)}</td>)}</tr></tbody></table></div>
    <p className="note">{ymNm(s.std.px.ym)} 물가에 맞춘 값입니다. 조달청은 {rows[0][1].nm[0]} {rows[0][1].n}건({PXI.from}~{PXI.to}년), 서울시는 {PXI.ed}년 가이드라인의 {rows[0][1].nm[1]} 평균입니다. {m === 'pub' ? '지하까지 더한 면적의 평균이라 지하에도 같은 단가를 씁니다.' : `공공 건물의 단가이고, 그 밖의 용도와 지하는 앱의 처음 값을 그대로 씁니다.`}</p>
    {old && <p className="note"><button type="button" className="lk" onClick={() => up(x => { x.std.px = copy(DEF.px); })}>{ymNm(DEF.px.ym)} 최신 단가로 바꾸기</button></p>}</div>;
}
