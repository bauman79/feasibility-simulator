/* eslint-disable react-refresh/only-export-components */
import { U, calc, solve, val, zoneOf, verdict, sum, yearly, noIrr } from './engine.js';
import { isOver, qs } from './questions.jsx';
import { HT, OWN, kindOf, modeOf } from './kinds.js';
import { f, eok, pct } from './fmt.js';
import { Table } from './ui.jsx';

export const VERDICT = { good: '사업 가능', maybe: '조건부', hard: '어려움' };
export function why(s, c) {
  const g = val(s, 'goal'), v = verdict(s, c), big = [['토지비', c.land + c.tax], ['공사비', c.con]].sort((a, b) => b[1] - a[1])[0];
  if (c.md !== 'dev') {
    const pub = c.md === 'pub', z = solve(s, pub ? 'vis' : 'price', 0, 0, 20), y = solve(s, 'con', 0, 0, 6);
    const h = `${f(val(s, 'hold'))}년을 현재가치로 보면 비용은 ${eok(c.pvC)}, ${pub ? '편익' : '수입'}은 ${eok(c.pvB)}입니다. `, w = pub ? '이용객이' : '분양가와 시세·임대료가';
    if (c.npv >= 0) return h + (z ? `${w} ${f((1 - z) * 100, 1)}% 줄어도 기준을 지킵니다.` : '');
    const up = `${w} ${f((z - 1) * 100, 1)}% 늘`, dn = `공사비를 ${eok(c.con * y)}까지 낮춰야 합니다.`;
    return h + (z && y ? `기준에 닿으려면 ${up}거나, ${dn}` : z ? `기준에 닿으려면 ${up}어야 합니다. 공사비만 낮춰서는 모자랍니다.` : y ? `기준에 닿으려면 ${dn}` : '이용객이나 단가, 공사비 가운데 하나만 바꿔서는 기준에 닿지 않습니다.');
  }
  const head = `총사업비 ${eok(c.cost)} 가운데 ${big[0]}가 ${f(big[1] / (c.cost || 1) * 100)}%로 가장 큽니다. `, p = solve(s, 'price', g, 0.1, 6), l = solve(s, 'land', g, 0, 6);
  if (v === 'good') return head + (p ? `분양가와 임대료가 ${f((1 - p) * 100, 1)}% 떨어져도 목표 이익률을 지킵니다.` : '');
  if (c.mg >= g) return head + `이익률은 목표를 넘지만, 할인율 ${f(val(s, 'dr'), 1)}%로 보면 NPV가 ${eok(c.npv)}입니다. 기간을 줄이거나 초기 투입을 낮춰야 합니다.`;
  return head + `목표에 닿으려면 ${p ? `분양가와 임대료를 ${f((p - 1) * 100, 1)}% 올리` : '수입을 크게 늘리'}${l && s.land ? `거나, 토지를 ${f(s.land * l)}만원/㎡에 사야` : '고 비용도 줄여야'} 합니다.`;
}
export const headline = (s, c) => (!s.area ? '대지면적을 먼저 넣어 주세요' : isOver(s, c) ? '용적률이 상한을 넘었습니다'   : c.md === 'pub' ? { good: '경제성이 있습니다. B/C가 1을 넘습니다', maybe: '보완이 필요합니다. B/C가 1에 조금 못 미칩니다', hard: '경제성이 부족합니다. 편익이 비용보다 작습니다' }[verdict(s, c)] : c.md === 'sh' ? { good: '재무성이 있습니다. NPV가 0을 넘습니다', maybe: '보완이 필요합니다. NPV가 조금 모자랍니다', hard: '재무성이 부족합니다. 수입이 비용보다 작습니다' }[verdict(s, c)]
  : { good: '사업 가능. 목표 이익률을 넘습니다', maybe: '조건부. 이익은 나지만 기준에 못 미칩니다', hard: '어려움. 지금 조건에서는 손해입니다' }[verdict(s, c)]);
export const SENS = s => ({
  dev: [['분양가·임대료 10% 하락', { price: 0.9 }], ['공사비 10% 상승', { con: 1.1 }], ['분양률 10%p 하락', { sr: val(s, 'sr') - 10 }], ['토지비 10% 상승', { land: 1.1 }], ['금리 2%p 상승', { rate: 2 }], ['공사 6개월 지연', { mon: 6 }]],
  sh: [['시세·임대료 10% 하락', { price: 0.9 }], ['공사비 10% 상승', { con: 1.1 }], ['토지비 10% 상승', { land: 1.1 }], ['공실률 5%p 상승', { vac: 5 }], ['할인율 1%p 상승', { dr: 1 }], ['공사 6개월 지연', { mon: 6 }]],
  pub: [['이용객 20% 감소', { vis: 0.8 }], ['편익 단가 20% 하락', { ben: 0.8 }], ['공사비 10% 상승', { con: 1.1 }], ['운영비 10% 상승', { op: 1.1 }], ['할인율 1%p 상승', { dr: 1 }], ['공사 6개월 지연', { mon: 6 }]],
}[modeOf(s)]);
export const NOIS = [0.8, 0.9, 1, 1.1, 1.2], CAPS = [-1, -0.5, 0, 0.5, 1];
const no = x => (x < 0 ? 'no' : undefined);

export default function Result({ s, c, alts, keep, open, del, go, excel, busy, toFile }) {
  const g = val(s, 'goal'), md = c.md, base = md === 'dev', pub = md === 'pub', v0 = c.pvp, B = pub ? '편익' : '수입', T = SENS(s).filter(([n]) => c.sale || !n.startsWith('분양률')).map(([n, m]) => [n, calc(s, m).profit]).sort((a, b) => a[1] - b[1]);
  const all = [['지금', c.profit], ...T], mn = Math.min(0, ...all.map(x => x[1])), mx = Math.max(0, ...all.map(x => x[1])), X = v => (v - mn) / (mx - mn || 1) * 100;
  const lim = (n, k, lo, hi, now, show, none = '불가') => <tr key={n}><th>{n}</th><td>{now}</td>{(base ? [0, g] : [0]).map(z => { const r = solve(s, k, z, lo, hi); return <td key={z}>{r == null ? none : show(r)}</td>; })}</tr>;
  const A = [{ n: '지금 안', s }, ...alts], R = A.map((a, i) => (i ? calc(a.s) : c)), row = (n, fn) => <tr key={n}><th>{n}</th>{R.map((r, i) => <td key={i}>{fn(r, A[i].s)}</td>)}</tr>;
  const noi = NOIS.map(n => [n, calc(s, { noi: n })]);
  const chk = c.charges.filter(x => x.on && !x.edited && ['sewer', 'water', 'trans', 'heat', 'gas'].includes(x.id)).map(x => x.nm);
  const dev = base && s.sm.some((m, u) => !m && c.allU[u]);
  const grid = base ? [] : [0.8, 0.9, 1, 1.1, 1.2].map(k => [k, [-1, -0.5, 0, 0.5, 1].map(d => calc(s, { [pub ? 'vis' : 'price']: k, dr: d }))]), pos = (n, x, d) => x > 0.5 && [n, eok(x), d];
  return <div id="res">
    <div className="kpi">{(pub ? [['B/C', f(c.bc, 2), c.bc - 1], ['NPV', eok(c.npv), c.npv], ['경제적 IRR(연)', (c.irr == null ? noIrr(c) : pct(c.irr)), c.irr ?? -1], ['재무 NPV', eok(c.npvF), c.npvF], ['연 운영수지', eok(c.noi), c.noi], ['총사업비', eok(c.cost), 0]] : md === 'sh' ? [['NPV', eok(c.npv), c.npv], ['수익성지수(B/C)', f(c.bc, 2), c.bc - 1], ['IRR(연)', (c.irr == null ? noIrr(c) : pct(c.irr)), c.irr ?? -1], ['자기자본 수익률(연)', (c.eirr == null ? noIrr(c, 'ecf') : pct(c.eirr)), c.eirr ?? -1], ['회수 시점', c.payback == null ? '회수 못 함' : f(c.payback, 0) + '년', c.payback == null ? -1 : 0], ['총사업비', eok(c.cost), 0]] : [['이익', eok(c.profit), c.profit], ['이익률', pct(c.mg), c.mg], ['B/C', f(c.bc, 2), c.bc - 1], ['NPV', eok(c.npv), c.npv], ['IRR(연)', (c.irr == null ? noIrr(c) : pct(c.irr)), c.irr ?? -1], ['자기자본 수익률(연)', (c.eirr == null ? noIrr(c, 'ecf') : pct(c.eirr)), c.eirr ?? -1]]).map(([n, v, x]) => <div key={n}><span>{n}</span><b className={no(x)}>{v}</b></div>)}</div>
    <section className="wide"><div className="cap"><h2>최종 결과표</h2><button type="button" className="lk" onClick={toFile}>파일로 저장</button><button type="button" className="lk" disabled={busy} onClick={excel}>{busy ? '만드는 중' : '엑셀로 내보내기'}</button></div>
      <div className="sheet">
        <Table cap="사업 개요" rows={[['사업 유형', `${OWN[kindOf(s).own]} ${kindOf(s).nm}`], ['대지면적', f(s.area) + '㎡'], ['용도지역', zoneOf(s).nm], ['용적률', `${f(c.far)}%`, `상한 ${f(zoneOf(s).far)}%`], ['지상 연면적', f(c.gfa) + '㎡'], ['지하 연면적', f(c.bs + c.ug) + '㎡'], c.units > 0 && ['세대수', f(c.units) + '세대'], ...(md === 'sh' ? HT.map((n, i) => s.ht[i] > 0.5 && [n, f(c.units * c.hs[i]) + '세대']) : []), pub && ['연 이용객', f(c.visits) + '명'], ['주차', `${f(c.cars)}대`, `법정 ${f(c.legal)}대`], ['준공까지', f(c.T0 * 3) + '개월']]} />
        {base && <Table cap="수입" rows={[...U.map((n, u) => c.saleU[u] > 0 && [`${n} 분양`, eok(c.saleU[u])]), dev && ['임대 자산가치', eok(c.value), `NOI ${eok(c.noi)} ÷ ${f(val(s, 'cap'), 1)}%`]]} tot={['합계', eok(c.all)]} />}
        <Table cap="총사업비" rows={[['토지비', eok(c.land)], ['토지 취득세', eok(c.tax)], ['지상 공사비', eok(sum(c.conU))], ['지하 공사비', eok(c.conB)], ['설계비', eok(c.design), `${f(c.designR, 2)}%`], ['감리비', eok(c.superv), `${f(c.supervR, 2)}%`], ['예비비', eok(c.cont)], ['사업관리·부대비', eok(c.pm)], c.mgmt > 0 && ['일반관리·판매·인건비', eok(c.mgmt)], ...c.charges.filter(x => x.on).map(x => [x.nm, eok(x.val)]), c.sell > 0 && ['분양 경비', eok(c.sell)], !pub && ['금융비용', eok(c.fin), '준공까지']]} tot={['합계', eok(c.cost)]} />
        {dev && <Table cap="첫해 임대 운영" rows={[['임대료', eok(c.gross)], ['공실', eok(c.egi - c.gross)], ['운영비', eok(-c.opex)], ['재산세', eok(-c.ptax)]]} tot={['순임대수익(NOI)', eok(c.noi)]} />}
        {!base && <Table cap={`${B}의 현재가치`} rows={[pos('분양수입', v0.sale), pos(pub ? '운영수입' : '임대료', v0.rent), pos('보증금 받기', v0.dep), pos('분양전환', v0.cv), pos('보조금', v0.gr), pos('이용자 편익', v0.ben), pos(pub ? '잔존가치' : '토지 잔존가치', v0.exit)]} tot={['합계', eok(c.pvB)]} />}
        {!base && <Table cap="비용의 현재가치" rows={[pos('토지비', v0.land), pos('건설 사업비', v0.dev, '이자 제외'), pos(pub ? '운영비' : '수선유지·운영비', v0.op), pos('보증금 돌려주기', v0.back)]} tot={['합계', eok(c.pvC)]} />}
        {!base && <Table cap="첫해 운영" rows={pub ? [['입장·부대수입', eok(c.ticketY)], ['대관·임대 수입', eok(c.rentY)], ['운영비', eok(-c.opY)]] : [['임대료', eok(c.gross)], ['공실', eok(c.egi - c.gross)], pos('운영비', c.opex) && ['운영비', eok(-c.opex)], ['수선유지비', eok(-c.maintK - c.maintC)]]} tot={['운영수지', eok(c.noi)]} />}
        {pub ? <Table cap="재원" rows={[['국비·시도비', eok(c.grant)], ['자체예산', eok(c.base - c.grant)]]} /> : <Table cap="자금" rows={[[md === 'sh' ? '자체자금' : '자기자본', eok(c.own)], md === 'sh' && ['주택도시기금', eok(c.need * c.fundR / 100)], md === 'sh' && ['공사채', eok(Math.max(0, c.need - c.own - c.need * c.fundR / 100))], pos('보조금', c.grant), ['최대 대출', eok(c.peak)], (dev || c.dep > 0) && ['보증금', eok(c.dep)]]} />}
      </div>
      {!base && <p className="note">{pub ? `준공 후 ${f(c.H)}년의 편익과 비용을 할인율 ${f(val(s, 'dr'), 1)}%로 계산했습니다. 보조금은 편익에 넣지 않았습니다. 재무 NPV는 이용자 편익을 뺀 값입니다. 예비타당성조사나 투자심사를 대신하지 않습니다.` : `준공 후 ${f(c.H)}년의 현금흐름을 할인율 ${f(val(s, 'dr'), 1)}%로 계산했습니다. 보증금은 받을 때 유입, 돌려줄 때 유출로 보고 운용수익은 따로 더하지 않았습니다. 토지 잔존가치는 계속 갖는 임대 부분만 넣었습니다.`} 공사비 단가에는 부가가치세가 들어 있습니다. {pub ? '이용객과 운영비' : 'SH 관리비율과 기금 조건'}는 확인이 필요한 처음 값이니, 확정 전에 바꾸세요.</p>}
      {base && <p className="note">B/C, NPV, IRR은 {c.H ? `준공 후 ${f(c.H)}년 운영하고 매각하는` : '준공 때 정산하는'} 현금흐름을 할인율 {f(val(s, 'dr'), 1)}%로 계산한 값입니다. 이자를 빼지 않은 사업 전체 기준이고, 이자를 반영한 값은 자기자본 수익률입니다. 부가가치세, 법인세, 종합부동산세는 넣지 않았습니다.</p>}
      {chk.length > 0 && <p className="note">{chk.join(', ')}은 지역이나 올해 고시에 따라 단가가 달라집니다. 확정 전에 확인하세요.</p>}
    </section>
    <section><div className="cap"><h2>어디까지 버틸 수 있나</h2></div><div className="scroll"><table><thead><tr><th>다른 조건은 그대로일 때</th><th>지금</th><th>{base ? '손익분기' : 'NPV 0'}</th>{base && <th>목표 {f(g)}%</th>}</tr></thead><tbody>
      {pub ? <>{lim('연 이용객(명)', 'vis', 0, 20, f(c.visits), z => f(c.visits * z))}{lim('이용자 편익(원/명)', 'ben', 0, 20, f(val(s, 'ben')), z => f(val(s, 'ben') * z))}{lim('연 운영비', 'op', 0, 20, eok(c.opY), z => eok(c.opY * z))}</> : lim(base ? '분양가·임대료' : '분양가·시세·임대료', 'price', 0.1, 6, '기준', z => (z >= 1 ? '+' : '') + f((z - 1) * 100, 1) + '%')}{s.land > 0 && lim('토지 단가(만원/㎡)', 'land', 0, 6, f(s.land), z => f(s.land * z))}{lim('공사비', 'con', 0, 6, eok(c.con), z => eok(c.con * z))}{base && c.sale > 0 && lim('분양률', 'sr', 0, 100, f(val(s, 'sr')) + '%', z => f(z, 1) + '%', '100%도 부족')}</tbody></table></div></section>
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
