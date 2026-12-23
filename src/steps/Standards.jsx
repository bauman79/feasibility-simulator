import { groupsFor, ST, DEF, CHECKED, getAt } from './model.js';
import { kindOf } from './kinds.js';
import { NumIn } from './ui.jsx';
// 기준을 한곳에 모아 고치는 화면. 고친 값은 지금 프로젝트와 앞으로 만들 프로젝트에 함께 쓴다.
export default function Standards({ s, setStd, reset, back, end, edited }) {
  const v = k => getAt(s.std, k), ed = k => (v(k) !== getAt(DEF, k) ? 'ed' : ''), on = k => x => setStd(k, x);
  return <div className="std">
    <h1 tabIndex={-1}>{kindOf(s).nm} 기준</h1>
    <p className="help">여기 값으로 자동 계산합니다. 한 번 고치면 지금 프로젝트와 새 프로젝트에 계속 쓰고, 프로젝트마다 다른 값은 질문 화면에서 따로 고칩니다. 처음 값과 다르면 굵게 보이고, 칸을 비우면 처음 값으로 돌아갑니다. 전에 저장한 프로젝트는 그때의 값을 그대로 씁니다. 다른 유형의 기준은 첫 질문에서 유형을 바꾸면 나옵니다.</p>
    <div className="go" style={{ marginBottom: 28 }}><button type="button" className="n" onClick={back}>질문으로 돌아가기</button><button type="button" disabled={!edited} onClick={reset}>모두 처음 값으로</button></div>
    {groupsFor(s).map(g => <section key={g.t}>
      <div><h2>{g.t}</h2><p><span className={'tag ' + g.st}>{ST[g.st]}</span></p>{g.src && <p>{g.url ? <a href={g.url} target="_blank" rel="noreferrer">{g.src}</a> : g.src}{['ok', 'ref'].includes(g.st) && `, ${CHECKED} 확인`}</p>}{g.note && <p>{g.note}</p>}</div>
      {g.table ? <details><summary>{g.t} 표 열기</summary><div className="scroll"><table className="tb"><thead><tr>{g.head.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{s.std[g.table].map((r, i) => <tr key={r[0]}><th>{r[0].toLocaleString('ko-KR')}</th>{r.slice(1).map((_, j) => { const k = `${g.table}.${i}.${j + 1}`; return <td key={k}><NumIn className={ed(k)} aria-label={`${r[0]}억원 ${g.head[j + 1]}`} value={v(k)} on={on(k)} end={end} /></td>; })}</tr>)}</tbody></table></div></details>
        : <div className="it">{g.items.map(([k, n, u]) => <div className="r" key={k}><label htmlFor={'s-' + k}>{n}{ed(k) && <small> 처음 값 {getAt(DEF, k).toLocaleString('ko-KR')}</small>}</label><div className="box"><NumIn id={'s-' + k} className={ed(k)} value={v(k)} on={on(k)} end={end} /><span>{u}</span></div></div>)}</div>}
    </section>)}
  </div>;
}
