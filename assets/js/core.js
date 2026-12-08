/* anon — shared core. Everything here runs in the visitor's browser.
   Keys are made and used here and never sent anywhere. */
(function () {
  'use strict';
  const A = (window.A = {});
  A.$ = (s, r = document) => r.querySelector(s);
  A.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  A.reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  A.touch = matchMedia('(hover: none)').matches;
  A.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  A.USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
  A.SOL_ASSET = 'nep141:sol.omft.near';
  A.USDC_ASSET = 'nep141:sol-5ce3bf3a31af18be40ba30f721101b4341690186.omft.near';
  A.CONFIG = window.ANON_CONFIG || { ca: '', x: '' };

  /* ---------- formatting ---------- */
  const nf = (n, d) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  A.ok = (n) => n != null && isFinite(n);
  A.fmtPx = (n) => {
    if (!A.ok(n)) return '—';
    const a = Math.abs(n);
    return nf(n, a >= 1000 ? 2 : a >= 1 ? (a >= 100 ? 2 : 3) : a >= 0.01 ? 4 : 6);
  };
  A.fmtUsd = (n, d) => (A.ok(n) ? '$' + nf(n, d != null ? d : Math.abs(n) >= 100 ? 0 : 2) : '—');
  A.fmtBig = (n) => {
    if (!A.ok(n)) return '—';
    const a = Math.abs(n);
    if (a >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
    if (a >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + n.toFixed(0);
  };
  A.fmtPct = (n, d = 2) => (A.ok(n) ? (n > 0 ? '+' : '') + n.toFixed(d) + '%' : '—');
  A.short = (s, a = 4, b = 4) => (s ? s.slice(0, a) + '…' + s.slice(-b) : '');
  A.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  A.ago = (ts) => {
    const s = Math.max(0, (Date.now() - ts) / 1000);
    if (s < 60) return Math.floor(s) + 's ago';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    return Math.floor(s / 86400) + 'd ago';
  };
  A.date = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  /* ---------- base58 / base64 ---------- */
  const AL = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  const MAP = {};
  for (let i = 0; i < AL.length; i++) MAP[AL[i]] = i;
  A.b58 = {
    enc(bytes) {
      const d = [];
      let s = '';
      for (const byte of bytes) {
        let c = byte;
        for (let j = 0; j < d.length; j++) {
          c += d[j] << 8;
          d[j] = c % 58;
          c = (c / 58) | 0;
        }
        while (c) { d.push(c % 58); c = (c / 58) | 0; }
      }
      for (let k = 0; k < bytes.length && bytes[k] === 0; k++) s += '1';
      for (let q = d.length - 1; q >= 0; q--) s += AL[d[q]];
      return s;
    },
    dec(str) {
      const out = [];
      for (const ch of str) {
        if (!(ch in MAP)) throw new Error('Not a base58 string');
        let c = MAP[ch];
        for (let j = 0; j < out.length; j++) {
          c += out[j] * 58;
          out[j] = c & 0xff;
          c >>= 8;
        }
        while (c) { out.push(c & 0xff); c >>= 8; }
      }
      for (let k = 0; k < str.length && str[k] === '1'; k++) out.push(0);
      return new Uint8Array(out.reverse());
    },
  };
  A.isAddr = (s) => { try { return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s) && A.b58.dec(s).length === 32; } catch (e) { return false; } };
  A.b64 = {
    enc(u8) { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); },
    dec(s) { const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; },
  };

  /* ---------- server proxies (no third party sees your IP) ---------- */
  A.api = async (path, opts = {}) => {
    const init = { method: opts.method || 'GET', headers: { 'content-type': 'application/json' } };
    if (opts.body) init.body = typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body);
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), opts.timeout || 20000);
    init.signal = ctl.signal;
    let r;
    try { r = await fetch(path, init); } catch (e) { clearTimeout(t); throw new Error(e.name === 'AbortError' ? 'The request timed out' : 'Network error'); }
    clearTimeout(t);
    const txt = await r.text();
    let j;
    try { j = JSON.parse(txt); } catch (e) { j = { error: txt.slice(0, 160) || 'Empty reply' }; }
    if (!r.ok) {
      const e = new Error(j.error || j.message || 'HTTP ' + r.status);
      e.status = r.status; e.data = j;
      throw e;
    }
    return j;
  };
  A.rpc = async (method, params = []) => {
    const j = await A.api('/api/rpc', { method: 'POST', body: { jsonrpc: '2.0', id: 1, method, params } });
    if (j.error) throw new Error((j.error && j.error.message) || 'The Solana node refused that');
    return j.result;
  };

  /* ---------- private wallets: made and kept in this browser ---------- */
  const WK = 'anon:wallets:v1';
  A.store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  };
  A.wallets = {
    list() { return A.store.get(WK, []); },
    save(ws) { A.store.set(WK, ws); document.dispatchEvent(new CustomEvent('anon:wallets')); },
    create(name) {
      const kp = nacl.sign.keyPair();
      const ws = this.list();
      const w = { name: name || 'Private ' + (ws.length + 1), pub: A.b58.enc(kp.publicKey), sec: A.b58.enc(kp.secretKey), at: Date.now() };
      ws.push(w); this.save(ws);
      return w;
    },
    import(secret, name) {
      let raw = secret.trim();
      let sk;
      if (raw.startsWith('[')) sk = new Uint8Array(JSON.parse(raw));
      else sk = A.b58.dec(raw);
      let kp;
      if (sk.length === 64) kp = nacl.sign.keyPair.fromSecretKey(sk);
      else if (sk.length === 32) kp = nacl.sign.keyPair.fromSeed(sk);
      else throw new Error('A key is 64 bytes (or a 32-byte seed)');
      const pub = A.b58.enc(kp.publicKey);
      const ws = this.list();
      if (ws.some((w) => w.pub === pub)) throw new Error('That wallet is already here');
      const w = { name: name || 'Imported ' + (ws.length + 1), pub, sec: A.b58.enc(kp.secretKey), at: Date.now() };
      ws.push(w); this.save(ws);
      return w;
    },
    remove(pub) { this.save(this.list().filter((w) => w.pub !== pub)); },
    rename(pub, name) { const ws = this.list(); const w = ws.find((x) => x.pub === pub); if (w) { w.name = name; this.save(ws); } },
    get(pub) { return this.list().find((w) => w.pub === pub) || null; },
    kp(w) { return nacl.sign.keyPair.fromSecretKey(A.b58.dec(w.sec)); },
  };

  /* ---------- transactions, built and signed by hand ---------- */
  A.tx = {
    cu16(n) { const o = []; let v = n; for (;;) { const b = v & 0x7f; v >>= 7; if (v) o.push(b | 0x80); else { o.push(b); break; } } return o; },
    rcu16(buf, off) { let v = 0, s = 0, i = 0; for (;;) { const b = buf[off + i]; v |= (b & 0x7f) << s; i++; if (!(b & 0x80)) break; s += 7; } return [v, i]; },
    // legacy SystemProgram.transfer message
    transferMessage(from, to, lamports, blockhash) {
      const keys = [A.b58.dec(from), A.b58.dec(to), new Uint8Array(32)];
      const data = new Uint8Array(12);
      const dv = new DataView(data.buffer);
      dv.setUint32(0, 2, true);
      dv.setBigUint64(4, BigInt(lamports), true);
      const m = [1, 0, 1].concat(this.cu16(3));
      for (const k of keys) m.push.apply(m, Array.from(k));
      m.push.apply(m, Array.from(A.b58.dec(blockhash)));
      m.push.apply(m, this.cu16(1));
      m.push(2); m.push.apply(m, this.cu16(2)); m.push(0, 1);
      m.push.apply(m, this.cu16(data.length)); m.push.apply(m, Array.from(data));
      return new Uint8Array(m);
    },
    wire(msg, sigs) {
      const head = this.cu16(sigs.length);
      const out = new Uint8Array(head.length + sigs.length * 64 + msg.length);
      out.set(head, 0);
      sigs.forEach((s, i) => out.set(s, head.length + i * 64));
      out.set(msg, head.length + sigs.length * 64);
      return out;
    },
    // fill this wallet's signature slot in a serialized legacy or v0 transaction
    signWire(wire, kp) {
      const [n, l] = this.rcu16(wire, 0);
      const msg = wire.slice(l + n * 64);
      const o = msg[0] & 0x80 ? 1 : 0;
      const numReq = msg[o];
      const [nk, kl] = this.rcu16(msg, o + 3);
      const ks = o + 3 + kl;
      const pk = kp.publicKey;
      let idx = -1;
      for (let i = 0; i < Math.min(nk, numReq); i++) {
        let same = true;
        for (let j = 0; j < 32; j++) if (msg[ks + i * 32 + j] !== pk[j]) { same = false; break; }
        if (same) { idx = i; break; }
      }
      if (idx < 0) throw new Error('This transaction is not for this wallet');
      const sig = nacl.sign.detached(msg, kp.secretKey);
      const out = wire.slice();
      out.set(sig, l + idx * 64);
      return out;
    },
    async blockhash() { const r = await A.rpc('getLatestBlockhash', [{ commitment: 'confirmed' }]); return r.value.blockhash; },
    async send(wire) {
      return A.rpc('sendTransaction', [A.b64.enc(wire), { encoding: 'base64', preflightCommitment: 'confirmed', maxRetries: 3 }]);
    },
    async confirm(sig, ms = 75000, tick) {
      const t0 = Date.now();
      while (Date.now() - t0 < ms) {
        try {
          const r = await A.rpc('getSignatureStatuses', [[sig], { searchTransactionHistory: false }]);
          const s = r && r.value && r.value[0];
          if (s) {
            if (s.err) throw new Error('The transaction failed on chain');
            if (s.confirmationStatus === 'confirmed' || s.confirmationStatus === 'finalized') return s;
          }
        } catch (e) { if (/failed on chain/.test(e.message)) throw e; }
        if (tick) tick(Date.now() - t0);
        await A.sleep(1600);
      }
      throw new Error('Not confirmed yet. It may still land: check the explorer.');
    },
    async transfer(w, to, lamports) {
      const kp = A.wallets.kp(w);
      const msg = this.transferMessage(w.pub, to, lamports, await this.blockhash());
      const sig = nacl.sign.detached(msg, kp.secretKey);
      return this.send(this.wire(msg, [sig]));
    },
    async signAndSend(w, b64) {
      const signed = this.signWire(A.b64.dec(b64), A.wallets.kp(w));
      return this.send(signed);
    },
  };
  A.solscan = (sig) => 'https://solscan.io/tx/' + sig;
  A.solscanAcct = (a) => 'https://solscan.io/account/' + a;

  A.balances = async (pub) => {
    const [sol, toks] = await Promise.all([
      A.rpc('getBalance', [pub, { commitment: 'confirmed' }]),
      A.rpc('getTokenAccountsByOwner', [pub, { mint: A.USDC }, { encoding: 'jsonParsed', commitment: 'confirmed' }]).catch(() => null),
    ]);
    let usdc = 0;
    if (toks && toks.value) for (const a of toks.value) usdc += Number(a.account.data.parsed.info.tokenAmount.uiAmount || 0);
    return { sol: sol.value / 1e9, lamports: sol.value, usdc: toks ? usdc : null };
  };

  /* ---------- your main wallet (Wallet Standard), only to pay a route ---------- */
  A.ext = {
    list: [],
    init() {
      const add = (w) => {
        if (!w || !w.features || !w.features['solana:signAndSendTransaction'] || !w.features['standard:connect']) return;
        if (!this.list.some((x) => x.name === w.name)) this.list.push(w);
        document.dispatchEvent(new CustomEvent('anon:ext'));
      };
      const api = { register: (...ws) => { ws.forEach(add); return () => {}; } };
      window.addEventListener('wallet-standard:register-wallet', (e) => { try { e.detail(api); } catch (x) {} });
      try { window.dispatchEvent(new CustomEvent('wallet-standard:app-ready', { detail: api })); } catch (x) {}
    },
    async connect(w) {
      const r = await w.features['standard:connect'].connect();
      const acc = ((r && r.accounts) || w.accounts || [])[0];
      if (!acc) throw new Error('The wallet shared no account');
      return acc;
    },
    async pay(w, acc, to, lamports) {
      const msg = A.tx.transferMessage(acc.address, to, lamports, await A.tx.blockhash());
      const wire = A.tx.wire(msg, [new Uint8Array(64)]);
      const f = w.features['solana:signAndSendTransaction'];
      const res = await f.signAndSendTransaction({ account: acc, chain: 'solana:mainnet', transaction: wire });
      const one = Array.isArray(res) ? res[0] : res;
      return A.b58.enc(one.signature);
    },
  };

  /* ---------- Phoenix: one public socket streams every market ---------- */
  A.phx = {
    url: 'wss://perp-api.phoenix.trade/v1/ws',
    data: {}, meta: {}, status: 'idle', hs: new Set(), retry: 0, ws: null,
    on(fn) { this.hs.add(fn); fn(null); },
    emit(list) { this.hs.forEach((h) => { try { h(list); } catch (e) {} }); },
    open() {
      if (this.ws && this.ws.readyState <= 1) return;
      this.status = 'connecting';
      try { this.ws = new WebSocket(this.url); } catch (e) { this.status = 'offline'; this.emit(null); return; }
      this.ws.onopen = () => {
        this.status = 'live'; this.retry = 0;
        this.ws.send(JSON.stringify({ type: 'subscribe', subscription: { channel: 'marketStatsV2' } }));
        this.emit(null);
      };
      this.ws.onmessage = (e) => {
        let m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if (m.channel !== 'marketStatsV2' || !Array.isArray(m.stats)) return;
        for (const s of m.stats) { const prev = this.data[s.symbol]; s._prev = prev ? prev.markPrice : null; this.data[s.symbol] = s; }
        this.emit(m.stats);
      };
      this.ws.onclose = () => {
        this.status = 'offline'; this.emit(null);
        if (document.hidden) { this._wake = true; return; }
        setTimeout(() => this.open(), Math.min(30000, 1500 * Math.pow(2, this.retry++)));
      };
      this.ws.onerror = () => {};
    },
    async markets() {
      if (this._m) return this._m;
      this._m = A.api('/api/phoenix?a=markets').then((list) => {
        for (const m of list) this.meta[m.symbol] = m;
        return list;
      }).catch((e) => { this._m = null; throw e; });
      return this._m;
    },
    change(s) { return s && A.ok(s.prevDayMarkPrice) && s.prevDayMarkPrice > 0 ? ((s.markPrice - s.prevDayMarkPrice) / s.prevDayMarkPrice) * 100 : null; },
    maxLev(sym) { const m = this.meta[sym]; return m && m.leverageTiers && m.leverageTiers[0] ? m.leverageTiers[0].maxLeverage : null; },
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && A.phx._wake) { A.phx._wake = false; A.phx.open(); } });
  A.img = (u) => (u ? '/api/img?u=' + encodeURIComponent(u) : '');

  /* ---------- tiny UI helpers ---------- */
  A.toast = (msg, kind) => {
    let t = A.$('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.className = 'toast show ' + (kind || '');
    clearTimeout(A._tt); A._tt = setTimeout(() => (t.className = 'toast'), 2600);
  };
  A.copy = async (text, label) => {
    try { await navigator.clipboard.writeText(text); A.toast((label || 'Copied') + ' ✓'); }
    catch (e) { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); A.toast((label || 'Copied') + ' ✓'); } catch (x) { A.toast('Copy failed'); } ta.remove(); }
  };
  // scramble text into place (decrypt effect)
  const GL = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz123456789';
  A.decrypt = (el, text, dur = 700) => {
    if (!el) return;
    if (A.reduce) { el.textContent = text; return; }
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      let s = '';
      for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (c === ' ' || c === '.' || c === '…') s += c;
        else s += i / text.length < p ? c : GL[(Math.random() * GL.length) | 0];
      }
      el.textContent = s;
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = text;
    };
    requestAnimationFrame(step);
  };
  // count a number up
  A.count = (el, to, fmt, dur = 1100) => {
    if (!el) return;
    if (A.reduce || !A.ok(to)) { el.textContent = fmt(to); return; }
    const from = Number(el.dataset.v || 0);
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(step);
      else { el.textContent = fmt(to); el.dataset.v = to; }
    };
    requestAnimationFrame(step);
  };

  /* ---------- shared page chrome ---------- */
  /* ---------- page wipe: the two halves of the glass close and open ---------- */
  A.wipe = () => {
    if (A.reduce) return;
    const w = document.createElement('div'); w.id = 'wipe'; w.setAttribute('aria-hidden', 'true'); w.innerHTML = '<i class="t"></i><i class="v"></i>';
    document.body.appendChild(w);
    let came = false; try { came = sessionStorage.getItem('anon:wipe') === '1'; sessionStorage.removeItem('anon:wipe'); } catch (e) {}
    if (came) { w.className = 'cover'; requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add('leave'))); setTimeout(() => (w.className = ''), 1000); }
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || u.pathname === location.pathname) return;
      e.preventDefault();
      try { sessionStorage.setItem('anon:wipe', '1'); } catch (x) {}
      w.className = 'enter';
      setTimeout(() => { location.href = u.href; }, 540);
    });
    addEventListener('pageshow', (e) => { if (e.persisted) w.className = ''; });
  };

  /* ---------- the ledger under the glass: faint, churning, lit by your cursor ---------- */
  A.ink = () => {
    if (A.reduce) return;
    const cv = document.createElement('canvas'); cv.id = 'ink'; cv.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(cv, document.body.firstChild);
    const g = cv.getContext('2d'), base = document.createElement('canvas'), b = base.getContext('2d');
    const AL = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    const rc = () => AL[(Math.random() * AL.length) | 0];
    let W = 0, H = 0, dpr = 1, cell = 22, cols = 0, rows = 0, grid = [], mx = -9999, my = -9999, sx = -9999, sy = -9999, last = 0, lastBase = 0;
    const font = () => '500 ' + Math.round(cell * 0.6) + 'px GeistMono, ui-monospace, monospace';
    const drawBase = () => {
      b.clearRect(0, 0, W, H); b.font = font(); b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillStyle = 'rgba(195,181,255,.05)';
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) if (grid[c][r]) b.fillText(grid[c][r], c * cell + cell / 2, r * cell + cell / 2);
    };
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 1.5); W = cv.width = base.width = Math.round(innerWidth * dpr); H = cv.height = base.height = Math.round(innerHeight * dpr);
      cell = (innerWidth < 720 ? 20 : 24) * dpr; cols = Math.ceil(W / cell); rows = Math.ceil(H / cell);
      grid = []; for (let c = 0; c < cols; c++) { const col = []; for (let r = 0; r < rows; r++) col.push(Math.random() < 0.55 ? rc() : ''); grid.push(col); }
      drawBase();
    };
    size(); addEventListener('resize', () => { clearTimeout(size.t); size.t = setTimeout(size, 200); });
    if (!A.touch) addEventListener('mousemove', (e) => { mx = e.clientX * dpr; my = e.clientY * dpr; }, { passive: true });
    const frame = (now) => {
      requestAnimationFrame(frame);
      if (document.hidden || now - last < 33) return; last = now;
      if (now - lastBase > (A.touch ? 420 : 160)) {
        lastBase = now;
        for (let k = 0; k < cols * rows * 0.02; k++) { const c = (Math.random() * cols) | 0, r = (Math.random() * rows) | 0; grid[c][r] = Math.random() < 0.55 ? rc() : ''; }
        drawBase();
      }
      g.clearRect(0, 0, W, H); g.drawImage(base, 0, 0);
      if (mx < -999) return;
      sx += (mx - sx) * 0.16; sy += (my - sy) * 0.16; if (sx < -999) { sx = mx; sy = my; }
      const R = 190 * dpr, c0 = Math.max(0, Math.floor((sx - R) / cell)), c1 = Math.min(cols - 1, Math.ceil((sx + R) / cell)), r0 = Math.max(0, Math.floor((sy - R) / cell)), r1 = Math.min(rows - 1, Math.ceil((sy + R) / cell));
      g.font = font(); g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) {
        const x = c * cell + cell / 2, y = r * cell + cell / 2, d = Math.hypot(x - sx, y - sy); if (d > R) continue;
        let ch = grid[c][r]; if (!ch) { if (Math.random() < 0.06) ch = rc(); else continue; }
        if (Math.random() < 0.08) grid[c][r] = ch = rc();
        const a = Math.pow(1 - d / R, 1.6);
        g.fillStyle = 'rgba(205,195,255,' + (a * 0.55).toFixed(3) + ')'; g.fillText(ch, x, y);
      }
    };
    requestAnimationFrame(frame);
  };

  /* ---------- headlines rise word by word, eyebrows decrypt, hairlines draw ---------- */
  A.motion = () => {
    A.$$('.band h2, .apphead h1').forEach((h) => {
      let i = 0;
      const walk = (node) => {
        Array.from(node.childNodes).forEach((n) => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach((part) => {
              if (!part) return;
              if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
              const o = document.createElement('span'); o.className = 'wd'; const inn = document.createElement('span'); inn.textContent = part; inn.style.setProperty('--i', i++); o.appendChild(inn); frag.appendChild(o);
            });
            n.replaceWith(frag);
          } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
        });
      };
      walk(h); h.classList.add('h2s');
      if (!h.classList.contains('rv')) h.classList.add('rv');
    });
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target; io.unobserve(el);
      if (el.classList.contains('eye')) A.decrypt(el, el.dataset.t || (el.dataset.t = el.textContent), 700);
      if (el.classList.contains('band')) el.classList.add('seen');
    }), { rootMargin: '0px 0px -12% 0px' });
    A.$$('.eye, .band').forEach((el) => io.observe(el));
  };

  A.chrome = () => {
    A.motion(); A.ink(); A.wipe();
    // anti-scam strip: one bar, both states
    const strip = A.$('#strip');
    if (strip) {
      if (A.CONFIG.ca) {
        strip.innerHTML = '<span>Official <b>$ANON</b></span><code>' + A.esc(A.CONFIG.ca) + '</code><button type="button" class="sbtn" data-copy="' + A.esc(A.CONFIG.ca) + '">copy</button><span class="sdim">anything else is not ours</span>';
      }
      strip.addEventListener('click', (e) => { const b = e.target.closest('[data-copy]'); if (b) A.copy(b.dataset.copy, 'Address copied'); });
    }
    // top progress hairline
    const bar = A.$('#progress');
    if (bar) {
      const up = () => { const h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = 'scaleX(' + (h > 0 ? scrollY / h : 0) + ')'; };
      addEventListener('scroll', up, { passive: true }); up();
    }
    // nav shrink + active link
    const nav = A.$('#nav');
    if (nav) addEventListener('scroll', () => nav.classList.toggle('scrolled', scrollY > 30), { passive: true });
    const links = A.$$('#nav a[href^="#"]');
    const secs = links.map((a) => A.$(a.getAttribute('href'))).filter(Boolean);
    if (secs.length && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => {
        es.forEach((e) => { if (e.isIntersecting) links.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); });
      }, { rootMargin: '-45% 0px -50% 0px' });
      secs.forEach((s) => io.observe(s));
    }
    // mobile menu
    const mb = A.$('#menu');
    if (mb) mb.addEventListener('click', () => document.body.classList.toggle('menu-open'));
    A.$$('#nav .links a').forEach((a) => a.addEventListener('click', () => document.body.classList.remove('menu-open')));
    // reveals with a sweep so anchor jumps never leave sections hidden
    const rv = A.$$('.rv');
    if (A.reduce || !('IntersectionObserver' in window)) rv.forEach((el) => el.classList.add('vis'));
    else {
      const io2 = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vis'); io2.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
      rv.forEach((el) => io2.observe(el));
      const sweep = () => rv.forEach((el) => { if (!el.classList.contains('vis') && el.getBoundingClientRect().top < innerHeight * 0.95) el.classList.add('vis'); });
      addEventListener('hashchange', () => setTimeout(sweep, 60));
      addEventListener('scroll', () => { clearTimeout(A._sw); A._sw = setTimeout(sweep, 120); }, { passive: true });
      setTimeout(sweep, 400);
    }
    // magnetic buttons + label decrypt on hover
    if (!A.touch && !A.reduce) {
      A.$$('.mag').forEach((b) => {
        b.addEventListener('mousemove', (e) => {
          const r = b.getBoundingClientRect();
          b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.28).toFixed(1) + 'px)';
        });
        b.addEventListener('mouseleave', () => (b.style.transform = ''));
        const lab = b.querySelector('.lab');
        if (lab) b.addEventListener('mouseenter', () => A.decrypt(lab, lab.dataset.t || (lab.dataset.t = lab.textContent), 380));
      });
    }
    // live-region for screen readers
    if (!A.$('#sr')) { const s = document.createElement('span'); s.id = 'sr'; s.className = 'sr'; s.setAttribute('aria-live', 'polite'); document.body.appendChild(s); }
  };
  A.say = (m) => { const s = A.$('#sr'); if (s) s.textContent = m; };

  /* ---------- the symbol as inline SVG ---------- */
  let sid = 0;
  A.symbol = (cls) => {
    const i = ++sid;
    return '<svg class="' + (cls || '') + '" viewBox="182 182 636 636" aria-hidden="true"><defs><linearGradient id="sg' + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c3b5ff"/><stop offset="1" stop-color="#6a52e6"/></linearGradient><clipPath id="sc' + i + '"><rect x="0" y="0" width="500" height="1000"/></clipPath></defs><circle cx="500" cy="500" r="292" fill="#050408" stroke="url(#sg' + i + ')" stroke-width="26"/><circle cx="500" cy="500" r="305" fill="url(#sg' + i + ')" clip-path="url(#sc' + i + ')"/></svg>';
  };
})();
