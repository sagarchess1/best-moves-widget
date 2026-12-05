// Small chess library (no dependencies): FEN, legal moves, SAN, UCI.
const F = 'abcdefgh';
const isW = p => p === p.toUpperCase();
const sq = (f, r) => (f >= 0 && f < 8 && r >= 1 && r <= 8) ? F[f] + r : null;

function parseFen(fen) {
  const [bd, stm, c, ep, hm, fm] = fen.split(' ');
  const b = {};
  const rows = bd.split('/');
  for (let i = 0; i < 8; i++) {
    let f = 0;
    for (const ch of rows[i]) {
      if (/[0-9]/.test(ch)) f += +ch;
      else { b[sq(f, 8 - i)] = ch; f++; }
    }
  }
  return { b, w: stm === 'w', c: c === '-' ? '' : c, ep: ep === '-' ? null : ep, hm: +hm, fm: +fm };
}

function toFen(st) {
  const rows = [];
  for (let r = 8; r >= 1; r--) {
    let row = '', e = 0;
    for (let f = 0; f < 8; f++) {
      const p = st.b[sq(f, r)];
      if (p) { if (e) { row += e; e = 0; } row += p; } else e++;
    }
    if (e) row += e;
    rows.push(row);
  }
  return rows.join('/') + ' ' + (st.w ? 'w' : 'b') + ' ' + (st.c || '-') + ' ' + (st.ep || '-') + ' ' + st.hm + ' ' + st.fm;
}

function attacks(b, from, to) {
  const p = b[from];
  if (!p) return false;
  const t = p.toUpperCase();
  const f1 = F.indexOf(from[0]), r1 = +from[1], f2 = F.indexOf(to[0]), r2 = +to[1];
  const df = f2 - f1, dr = r2 - r1;
  if (t === 'N') return (Math.abs(df) === 1 && Math.abs(dr) === 2) || (Math.abs(df) === 2 && Math.abs(dr) === 1);
  if (t === 'K') return Math.max(Math.abs(df), Math.abs(dr)) === 1;
  if (t === 'P') return Math.abs(df) === 1 && dr === (isW(p) ? 1 : -1);
  const diag = Math.abs(df) === Math.abs(dr) && df !== 0, line = (df === 0) !== (dr === 0);
  if (t === 'B' && !diag) return false;
  if (t === 'R' && !line) return false;
  if (t === 'Q' && !diag && !line) return false;
  const sf = Math.sign(df), sr = Math.sign(dr);
  let f = f1 + sf, r = r1 + sr;
  while (f !== f2 || r !== r2) { if (b[sq(f, r)]) return false; f += sf; r += sr; }
  return true;
}

function attacked(b, s, byWhite) {
  for (const x in b) { if (b[x] && isW(b[x]) === byWhite && attacks(b, x, s)) return true; }
  return false;
}
function kingSq(b, white) { for (const s in b) if (b[s] === (white ? 'K' : 'k')) return s; return null; }
function inCheck(st, white) { return attacked(st.b, kingSq(st.b, white), !white); }

function pseudo(st) {
  const b = st.b, w = st.w, out = [];
  for (const s in b) {
    const p = b[s];
    if (!p || isW(p) !== w) continue;
    const t = p.toUpperCase();
    const f = F.indexOf(s[0]), r = +s[1];
    if (t === 'P') {
      const d = w ? 1 : -1, start = w ? 2 : 7, last = w ? 8 : 1;
      const one = sq(f, r + d);
      const add = (to) => { if (+to[1] === last) { for (const pr of 'qrbn') out.push({ from: s, to, promo: pr }); } else out.push({ from: s, to }); };
      if (one && !b[one]) {
        add(one);
        const two = sq(f, r + 2 * d);
        if (r === start && !b[two]) out.push({ from: s, to: two });
      }
      for (const df of [-1, 1]) {
        const to = sq(f + df, r + d);
        if (!to) continue;
        if (b[to] && isW(b[to]) !== w) add(to);
        else if (to === st.ep) out.push({ from: s, to });
      }
    } else if (t === 'N' || t === 'K') {
      const ds = t === 'N' ? [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      for (const [df, dr] of ds) { const to = sq(f + df, r + dr); if (to && (!b[to] || isW(b[to]) !== w)) out.push({ from: s, to }); }
      if (t === 'K') {
        const rk = w ? 1 : 8;
        if (s === 'e' + rk && !attacked(b, s, !w)) {
          if (st.c.includes(w ? 'K' : 'k') && !b['f' + rk] && !b['g' + rk] && b['h' + rk] === (w ? 'R' : 'r') && !attacked(b, 'f' + rk, !w)) out.push({ from: s, to: 'g' + rk });
          if (st.c.includes(w ? 'Q' : 'q') && !b['d' + rk] && !b['c' + rk] && !b['b' + rk] && b['a' + rk] === (w ? 'R' : 'r') && !attacked(b, 'd' + rk, !w)) out.push({ from: s, to: 'c' + rk });
        }
      }
    } else {
      const ds = [];
      if (t !== 'R') ds.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
      if (t !== 'B') ds.push([1, 0], [-1, 0], [0, 1], [0, -1]);
      for (const [df, dr] of ds) {
        let ff = f + df, rr = r + dr;
        while (sq(ff, rr)) {
          const to = sq(ff, rr);
          if (!b[to]) out.push({ from: s, to });
          else { if (isW(b[to]) !== w) out.push({ from: s, to }); break; }
          ff += df; rr += dr;
        }
      }
    }
  }
  return out;
}

function apply(st, m) {
  const b = Object.assign({}, st.b);
  const w = st.w;
  const p = b[m.from];
  const t = p.toUpperCase();
  let capture = !!b[m.to];
  if (t === 'P' && m.to === st.ep && m.from[0] !== m.to[0] && !b[m.to]) { delete b[m.to[0] + m.from[1]]; capture = true; }
  b[m.to] = p;
  delete b[m.from];
  if (m.promo) b[m.to] = w ? m.promo.toUpperCase() : m.promo.toLowerCase();
  if (t === 'K' && Math.abs(F.indexOf(m.to[0]) - F.indexOf(m.from[0])) === 2) {
    const rk = m.from[1];
    if (m.to[0] === 'g') { b['f' + rk] = b['h' + rk]; delete b['h' + rk]; }
    else { b['d' + rk] = b['a' + rk]; delete b['a' + rk]; }
  }
  let c = st.c;
  const kill = ch => { c = c.replace(ch, ''); };
  if (m.from === 'e1') { kill('K'); kill('Q'); }
  if (m.from === 'e8') { kill('k'); kill('q'); }
  for (const s of [m.from, m.to]) { if (s === 'h1') kill('K'); if (s === 'a1') kill('Q'); if (s === 'h8') kill('k'); if (s === 'a8') kill('q'); }
  let ep = null;
  if (t === 'P' && Math.abs(+m.to[1] - +m.from[1]) === 2) {
    const mid = m.to[0] + ((+m.to[1] + +m.from[1]) / 2);
    const f = F.indexOf(m.to[0]);
    for (const df of [-1, 1]) { const n = sq(f + df, +m.to[1]); if (n && b[n] === (w ? 'p' : 'P')) ep = mid; }
  }
  return { b, w: !w, c, ep, hm: (t === 'P' || capture) ? 0 : st.hm + 1, fm: st.fm + (w ? 0 : 1) };
}

function legal(st) {
  return pseudo(st).filter(m => { const n = apply(st, m); return !attacked(n.b, kingSq(n.b, st.w), !st.w); });
}

function san(st, m, legals) {
  legals = legals || legal(st);
  const p = st.b[m.from];
  const t = p.toUpperCase();
  let s;
  const isCastle = t === 'K' && Math.abs(F.indexOf(m.to[0]) - F.indexOf(m.from[0])) === 2;
  const cap = !!st.b[m.to] || (t === 'P' && m.from[0] !== m.to[0]);
  if (isCastle) s = m.to[0] === 'g' ? 'O-O' : 'O-O-O';
  else if (t === 'P') s = (cap ? m.from[0] + 'x' : '') + m.to + (m.promo ? '=' + m.promo.toUpperCase() : '');
  else {
    const others = legals.filter(o => o.to === m.to && o.from !== m.from && st.b[o.from] === p);
    let dis = '';
    if (others.length) {
      if (!others.some(o => o.from[0] === m.from[0])) dis = m.from[0];
      else if (!others.some(o => o.from[1] === m.from[1])) dis = m.from[1];
      else dis = m.from;
    }
    s = t + dis + (cap ? 'x' : '') + m.to;
  }
  const n = apply(st, m);
  if (inCheck(n, n.w)) s += legal(n).length ? '+' : '#';
  return s;
}

function fromUci(st, u, legals) {
  legals = legals || legal(st);
  return legals.find(x => x.from === u.slice(0, 2) && x.to === u.slice(2, 4) && (x.promo || '') === (u[4] || ''));
}
function toUci(m) { return m.from + m.to + (m.promo || ''); }
function fromSan(st, s) {
  const clean = x => x.replace(/[+#!?]/g, '');
  const L = legal(st);
  const m = L.find(x => clean(san(st, x, L)) === clean(s));
  if (!m) throw new Error('illegal san ' + s + ' in ' + toFen(st));
  return m;
}
// UCI list -> "23...Nxe5 24.f4 g6"
function pvToSan(fen, ucis, max) {
  let st = parseFen(fen);
  const out = [];
  let first = true;
  for (const u of ucis.slice(0, max || 99)) {
    const L = legal(st);
    const m = fromUci(st, u, L);
    if (!m) break;
    const num = st.w ? st.fm + '.' : (first ? st.fm + '...' : '');
    out.push(num + san(st, m, L));
    st = apply(st, m);
    first = false;
  }
  return out.join(' ');
}
module.exports = { parseFen, toFen, legal, apply, san, fromUci, toUci, fromSan, pvToSan, inCheck };
