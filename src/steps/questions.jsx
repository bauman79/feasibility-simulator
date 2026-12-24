/* eslint-disable react-refresh/only-export-components */
import { U, fitTotal, demOf, DEMF, calc, val, stdOf, farOf, zoneOf, autoFloors, priceKey, sum, shares } from './engine.js';
import { setKind, ZONES, DEF, copy } from './model.js';
import { KIND, OWN, HT, CIV, CLS, GRADE, civOf, clsAuto, clsOf, gradeOf, supOf, SUP, kindOf, modeOf } from './kinds.js';
import { isOver } from './tables.js';
import { useState } from 'react';
import { f, eok, floorNm } from './fmt.js';
import { NumIn, Field, Chips, Table } from './ui.jsx';
import { UD_STEPS, udQs } from './udQuestions.jsx';
import { Basis } from './Basis.jsx';
import { CI, ciOf, whenOf } from './levy.js';
import { ymNm } from './price.js';
import { isUd } from './ud.js';

export const stepNames = s => (isUd(s) ? UD_STEPS : ['유형', '대지', '규모', '공사비', modeOf(s) === 'pub' ? '운영' : '수입', '자금', '결과']);
const PRE = [['주거 위주', [85, 15, 0, 0, 0]], ['주거+업무', [60, 15, 25, 0, 0]], ['업무 위주', [0, 20, 80, 0, 0]], ['숙박 복합', [0, 20, 20, 60, 0]]];
const LV = [[0.9, '절감'], [1, '보통'], [1.15, '고급']];
const py = x => `평당 ${f(x * 3.3058)}만원`, B = ({ children }) => <strong>{children}</strong>;
const used = c => U.map((_, u) => u).filter(u => c.allU[u] > 0);
const anySale = (s, c) => used(c).some(u => s.sm[u]), anyRent = (s, c) => used(c).some(u => !s.sm[u]);
// 하나를 바꾸면 나머지가 비율대로 따라와 합계가 늘 100이 된다.
const spread = (w, k, v, us) => { const o = 100 - w[k], j0 = us.find(j => j !== k); return w.map((y, j) => (j === k ? v : o > 0.01 ? y / o * (100 - v) : j === j0 ? 100 - v : 0)); };
const Mix = ({ id, names, us, w, set, end, note }) => <div style={{ marginBottom: 14 }}>{us.map(k => <div className={'mix' + (id === 'ht' ? ' wd' : '')} key={k}><label htmlFor={id + k}>{names[k]}</label><input id={id + k} type="range" min={0} max={100} value={w[k]} disabled={us.length < 2} onChange={e => set(spread(w, k, +e.target.value, us), id + k)} onPointerUp={end} onBlur={end} /><b>{f(w[k])}%</b><span>{note(k)}</span></div>)}</div>;
function Uses({ s, c, up, end }) {
  const [all, setAll] = useState(false), base = kindOf(s).us, us = [0, 1, 2, 3].filter(u => all || base.includes(u) || s.w[u] > 0);
  return <>{s.kind === 'mix' && <Chips list={PRE.map(([n], i) => [i, n])} cur={PRE.findIndex(p => p[1] + '' === s.w + '')} on={i => up(x => { x.w = [...PRE[i][1]]; })} />}
    <Mix id="w" names={U} us={us} w={s.w} set={(w, t) => up(x => { x.w = w; }, t)} end={end} note={k => f(c.gfaU[k]) + '㎡'} />{us.length < 4 && modeOf(s) === 'dev' && <button type="button" className="lk" style={{ marginBottom: 12 }} onClick={() => setAll(true)}>다른 용도 넣기</button>}</>;
}
function Kinds({ s, up }) {
  const cur = s.kind ? kindOf(s).own : null, first = o => Object.keys(KIND).find(k => KIND[k].own === o);
  return <><div className="own">{Object.entries(OWN).map(([k, n]) => <button type="button" key={k} aria-pressed={cur === k} onClick={() => { if (cur !== k) up(y => { setKind(y, first(k)); }); }}><b>{n}</b><small>{k === 'pri' ? '이익률로 판정합니다' : 'NPV와 B/C로 판정합니다'}</small></button>)}</div>
    {cur && <div className="kinds">{Object.entries(KIND).filter(([, x]) => x.own === cur).map(([k, x]) => <button type="button" key={k} aria-pressed={s.kind === k} onClick={() => up(y => { setKind(y, k); })}><b>{x.nm}</b>{x.d && <small>{x.d}</small>}</button>)}</div>}</>;
}
// 숫자를 바로 넣는 큰 칸. 비우면 자동 값으로 돌아간다.
const Auto = ({ s, k, l, u, base, put, end }) => <Field {...{ s, k, l, u, base, put, end }} sm hint="자동" />;
const lossNm = s => (modeOf(s) === 'dev' ? '이익이' : 'NPV가');
const man = x => f(x) + '명';
const Way = ({ s, u, up, children }) => <div className="way"><b>{U[u]}</b><Chips list={[[1, '분양'], [0, '임대']]} cur={s.sm[u]} on={v => up(x => { x.sm[u] = v; })} />{children}</div>;

function Floors({ s, c, up, end }) {
  if (!s.fl) return <details><summary>층별로 면적 넣기</summary><p>{modeOf(s) === 'pub' ? '지금은 연면적을 아래층부터 차례로 채웁니다.' : '지금은 비율대로 아래층부터 상가, 업무, 숙박, 주거 순서로 채웁니다.'} 층마다 면적이 정해져 있으면 직접 넣으세요.</p><button type="button" className="lk" onClick={() => up(x => { x.fl = autoFloors(x).map(r => ({ ...r, g: Math.round(r.g) })); })}>지금 배치를 불러와 고치기</button></details>;
  const add = f0 => up(x => { x.fl.push({ f: f0, u: modeOf(x) === 'pub' ? 4 : 1, g: Math.round(x.area * zoneOf(x).bcr / 100 * val(x, 'footR') / 100) }); x.fl.sort((a, b) => a.f - b.f); });
  return <>
    {s.fl.map((r, i) => <div className="fl" key={i}>
      <span>{floorNm(r.f)}</span>
      <select aria-label={`${floorNm(r.f)} 용도`} value={r.u} onChange={e => up(x => { x.fl[i].u = +e.target.value; })} style={{ border: 0, background: 'var(--bg)', minHeight: 44 }}>{U.map((n, u) => <option key={n} value={u} hidden={!(modeOf(s) === 'pub' ? u === 4 : u < (modeOf(s) === 'sh' ? 2 : 4)) && u !== r.u}>{n}</option>)}</select>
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
// 오래된 부담금 단가를 물가에 맞출지 고른다
function Index({ s, c, up }) {
  const cur = ciOf(s), x = s.std.ix, dist = !!s.ud, sum0 = k => f(calc({ ...s, ci: k }).chg), on = k => (cur === k ? 'cur' : ''), old = x.ym < DEF.ix.ym || x.q < DEF.ix.q;
  const rate = k => (dist ? `표준개발비 ${x[k].dev}배` : modeOf(s) === 'pub' ? `${x[k].etc}배` : `표준건축비 ${x[k].house}배`);
  return <div className="bs"><div className="lb">부담금 단가</div><Chips list={Object.entries(CI)} cur={cur} on={v => up(d => { d.ci = v; })} />
    <div className="scroll"><table className="px"><thead><tr><th>만원</th><th>고시값</th><th>생산자물가</th><th>건설투자</th></tr></thead><tbody><tr><th>부담금 합계</th>{['own', 'ppi', 'cid'].map(k => <td key={k} className={on(k)}>{sum0(k)}</td>)}</tr></tbody></table></div>
    <p className="note">{cur === 'own' ? '지금 내는 금액은 고시값입니다. 연동은 새 고시가 나왔을 때의 금액을 어림합니다.' : `${whenOf(s)}까지 오른 만큼 ${rate(cur)}로 셈합니다. 실제 부과액은 그때의 고시값입니다.`} 올해 고시된 하수도 단가와 과밀부담금 표준건축비, 직접 넣은 금액은 그대로 둡니다. 건설투자 디플레이터는 GDP 디플레이터 가운데 공사비에 맞는 항목입니다.</p>
    {old && <p className="note"><button type="button" className="lk" onClick={() => up(d => { d.std.ix = copy(DEF.ix); })}>{ymNm(DEF.ix.ym)} 최신 물가로 바꾸기</button></p>}{!c.chg && <p className="note">지금은 부담금이 없습니다.</p>}</div>;
}
// 공공건축의 종별과 감리 방식. 고르면 설계비, 설계의도 구현, 감리비 요율이 함께 바뀐다
const Class = ({ s, c, up }) => <><div className="lb">건축물 종별</div><Chips list={[0, 1, 2, 3].map(i => [i, i ? CLS[i] : `자동(${CLS[clsAuto(s)]})`])} cur={s.ov.cls ?? 0} on={v => up(x => { if (v) x.ov.cls = v; else delete x.ov.cls; for (const k of ['designR', 'intR', 'supervR']) delete x.ov[k]; })} />
  <p className="note">제1종은 공장·창고, 제2종은 청사·업무시설, 제3종은 도서관·전시장·체육관 같은 시설입니다.</p>
  <div className="lb">감리 방식</div><Chips list={[[0, `자동(${SUP[c.gen ? 1 : 2]})`], [2, SUP[2]], [1, SUP[1]]]} cur={supOf(s)} on={v => up(x => { if (v) x.ov.sup = v; else delete x.ov.sup; delete x.ov.supervR; })} />
  <p className="note">{!supOf(s) && `부가세를 뺀 공사비가 ${f(val(s, 'genMax'))}억원보다 적으면 일반감리로 바뀝니다. 지금은 ${eok(c.con / 1.1)}입니다. `}{c.gen ? `비상주 감리의 ${CLS[clsOf(s)]} 요율을 씁니다.` : `책임감리의 ${GRADE[gradeOf(s)]} 공종 요율을 씁니다. 200억원이 안 되는 공사는 의무가 아닙니다.`}</p></>;
// 건축공사와 함께 하는 건설(토목)공사와 전시공사
function Mixed({ s, c, up, put, end }) {
  return <details open={c.mix || undefined}><summary>{c.mix ? [c.civ > 0 && `건설공사비 ${eok(c.civ)}`, c.exh > 0 && `전시공사비 ${eok(c.exh)}`].filter(Boolean).join(', ') : '건설(토목)·전시공사비 추가'}</summary>
    <p>도로 같은 토목공사나 전시공사가 함께 있을 때만 넣으세요. 부가세를 포함한 지금 가격입니다.</p>
    <div className="two"><Field {...{ s, put, end }} k="civA" l="건설공사비" u="억원" sm hint="없으면 0" /><Field {...{ s, put, end }} k="exhA" l="전시공사비" u="억원" sm hint="없으면 0" /></div>
    {c.civ > 0 && <><div className="lb">건설공사 분야</div><Chips list={CIV.map((n, i) => [i, n])} cur={civOf(s)} on={v => up(x => { x.ov.civF = v; })} /><p className="note">건설공사 설계비는 {eok(c.designC)}입니다. 건설부문 요율 {f(c.civR, 2)}%(기본조사설계와 실시설계)를 썼습니다.</p></>}
    {c.exh > 0 && <p className="note">전시공사비에는 전시 설계가 들어 있다고 보고 설계비를 셈할 때 뺍니다. 감리비와 시설부대비에는 넣습니다.</p>}</details>;
}
// 공공건축의 부대비 항목과 철거비
function Extra({ s, c, up, put, end }) {
  const d = demOf(s), auto = k => calc({ ...s, ov: { ...s.ov, [k]: undefined } })[k];
  return <><Mixed {...{ s, c, up, put, end }} />{c.parts ? <details><summary>조사·부대·공모비 {eok(c.pm)} 자동 계산</summary><Table cap="요율로 셈한 금액" rows={c.parts.map(([n, , x, b, r]) => [n, eok(x), `${b}의 ${f(r, 2)}%`])} tot={['합계', eok(c.pm)]} />
    <p>설계의도 구현 대가는 부가세를 뺀 설계비가 1억원 이상일 때 넣고, 설계공모 보상은 최대 {eok(val(s, 'cmpMax'))}입니다. 공모를 하지 않으면 0을 넣으세요.</p>
    <div className="two"><Field {...{ s, put, end }} k="svy" l="조사설계비" u="%" sm /><Field {...{ s, put, end }} k="auxR" base={auto('auxR')} l="시설부대비" u="%" sm hint="자동" /><Field {...{ s, put, end }} k="intR" base={auto('intR')} l="설계의도 구현" u="설계비 %" sm hint="자동" /><Field {...{ s, put, end }} k="cmp" l="설계공모 보상" u="설계비 %" sm /></div></details>
    : <p className="note">부대비는 전에 넣은 공사비의 {f(s.ov.pm, 2)}%({eok(c.pm)})로 셈합니다. <button type="button" className="lk" onClick={() => put('pm', null)}>항목별 요율로 바꾸기</button></p>}
    <Field {...{ s, put, end }} k="dem" l="철거할 건물 연면적" u="㎡" hint="없으면 0" />
    {c.demo > 0 && <><Chips list={DEMF.map((n, i) => [i, n])} cur={val(s, 'demF')} on={v => up(x => { x.ov.demF = v; })} /><p className="note">철거비는 {eok(c.demo)}입니다. 서울시 가이드라인의 {d.nm} 철거비 {d.c}만원과 철거설계비 {d.d}만원에 보정률 {f(d.adj, 1)}%를 곱했습니다. 석면 제거비와 폐기물 처리비는 들어 있지 않습니다.</p></>}</>;
}
function Charges({ s, c, up, end }) {
  const T = { must: '의무', may: '선택', no: '해당 없음' };
  const row = x => <div className="ck" key={x.id}>
    <input type="checkbox" id={'c-' + x.id} checked={x.on} onChange={e => up(d => { d.ch[x.id] = { ...d.ch[x.id], on: e.target.checked }; })} />
    <label htmlFor={'c-' + x.id}>{x.nm}<i className={x.st}>{T[x.st]}</i><small>{x.why}</small></label>
    {x.on ? <div className="box"><NumIn aria-label={x.nm + ' 금액'} value={Math.round(x.val)} on={v => up(d => { const o = { ...d.ch[x.id] }; if (v == null) delete o.amt; else o.amt = v; d.ch[x.id] = o; }, 'ch' + x.id)} end={end} /><span>만원</span></div> : <span className="off">제외</span>}
  </div>;
  const main = c.charges.filter(x => x.st === 'must' || x.on), rest = c.charges.filter(x => !main.includes(x));
  return <><Index {...{ s, c, up }} /><div style={{ marginBottom: 8 }}>{main.map(row)}</div>{rest.length > 0 && <details><summary>다른 부담금 추가하기</summary>{rest.map(row)}</details>}</>;
}

const HP = [['임대 위주', [0, 60, 40, 0]], ['분양+임대', [30, 40, 30, 0]], ['장기전세', [0, 0, 100, 0]], ['분양 위주', [80, 20, 0, 0]]];
// 질문 순서. b: 입력, a: 답에 대한 풀이, l: 목록에 보일 짧은 답
// m: 이 질문이 나오는 사업 방식. 없으면 모두.
const ALL = [
  { s: 0, k: '사업 유형', h: '어떤 사업을 검토하나요?', p: '유형에 맞는 질문과 기준이 이어서 나옵니다.', hot: 'bld',
    b: x => <Kinds {...x} />, a: ({ s }) => (!s.kind ? { bad: '사업 유형을 골라 주세요.' } : <>{({ dev: <>분양·임대 수입과 총사업비를 비교해 <B>이익률</B>과 NPV를 봅니다.</>, sh: <>운영 {f(val(s, 'hold'))}년의 현금흐름으로 <B>NPV와 IRR</B>을 봅니다. 값마다 출처는 기준 화면에 있습니다.</>, ud: <>토지이용계획에서 용지별 규모와 사업성까지 이어서 정하고 <B>이익률</B>과 NPV를 봅니다.</>, udp: <>용지 매각과 직접 개발을 모아 <B>NPV와 IRR</B>을 봅니다.</>, pub: <>이용자 편익과 운영비를 {f(val(s, 'hold'))}년 동안 비교해 <B>B/C</B>를 봅니다.</> })[modeOf(s)]} 유형을 바꾸면 땅 정보만 남고 나머지는 새 기준으로 시작합니다.</>), l: ({ s }) => (s.kind ? `${OWN[kindOf(s).own]} ${kindOf(s).nm}` : '고르지 않음') },
  { s: 1, k: '프로젝트', h: '어떤 땅을 검토하나요?', p: '이름과 대지면적만 있으면 시작할 수 있습니다.', hot: 'site',
    b: ({ s, up, end }) => <><div className="f"><label htmlFor="nm">프로젝트명</label><div className="box"><input id="nm" maxLength={60} autoComplete="off" style={{ fontSize: 21 }} value={s.nm} onChange={e => up(x => { x.nm = e.target.value; }, 'nm')} onBlur={end} /></div></div><div className="f"><label htmlFor="ar">{s.ud ? '구역 면적' : '대지면적'}</label><div className="box"><NumIn id="ar" value={s.area} on={v => up(x => { x.area = v || 0; }, 'area')} end={end} /><span>㎡</span></div></div></>,
    a: ({ s }) => (s.area ? <>약 <B>{f(s.area / 3.3058)}평</B>입니다.</> : { bad: s.ud ? '구역 면적을 넣어 주세요.' : '대지면적을 넣어 주세요.' }), l: ({ s }) => f(s.area) + '㎡' },
  { s: 1, k: '용도지역', h: '용도지역은 무엇인가요?', p: ({ s }) => (ZONES[4][2].includes(s.zone) ? '용적률과 건폐율의 상한을 정합니다. 서울에 없는 지역이라 시행령의 최대한도를 넣었습니다. 시·군 조례를 확인하세요.' : '용적률과 건폐율의 상한을 정합니다. 서울시 도시계획 조례 값입니다.'), hot: 'site',
    b: ({ s, up }) => { const g = ZONES.findIndex(z => z[2].includes(s.zone)), set = v => up(x => { x.zone = v; x.far = null; }); return <><div className="lb">갈래</div><Chips list={ZONES.map(([n], i) => [i, n])} cur={g} on={i => { if (i !== g) set(ZONES[i][1]); }} /><div className="lb">{ZONES[g][0]}지역</div><Chips list={ZONES[g][2].map(k => [k, s.std.zones[k].nm])} cur={s.zone} on={set} /></>; },
    a: ({ s }) => <>용적률 <B>{f(zoneOf(s).far)}%</B>, 건폐율 <B>{f(zoneOf(s).bcr)}%</B>까지 지을 수 있습니다. 지을 수 있는 용도와 높이는 지역마다 다르니 따로 확인하세요.</>, l: ({ s }) => zoneOf(s).nm },
  { s: 1, k: '토지비', h: '땅값은 얼마로 보나요?', p: ({ s }) => (modeOf(s) === 'pub' ? '사야 하는 땅이면 단가를 넣으세요. 이미 가진 공유지면 0으로 둡니다.' : '매입가나 감정가를 넣으세요. 이미 가진 땅이라도 시세를 넣어야 제대로 비교할 수 있습니다.'), hot: 'land',
    b: ({ s, up, end }) => <div className="f"><label htmlFor="ld"><span>토지 단가</span><small>{py(s.land)}</small></label><div className="box"><NumIn id="ld" value={s.land} on={v => up(x => { x.land = v || 0; }, 'land')} end={end} /><span>만원/㎡</span></div></div>,
    a: ({ s, c }) => (s.land ? <>취득세를 더해 <B>{eok(c.land + c.tax)}</B>이고, 총사업비의 {f((c.land + c.tax) / (c.cost || 1) * 100)}%입니다.</> : <>토지비 없이 계산하고 있습니다.</>), l: ({ c }) => eok(c.land) },
  { s: 2, m: 'dev sh', k: '용적률', h: '얼마나 크게 지을까요?', p: '용적률을 움직이면 연면적과 층수가 바로 바뀝니다.', hot: 'bld',
    b: ({ s, c, up, end }) => (s.fl ? <p className="note" style={{ margin: '0 0 16px' }}>층별 면적을 직접 넣어 용적률이 {f(c.far)}%로 정해졌습니다. 바꾸려면 다음 질문에서 층별 면적을 고치세요.</p>
      : <div className="f"><label htmlFor="fr"><span>목표 용적률</span><small>{s.far == null ? '상한 적용' : `상한 ${f(zoneOf(s).far)}%`}</small></label><div className="box"><NumIn id="fr" value={farOf(s)} on={v => up(x => { x.far = v; }, 'far')} end={end} /><span>%</span></div><input type="range" min={Math.min(50, zoneOf(s).far / 5)} max={zoneOf(s).far} step={5} value={farOf(s)} aria-label="목표 용적률 조절" onChange={e => up(x => { x.far = +e.target.value; }, 'far')} onPointerUp={end} onBlur={end} /></div>),
    a: ({ s, c, up }) => (isOver(s, c) ? { bad: `${zoneOf(s).nm} 상한 ${f(zoneOf(s).far)}%를 넘었습니다.`, fix: s.fl ? null : ['상한으로 낮추기', () => up(x => { x.far = null; })] } : <>지상 연면적 <B>{f(c.gfa)}㎡</B>입니다.</>), l: ({ c }) => f(c.far) + '%' },
  { s: 2, m: 'pub', k: '연면적', h: '얼마나 크게 지을까요?', p: '지상 면적과 지하 주차장을 더한 전체 면적 가운데 아는 쪽을 넣으면 나머지를 맞춥니다.', hot: 'bld',
    b: ({ s, c, up, end }) => <>{!s.fl && <div className="f"><label htmlFor="gf"><span>지상 연면적</span><small>용적률 {f(c.far)}%</small></label><div className="box"><NumIn id="gf" value={Math.round(c.gfa)} on={v => up(x => { x.far = v == null || !x.area ? null : v / x.area * 100; }, 'far')} end={end} /><span>㎡</span></div></div>}{!s.fl && <div className="f"><label htmlFor="gt"><span>전체 연면적</span><small>지하 주차장 {f(c.ug)}㎡ 포함</small></label><div className="box"><NumIn id="gt" value={Math.round(c.tot * 100) / 100} on={v => up(x => { fitTotal(x, v); }, 'far')} end={end} /><span>㎡</span></div></div>}<Floors {...{ s, c, up, end }} /></>,
    a: ({ s, c, up }) => (isOver(s, c) ? { bad: `${zoneOf(s).nm} 상한 용적률 ${f(zoneOf(s).far)}%를 넘었습니다.`, fix: s.fl ? null : ['상한으로 낮추기', () => up(x => { x.far = zoneOf(x).far; })] } : <>용적률 <B>{f(c.far)}%</B>, 지상 {f(Math.max(0, ...c.rows.map(r => r.f)))}층 규모입니다.</>), l: ({ c }) => f(c.gfa + c.bs) + '㎡' },
  { s: 2, m: 'dev sh', k: '용도·층별', h: '무엇을 얼마나 넣을까요?', p: ({ s }) => (s.fl ? '층마다 용도와 연면적을 넣으세요. 넣은 면적으로 용적률을 다시 계산합니다.' : '지상 연면적을 나누는 비율입니다. 하나를 바꾸면 나머지가 알아서 맞춰집니다.'), hot: 'bld',
    b: ({ s, c, up, end }) => <>{!s.fl && <Uses {...{ s, c, up, end }} />}<Floors {...{ s, c, up, end }} /></>,
    a: ({ s, c }) => (c.units ? <>전용 {f(val(s, 'unit'))}㎡로 보면 주거 <B>{f(c.units)}세대</B>가 들어갑니다.</> : <>주거 없이 비주거로만 구성합니다.</>), l: ({ c }) => used(c).map(u => `${U[u]} ${f(c.allU[u])}㎡`).join(', ') || '없음' },
  { s: 2, m: 'sh', k: '공급 방식', h: '주택을 어떻게 공급하나요?', p: '세대를 공급 방식으로 나눕니다. 하나를 바꾸면 나머지가 알아서 맞춰집니다.', hot: 'rev',
    b: ({ s, c, up, end }) => <><Chips list={HP.map(([n], i) => [i, n])} cur={HP.findIndex(p => p[1] + '' === s.ht + '')} on={i => up(x => { x.ht = [...HP[i][1]]; })} /><Mix id="ht" names={HT} us={[0, 1, 2, 3]} w={s.ht} set={(w, t) => up(x => { x.ht = w; }, t)} end={end} note={k => f(c.units * c.hs[k]) + '세대'} /></>,
    a: ({ s, c }) => <>공공분양 <B>{f(c.saleUnits)}세대</B>, 임대 <B>{f(c.units - c.saleUnits)}세대</B>입니다.{s.ht[3] > 0 && ` 분양전환은 준공 ${f(val(s, 'cv'))}년 뒤에 파는 것으로 계산합니다.`}</>, l: ({ s }) => HT.map((n, i) => s.ht[i] > 0.5 && `${n} ${f(shares(s)[i] * 100)}%`).filter(Boolean).join(', ') },
  { s: 2, k: '주차·지하', h: '주차는 얼마나 넉넉하게 둘까요?', p: '용도별 법정 대수로 지하 면적을 정합니다. 지하는 공사비에 크게 영향을 줍니다.', hot: 'ug',
    b: ({ s, c, up, put, end }) => <><Chips list={[[100, '법정만큼'], [120, '20% 여유'], [150, '50% 여유']]} cur={s.ov.cars == null ? val(s, 'pk') : null} on={v => up(x => { x.ov.pk = v; delete x.ov.cars; })} /><div className="two"><Field {...{ s, put, end }} k="cars" base={Math.ceil(sum(c.legalU) * val(s, 'pk') / 100 - 1e-9)} l="주차 대수" u="대" sm hint="자동" /><Field {...{ s, put, end }} k="car" l="1대당 지하면적" u="㎡" sm /></div></>,
    a: ({ c }) => (c.cars < c.legal ? { bad: `법정 ${f(c.legal)}대보다 적습니다.` } : <>법정 {f(c.legal)}대, 계획 <B>{f(c.cars)}대</B>이고 지하 주차 면적은 {f(c.ug)}㎡입니다.</>), l: ({ c }) => f(c.cars) + '대' },
  { s: 3, k: '공사비', h: '공사비는 어느 수준인가요?', p: '단가 기준과 수준을 고르면 용도별 단가가 한꺼번에 바뀝니다. 견적이 있으면 직접 고치세요.', hot: 'con',
    b: ({ s, c, up, put, end }) => <><Basis {...{ s, up, end }} us={used(c)} /><div className="lb">수준</div><Chips list={LV} cur={LV.find(([v]) => used(c).every(u => val(s, 'cu.' + u) === (v === 1 ? stdOf(s, 'cu.' + u) : Math.round(stdOf(s, 'cu.' + u) * v))))?.[0]} on={v => up(x => { for (const k of ['cu.0', 'cu.1', 'cu.2', 'cu.3', 'cu.4', 'cb']) if (v === 1) delete x.ov[k]; else x.ov[k] = Math.round(stdOf(x, k) * v); })} />
      <div className="two">{used(c).map(u => <Field key={u} {...{ s, put, end }} k={'cu.' + u} l={U[u]} u="만원/㎡" sm />)}<Field {...{ s, put, end }} k="cb" l="지하" u="만원/㎡" sm /></div>
      <details><summary>설계비 {eok(c.design)}, 감리비 {eok(c.superv)} 자동 계산</summary><p>{modeOf(s) === 'dev' ? '건축사 대가기준의 제2종 요율을 공사비에 맞춰 적용합니다. 상주감리 대상이면 감리 요율을 높이세요.' : modeOf(s) === 'pub' ? '설계비와 감리비 요율을 종별과 공사비에 맞춰 적용합니다.' : '설계비는 건축사 대가기준, 감리비는 전면 책임감리 요율을 시설과 공사비에 맞춰 적용합니다. 200억원이 안 되는 공사는 책임감리가 의무가 아니니 감리 방식에 맞춰 낮추세요.'}</p>{modeOf(s) === 'pub' && <Class {...{ s, c, up }} />}<div className="lb">설계도서 등급</div><Chips list={[[0, '기본'], [1, '중급'], [2, '상급']]} cur={val(s, 'grade')} on={v => up(x => { x.ov.grade = v; delete x.ov.designR; })} />
        <div className="two"><Field {...{ s, put, end }} k="designR" base={calc({ ...s, ov: { ...s.ov, designR: undefined } }).designR} l="설계비" u="%" sm hint="자동" /><Field {...{ s, put, end }} k="supervR" base={calc({ ...s, ov: { ...s.ov, supervR: undefined } }).supervR} l="감리비" u="%" sm hint="자동" /><Field {...{ s, put, end }} k="cont" l="예비비" u="%" sm />{modeOf(s) !== 'pub' && <Field {...{ s, put, end }} k="pm" l="사업관리·부대비" u="%" sm />}</div></details>{modeOf(s) === 'pub' && <Extra {...{ s, c, up, put, end }} />}</>,
    a: ({ s, c }) => modeOf(s) === 'pub' ? <>공사비는 <B>{eok(c.con)}</B>입니다. 전체 연면적 {f(c.tot)}㎡(지하 {f(c.tot - c.gfa)}㎡ 포함)에 단가를 곱한 {c.mix ? <>건축공사비 {eok(c.bld)}에 {[c.civ > 0 && `건설공사비 ${eok(c.civ)}`, c.exh > 0 && `전시공사비 ${eok(c.exh)}`].filter(Boolean).join(', ')}을 더했습니다.</> : '값입니다.'}</> : <>공사비는 <B>{eok(c.con)}</B>이고, 지상 연면적으로 나누면 {py(c.con / (c.gfa || 1))}입니다.</>, l: ({ c }) => eok(c.con) },
  { s: 3, k: '부담금', h: '내야 할 부담금을 확인하세요', p: '규모와 용도로 의무 항목을 골라 금액까지 넣었습니다. 그대로 두거나, 필요한 것만 고치세요.', hot: 'chg',
    b: x => <Charges {...x} />, a: ({ s, c }) => { const z = c.charges.find(x => x.on && !x.val); return z ? { bad: `${z.nm} 금액을 넣어 주세요.` } : modeOf(s) === 'pub' ? <>부담금은 모두 <B>{eok(c.chg)}</B>입니다. 취득세는 비과세로 보았습니다.</> : <>부담금과 건물 취득세는 모두 <B>{eok(c.chg)}</B>입니다. 토지 취득세는 토지비에 넣었습니다.</>; }, l: ({ c }) => eok(c.chg) },
  { s: 4, m: 'dev', k: '분양·임대', h: '팔 건가요, 임대할 건가요?', p: '용도마다 고르고 값을 넣으세요. 모두 전용면적 기준이고, 상가는 1층 단가입니다.', hot: 'rev',
    b: x => { const { s, c, up, put, end } = x; return <><div style={{ marginBottom: 14 }}>{used(c).map(u => { const k = (s.sm[u] ? 'sp.' : 'rp.') + u; return <Way key={u} {...{ s, u, up }}><div className="box"><NumIn aria-label={U[u] + ' 단가'} value={val(s, k)} on={v => put(k, v, 1)} end={end} /><span>만원/㎡{s.sm[u] ? '' : '·월'}</span></div></Way>; })}</div><FloorPrice {...x} /></>; },
    a: ({ s, c }) => <>{anySale(s, c) && <>분양수입 <B>{eok(c.sale)}</B>{anyRent(s, c) && ', '}</>}{anyRent(s, c) && <>첫해 임대료 <B>{eok(c.gross)}</B></>}입니다.</>, l: ({ c }) => eok(c.all) },
  { s: 4, m: 'dev', k: '분양률·운영', h: '얼마나 팔리고 채워질까요?', p: '팔리지 않은 물량은 수입에서 뺍니다. 보수적으로 넣을수록 결과를 믿을 수 있습니다.', hot: 'rev',
    b: x => { const { s, c } = x, F = (k, l, u) => <Field {...{ s, k, l, u, put: x.put, end: x.end }} sm />; return <>{anySale(s, c) && <Field {...{ s, put: x.put, end: x.end }} k="sr" l="분양률" u="%" range={[0, 100, 1]} />}{anyRent(s, c) && <><div className="two">{F('vac', '공실률', '%')}{F('grow', '임대료 상승률', '%')}</div><details><summary>운영비, 보증금, 보유 기간 고치기</summary><div className="two">{F('growY', '상승 주기', '년')}{F('opex', '운영비', '%')}{F('dep', '보증금', '개월분')}{F('hold', '보유 기간', '년')}{F('cap', '환원율(Cap Rate)', '%')}</div></details></>}</>; },
    a: ({ s, c }) => <>{anySale(s, c) && <>분양률이 10%p 떨어지면 이익이 <B>{eok(c.profit - calc(s, { sr: val(s, 'sr') - 10 }).profit)}</B> 줄어듭니다. </>}{anyRent(s, c) && <>순임대수익(NOI)은 연 <B>{eok(c.noi)}</B>, 자산가치는 <B>{eok(c.value)}</B>입니다.</>}</>,
    l: ({ s, c }) => [anySale(s, c) && `분양률 ${f(val(s, 'sr'))}%`, anyRent(s, c) && `공실 ${f(val(s, 'vac'))}%`].filter(Boolean).join(', ') },
  { s: 4, m: 'sh', k: '시세·임대료', h: '분양가와 임대료는 얼마인가요?', p: '모두 전용면적 기준입니다. 고른 공급 방식에 필요한 칸만 나옵니다.', hot: 'rev',
    b: x => { const { s, c, up, put, end } = x, F = (k, l, u) => <Field key={k} {...{ s, k, l, u, put, end }} sm />, h = c.hs, A = val(s, 'unit'); return <><div className="two">{h[0] > 0 && F('sp.0', '공공분양가', '만원/㎡')}{h[2] + h[3] > 0 && F('mkt', '주변 시세', '만원/㎡')}{h[1] > 0 && F('rd', '월세 임대 보증금', '만원/㎡')}{h[1] > 0 && F('rp.0', '월세 임대료', '만원/㎡·월')}{h[2] + h[3] > 0 && F('jr', '전세가율', '%')}{h[3] > 0 && F('cv', '분양전환 시점', '년')}{h[3] > 0 && F('cvR', '분양전환가', '시세 %')}</div>
      <p className="note" style={{ margin: '0 0 14px' }}>전용 {f(A)}㎡ 한 세대로 보면 {[h[0] > 0 && `분양가 ${eok(val(s, 'sp.0') * A)}`, h[1] > 0 && `보증금 ${f(val(s, 'rd') * A)}만원에 월 ${f(val(s, 'rp.0') * A)}만원`, h[2] + h[3] > 0 && `전세 보증금 ${eok(val(s, 'mkt') * val(s, 'jr') / 100 * A)}`].filter(Boolean).join(', ')}입니다.</p>
      {c.allU[1] > 0 && <><Way {...{ s, u: 1, up }}><div className="box"><NumIn aria-label="상가 단가" value={val(s, (s.sm[1] ? 'sp.' : 'rp.') + 1)} on={v => put((s.sm[1] ? 'sp.' : 'rp.') + 1, v, 1)} end={end} /><span>만원/㎡{s.sm[1] ? '' : '·월'}</span></div></Way><FloorPrice {...x} /></>}</>; },
    a: ({ c }) => <>{c.sale > 0 && <>분양수입 <B>{eok(c.sale)}</B>, </>}첫해 임대료 <B>{eok(c.gross)}</B>, 준공 때 받는 보증금 <B>{eok(c.dep)}</B>입니다.</>, l: ({ c }) => `분양 ${eok(c.sale)}, 임대료 연 ${eok(c.gross)}` },
  { s: 4, m: 'sh', k: '운영', h: '임대주택을 어떻게 운영하나요?', p: '수선유지비와 상승률은 SH 재무성분석 기준에서 시작합니다.', hot: 'rev',
    b: ({ s, c, put, end }) => { const F = (k, l, u) => <Field {...{ s, k, l, u, put, end }} sm />; return <><Field {...{ s, put, end }} k="hold" l="운영 기간" u="년" range={[10, 60, 5]} /><div className="two">{F('vac', '공실률', '%')}{F('maint', '수선유지비', '건축비 %/년')}</div><details><summary>상승률, 운영비, 토지 가치 고치기</summary><div className="two">{c.sale > 0 && F('sr', '분양률', '%')}{F('grow', '임대료 상승률', '%')}{F('growY', '상승 주기', '년')}{F('growC', '운영비용 상승률', '%')}{F('opex', '그 밖의 운영비', '임대료 %')}{F('landUp', '지가 상승률', '%/년')}{F('landRes', '토지 잔존가치', '%')}</div></details></>; },
    a: ({ c }) => <>첫해 임대료에서 비용을 빼면 <B>{eok(c.noi)}</B>이고, 운영이 끝날 때 토지 가치는 {eok(c.landEnd)}입니다.</>, l: ({ s }) => `${f(val(s, 'hold'))}년, 공실 ${f(val(s, 'vac'))}%` },
  { s: 4, m: 'pub', k: '이용객·수입', h: '한 해에 몇 명이 이용하나요?', p: '연면적으로 어림한 값을 넣어 두었습니다. 비슷한 시설의 실적이 있으면 바꾸세요.', hot: 'rev',
    b: ({ s, c, put, end }) => { const F = (k, l, u) => <Field {...{ s, k, l, u, put, end }} sm />; return <><Field {...{ s, put, end }} k="visits" base={Math.round((c.gfa + c.bs) * val(s, 'vis'))} l="연 이용객" u="명" hint="자동" /><div className="two">{F('ticket', '입장료', '원/명')}{F('anc', '부대수입', '원/명')}<Auto {...{ s, put, end }} k="rentY" base={Math.round((c.gfa + c.bs) * val(s, 'rent'))} l="대관·임대 수입" u="만원/년" />{F('grow', '이용객 증가율', '%/년')}</div></>; },
    a: ({ c }) => <>하루 평균 <B>{man(c.visits / 365)}</B>이고, 첫해 운영수입은 <B>{eok(c.gross)}</B>입니다.</>, l: ({ c }) => `연 ${man(c.visits)}, 수입 ${eok(c.gross)}` },
  { s: 4, m: 'pub', k: '편익·운영비', h: '이용자에게 얼마나 도움이 되나요?', p: '한 번 이용할 때 얻는 가치를 돈으로 바꾼 값입니다. 수요조사나 비슷한 사업의 값을 쓰세요. B/C를 가장 크게 움직입니다.', hot: 'rev',
    b: ({ s, c, put, end }) => <><Field {...{ s, put, end }} k="ben" l="이용자 편익" u="원/명" range={[0, 50000, 500]} /><div className="two"><Auto {...{ s, put, end }} k="opY" base={Math.round((c.gfa + c.bs) * val(s, 'op'))} l="연 운영비" u="만원" /><Field {...{ s, put, end }} k="growC" l="운영비 증가율" u="%/년" sm /></div></>,
    a: ({ c }) => <>첫해 편익은 <B>{eok(c.ben)}</B>, 운영비는 {eok(c.opY)}입니다. {c.noi < 0 ? <>운영수입으로 모자라는 <B>{eok(-c.noi)}</B>은 해마다 예산으로 메워야 합니다.</> : '운영수입으로 운영비를 냅니다.'}</>, l: ({ s, c }) => `${f(val(s, 'ben'))}원/명, 운영비 ${eok(c.opY)}` },
  { s: 5, k: '기간', h: '얼마나 걸리나요?', p: ({ s }) => (modeOf(s) === 'pub' ? '3개월 단위로 계산합니다. 준공이 늦어지면 편익도 늦게 생깁니다.' : '기간이 길어지면 이자가 늘어납니다. 3개월 단위로 계산합니다.'), hot: 'fin',
    b: ({ s, put, end }) => <><Field {...{ s, put, end }} k="pre" l="인허가·준비" u="개월" range={[0, 36, 3]} /><Field {...{ s, put, end }} k="mon" l="공사" u="개월" range={[6, 60, 3]} /></>,
    a: ({ s, c }) => <>준공까지 <B>{f(c.T0 * 3)}개월</B>이고, 공사가 6개월 늦어지면 {lossNm(s)} {eok(Math.abs(c.profit - calc(s, { mon: 6 }).profit))} {calc(s, { mon: 6 }).profit <= c.profit ? '줄어듭니다' : '늘어납니다'}.</>, l: ({ c }) => f(c.T0 * 3) + '개월' },
  { s: 5, m: 'dev', k: '자금', h: '내 돈은 얼마나 넣나요?', p: '자기자본을 먼저 쓰고 모자라면 대출을 받는 것으로 계산합니다.', hot: 'fin',
    b: ({ s, put, end }) => <><Field {...{ s, put, end }} k="eq" l="자기자본 비율" u="%" range={[5, 100, 5]} /><div className="two"><Field {...{ s, put, end }} k="rate" l="대출 금리" u="%" sm /><Field {...{ s, put, end }} k="fee" l="대출 수수료" u="%" sm /></div></>,
    a: ({ c }) => <>자기자본 <B>{eok(c.own)}</B>, 가장 많이 빌릴 때 {eok(c.peak)}, 준공까지 금융비용은 {eok(c.fin)}입니다.</>, l: ({ s }) => `자기자본 ${f(val(s, 'eq'))}%, 금리 ${f(val(s, 'rate'), 1)}%` },
  { s: 5, m: 'sh', k: '재원', h: '사업비를 무엇으로 마련하나요?', p: '자체자금과 기금을 뺀 나머지는 공사채로 봅니다.', hot: 'fin',
    b: ({ s, put, end }) => { const F = (k, l, u) => <Field {...{ s, k, l, u, put, end }} sm />; return <><Field {...{ s, put, end }} k="eq" l="자체자금" u="%" range={[0, 100, 5]} /><Field {...{ s, put, end }} k="fundR" l="주택도시기금" u="%" range={[0, 100, 5]} /><div className="two">{F('fundI', '기금 금리', '%')}{F('bondI', '공사채 금리', '%')}{F('grant', '보조금', '만원/세대')}</div></>; },
    a: ({ s, c }) => <>자체자금 <B>{eok(c.own)}</B>, 기금 {eok(c.need * c.fundR / 100)}, 공사채 {eok(Math.max(0, c.need - c.own - c.need * c.fundR / 100))}{c.grant > 0 && `, 보조금 ${eok(c.grant)}`}입니다. 평균 금리는 {f(c.rate0, 2)}%입니다.{val(s, 'fundR') > 100 - val(s, 'eq') && ' 기금은 자체자금을 뺀 만큼만 넣었습니다.'}</>, l: ({ s, c }) => `자체 ${f(val(s, 'eq'))}%, 기금 ${f(c.fundR)}%` },
  { s: 5, m: 'pub', k: '재원', h: '예산은 어떻게 나누나요?', p: '국비나 시·도비를 받는 비율입니다. 경제성은 재원과 관계없이 전체 사업비로 봅니다.', hot: 'con',
    b: ({ s, put, end }) => <><Chips list={[[0, '전액 자체예산'], [30, '30% 보조'], [50, '50% 보조']]} cur={val(s, 'grant')} on={v => put('grant', v)} /><Field {...{ s, put, end }} k="grant" l="국비·시도비" u="%" range={[0, 100, 5]} /></>,
    a: ({ c }) => <>보조금 <B>{eok(c.grant)}</B>, 자체예산 <B>{eok(c.base - c.grant)}</B>입니다.</>, l: ({ s }) => `보조 ${f(val(s, 'grant'))}%` },
  { s: 5, m: 'sh pub', k: '분석 기준', h: '어떤 기준으로 평가하나요?', p: ({ s }) => (modeOf(s) === 'pub' ? '편익이 비용보다 크면(B/C 1 이상) 경제성이 있다고 봅니다.' : 'NPV가 0 이상이면 재무성이 있다고 봅니다.'), hot: 'gap',
    b: ({ s, up, put, end }) => <><Field {...{ s, put, end }} k="dr" l="할인율" u="%" range={[1, 10, 0.5]} />{modeOf(s) === 'pub' ? <><Field {...{ s, put, end }} k="hold" l="운영 기간" u="년" range={[10, 50, 5]} /><div className="two"><Field {...{ s, put, end }} k="res" l="건물 잔존가치" u="공사비 %" sm /><Field {...{ s, put, end }} k="landRes" l="토지 잔존가치" u="%" sm /></div></>
      : <><div className="lb">물가 반영</div><Chips list={[[0, '불변가'], [1, '경상가']]} cur={s.real} on={v => up(x => { x.real = v; })} />{s.real > 0 && <div className="two"><Field {...{ s, put, end }} k="gdp" l="GDP 디플레이터" u="%/년" sm /></div>}</>}</>,
    a: ({ s, c }) => <>B/C <B>{f(c.bc, 2)}</B>, NPV <B>{eok(c.npv)}</B>입니다.{s.real > 0 && ` 경상가는 할인율에도 물가를 넣어 ${f(c.drN, 2)}%로 계산합니다. 그래서 NPV는 불변가와 같고 IRR만 높게 나옵니다.`}</>, l: ({ s }) => `할인율 ${f(val(s, 'dr'), 1)}%${s.real ? ', 경상가' : ''}` },
  { s: 5, m: 'dev', k: '목표', h: '이익이 얼마나 나야 하나요?', p: '총사업비 대비 이익률이 목표를 넘고 NPV가 0보다 크면 사업 가능으로 봅니다.', hot: 'gap',
    b: ({ s, put, end }) => <><Field {...{ s, put, end }} k="goal" l="목표 이익률" u="%" range={[0, 30, 1]} /><div className="two"><Field {...{ s, put, end }} k="dr" l="할인율" u="%" sm /></div></>,
    a: ({ s, c }) => <>이익 <B>{eok(val(s, 'goal') / 100 * c.cost)}</B>이 기준이고, 지금은 {eok(c.profit)}입니다.</>, l: ({ s }) => `이익률 ${f(val(s, 'goal'))}%, 할인율 ${f(val(s, 'dr'), 1)}%` },
  { s: 6, k: '결과', hot: 'gap' },
];
const LISTS = Object.fromEntries(['dev', 'sh', 'pub'].map(m => [m, ALL.filter(q => !q.m || q.m.split(' ').includes(m))]));
const by = k => ALL.find(q => q.k === k), COMMON = { kind: ALL[0], site: by('프로젝트'), zone: by('용도지역'), charge: by('부담금'), result: ALL.at(-1) };
export const qs = s => (isUd(s) ? udQs(s, COMMON) : LISTS[modeOf(s)]);

