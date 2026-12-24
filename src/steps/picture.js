import { U, zoneOf, val, sum } from './engine.js';
import { f, eok } from './fmt.js';
import { lotNm } from './ud.js';
const HT = [3, 4.5, 4, 3.3, 4.5];
// 건물과 비용·수입 막대. 문자열에는 고정된 이름과 숫자만 들어간다.
const esc = t => String(t).replace(/[&<>"']/g, x => `&#${x.charCodeAt(0)};`);
// 면적 비율대로 네모를 나눈다. 늘 긴 변을 자른다
function split(a, x, y, w, h, out) {
  if (!a.length) return; if (a.length === 1) { out.push([a[0], x, y, w, h]); return; }
  const T = sum(a.map(q => q.r)); let t = 0, i = 0; while (i < a.length - 1 && (i === 0 || t + a[i].r / 2 < T / 2)) t += a[i++].r;
  const k = T ? t / T : 0.5; if (w >= h) { split(a.slice(0, i), x, y, w * k, h, out); split(a.slice(i), x + w * k, y, w * (1 - k), h, out); } else { split(a.slice(0, i), x, y, w, h * k, out); split(a.slice(i), x, y + h * k, w, h * (1 - k), out); }
}
function districtPicture(s, c, hot, W, H) {
  const T = { apt: 'var(--p2)', mix: 'var(--p3)', house: 'var(--p1)', com: 'var(--p3)', off: 'var(--p2)', ind: 'var(--p2)', edu: 'var(--p1)', pub: 'var(--p1)' }, bw = W * 0.47, bh = H - 66, i = c.inf, out = []; let h = '';
  const items = [...c.lots.map(x => ({ k: 'lot' + x.l.id, r: x.l.r, n: lotNm(x.l), b: x.back, d: x.units ? f(x.units) + '세대' : f(x.A) + '㎡', c: T[x.l.t] })), { k: 'park', r: i.park, n: '공원·녹지', d: f(c.parkArea) + '㎡' }, { k: 'road', r: i.road, n: '도로', d: f(i.road, 1) + '%' }, { k: 'pk', r: i.pk, n: '주차장', d: '' }, { k: 'etc', r: i.etc, n: '기타', d: '' }].filter(x => x.r > 0).sort((a, b) => b.r - a.r);
  split(items, 0, 32, bw, bh, out);
  h += `<text x="0" y="20" class="t">${f(s.area)}㎡, ${f(c.units)}세대</text>`;
  for (const [q, x, y, w, t] of out) {
    const on = hot === q.k || hot === 'site' || (hot === 'lu' && !q.c) || (hot === 'dev' && !q.c) || (hot === 'rep' && q.b > 0), z = Math.max(2, Math.floor((w - 8) / 11.5));
    h += `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${Math.max(0, t)}" fill="${on ? 'var(--hot)' : q.c || 'var(--con)'}" stroke="var(--bg)" stroke-width="2"/>`;
    if (w > 46 && t > 22) h += `<text x="${x + 6}" y="${y + 17}" class="${on ? 'on' : ''}" style="font-size:12.5px">${esc(q.n.length > z ? q.n.slice(0, z - 1) + '…' : q.n)}</text>`;
    if (w > 46 && t > 42 && q.d && w > q.d.length * 8.2 + 8) h += `<text x="${x + 6}" y="${y + 34}" class="${on ? 'on' : 'm'}" style="font-size:12.5px">${q.d}</text>`;
  }
  const a0 = W * 0.52, cw = (W - a0 - 14) / 2, base = H - 34, sc = (base - 44) / Math.max(c.cost, c.all, 1), x2 = a0 + cw + 14, P = ['var(--p1)', 'var(--p3)', 'var(--p2)'];
  const col = (x, arr) => { let y = base; arr.forEach(([n, v, k, d]) => { const t = v * sc; if (t <= 0) return; y -= t; const on = hot === k; h += `<rect x="${x}" y="${y}" width="${cw}" height="${t}" fill="${on ? 'var(--hot)' : d}" stroke="var(--bg)"/>`; if (t > 19) h += `<text x="${x + 8}" y="${y + t / 2 + 5}" class="${on ? 'on' : ''}">${n} ${cw > 96 ? eok(v) : ''}</text>`; }); return y; };
  const y1 = col(a0, [[c.rep ? '보상' : '토지', c.land + c.tax + c.comp, 'land', P[1]], ['조성', c.devC + c.soft + c.cont1 + c.extra, 'dev', P[0]], ['건축', c.cost2 - c.chg2, 'con', P[2]], ['부담금', c.chg, 'chg', P[1]], ['청산금', c.setOut, 'rep', P[2]], ['금융', c.fin, 'fin', P[0]]]), y2 = col(x2, [[c.rep ? '체비지' : '매각', c.landIn, 'rev', P[1]], ['청산금', c.setIn, 'rep', P[0]], ['분양', c.sale, 'rev', P[2]], ['임대', c.value, 'rev', P[0]]]);
  h += `<path d="M${a0 - 6} ${base}H${W}" stroke="var(--ink)" stroke-width="2"/><text x="${a0}" y="${base + 22}">비용 <tspan class="t">${eok(c.cost)}</tspan></text><text x="${x2}" y="${base + 22}">수입 <tspan class="t">${eok(c.all)}</tspan></text>`;
  if (c.cost) { const up = c.gain >= 0, gx = up ? a0 : x2, hi = Math.min(y1, y2), lo = Math.max(y1, y2); h += `<rect x="${gx + 1}" y="${hi}" width="${cw - 2}" height="${Math.max(0, lo - hi)}" fill="${up && hot === 'gap' ? 'var(--hot)' : 'none'}" stroke="${up ? 'var(--ink)' : 'var(--bad)'}" stroke-dasharray="5 4"/><text x="${gx}" y="${hi - 9}" class="${up ? 't' : 'bd'}">${up ? '이익' : '부족'} ${eok(Math.abs(c.gain))}</text>`; }
  return h;
}
export function picture(s, c, hot, W, H) {
  if (c.lots) return districtPicture(s, c, hot, W, H);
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
  const y1 = col(a0, v ? [['토지', v.land, 'land', P[1]], ['건설', v.dev, 'con', P[2]], ['운영비', v.op, 'rev', P[0]], ['보증금 반환', v.back, 'rev', P[1]]] : [['토지', c.land + c.tax, 'land', P[1]], ['공사', c.con + c.cont + (c.demo || 0), 'con', P[2]], ['설계 등', c.design + c.superv + c.pm + c.sell, 'con', P[0]], ['부담금', c.chg, 'chg', P[1]], ['금융', c.fin, 'fin', P[0]]]);
  const y2 = col(x2, v ? [['분양', v.sale, 'rev', P[0]], [c.md === 'pub' ? '운영수입' : '임대료', v.rent, 'rev', P[1]], ['보증금', v.dep, 'rev', P[2]], ['편익', v.ben, 'rev', P[2]], ['전환', v.cv, 'rev', P[1]], ['보조금', v.gr, 'rev', P[0]], ['잔존가치', v.exit, 'gap0', P[0]]] : [...U.map((n, k) => [n, rev[k], 'rev', P[k]]), ['임대', c.value, 'rev', P[2]]]);
  h += `<path d="M${a0 - 6} ${base}H${W}" stroke="var(--ink)" stroke-width="2"/><text x="${a0}" y="${base + 22}">비용 <tspan class="t">${eok(v ? c.pvC : c.cost)}</tspan></text><text x="${x2}" y="${base + 22}">${c.md === "pub" ? "편익" : "수입"} <tspan class="t">${eok(v ? c.pvB : c.all)}</tspan></text>`;
  if (c.cost) {
    const up = c.profit >= 0, gx = up ? a0 : x2, hi = Math.min(y1, y2), lo = Math.max(y1, y2);
    h += `<rect x="${gx + 1}" y="${hi}" width="${cw - 2}" height="${Math.max(0, lo - hi)}" fill="${up && on('gap') ? 'var(--hot)' : 'none'}" stroke="${up ? 'var(--ink)' : 'var(--bad)'}" stroke-dasharray="5 4"/><text x="${gx}" y="${hi - 9}" class="${up ? 't' : 'bd'}">${up ? (v ? 'NPV' : '이익') : '부족'} ${eok(Math.abs(c.profit))}</text>`;
  }
  return h;
}
