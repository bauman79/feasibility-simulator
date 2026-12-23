import { U, calc, val, yearly, noIrr } from './engine.js';
import { NOIS, CAPS, kpis, sheets, limits, sens, grid as gridOf } from './tables.js';
import { qs } from './questions.jsx';
import { kindOf, modeOf } from './kinds.js';
import { f, eok, pct } from './fmt.js';
import { Table } from './ui.jsx';

const no = x => (x < 0 ? 'no' : undefined);

export default function Result({ s, c, alts, keep, open, del, go, excel, pdf, busy, toFile }) {
  const g = val(s, 'goal'), md = c.md, base = md === 'dev', pub = md === 'pub', T = sens(s, c);
  const all = [['지금', c.profit], ...T], mn = Math.min(0, ...all.map(x => x[1])), mx = Math.max(0, ...all.map(x => x[1])), X = v => (v - mn) / (mx - mn || 1) * 100;
  const A = [{ n: '지금 안', s }, ...alts], R = A.map((a, i) => (i ? calc(a.s) : c)), row = (n, fn) => <tr key={n}><th>{n}</th>{R.map((r, i) => <td key={i}>{fn(r, A[i].s)}</td>)}</tr>;
  const noi = NOIS.map(n => [n, calc(s, { noi: n })]);
  const chk = c.charges.filter(x => x.on && !x.edited && ['sewer', 'water', 'trans', 'heat', 'gas'].includes(x.id)).map(x => x.nm);
  const dev = base && s.sm.some((m, u) => !m && c.allU[u]);
  const grid = base ? [] : gridOf(s);
  return <div id="res">
    <div className="kpi">{kpis(s, c).map(([n, v, x]) => <div key={n}><span>{n}</span><b className={no(x)}>{v}</b></div>)}</div>
    <section className="wide"><div className="cap"><h2>최종 결과표</h2><button type="button" className="lk" onClick={toFile}>파일로 저장</button><button type="button" className="lk" disabled={!!busy} onClick={excel}>{busy === 'xls' ? '만드는 중' : '엑셀로 내보내기'}</button><button type="button" className="lk" disabled={!!busy} onClick={pdf}>{busy === 'pdf' ? '만드는 중' : '보고서 PDF 저장'}</button></div>
      <div className="sheet">
        {sheets(s, c).map(x => <Table key={x.cap} {...x} />)}
      </div>
      {!base && <p className="note">{pub ? `준공 후 ${f(c.H)}년의 편익과 비용을 할인율 ${f(val(s, 'dr'), 1)}%로 계산했습니다. 보조금은 편익에 넣지 않았습니다. 재무 NPV는 이용자 편익을 뺀 값입니다. 예비타당성조사나 투자심사를 대신하지 않습니다.` : `준공 후 ${f(c.H)}년의 현금흐름을 할인율 ${f(val(s, 'dr'), 1)}%로 계산했습니다. 보증금은 받을 때 유입, 돌려줄 때 유출로 보고 운용수익은 따로 더하지 않았습니다. 토지 잔존가치는 계속 갖는 임대 부분만 넣었습니다.`} 공사비 단가에는 부가가치세가 들어 있습니다. {pub ? '이용객과 운영비' : 'SH 관리비율과 기금 조건'}는 확인이 필요한 처음 값이니, 확정 전에 바꾸세요.</p>}
      {base && <p className="note">B/C, NPV, IRR은 {c.H ? `준공 후 ${f(c.H)}년 운영하고 매각하는` : '준공 때 정산하는'} 현금흐름을 할인율 {f(val(s, 'dr'), 1)}%로 계산한 값입니다. 이자를 빼지 않은 사업 전체 기준이고, 이자를 반영한 값은 자기자본 수익률입니다. 부가가치세, 법인세, 종합부동산세는 넣지 않았습니다.</p>}
      {chk.length > 0 && <p className="note">{chk.join(', ')}은 지역이나 올해 고시에 따라 단가가 달라집니다. 확정 전에 확인하세요.</p>}
    </section>
    <section><div className="cap"><h2>어디까지 버틸 수 있나</h2></div><div className="scroll"><table><thead><tr><th>다른 조건은 그대로일 때</th><th>지금</th><th>{base ? '손익분기' : 'NPV 0'}</th>{base && <th>목표 {f(g)}%</th>}</tr></thead><tbody>
      {limits(s, c).map(([n, now, r]) => <tr key={n}><th>{n}</th><td>{now}</td>{r.map((x, i) => <td key={i}>{x}</td>)}</tr>)}</tbody></table></div></section>
    <section><div className="cap"><h2>조건이 나빠지면 {base ? '이익은' : 'NPV는'}</h2></div>{all.map(([n, v], k) => <div className="sn" key={n}><span>{n}</span><div><i style={{ left: X(Math.min(0, v)) + '%', width: Math.abs(X(v) - X(0)) + '%', background: v < 0 ? 'var(--bad)' : k ? 'var(--p2)' : 'var(--hot)' }} /><u style={{ left: X(0) + '%' }} /></div><b className={no(v)}>{eok(v)}</b></div>)}</section>
    {dev && c.noi > 0 && <section className="wide"><div className="cap"><h2>NOI가 달라지면</h2></div><div className="scroll"><table className="heat"><thead><tr><th>NOI</th>{CAPS.map(x => <th key={x}>환원율 {f(val(s, 'cap') + x, 1)}%</th>)}<th>NPV</th><th>IRR(연)</th></tr></thead><tbody>
      {noi.map(([n, r]) => <tr key={n}><th>{n === 1 ? '지금' : `${n > 1 ? '+' : '−'}${f(Math.abs(n - 1) * 100)}%`} {eok(r.noi)}</th>{CAPS.map(x => { const k = val(s, 'cap') + x; return <td key={x} className={n === 1 && !x ? 'cur' : ''}>{k > 0 ? eok(r.noi / k * 100) : '계산 불가'}</td>; })}<td className={no(r.npv)}>{eok(r.npv)}</td><td>{(r.irr == null ? noIrr(r) : pct(r.irr))}</td></tr>)}</tbody></table></div><p className="note">표 가운데 값은 준공 시점의 임대 자산가치입니다. NPV와 IRR은 지금 환원율로 계산했습니다.</p></section>}
    {!base && <section className="wide"><div className="cap"><h2>{pub ? '이용객과 할인율에 따른 B/C' : '시세·임대료와 할인율에 따른 NPV'}</h2></div><div className="scroll"><table className="heat"><thead><tr><th>{pub ? '이용객' : '시세·임대료'}</th>{[-1, -0.5, 0, 0.5, 1].map(d => <th key={d}>할인율 {f(Math.max(0, val(s, 'dr') + d), 1)}%</th>)}</tr></thead><tbody>
      {grid.map(([k, a]) => <tr key={k}><th>{k === 1 ? '지금' : `${k > 1 ? '+' : '−'}${f(Math.abs(k - 1) * 100)}%`}</th>{a.map((x, i) => <td key={i} className={k === 1 && i === 2 ? 'cur' : no(x.npv)}>{pub ? f(x.bc, 2) : eok(x.npv)}</td>)}</tr>)}</tbody></table></div></section>}
    <section className="wide"><details><summary>연도별 현금흐름 보기</summary><div className="scroll"><table><thead><tr><th>착수 후</th><th>{pub ? '수입·편익' : '유입'}</th><th>유출</th><th>순현금</th><th>누적</th></tr></thead><tbody>{yearly(c).map(y => <tr key={y.y}><th>{y.y + 1}년째</th><td>{eok(y.inn)}</td><td>{eok(y.out)}</td><td className={no(y.net)}>{eok(y.net)}</td><td className={no(y.cum)}>{eok(y.cum)}</td></tr>)}</tbody></table></div></details></section>
    <section className="wide"><div className="cap"><h2>대안 비교</h2><button type="button" className="lk" onClick={keep}>지금 안 저장</button></div><div className="scroll"><table><thead><tr><th></th>{A.map((a, i) => <th key={i}>{a.n}{i > 0 && <> <button type="button" className="lk" onClick={() => open(i - 1)}>열기</button> <button type="button" className="lk" onClick={() => del(i - 1)}>삭제</button></>}</th>)}</tr></thead><tbody>
      {row('사업 유형', (_, x) => kindOf(x).nm)}{row('용도', r => U.map((n, u) => r.allU[u] > 0 && `${n} ${f(r.allU[u] / (r.gfa + r.bs) * 100)}`).filter(Boolean).join(' · '))}{row('총사업비', r => eok(r.cost))}{A.some(a => modeOf(a.s) === 'dev') && row('이익률', r => (r.md === 'dev' ? pct(r.mg) : '해당 없음'))}{row('B/C', r => f(r.bc, 2))}{row('NPV', r => <span className={no(r.npv)}>{eok(r.npv)}</span>)}{row('IRR(연)', r => (r.irr == null ? noIrr(r) : pct(r.irr)))}{row('최대 대출', r => eok(r.peak))}</tbody></table></div>{!alts.length && <p className="note">지금 안을 저장한 뒤 용도나 방식을 바꾸면 나란히 비교할 수 있습니다.</p>}</section>
    <section className="wide"><div className="cap"><h2>답 고치기</h2></div><ul className="df">{qs(s).slice(0, -1).map((q, i) => <li key={q.k}><button type="button" onClick={() => go(i)}>{q.k}<span>{q.l({ s, c })}</span></button></li>)}</ul></section>
  </div>;
}
