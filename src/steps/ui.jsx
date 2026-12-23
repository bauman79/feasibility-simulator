import { useId, useState } from 'react';
import { stdOf } from './engine.js';
const show = v => (v == null ? '' : v.toLocaleString('ko-KR', { maximumFractionDigits: Math.abs(v) < 10 ? 3 : Math.abs(v) < 1000 ? 2 : 0 }));
// 쓰는 동안에는 적은 글자를 그대로 두고, 칸을 벗어나면 읽기 좋은 숫자로 바꾼다. 비우면 on(null).
export function NumIn({ value, on, end, ...p }) {
  const [t, setT] = useState(null);
  return <input {...p} inputMode="decimal" autoComplete="off" value={t ?? show(value)}
    onFocus={e => { setT(value ? show(value) : ''); const x = e.target; setTimeout(() => x.select()); }}
    onChange={e => { const x = e.target.value; setT(x); const v = parseFloat(x.replace(/[,\s]/g, '')); if (!x.trim()) on(null); else if (Number.isFinite(v)) on(Math.min(Math.max(v, 0), 1e9)); }}
    onBlur={() => { setT(null); end?.(); }} />;
}
// 기준값에서 시작하는 칸. 고치면 '기준값으로' 단추가 생긴다.
export function Field({ s, k, l, u, put, end, hint, range, sm, base }) {
  const id = useId(), std = base ?? stdOf(s, k), own = s.ov[k], v = own ?? std;
  return <div className={'f' + (sm ? ' sm' : '')}>
    <label htmlFor={id}><span>{l}</span>{own == null ? <small>{hint || '기준값'}</small> : <button type="button" className="lk" onClick={() => put(k, null)}>기준값 {show(Math.round(std * 100) / 100)}{u}로</button>}</label>
    <div className="box"><NumIn id={id} value={own == null ? Math.round(std * 100) / 100 : v} on={x => put(k, x, 1)} end={end} /><span>{u}</span></div>
    {range && <input type="range" min={range[0]} max={range[1]} step={range[2]} value={v} aria-label={l + ' 조절'} onChange={e => put(k, +e.target.value, 1)} onPointerUp={end} onBlur={end} />}
  </div>;
}
// 저장(디스켓)과 불러오기(열린 폴더) 기호. 저장이 끝난 상태는 체크를 덧그린다
const ICON = {
  save: <><path d="M4 4h12l4 4v12H4z" /><path d="M8 4v5h7V4M8 20v-6h8v6" /></>,
  saved: <><path d="M20 11V8l-4-4H4v16h7" /><path d="M8 4v5h7V4M14 17.5l2.5 2.5 5-5.5" /></>,
  open: <><path d="M3 19V5h6l2 3h8v3" /><path d="M3 19l3-8h16l-3 8z" /></>,
};
export const Icon = ({ n }) => <svg className="ic" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">{ICON[n]}</svg>;
export const Chips = ({ list, cur, on }) => <div className="chips">{list.map(([v, n]) => <button type="button" key={v} aria-pressed={cur === v} onClick={() => on(v)}>{n}</button>)}</div>;
export const Table = ({ cap, rows, tot }) => <table><caption>{cap}</caption><tbody>{rows.filter(Boolean).map(([a, b, d]) => <tr key={a}><th>{a}{d && <small> {d}</small>}</th><td>{b}</td></tr>)}{tot && <tr className="tot"><th>{tot[0]}</th><td>{tot[1]}</td></tr>}</tbody></table>;

