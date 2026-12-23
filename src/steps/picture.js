import { U, zoneOf, val, sum } from './engine.js';
import { f, eok } from './fmt.js';
const HT = [3, 4.5, 4, 3.3, 4.5];
// 건물과 비용·수입 막대. 문자열에는 고정된 이름과 숫자만 들어간다.
export function picture(s, c, hot, W, H) {
  const on = k => hot === k, fill = (k, d) => (on(k) ? 'var(--hot)' : d), bw = W * 0.42, gy = H - 88; let h = '';
  const foot = s.area * zoneOf(s).bcr / 100 * val(s, 'footR') / 100 || 1, fl = c.gfaU.map(x => x / foot), hm = sum(fl.map((x, k) => x * HT[k])) || 1;
  const k0 = Math.min((gy - 70) / hm, 7), w = bw * 0.42, dx = w * 0.42, dy = w * 0.2, x0 = bw * 0.14, sx = x0 - bw * 0.12, sw = w + bw * 0.24;
  const box = (y, t, col, side, top) => `<g stroke="var(--bg)" stroke-width="1"><path d="M${x0} ${y}h${w}v${t}h${-w}z" fill="${col}"/><path d="M${x0 + w} ${y}l${dx} ${-dy}v${t}l${-dx} ${dy}z" fill="${side}"/><path d="M${x0} ${y}l${dx} ${-dy}h${w}l${-dx} ${dy}z" fill="${top}"/></g>`;
  h += `<path d="M${sx} ${gy + 5}l${dx + 8} ${-dy - 10}h${sw}l${-dx - 8} ${dy + 10}z" fill="${fill('site', 'var(--con)')}"/>`;
  const uh = Math.min(50, Math.max(12, (c.ug + c.bs) / (s.area * 0.8 || 1) * 13));
  h += `<rect x="${sx}" y="${gy + 5}" width="${sw}" height="${uh}" fill="${fill('ug', 'var(--con)')}" stroke="var(--mut)" stroke-dasharray="4 3"/><text x="${sx}" y="${gy + uh + 23}" class="m">지하 주차 ${f(c.cars)}대</text>`;
  let y = gy, last = 1e9; const names = [], P = ['var(--p1)', 'var(--p3)', 'var(--p2)', 'var(--p2)', 'var(--p2)'], v = c.pvp;
  [4, 1, 2, 3, 0].forEach(k => {
    if (c.gfaU[k] <= 0) return;
    const t = fl[k] * HT[k] * k0, col = on('bld') ? 'var(--hot)' : P[k], n = Math.round(fl[k]); y -= t;
    h += box(y, t, col, `color-mix(in srgb,${col} 80%,#000)`, `color-mix(in srgb,${col} 70%,#fff)`);
    for (let i = 1; i < Math.min(n, 60); i++) h += `<path d="M${x0} ${y + t * i / n}h${w}" stroke="var(--bg)" opacity=".6"/>`;
    names.push([y + t / 2 - dy / 2, U[k]]);
  });
  names.forEach(([a, n]) => { a = Math.min(a, last - 17); last = a; h += `<text x="${x0 + w + dx + 6}" y="${a + 5}">${n}</text>`; });
  const top = Math.max(0, ...c.rows.map(r => r.f));
  if (top) h += `<text x="${sx}" y="${Math.max(16, y - dy - 12)}" class="t">지상 ${f(top)}층</text>`;
  const a0 = W * 0.5, cw = (W - a0 - 14) / 2, base = H - 34, sc = (base - 44) / Math.max(v ? c.pvC : c.cost, v ? c.pvB : c.all, 1), x2 = a0 + cw + 14;
  const col = (x, arr) => { let y = base; arr.forEach(([n, v, k, d]) => { const t = v * sc; if (t <= 0) return; y -= t; h += `<rect x="${x}" y="${y}" width="${cw}" height="${t}" fill="${fill(k, d)}" stroke="var(--bg)"/>`; if (t > 19) h += `<text x="${x + 8}" y="${y + t / 2 + 5}" class="${on(k) ? 'on' : ''}">${n} ${cw > 96 ? eok(v) : ''}</text>`; }); return y; };
  const rev = U.map((_, k) => c.saleU[k]);
  const y1 = col(a0, v ? [['토지', v.land, 'land', P[1]], ['건설', v.dev, 'con', P[2]], ['운영비', v.op, 'rev', P[0]], ['보증금 반환', v.back, 'rev', P[1]]] : [['토지', c.land + c.tax, 'land', P[1]], ['공사', c.con + c.cont, 'con', P[2]], ['설계 등', c.design + c.superv + c.pm + c.sell, 'con', P[0]], ['부담금', c.chg, 'chg', P[1]], ['금융', c.fin, 'fin', P[0]]]);
  const y2 = col(x2, v ? [['분양', v.sale, 'rev', P[0]], [c.md === 'pub' ? '운영수입' : '임대료', v.rent, 'rev', P[1]], ['보증금', v.dep, 'rev', P[2]], ['편익', v.ben, 'rev', P[2]], ['전환', v.cv, 'rev', P[1]], ['보조금', v.gr, 'rev', P[0]], ['잔존가치', v.exit, 'gap0', P[0]]] : [...U.map((n, k) => [n, rev[k], 'rev', P[k]]), ['임대', c.value, 'rev', P[2]]]);
  h += `<path d="M${a0 - 6} ${base}H${W}" stroke="var(--ink)" stroke-width="2"/><text x="${a0}" y="${base + 22}">비용 <tspan class="t">${eok(v ? c.pvC : c.cost)}</tspan></text><text x="${x2}" y="${base + 22}">${c.md === "pub" ? "편익" : "수입"} <tspan class="t">${eok(v ? c.pvB : c.all)}</tspan></text>`;
  if (c.cost) {
    const up = c.profit >= 0, gx = up ? a0 : x2, hi = Math.min(y1, y2), lo = Math.max(y1, y2);
    h += `<rect x="${gx + 1}" y="${hi}" width="${cw - 2}" height="${Math.max(0, lo - hi)}" fill="${up && on('gap') ? 'var(--hot)' : 'none'}" stroke="${up ? 'var(--ink)' : 'var(--bad)'}" stroke-dasharray="5 4"/><text x="${gx}" y="${hi - 9}" class="${up ? 't' : 'bd'}">${up ? (v ? 'NPV' : '이익') : '부족'} ${eok(Math.abs(c.profit))}</text>`;
  }
  return h;
}
