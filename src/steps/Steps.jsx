import { Icon } from './ui.jsx';
import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { calc, verdict, noIrr } from './engine.js';
import { blank, example, clean, copy, makeStd, putAt, getAt, DEF } from './model.js';
import { qs, stepNames } from './questions.jsx';
import Result from './Result.jsx';
import { VERDICT, headline, why } from './tables.js';
import Standards from './Standards.jsx';
import { picture } from './picture.js';
import { f, eok, pct } from './fmt.js';
import { cloudReady, onUser, signIn, signOut, saveStep, listSteps, loadStep, deleteStep } from '../firebase.js';
import './steps.css';

const KEY = 'fs-steps', LIST = 'fs-steps-list', STD = 'fs-steps-std', BY = 'fs-steps-by';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// 저장 형식: { app, s: 지금 안, alts: [{ n, s }] }
const pack = d => ({ app: 'fs-steps', s: d.s, alts: d.alts });
function unpack(x) {
  const s = clean(x?.s); if (!s) return null;
  return { s, alts: (Array.isArray(x.alts) ? x.alts : []).slice(0, 3).map(a => ({ n: String(a?.n ?? '대안').slice(0, 20), s: clean(a?.s) })).filter(a => a.s) };
}
// 손대지 않은 예시는 늘 최신 기준으로 연다
const start = () => { const x = read(KEY), d = unpack(x); if (d?.s.ex) d.s.std = makeStd(read(STD, {})); return d ? { cur: { ...d, id: typeof x.id === 'string' ? x.id : null }, past: [], tag: null } : { cur: { s: example(read(STD, {})), alts: [], id: null }, past: [], tag: null }; };
// 같은 칸을 이어서 고치는 동안에는 되돌리기를 한 번으로 묶는다.
function reduce(st, a) {
  if (a.end) return st.tag ? { ...st, tag: null } : st;
  if (a.undo) return st.past.length ? { cur: st.past.at(-1), past: st.past.slice(0, -1), tag: null } : st;
  // 저장 번호는 같은 프로젝트의 되돌리기 기록에도 함께 적어, 되돌린 뒤 저장해도 사본이 생기지 않게 한다
  if (a.id !== undefined) { const to = x => (x.sid === a.sid ? { ...x, id: a.id } : x); return { ...st, cur: to(st.cur), past: st.past.map(to) }; }
  const cur = a.fn(st.cur); if (cur === st.cur) return st;
  return { cur, past: a.tag && a.tag === st.tag ? st.past : [...st.past.slice(-59), st.cur], tag: a.tag || null };
}
function Pic({ s, c, hot }) {
  const ref = useRef(null), [z, setZ] = useState([0, 0]);
  useEffect(() => { const o = new ResizeObserver(([e]) => setZ([e.contentRect.width, e.contentRect.height])); o.observe(ref.current); return () => o.disconnect(); }, []);
  return <svg ref={ref} role="img" aria-label={s.ud ? "토지이용계획과 비용·수입 비교" : "건물 용도 구성과 비용·수입 비교"} dangerouslySetInnerHTML={{ __html: z[0] ? picture(s, c, hot, z[0], z[1]) : '' }} />;
}
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
let sid = 0;                                              // 열어 둔 프로젝트를 구분하는 번호
const fileNm = s => (s.nm || '사업성검토').replace(/[\\/:*?"<>|]/g, ' ').trim() || '사업성검토';

function Projects({ user, curId, onOpen, onNew, onExample, onPick, onExport, close, say, forget }) {
  const ref = useRef(null), [list, setList] = useState(null), [ask, setAsk] = useState(null);
  const local = () => Object.entries(read(LIST, {})).map(([id, v]) => ({ id, name: v.name, at: v.at ? new Date(v.at) : null })).sort((a, b) => (b.at || 0) - (a.at || 0));
  useEffect(() => { ref.current.showModal(); }, []);
  useEffect(() => { let on = true; (user ? listSteps(user.uid) : Promise.resolve(local())).then(x => on && setList(x), e => { if (on) { setList([]); say('목록을 읽지 못했습니다. ' + e.message); } }); return () => { on = false; }; }, [user, say]);
  const open = async id => { try { const d = unpack(user ? await loadStep(user.uid, id) : read(LIST, {})[id]?.data); if (d) onOpen(d, id); else say('저장된 내용을 읽을 수 없습니다.'); } catch (e) { say('불러오지 못했습니다. ' + e.message); } };
  const del = async id => { try { if (user) await deleteStep(user.uid, id); else { const l = read(LIST, {}); delete l[id]; write(LIST, l); } setList(l => l.filter(x => x.id !== id)); setAsk(null); forget(id); } catch (e) { say('삭제하지 못했습니다. ' + e.message); } };
  return <dialog ref={ref} onClose={close} aria-labelledby="pjh"><h2 id="pjh">프로젝트</h2><p>{user ? '내 구글 계정에 저장한 프로젝트입니다.' : '이 브라우저에 저장한 프로젝트입니다. 로그인하면 다른 기기에서도 열 수 있습니다.'}</p>
    <div className="chips"><button type="button" onClick={onNew}>새 프로젝트</button><button type="button" onClick={onExample}>예시 열기</button><button type="button" onClick={onPick}>파일 열기</button><button type="button" onClick={onExport}>파일로 저장</button></div>
    {list === null ? <p>불러오는 중입니다.</p> : !list.length ? <p>저장한 프로젝트가 없습니다.</p> : list.map(x => <div className="pj" key={x.id}>
      <button type="button" className="o" onClick={() => open(x.id)}><b>{x.name || '이름 없는 프로젝트'}</b><small>{x.id === curId ? '지금 열려 있음, ' : ''}{x.at?.toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' })}</small></button>
      {ask === x.id ? <button type="button" className="lk no" onClick={() => del(x.id)}>영구 삭제</button> : <button type="button" className="lk" onClick={() => setAsk(x.id)}>삭제</button>}{ask === x.id ? <button type="button" className="lk" onClick={() => setAsk(null)}>취소</button> : <span />}</div>)}
    <div className="go" style={{ marginTop: 18 }}><button type="button" onClick={() => ref.current.close()}>닫기</button></div></dialog>;
}

export default function Steps() {
  const [st, send] = useReducer(reduce, null, start), { cur, past } = st, { s, alts, id } = cur;
  const [q0, setQ] = useState(() => { const n = read(KEY)?.q; return Number.isInteger(n) ? Math.min(qs(s).length - 1, Math.max(0, n)) : 0; }), [seen, setSeen] = useState(() => Math.min(qs(s).length - 1, read(KEY)?.seen || q0));
  const [view, setView] = useState('ask'), [dlg, setDlg] = useState(false), [msg, setMsg] = useState(''), [busy, setBusy] = useState(''), [by, setBy] = useState(() => String(read(BY, ''))), [user, setUser] = useState(null), [my, setMy] = useState(() => read(STD, {})), [saved, setSaved] = useState(null);
  const h1 = useRef(null), file = useRef(null), saving = useRef(false), c = useMemo(() => calc(s), [s]), Q = qs(s), LAST = Q.length - 1, q = Math.min(q0, LAST), o = Q[q], dev = c.md === 'dev' || c.md === 'ud';
  useEffect(() => onUser(u => { setUser(u); setSaved(null); }), []);
  useEffect(() => { write(KEY, { ...pack(cur), id: cur.id, q, seen }); }, [cur, q, seen]);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(''), 5000); return () => clearTimeout(t); }, [msg]);

  const up = (fn, tag) => send({ tag, fn: d => { const x = copy(d.s); fn(x); x.ex = d.s.ex && (x.kind !== d.s.kind || ['nm', 'area', 'land', 'zone'].every(k => x[k] === d.s[k])); return { ...d, s: x }; } });
  const put = (k, v, live) => up(x => { if (v == null) delete x.ov[k]; else x.ov[k] = v; }, live ? k : null), end = () => send({ end: 1 });
  const go = n => { end(); setQ(n); setSeen(x => Math.max(x, n)); setView('ask'); window.scrollTo({ top: 0 }); requestAnimationFrame(() => h1.current?.focus({ preventScroll: true })); };
  const setStd = (k, v) => { const d = getAt(DEF, k), n = v ?? d, m = { ...my }; if (n === d) delete m[k]; else m[k] = n; setMy(m); write(STD, m); send({ tag: 'std' + k, fn: x => { const y = copy(x.s); putAt(y.std, k, n); return { ...x, s: y }; } }); };
  const resetStd = () => { setMy({}); write(STD, {}); send({ fn: x => ({ ...x, s: { ...copy(x.s), std: makeStd() } }) }); setMsg('기준을 처음 값으로 되돌렸습니다.'); };
  const keep = () => { const full = alts.length > 2 && alts[0].n; send({ fn: d => { let n = 1; while (d.alts.some(a => a.n === `${n}안`)) n++; return { ...d, alts: [...d.alts.slice(-2), { n: `${n}안`, s: copy(d.s) }] }; } }); setMsg('지금 안을 대안 비교에 넣었습니다.' + (full ? ` 대안은 3개까지라 가장 먼저 넣은 ${full}을 뺐습니다. 되돌리기로 살릴 수 있습니다.` : '')); if (q !== LAST) go(LAST); };
  const load = (d, pid, file0) => { send({ fn: () => ({ ...d, id: pid, sid: ++sid }) }); setSaved(pid ? { s: d.s, alts: d.alts } : null); setDlg(false); const n = qs(d.s).length - 1; setSeen(pid !== null || d.s.area ? n : 0); go(pid || file0 ? n : 0); };
  // 빈 프로젝트로 유형부터 고른다. 되돌리기로 돌아올 수 있다.
  const fresh = () => { send({ fn: () => ({ s: blank(my), alts: [], id: null, sid: ++sid }) }); setSaved(null); setDlg(false); setSeen(0); go(0); setMsg('빈 프로젝트입니다. 유형부터 고르세요. 되돌리기를 누르면 이전 내용으로 돌아갑니다.'); };
  const save = async () => {
    if (saving.current) return; saving.current = true;
    const pid = id || newId(), nm = s.nm || '이름 없는 프로젝트', now = cur;
    try {
      if (user) await saveStep(user.uid, pid, nm, pack(now));
      else { const l = read(LIST, {}); l[pid] = { name: nm, at: Date.now(), data: pack(now) }; if (!write(LIST, l)) throw new Error('브라우저 저장 공간이 부족합니다.'); }
      send({ id: pid, sid: now.sid }); setSaved({ s: now.s, alts: now.alts }); setMsg(user ? '내 계정에 저장했습니다.' : '이 브라우저에 저장했습니다.');
    } catch (e) { setMsg('저장하지 못했습니다. ' + (e.code === 'permission-denied' ? '클라우드 보안 규칙이 새 저장 위치를 막고 있습니다. 위의 파일 저장으로 보관하세요.' : e.message)); }
    saving.current = false;
  };
  const onFile = async x => { try { const j = JSON.parse(await x.text()), d = unpack(j); if (d) { load(d, null, true); setMsg('파일을 열었습니다. 계속 쓰려면 저장하세요.'); } else setMsg(j?.payload ? '예전 앱에서 만든 파일이라 여기서는 열 수 없습니다. 주소 끝에 #old를 붙이면 예전 앱이 열립니다.' : '이 앱에서 만든 프로젝트 파일이 아닙니다.'); } catch { setMsg('파일을 읽을 수 없습니다.'); } };
  const excel = async () => { setBusy('xls'); try { const m = await import('./exportXlsx.js'); download(new Blob([await m.build(s)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fileNm(s) + ' 사업성검토.xlsx'); } catch (e) { setMsg('엑셀을 만들지 못했습니다. ' + e.message); } setBusy(''); };
  const pdf = async () => { setBusy('pdf'); try { const m = await import('./exportPdf.js'); download(new Blob([await m.build(s, alts, { by: by.trim() })], { type: 'application/pdf' }), m.reportName(s)); setMsg('사업성 검토 보고서를 PDF로 저장했습니다.'); } catch (e) { setMsg('보고서를 만들지 못했습니다. ' + e.message); } setBusy(''); };
  const toFile = () => { download(new Blob([JSON.stringify(pack(cur))], { type: 'application/json' }), fileNm(s) + '.fs'); setMsg('내려받기 폴더에 프로젝트 파일을 저장했습니다.'); }, pick = () => file.current.click();
  const login = async () => { try { await signIn(); } catch (e) { if (!/popup-closed|cancelled/.test(e.code || '')) setMsg('로그인하지 못했습니다. ' + e.message); } };
  const x = { s, c, up, put, end, jump: k => go(Math.max(0, Q.findIndex(y => y.id === k))) }, ans = q < LAST ? o.a(x) : null, bad = ans?.bad, dirty = !saved || saved.s !== s || saved.alts !== alts;

  return <>
    <header><div className="ttl"><b>{s.nm || '이름 없는 프로젝트'}</b><button type="button" className={s.ex ? 'new' : ''} onClick={fresh}>새로 시작하기</button></div>
      <button type="button" className={'icb' + (dirty ? ' main' : '')} aria-label={dirty ? '저장' : '저장됨'} title={dirty ? '저장' : '저장됨'} onClick={save}><Icon n={dirty ? 'save' : 'saved'} /></button><button type="button" className="icb" aria-label="프로젝트 불러오기" title="프로젝트 불러오기" onClick={() => setDlg(true)}><Icon n="open" /></button><button type="button" onClick={toFile}>파일 저장</button><button type="button" onClick={pick}>파일 열기</button><button type="button" onClick={() => setView(view === 'std' ? 'ask' : 'std')}>기준</button><button type="button" disabled={!past.length} onClick={() => send({ undo: 1 })}>되돌리기</button>
      {user ? <><span className="who">{user.name}</span><button type="button" onClick={() => signOut()}>로그아웃</button></> : cloudReady && <button type="button" onClick={login}>구글 로그인</button>}</header>
    <input ref={file} type="file" hidden onChange={e => { const x = e.target.files[0]; if (x) onFile(x); e.target.value = ''; }} />
    {view === 'std' ? <Standards {...{ s, setStd, end }} reset={resetStd} edited={Object.keys(my).length > 0 || JSON.stringify(s.std) !== JSON.stringify(DEF)} back={() => go(q)} /> : <>
      <nav aria-label="단계">{stepNames(s).map((n, k) => <button type="button" key={n} className={k === o.s ? 'now' : k < o.s ? 'past' : ''} aria-current={k === o.s ? 'step' : undefined} onClick={() => go(Q.findIndex(y => y.s === k))}>{n}</button>)}</nav>
      <main><div>
        {q === LAST ? <form onSubmit={e => e.preventDefault()}><h1 ref={h1} tabIndex={-1} className={c.mg < 0 || !s.area ? 'no' : ''}>{headline(s, c)}</h1><p className="help" style={{ fontSize: 17, color: 'var(--ink)' }}>{s.area ? why(s, c) : `첫 질문으로 돌아가 ${s.ud ? '구역 면적' : '대지면적'}을 넣으면 결과를 볼 수 있습니다.`}</p><div className="go end"><button type="button" onClick={() => go(s.area ? q - 1 : 0)}>이전</button><button type="button" disabled={!!busy || !s.area} onClick={excel}>{busy === 'xls' ? '만드는 중' : '엑셀로 내보내기'}</button><button type="button" className="n" disabled={!!busy || !s.area} onClick={pdf}>{busy === 'pdf' ? '만드는 중' : '보고서 PDF 저장'}</button></div>
          {s.area > 0 && <label className="by"><span>보고서에 넣을 작성 기관(선택)</span><input type="text" maxLength={40} value={by} onChange={e => { setBy(e.target.value); write(BY, e.target.value); }} /></label>}</form>
          : <form onSubmit={e => { e.preventDefault(); go(q + 1); }}><h1 ref={h1} tabIndex={-1}>{o.h}</h1><p className="help">{typeof o.p === 'function' ? o.p(x) : o.p}</p><div key={q}>{o.b(x)}</div>
            <div className={'ans' + (bad ? ' bad' : '')} aria-live="polite"><p>{bad || ans}</p>{ans?.fix && <div className="chips"><button type="button" onClick={ans.fix[1]}>{ans.fix[0]}</button></div>}</div>
            <div className="go">{q > 0 && <button type="button" onClick={() => go(q - 1)}>이전</button>}<button className="n" disabled={!s.kind}>{q === LAST - 1 ? '결과 보기' : '다음'}</button></div></form>}
        {q < LAST && (q > 0 || seen > 0) && <section id="log"><h2>지금까지 답한 것</h2>{Q.slice(0, LAST).map((y, k) => k <= seen && k !== q && <button type="button" key={y.id ?? y.k} onClick={() => go(k)}><span>{y.k}</span><b>{y.l(x)}</b><i>고치기</i></button>)}</section>}
      </div>
      <div className="pic"><Pic s={s} c={c} hot={o.hot} /><div className="key" aria-live="polite">{(c.rep ? [['판정', s.area ? VERDICT[verdict(s, c)] : '입력 전', verdict(s, c) === 'hard'], ['비례율', c.rep.prop == null ? '계산 불가' : f(c.rep.prop, 1) + '%', c.rep.prop == null || c.rep.prop < 99.95], ['부담률', f(c.rep.burden, 1) + '%', c.rep.burden > 50.05], ['체비지', f(c.rep.chebiA) + '㎡', false]] : [['판정', s.area ? (dev || c.rep ? VERDICT : { good: '충족', maybe: '보완 필요', hard: '부족' })[verdict(s, c)] : '입력 전', c.mg < 0], dev ? ['이익률', pct(c.mg), c.mg < 0] : ['NPV', eok(c.npv), c.npv < 0], ['B/C', f(c.bc, 2), c.bc < 1], ['IRR(연)', c.irr == null ? noIrr(c) : pct(c.irr), c.irr == null || c.irr < 0]]).map(([n, v, b]) => <div key={n}><span>{n}</span><b className={b ? 'no' : ''}>{v}</b></div>)}</div>
        {o.side && <div className="sd">{o.side(x)}</div>}{s.ex && <p className="note">예시 값입니다. 위의 새로 시작하기를 누르면 내 프로젝트를 처음부터 입력합니다.</p>}</div></main>
      {q === LAST && s.area > 0 && <Result {...{ s, c, alts, keep, go, excel, pdf, busy, toFile }} open={i => { send({ fn: d => ({ ...d, s: copy(d.alts[i].s) }) }); setMsg(`${alts[i].n}을 열었습니다. 되돌리기로 돌아갈 수 있습니다.`); }} del={i => send({ fn: d => ({ ...d, alts: d.alts.filter((_, j) => j !== i) }) })} />}
    </>}
    {dlg && <Projects {...{ user }} onPick={() => { setDlg(false); pick(); }} curId={id} say={setMsg} close={() => setDlg(false)} forget={pid => { if (pid === id) { send({ id: null, sid: cur.sid }); setSaved(null); } }} onOpen={load} onNew={fresh} onExample={() => load({ s: example(my, s.kind || 'mix'), alts: [] }, null)} onExport={toFile} />}
    {msg && <div className="msg" role="status">{msg}</div>}
  </>;
}
