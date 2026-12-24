import { U, calc, val, yearly, noIrr } from './engine.js';
import { NOIS, CAPS, kpis, sheets, limits, sens, grid as gridOf } from './tables.js';
import { qs } from './questions.jsx';
import { kindOf, modeOf } from './kinds.js';
import { f, eok, pct } from './fmt.js';
import { Table } from './ui.jsx';
import { howNm, lotNm, udLegal } from './ud.js';
import { tagOf, RepTable } from './udQuestions.jsx';

const no = x => (x < 0 ? 'no' : undefined);

function UdResult({ s, c, jump }) {
  const L = udLegal(s, c), n = (x, u) => (x == null ? '' : f(x, u === '%' ? 1 : 0) + u);
  const r = c.rep;
  return <>{r && <section className="wide"><div className="cap"><h2>환지계획</h2><button type="button" className="lk" onClick={() => jump('rep')}>환지계획 고치기</button></div><RepTable s={s} c={c} /><p className="note">비례율은 조성 후 땅값에서 사업비를 뺀 값을 조성 전 땅값으로 나눈 비율입니다. 100%를 넘으면 토지소유자가 원래 땅값보다 많이 돌려받습니다. 돌려받은 땅의 건축비와 이익, 토지소유자의 세금은 넣지 않았습니다.</p></section>}<section className="wide"><div className="cap"><h2>용지별 사업성</h2></div><div className="scroll"><table><thead><tr><th>용지</th><th>처리</th><th>면적</th><th>규모</th><th>용지 단가</th><th>조성 이익</th><th>건축 이익</th><th>합계</th><th /></tr></thead><tbody>
    {c.lots.map(x => <tr key={x.l.id}><th>{lotNm(x.l)}</th><td>{howNm(x)}</td><td>{f(x.A)}㎡</td><td>{x.units ? f(x.units) + '세대' : f(x.gfa) + '㎡'}</td><td>{x.how === 'give' ? '무상' : f(x.price) + '만원/㎡'}</td><td className={no(x.gain1)}>{eok(x.gain1)}</td><td className={no(x.gain2)}>{x.b ? eok(x.gain2) : '해당 없음'}</td><td className={no(x.gain)}><b>{eok(x.gain)}</b></td><td><button type="button" className="lk" onClick={() => jump('p' + x.l.id)}>규모</button> <button type="button" className="lk" onClick={() => jump('b' + x.l.id)}>사업성</button></td></tr>)}
    <tr className="tot"><th>합계</th><td /><td>{f(c.net)}㎡</td><td>{f(c.units)}세대</td><td>원가 {f(c.real)}만원/㎡</td><td className={no(c.gain1)}>{eok(c.gain1)}</td><td className={no(c.gain2)}>{eok(c.gain2)}</td><td className={no(c.gain)}><b>{eok(c.gain)}</b></td><td /></tr></tbody></table></div><p className="note">{r ? '조성 이익은 체비지 값에서 사업비를 나누어 뺀 값이고, 체비지를 사업비만큼만 남기면 0이 됩니다. ' : ''}{r ? '건축 이익은 체비지에 직접 지은 부분만입니다. 세대수와 규모는 돌려준 땅까지 모두 더한 값입니다.' : <>조성 이익은 용지 매각가(직접 개발이면 땅값으로 볼 단가)에서 조성원가를 뺀 값이고, 건축 이익은 분양·임대 수입에서 건축비와 땅값을 뺀 값입니다. 이자를 넣은 준공 때 합계입니다.</>}</p></section>
    <section className="wide"><div className="cap"><h2>법정 기준 확인</h2><button type="button" className="lk" onClick={() => jump('chk')}>전체 규모에서 고치기</button></div><div className="scroll"><table><thead><tr><th>항목</th><th>계획</th><th>기준</th><th>판단</th><th className="tx">근거</th></tr></thead><tbody>{L.map(r => { const [t, k] = tagOf(r); return <tr key={r.nm}><th>{r.nm}</th><td>{n(r.plan, r.u)}</td><td>{r.need ? n(r.need, r.u) : ''}</td><td className={k === 'b' ? 'no' : undefined}>{t}</td><td className="tx">{[r.tip, r.law].filter(Boolean).join('. ')}</td></tr>; })}</tbody></table></div></section></>;
}

export default function Result({ s, c, alts, keep, open, del, go, excel, pdf, busy, toFile }) {
  const g = val(s, 'goal'), md = c.md, ud = !!c.lots, rep = c.rep, base = md === 'dev' || md === 'ud' || !!rep, pub = md === 'pub', T = sens(s, c);
  const all = [['지금', c.profit], ...T], mn = Math.min(0, ...all.map(x => x[1])), mx = Math.max(0, ...all.map(x => x[1])), X = v => (v - mn) / (mx - mn || 1) * 100;
  const A = [{ n: '지금 안', s }, ...alts], R = A.map((a, i) => (i ? calc(a.s) : c)), row = (n, fn) => <tr key={n}><th>{n}</th>{R.map((r, i) => <td key={i}>{fn(r, A[i].s)}</td>)}</tr>;
  const noi = NOIS.map(n => [n, calc(s, { noi: n })]);
  const chk = c.charges.filter(x => x.on && !x.edited && ['sewer', 'water', 'trans', 'heat', 'gas'].includes(x.id)).map(x => x.nm);
  const dev = base && !ud && s.sm.some((m, u) => !m && c.allU[u]);
  const grid = base ? [] : gridOf(s), Q = qs(s), jump = k => go(Math.max(0, Q.findIndex(q => q.id === k)));
  return <div id="res">
    <div className="kpi">{kpis(s, c).map(([n, v, x]) => <div key={n}><span>{n}</span><b className={no(x)}>{v}</b></div>)}</div>
    <section className="wide"><div className="cap"><h2>최종 결과표</h2><button type="button" className="lk" onClick={toFile}>파일로 저장</button><button type="button" className="lk" disabled={!!busy} onClick={excel}>{busy === 'xls' ? '만드는 중' : '엑셀로 내보내기'}</button><button type="button" className="lk" disabled={!!busy} onClick={pdf}>{busy === 'pdf' ? '만드는 중' : '보고서 PDF 저장'}</button></div>
      <div className="sheet">
        {sheets(s, c).map(x => <Table key={x.cap} {...x} />)}
      </div>
      {ud ? <p className="note">조성사업과 건축사업을 하나로 합쳐 {f(c.T0 * 3)}개월의 현금흐름을 할인율 {f(val(s, 'dr'), 1)}%로 계산했습니다. 직접 개발하는 용지의 땅값은 조성사업의 수입이면서 건축사업의 비용이라 합계에서는 빠집니다. {rep ? '환지는 체비지로 사업비를 대는 평면환지로 계산했고, 건물로 돌려주는 입체환지는 넣지 않았습니다. 이 화면의 청산금은 처음 세운 환지계획의 값입니다. ' : '토지는 모두 사들이는 방식입니다. '}임대로 두는 상가·업무는 준공 때 자산가치로 정산합니다. 부가가치세와 법인세는 넣지 않았습니다. 조성비 단가, 용지 매각가, 분양가는 가정이니 확정 전에 바꾸세요.</p> : !base && <p className="note">{pub ? `준공 후 ${f(c.H)}년의 편익과 비용을 할인율 ${f(val(s, 'dr'), 1)}%로 계산했습니다. 보조금은 편익에 넣지 않았습니다. 재무 NPV는 이용자 편익을 뺀 값입니다. 예비타당성조사나 투자심사를 대신하지 않습니다.` : `준공 후 ${f(c.H)}년의 현금흐름을 할인율 ${f(val(s, 'dr'), 1)}%로 계산했습니다. 보증금은 받을 때 유입, 돌려줄 때 유출로 보고 운용수익은 따로 더하지 않았습니다. 토지 잔존가치는 계속 갖는 임대 부분만 넣었습니다.`} 공사비 단가에는 부가가치세가 들어 있습니다. {pub ? '이용객과 운영비' : 'SH 관리비율과 기금 조건'}는 확인이 필요한 처음 값이니, 확정 전에 바꾸세요.</p>}
      {base && !ud && <p className="note">B/C, NPV, IRR은 {c.H ? `준공 후 ${f(c.H)}년 운영하고 매각하는` : '준공 때 정산하는'} 현금흐름을 할인율 {f(val(s, 'dr'), 1)}%로 계산한 값입니다. 이자를 빼지 않은 사업 전체 기준이고, 이자를 반영한 값은 자기자본 수익률입니다. 부가가치세, 법인세, 종합부동산세는 넣지 않았습니다.</p>}
      {chk.length > 0 && <p className="note">{chk.join(', ')}은 지역이나 올해 고시에 따라 단가가 달라집니다. 확정 전에 확인하세요.</p>}
    </section>
    {ud && <UdResult {...{ s, c, jump }} />}
    <section className={ud ? 'wide' : undefined}><div className="cap"><h2>{ud ? '사업성을 맞추려면' : '어디까지 버틸 수 있나'}</h2></div><div className="scroll"><table><thead><tr><th>다른 조건은 그대로일 때</th><th>지금</th><th>{rep ? '비례율 100%' : base ? '손익분기' : 'NPV 0'}</th>{base && !rep && <th>목표 {f(g)}%</th>}{ud && <th />}</tr></thead><tbody>
      {limits(s, c).map(([n, now, r, to]) => <tr key={n}><th>{n}</th><td>{now}</td>{r.map((x, i) => <td key={i}>{x}</td>)}{ud && <td><button type="button" className="lk" onClick={() => jump(to)}>고치기</button></td>}</tr>)}</tbody></table></div>{ud && <p className="note">다른 조건은 그대로 두고 그 항목 하나만 바꿀 때 닿는 값입니다.{rep && ' 바뀐 값으로 환지계획을 다시 세운다고 봅니다.'} 고치기를 누르면 그 질문으로 가고, 고친 값은 바로 결과에 반영됩니다. 용적률이나 주거용지를 늘리면 공원과 주차 기준도 함께 늘어나니 전체 규모에서 다시 확인하세요.</p>}</section>
    <section className={ud ? 'wide' : undefined}><div className="cap"><h2>{rep ? '환지계획을 정한 뒤 조건이 나빠지면 시행자 수지는' : `조건이 나빠지면 ${base ? '이익은' : 'NPV는'}`}</h2></div>{all.map(([n, v], k) => <div className="sn" key={n}><span>{n}</span><div><i style={{ left: X(Math.min(0, v)) + '%', width: Math.abs(X(v) - X(0)) + '%', background: v < 0 ? 'var(--bad)' : k ? 'var(--p2)' : 'var(--hot)' }} /><u style={{ left: X(0) + '%' }} /></div><b className={no(v)}>{eok(v)}</b></div>)}</section>
    {dev && c.noi > 0 && <section className="wide"><div className="cap"><h2>NOI가 달라지면</h2></div><div className="scroll"><table className="heat"><thead><tr><th>NOI</th>{CAPS.map(x => <th key={x}>환원율 {f(val(s, 'cap') + x, 1)}%</th>)}<th>NPV</th><th>IRR(연)</th></tr></thead><tbody>
      {noi.map(([n, r]) => <tr key={n}><th>{n === 1 ? '지금' : `${n > 1 ? '+' : '−'}${f(Math.abs(n - 1) * 100)}%`} {eok(r.noi)}</th>{CAPS.map(x => { const k = val(s, 'cap') + x; return <td key={x} className={n === 1 && !x ? 'cur' : ''}>{k > 0 ? eok(r.noi / k * 100) : '계산 불가'}</td>; })}<td className={no(r.npv)}>{eok(r.npv)}</td><td>{(r.irr == null ? noIrr(r) : pct(r.irr))}</td></tr>)}</tbody></table></div><p className="note">표 가운데 값은 준공 시점의 임대 자산가치입니다. NPV와 IRR은 지금 환원율로 계산했습니다.</p></section>}
    {!base && <section className="wide"><div className="cap"><h2>{pub ? '이용객과 할인율에 따른 B/C' : ud ? '분양가·매각가와 할인율에 따른 NPV' : '시세·임대료와 할인율에 따른 NPV'}</h2></div><div className="scroll"><table className="heat"><thead><tr><th>{pub ? '이용객' : ud ? '분양가·매각가' : '시세·임대료'}</th>{[-1, -0.5, 0, 0.5, 1].map(d => <th key={d}>할인율 {f(Math.max(0, val(s, 'dr') + d), 1)}%</th>)}</tr></thead><tbody>
      {grid.map(([k, a]) => <tr key={k}><th>{k === 1 ? '지금' : `${k > 1 ? '+' : '−'}${f(Math.abs(k - 1) * 100)}%`}</th>{a.map((x, i) => <td key={i} className={k === 1 && i === 2 ? 'cur' : no(x.npv)}>{pub ? f(x.bc, 2) : eok(x.npv)}</td>)}</tr>)}</tbody></table></div></section>}
    <section className="wide"><details><summary>연도별 현금흐름 보기</summary><div className="scroll"><table><thead><tr><th>착수 후</th><th>{pub ? '수입·편익' : '유입'}</th><th>유출</th><th>순현금</th><th>누적</th></tr></thead><tbody>{yearly(c).map(y => <tr key={y.y}><th>{y.y + 1}년째</th><td>{eok(y.inn)}</td><td>{eok(y.out)}</td><td className={no(y.net)}>{eok(y.net)}</td><td className={no(y.cum)}>{eok(y.cum)}</td></tr>)}</tbody></table></div></details></section>
    <section className="wide"><div className="cap"><h2>대안 비교</h2><button type="button" className="lk" onClick={keep}>지금 안 저장</button></div><div className="scroll"><table><thead><tr><th></th>{A.map((a, i) => <th key={i}>{a.n}{i > 0 && <> <button type="button" className="lk" onClick={() => open(i - 1)}>열기</button> <button type="button" className="lk" onClick={() => del(i - 1)}>삭제</button></>}</th>)}</tr></thead><tbody>
      {row('사업 유형', (_, x) => kindOf(x).nm)}{row('용도', r => U.map((n, u) => r.allU[u] > 0 && `${n} ${f(r.allU[u] / (r.gfa + r.bs) * 100)}`).filter(Boolean).join(' · '))}{row('총사업비', r => eok(r.cost))}{A.some(a => ['dev', 'ud'].includes(modeOf(a.s))) && row('이익률', r => (['dev', 'ud'].includes(r.md) ? pct(r.mg) : '해당 없음'))}{A.some(a => a.s.ud?.way === 'rep') && row('비례율', r => (r.rep?.prop != null ? f(r.rep.prop, 1) + '%' : '해당 없음'))}{row('B/C', r => f(r.bc, 2))}{row('NPV', r => <span className={no(r.npv)}>{eok(r.npv)}</span>)}{row('IRR(연)', r => (r.irr == null ? noIrr(r) : pct(r.irr)))}{row('최대 대출', r => eok(r.peak))}</tbody></table></div>{!alts.length && <p className="note">지금 안을 저장한 뒤 용도나 방식을 바꾸면 나란히 비교할 수 있습니다.</p>}</section>
    <section className="wide"><div className="cap"><h2>답 고치기</h2></div><ul className="df">{qs(s).slice(0, -1).map((q, i) => <li key={q.id ?? q.k}><button type="button" onClick={() => go(i)}>{q.k}<span>{q.l({ s, c })}</span></button></li>)}</ul></section>
  </div>;
}
