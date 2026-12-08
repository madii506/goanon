/* anon — home page motion and live data */
(function () {
  'use strict';
  const { $, $$ } = A;
  const safe = (name, fn) => { try { fn(); } catch (e) { console.warn('[anon]', name, e); } };
  const vis = (el, cb, opts) => {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => cb(e.isIntersecting, e)), opts || { threshold: 0.01 });
    io.observe(el);
  };

  /* ---------- symbols ---------- */
  safe('symbols', () => {
    $('.hsym').outerHTML = A.symbol();
    $('.msym').outerHTML = A.symbol();
    $('#cur').innerHTML = A.symbol();
  });
  A.chrome();

  const hero = $('.hero');
  let heroOn = false;
  const startHero = () => { if (heroOn) return; heroOn = true; hero.classList.add('go'); };

  /* ---------- intro: the chain is watching, then the glass comes down ---------- */
  safe('intro', () => {
    const box = $('#intro'), root = document.documentElement;
    const release = () => { root.classList.remove('loading'); try { sessionStorage.setItem('anon:seen', '1'); } catch (e) {} };
    if (!box) { release(); startHero(); return; }
    if (root.classList.contains('seen')) { box.remove(); release(); startHero(); return; }
    const cv = $('#introCv'), g = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1;
    const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = cv.width = Math.round(innerWidth * dpr); H = cv.height = Math.round(innerHeight * dpr); };
    size(); addEventListener('resize', size);
    const small = innerWidth < 720;
    const addr = A.b58.enc(crypto.getRandomValues(new Uint8Array(32)));
    const AL = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    const eyes = [];
    const N = small ? 15 : 34;
    for (let k = 0; eyes.length < N && k < 4000; k++) {
      const s = (small ? 34 + Math.random() * 26 : 34 + Math.random() * 62) * dpr;
      const x = s * 0.6 + Math.random() * (W - s * 1.2), y = s * 0.5 + Math.random() * (H - s);
      if (Math.abs(x - W / 2) < W * (small ? 0.46 : 0.26) + s / 2 && Math.abs(y - H / 2) < H * 0.09 + s * 0.3) continue;
      if (eyes.some((e) => Math.hypot(e.x - x, (e.y - y) * 1.7) < (e.s + s) * 0.72)) continue;
      eyes.push({ x, y, s, at: 0.25 + Math.random() * 1.9, bl: 1.1 + Math.random() * 2.8, ph: Math.random() * 9, tw: Math.random() * 6.28 });
    }
    let tx = W / 2, ty = H / 2, moved = false;
    const mv = (x, y) => { tx = x * dpr; ty = y * dpr; moved = true; };
    addEventListener('mousemove', (e) => mv(e.clientX, e.clientY), { passive: true });
    addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t) mv(t.clientX, t.clientY); }, { passive: true });
    const T = { addr: 0.8, sweep: 3.0, voidIn: 3.62, shrink: 4.1, end: 4.95 };
    const ease = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.pow(1 - p, 3));
    const io = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
    let t0 = performance.now(), over = false;
    const lens = () => { const el = $('#lens'); if (!el) return { x: W / 2, y: H / 2, r: Math.min(W, H) * 0.3 }; const r = el.getBoundingClientRect(); return { x: (r.left + r.width / 2) * dpr, y: (r.top + r.height / 2) * dpr, r: Math.min(r.width, r.height) * 0.4 * dpr }; };
    const eye = (e, t, shut) => {
      let o = ease((t - e.at) / 0.4);
      const b = (t + e.ph) % e.bl; if (b < 0.17 && t > e.at + 0.4) o *= Math.abs(b / 0.085 - 1);
      o *= 1 - shut;
      if (o < 0.03) return;
      const w = e.s, h = e.s * 0.34 * o;
      g.save();
      g.beginPath(); g.moveTo(e.x - w / 2, e.y); g.quadraticCurveTo(e.x, e.y - h * 1.7, e.x + w / 2, e.y); g.quadraticCurveTo(e.x, e.y + h * 1.7, e.x - w / 2, e.y); g.closePath();
      const sc = g.createRadialGradient(e.x, e.y, 0, e.x, e.y, w * 0.55); sc.addColorStop(0, '#e6e0ea'); sc.addColorStop(0.7, '#b3abbd'); sc.addColorStop(1, '#5d566a');
      g.fillStyle = sc; g.fill(); g.clip();
      const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / (W * 0.35));
      if (t > (e.sac || 0)) { e.sac = t + 0.6 + Math.random() * 2.2; e.sx = (Math.random() - 0.5) * w * 0.08; e.sy = (Math.random() - 0.5) * w * 0.03; }
      const ix = e.x + (dx / d) * w * 0.21 * k + (e.sx || 0), iy = e.y + (dy / d) * w * 0.1 * k + (e.sy || 0);
      const ir = w * 0.21;
      const irg = g.createRadialGradient(ix, iy, ir * 0.2, ix, iy, ir); irg.addColorStop(0, '#120a26'); irg.addColorStop(0.62, '#4a36b6'); irg.addColorStop(0.86, '#2a1d6b'); irg.addColorStop(1, '#07050e');
      g.fillStyle = irg; g.beginPath(); g.arc(ix, iy, ir, 0, 6.2832); g.fill();
      g.fillStyle = '#010102'; g.beginPath(); g.arc(ix, iy, ir * (0.56 + 0.1 * Math.sin(t * 1.7 + e.tw)), 0, 6.2832); g.fill();
      g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(ix - ir * 0.34, iy - ir * 0.36, ir * 0.12, 0, 6.2832); g.fill();
      const sh = g.createLinearGradient(0, e.y - h * 1.6, 0, e.y + h * 1.6);
      sh.addColorStop(0, 'rgba(2,1,4,.92)'); sh.addColorStop(0.42, 'rgba(2,1,4,0)'); sh.addColorStop(0.78, 'rgba(2,1,4,0)'); sh.addColorStop(1, 'rgba(2,1,4,.55)');
      g.fillStyle = sh; g.fillRect(e.x - w / 2, e.y - h * 1.7, w, h * 3.4);
      g.lineWidth = Math.max(1, w * 0.03); g.strokeStyle = 'rgba(0,0,0,.65)'; g.beginPath(); g.moveTo(e.x - w / 2, e.y); g.quadraticCurveTo(e.x, e.y - h * 1.7, e.x + w / 2, e.y); g.quadraticCurveTo(e.x, e.y + h * 1.7, e.x - w / 2, e.y); g.stroke();
      g.restore();
    };
    const finish = () => {
      if (over) return; over = true;
      startHero(); release();
      box.classList.add('clear', 'out');
      setTimeout(() => box.remove(), 500);
    };
    const skip = () => { const t = (performance.now() - t0) / 1000; if (t < T.shrink) t0 = performance.now() - T.shrink * 1000; };
    $('#skip').addEventListener('click', (e) => { e.stopPropagation(); skip(); });
    box.addEventListener('click', skip);
    addEventListener('keydown', skip, { once: true });
    addEventListener('wheel', skip, { once: true, passive: true });
    setTimeout(finish, 9000);
    const frame = (now) => {
      if (over) return;
      const t = (now - t0) / 1000;
      const sw = io((t - T.sweep) / 0.62), vo = io((t - T.voidIn) / 0.45), sk = io((t - T.shrink) / (T.end - T.shrink));
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (sk <= 0) {
        g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
        const edge = sw * W;
        g.globalAlpha = 0.9 + Math.random() * 0.1;
        for (const e of eyes) eye(e, t, edge > e.x - e.s / 2 ? Math.min(1, (edge - (e.x - e.s / 2)) / (e.s * 0.5)) : 0);
        g.globalAlpha = 1;
        const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.hypot(W, H) * 0.62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.72)');
        g.fillStyle = vg; g.fillRect(0, 0, W, H);
        g.fillStyle = 'rgba(255,255,255,.035)'; for (let q = 0; q < 140; q++) g.fillRect(Math.random() * W, Math.random() * H, dpr, dpr);
        // the wallet they're all looking at
        if (t > T.addr) {
          const fs = (small ? 10.5 : 15) * dpr;
          g.font = '500 ' + fs + 'px GeistMono, ui-monospace, monospace'; g.textBaseline = 'middle';
          const n = Math.min(addr.length, Math.floor((t - T.addr) / 0.022));
          const cw = g.measureText('M').width, x0 = W / 2 - (addr.length * cw) / 2;
          for (let i = 0; i < n; i++) {
            const x = x0 + i * cw;
            const glitch = t > 1.9 && Math.random() < 0.025;
            const ch = glitch ? AL[(Math.random() * AL.length) | 0] : addr[i];
            g.fillStyle = glitch ? '#ff8ea4' : 'rgba(205,195,250,' + (0.55 + 0.45 * Math.min(1, (t - T.addr - i * 0.022) / 0.3)) + ')';
            g.fillText(ch, x, H / 2);
          }
          if (n < addr.length) { g.fillStyle = '#c3b5ff'; g.fillRect(x0 + n * cw, H / 2 - fs * 0.6, cw * 0.6, fs * 1.2); }
        }
        // the tint comes down, left to right
        if (sw > 0) {
          const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#c3b5ff'); gr.addColorStop(1, '#6a52e6');
          g.fillStyle = gr; g.fillRect(0, 0, edge, H);
          // redacted address under the glass
          const fs = (small ? 10.5 : 15) * dpr; g.font = '500 ' + fs + 'px GeistMono, ui-monospace, monospace';
          const cw = g.measureText('M').width, x0 = W / 2 - (addr.length * cw) / 2;
          g.fillStyle = 'rgba(5,4,8,' + (1 - vo) + ')';
          for (let i = 0; i < addr.length; i++) { const x = x0 + i * cw; if (x + cw < edge) g.fillRect(x + 1, H / 2 - fs * 0.55, cw - 2, fs * 1.1); }
          g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(edge - 2 * dpr, 0, 2 * dpr, H);
        }
        if (vo > 0) { const vx = W - vo * (W / 2); g.fillStyle = '#050408'; g.fillRect(vx, 0, W - vx, H); }
      } else {
        if (!box.classList.contains('clear')) { box.classList.add('clear'); startHero(); }
        g.clearRect(0, 0, W, H);
        const L = lens(), R0 = Math.hypot(W, H) / 2 + 8, R = R0 + (L.r - R0) * sk;
        const cx = W / 2 + (L.x - W / 2) * sk, cy = H / 2 + (L.y - H / 2) * sk;
        g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 6.2832); g.clip();
        const gr = g.createLinearGradient(0, cy - R, 0, cy + R); gr.addColorStop(0, '#c3b5ff'); gr.addColorStop(1, '#6a52e6');
        g.fillStyle = gr; g.fillRect(cx - R, cy - R, R, 2 * R);
        g.fillStyle = '#050408'; g.fillRect(cx, cy - R, R, 2 * R);
        g.restore();
        const lw = R * 0.085; const rg = g.createLinearGradient(0, cy - R, 0, cy + R); rg.addColorStop(0, '#c3b5ff'); rg.addColorStop(1, '#6a52e6');
        g.strokeStyle = rg; g.lineWidth = lw; g.beginPath(); g.arc(cx, cy, Math.max(1, R - lw / 2), 0, 6.2832); g.stroke();
        if (sk >= 1) { finish(); return; }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });

  /* ---------- cursor lens ---------- */
  safe('cursor', () => {
    if (A.touch || A.reduce) return;
    const c = $('#cur');
    let x = -100, y = -100, tx = -100, ty = -100, on = false;
    addEventListener('mousemove', (e) => { tx = e.clientX; ty = e.clientY; if (!on) { on = true; c.classList.add('on'); x = tx; y = ty; } }, { passive: true });
    document.addEventListener('mouseleave', () => { on = false; c.classList.remove('on'); });
    document.addEventListener('mouseover', (e) => c.classList.toggle('big', !!e.target.closest('a,button,summary,.pcard,.brow:not(.hd)')));
    const tick = () => { x += (tx - x) * 0.2; y += (ty - y) * 0.2; c.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)'; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });

  /* ---------- hero lens: the public ledger through one-way glass ---------- */
  safe('lens', () => {
    const box = $('#lens'), cv = $('#lensCv'), g = cv.getContext('2d');
    const AL = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    let W = 0, H = 0, dpr = 1, cell = 14, cols = 0, rows = 0, grid = [], run = [], mx = 0, my = 0, smx = 0, smy = 0;
    const rc = () => AL[(Math.random() * AL.length) | 0];
    const size = () => {
      const r = box.getBoundingClientRect();
      dpr = Math.min(devicePixelRatio || 1, innerWidth < 720 ? 1.5 : 2);
      W = Math.max(1, Math.round(r.width * dpr)); H = Math.max(1, Math.round(r.height * dpr));
      cv.width = W; cv.height = H;
      cell = Math.max(11, Math.round(r.width / 40)) * dpr;
      cols = Math.ceil(W / cell); rows = Math.ceil(H / cell) + 1;
      grid = []; run = [];
      for (let c = 0; c < cols; c++) {
        const col = []; for (let r2 = 0; r2 < rows; r2++) col.push(rc()); grid.push(col);
        run.push({ y: Math.random() * rows * 1.5 - rows * 0.5, v: 0.16 + Math.random() * 0.38, len: 6 + ((Math.random() * 16) | 0) });
      }
    };
    size();
    addEventListener('resize', () => { clearTimeout(size.t); size.t = setTimeout(size, 150); });
    box.addEventListener('mousemove', (e) => { const r = box.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - 0.5; my = (e.clientY - r.top) / r.height - 0.5; });
    box.addEventListener('mouseleave', () => { mx = 0; my = 0; });
    let t0 = performance.now(), last = 0, shown = true;
    const draw = (now) => {
      const t = now - t0;
      smx += (mx - smx) * 0.06; smy += (my - smy) * 0.06;
      g.clearRect(0, 0, W, H);
      g.font = '500 ' + Math.round(cell * 0.78) + 'px GeistMono, ui-monospace, monospace';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      // churn + advance runners
      for (let k = 0; k < cols * rows * 0.025; k++) grid[(Math.random() * cols) | 0][(Math.random() * rows) | 0] = rc();
      for (const r of run) { r.y += r.v; if (r.y - r.len > rows) { r.y = -Math.random() * rows * 0.6; r.v = 0.16 + Math.random() * 0.38; r.len = 6 + ((Math.random() * 16) | 0); } }
      const cx = W / 2 + smx * W * 0.03, cy = H / 2 + smy * H * 0.03, R = Math.min(W, H) * 0.4;
      const th = -0.12 + Math.sin(t / 5200) * 0.22 + smx * 0.5; // the split line leans and breathes
      const trails = (ink) => {
        for (let c = 0; c < cols; c++) {
          const r = run[c], x = c * cell + cell / 2;
          const top = Math.max(0, Math.floor(r.y - r.len)), bot = Math.min(rows - 1, Math.floor(r.y));
          for (let y = top; y <= bot; y++) {
            const a = 1 - (r.y - y) / r.len;
            if (a <= 0) continue;
            if (ink) g.fillStyle = 'rgba(16,10,34,' + (0.18 + a * 0.62).toFixed(3) + ')';
            else g.fillStyle = y === bot ? 'rgba(214,204,255,' + (0.95).toFixed(2) + ')' : 'rgba(140,124,214,' + (a * 0.55).toFixed(3) + ')';
            g.fillText(grid[c][y], x, y * cell + cell / 2);
          }
        }
      };
      trails(false);
      // tinted half: the glass you look through
      g.save();
      g.beginPath(); g.arc(cx, cy, R, th + Math.PI / 2, th + Math.PI * 1.5); g.closePath(); g.clip();
      const gr = g.createLinearGradient(0, cy - R, 0, cy + R); gr.addColorStop(0, '#c3b5ff'); gr.addColorStop(1, '#6a52e6');
      g.fillStyle = gr; g.fillRect(cx - R - 2, cy - R - 2, R * 2 + 4, R * 2 + 4);
      trails(true);
      // a soft sheen sliding across the glass
      const sx = cx - R + ((t / 18) % (R * 3)) - R * 0.5;
      const sh = g.createLinearGradient(sx - R * 0.3, 0, sx + R * 0.3, 0);
      sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,255,255,.16)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = sh; g.fillRect(cx - R, cy - R, R * 2, R * 2);
      g.restore();
      // the void half: nothing gets out
      g.save();
      g.beginPath(); g.arc(cx, cy, R, th - Math.PI / 2, th + Math.PI / 2); g.closePath();
      g.fillStyle = '#050408'; g.fill();
      g.restore();
      // ring
      const rg = g.createLinearGradient(0, cy - R, 0, cy + R); rg.addColorStop(0, '#c3b5ff'); rg.addColorStop(1, '#6a52e6');
      g.lineWidth = R * 0.085; g.strokeStyle = rg;
      g.beginPath(); g.arc(cx, cy, R - g.lineWidth / 2 + 1, 0, Math.PI * 2); g.stroke();
      // split line hairline
      g.strokeStyle = 'rgba(195,181,255,.45)'; g.lineWidth = 1 * dpr;
      g.beginPath(); g.moveTo(cx + Math.cos(th - Math.PI / 2) * R, cy + Math.sin(th - Math.PI / 2) * R); g.lineTo(cx + Math.cos(th + Math.PI / 2) * R, cy + Math.sin(th + Math.PI / 2) * R); g.stroke();
    };
    const loop = (now) => {
      if (shown && !document.hidden && now - last > 41) { last = now; draw(now); }
      requestAnimationFrame(loop);
    };
    if (A.reduce) { draw(performance.now()); addEventListener('resize', () => setTimeout(() => draw(performance.now()), 200)); }
    else { vis(box, (v) => (shown = v)); requestAnimationFrame(loop); }
  });

  /* ---------- Phoenix live: the board ---------- */
  const FEAT = ['SOL', 'BTC', 'ETH', 'NVDA', 'TSLA', 'GOLD', 'SPY', 'HYPE'];
  const flash = (el, dir) => { if (!el || !dir) return; el.classList.remove('fu', 'fd'); void el.offsetWidth; el.classList.add(dir > 0 ? 'fu' : 'fd'); clearTimeout(el._f); el._f = setTimeout(() => el.classList.remove('fu', 'fd'), 900); };
  const cls = (m) => { const c = m && m.metadata && m.metadata.assetClass; return c || 'fx'; };
  safe('phoenix', () => {
    const dot2 = $('#phxDot2'), st2 = $('#phxState2');
    let lastMsg = 0;
    const setState = () => {
      const s = A.phx.status, live = s === 'live' && Date.now() - lastMsg < 15000;
      dot2.className = 'dot ' + (live ? 'live' : s === 'offline' ? 'off' : '');
      st2.textContent = live ? 'Live from Phoenix · ' + Object.keys(A.phx.data).length + ' markets streaming' : s === 'offline' ? 'Phoenix stream offline — retrying' : 'Connecting to Phoenix…';
    };
    setInterval(setState, 2000);
    A.phx.on((list) => { if (list) lastMsg = Date.now(); setState(); });
    A.phx.open();
    A.phx.markets().then((list) => {
      const mc = $('#mkCount'); mc.dataset.v = 0; A.count(mc, list.length, (v) => String(Math.round(v)), 1400); $('#mkWord').textContent = 'markets.';
      board.render();
    }).catch(() => { $('#bodyRows').innerHTML = '<div class="empty">Phoenix markets did not load. <button type="button" class="sbtn" id="retryMk">Retry ↻</button></div>'; const b = $('#retryMk'); if (b) b.onclick = () => location.reload(); });
  });

  /* board */
  const sparks = {};
  const board = {
    cat: 'feat',
    pick() {
      const ms = Object.values(A.phx.meta);
      if (!ms.length) return [];
      if (this.cat === 'feat') return FEAT.filter((s) => A.phx.meta[s]);
      const vol = (s) => (A.phx.data[s] ? A.phx.data[s].dayVolumeUsd || 0 : 0);
      return ms.filter((m) => cls(m) === this.cat).map((m) => m.symbol).sort((a, b) => vol(b) - vol(a)).slice(0, 10);
    },
    render() {
      const syms = this.pick();
      const body = $('#bodyRows');
      if (!syms.length) { body.innerHTML = '<div class="empty">' + (Object.keys(A.phx.meta).length ? 'No markets in this class right now.' : 'Connecting to Phoenix…') + '</div>'; return; }
      let i0 = 0;
      body.innerHTML = syms.map((s) => {
        const m = A.phx.meta[s];
        const name = (m.metadata && m.metadata.name) || s;
        const logo = m.metadata && m.metadata.logoUri ? '<img alt="" loading="lazy" src="' + A.img(m.metadata.logoUri) + '">' : '<span class="ph"></span>';
        const lev = A.phx.maxLev(s);
        return '<div class="brow rin" style="--i:' + (i0++) + '" role="row" data-s="' + A.esc(s) + '"><span class="sym">' + logo + '<span><b>' + A.esc(s) + '</b><small>' + A.esc(name) + '</small></span></span><span class="px">—</span><span class="chg">—</span><span class="c-fund fund">—</span><span class="c-oi oi">—</span><span class="c-lev">' + (lev ? lev + '×' : '—') + '</span><span class="c-spark"><canvas width="220" height="68"></canvas></span></div>';
      }).join('');
      this.paint(true);
      syms.forEach((s) => this.spark(s));
    },
    paint(first) {
      $$('#bodyRows .brow').forEach((row) => {
        const s = A.phx.data[row.dataset.s]; if (!s) return;
        const px = row.querySelector('.px'), nv = A.fmtPx(s.markPrice);
        if (px.textContent !== nv) { if (!first) flash(px, s._prev != null ? s.markPrice - s._prev : 0); px.textContent = nv; }
        const c = A.phx.change(s), ch = row.querySelector('.chg'); ch.textContent = A.fmtPct(c); ch.className = 'chg ' + (c > 0 ? 'up' : c < 0 ? 'down' : '');
        const f = s.annualizedFundingRate; const fe = row.querySelector('.fund'); fe.textContent = A.ok(f) ? (f > 0 ? '+' : '') + f.toFixed(1) + '%' : '—'; fe.className = 'c-fund fund ' + (f > 0 ? 'up' : f < 0 ? 'down' : '');
        row.querySelector('.oi').textContent = A.fmtBig(s.openInterest * s.markPrice);
      });
    },
    async spark(s) {
      try {
        if (!sparks[s]) sparks[s] = A.api('/api/phoenix?a=candles&s=' + encodeURIComponent(s));
        const cs = await sparks[s];
        const row = $('#bodyRows .brow[data-s="' + s + '"]'); if (!row) return;
        const cv = row.querySelector('canvas'); const g = cv.getContext('2d');
        const ys = cs.map((c) => c.close).filter(A.ok); if (ys.length < 2) return;
        const mn = Math.min(...ys), mx = Math.max(...ys), W = cv.width, H = cv.height;
        const up = ys[ys.length - 1] >= ys[0];
        const pts = ys.map((v, i) => [ (i / (ys.length - 1)) * (W - 4) + 2, H - 4 - ((v - mn) / (mx - mn || 1)) * (H - 8) ]);
        let p = 0; const t0 = performance.now();
        const step = (now) => {
          p = A.reduce ? 1 : Math.min(1, (now - t0) / 900);
          g.clearRect(0, 0, W, H);
          const n = Math.max(2, Math.ceil(pts.length * p));
          g.beginPath(); pts.slice(0, n).forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
          g.strokeStyle = up ? '#7fe3bd' : '#ff8ea4'; g.lineWidth = 2.4; g.lineJoin = 'round'; g.stroke();
          g.lineTo(pts[n - 1][0], H); g.lineTo(pts[0][0], H); g.closePath();
          g.fillStyle = up ? 'rgba(127,227,189,.09)' : 'rgba(255,142,164,.09)'; g.fill();
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      } catch (e) { delete sparks[s]; }
    },
  };
  safe('board', () => {
    let bt = 0;
    A.phx.on((list) => { if (!list) return; const n = Date.now(); if (n - bt > 1000) { bt = n; if (!$('#bodyRows .brow') && Object.keys(A.phx.meta).length) board.render(); else board.paint(); } });
    $('#ptabs').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      $$('#ptabs button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
      board.cat = b.dataset.c; board.render();
    });
  });

  /* ---------- 01 the diary ---------- */
  safe('diary', () => {
    const svg = $('#diarySvg'), NS = 'http://www.w3.org/2000/svg';
    const S = [
      { t: 'your .sol name', k: 'id', a: -150 },
      { t: 'exchange withdrawal', k: 'id', a: -95 },
      { t: 'long SOL on Phoenix', k: 'tr', a: -30 },
      { t: 'short NVDA', k: 'tr', a: 20 },
      { t: 'YES on a market', k: 'tr', a: 70 },
      { t: 'a swap', k: 'tr', a: 125 },
      { t: 'NFT mint', k: 'id', a: 175 },
    ];
    const P = {
      pub: { you: [300, 254], fresh: [300, 254], route: [300, 254], solver: [300, 254] },
      anon: { you: [120, 254], fresh: [470, 254], route: [298, 108], solver: [470, 92] },
    };
    const sat = (mode, i) => {
      const s = S[i];
      if (mode === 'pub') { const r = 190, a = (s.a * Math.PI) / 180; return [300 + Math.cos(a) * r * 1.02, 254 + Math.sin(a) * r * 0.92]; }
      const left = S.filter((x) => x.k === 'id'), right = S.filter((x) => x.k === 'tr');
      if (s.k === 'id') { const j = left.indexOf(s); return [92 + (j === 1 ? -30 : 0), 380 + j * 42 - 30]; }
      const j = right.indexOf(s); return [476 + (j % 2 ? 40 : -20), 300 + j * 46];
    };
    const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; };
    svg.innerHTML = '<defs><linearGradient id="gpane" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c3b5ff" stop-opacity=".02"/><stop offset=".5" stop-color="#c3b5ff" stop-opacity=".16"/><stop offset="1" stop-color="#6a52e6" stop-opacity=".04"/></linearGradient></defs>';
    const pane = el('rect', { class: 'glass', x: 290, y: 10, width: 18, height: 488, rx: 9, opacity: 0 });
    const links = S.map(() => el('line', { class: 'lk' }));
    const lRoute = el('line', { class: 'lk hot', opacity: 0 }), lSolver = el('line', { class: 'lk hot', opacity: 0 });
    const cut = el('g', { opacity: 0 });
    el('line', { x1: 260, y1: 268, x2: 340, y2: 268, stroke: '#ff8ea4', 'stroke-width': 1.6, 'stroke-dasharray': '4 5' }, cut);
    const ct = el('text', { x: 300, y: 292, 'text-anchor': 'middle', fill: '#ff8ea4', style: 'font:500 11px GeistMono,monospace;letter-spacing:.08em' }, cut); ct.textContent = 'NO TRANSFER';
    const nodes = S.map((s) => { const g = el('g', { class: 'nd' }); const t = el('text', { 'text-anchor': 'middle', dy: 4 }, g); t.textContent = s.t; const w = t.getComputedTextLength ? 0 : 0; el('circle', { r: 4.5, cy: -16 }, g); return g; });
    const mk = (label, sub, cls) => { const g = el('g', { class: 'core ' + (cls || '') }); el('circle', { r: 40 }, g); const t = el('text', { 'text-anchor': 'middle', dy: sub ? -2 : 5 }, g); t.textContent = label; if (sub) { const s2 = el('text', { 'text-anchor': 'middle', dy: 14, style: 'font:500 10px GeistMono,monospace;fill:#a49dbf' }, g); s2.textContent = sub; } return g; };
    const route = mk('route', 'NEAR', ''); const solver = mk('solver', '', ''); const fresh = mk('private', 'wallet', ''); const you = mk('you', '', '');
    [route, solver, fresh].forEach((g) => g.setAttribute('opacity', 0));
    route.querySelector('circle').setAttribute('r', 30); solver.querySelector('circle').setAttribute('r', 26);
    let cur = { mode: 'pub', k: 0 }; // k: 0 = public layout, 1 = anon layout
    const lerp = (a, b, t) => a + (b - a) * t;
    const lp = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
    let drawIn = 0;
    const paint = (k) => {
      const Y = lp(P.pub.you, P.anon.you, k), F = lp(P.pub.fresh, P.anon.fresh, k), R = lp(P.pub.route, P.anon.route, k), SV = lp(P.pub.solver, P.anon.solver, k);
      you.setAttribute('transform', 'translate(' + Y + ')'); fresh.setAttribute('transform', 'translate(' + F + ')');
      route.setAttribute('transform', 'translate(' + R + ')'); solver.setAttribute('transform', 'translate(' + SV + ')');
      fresh.setAttribute('opacity', k); route.setAttribute('opacity', k); solver.setAttribute('opacity', k);
      pane.setAttribute('opacity', k); cut.setAttribute('opacity', k);
      S.forEach((s, i) => {
        const p = lp(sat('pub', i), sat('anon', i), k);
        nodes[i].setAttribute('transform', 'translate(' + p + ')');
        const from = s.k === 'tr' ? lp(P.pub.you, P.anon.fresh, k) : Y;
        const L = links[i];
        const x2 = lerp(from[0], p[0], drawIn), y2 = lerp(from[1], p[1] - 16, drawIn);
        L.setAttribute('x1', from[0]); L.setAttribute('y1', from[1]); L.setAttribute('x2', x2); L.setAttribute('y2', y2);
        L.setAttribute('class', 'lk' + (k < 0.5 ? ' hot' : s.k === 'tr' ? ' hot' : ''));
      });
      lRoute.setAttribute('x1', Y[0]); lRoute.setAttribute('y1', Y[1]); lRoute.setAttribute('x2', R[0]); lRoute.setAttribute('y2', R[1]); lRoute.setAttribute('opacity', k);
      lSolver.setAttribute('x1', SV[0]); lSolver.setAttribute('y1', SV[1]); lSolver.setAttribute('x2', F[0]); lSolver.setAttribute('y2', F[1]); lSolver.setAttribute('opacity', k);
    };
    paint(0);
    const tween = (to) => {
      const from = cur.k, t0 = performance.now(), d = A.reduce ? 1 : 950;
      const st = (now) => { const p = Math.min(1, (now - t0) / d); const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; cur.k = from + (to - from) * e; paint(cur.k); if (p < 1) requestAnimationFrame(st); };
      requestAnimationFrame(st);
    };
    const btns = $$('.toggle button');
    let auto = true, timer = null, inView = false;
    const set = (mode) => {
      cur.mode = mode; btns.forEach((b) => { const on = b.dataset.mode === mode; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
      tween(mode === 'anon' ? 1 : 0);
    };
    btns.forEach((b) => b.addEventListener('click', () => { auto = false; set(b.dataset.mode); }));
    vis($('#diary'), (v) => {
      inView = v;
      if (v && drawIn === 0) { const t0 = performance.now(); const st = (now) => { drawIn = A.reduce ? 1 : Math.min(1, (now - t0) / 1300); paint(cur.k); if (drawIn < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); }
      clearInterval(timer);
      if (v && auto && !A.reduce) timer = setInterval(() => { if (auto && inView && !document.hidden) set(cur.mode === 'pub' ? 'anon' : 'pub'); }, 4200);
    }, { threshold: 0.35 });
  });

  /* ---------- 02 the glass: scroll-driven flow ---------- */
  safe('flow', () => {
    const svg = $('#flowSvg'), NS = 'http://www.w3.org/2000/svg';
    const N = { you: [112, 96, 'You', 'MAIN WALLET'], route: [408, 96, 'Route', 'NEAR INTENTS'], priv: [260, 268, 'Private', 'IN THIS BROWSER'], phx: [112, 440, 'Phoenix', 'PERPS'], jup: [408, 440, 'Jupiter', 'PREDICTIONS'] };
    const paths = {
      dep: 'M180 96 L340 96', pay: 'M408 130 C 408 200, 330 240, 300 250', t1: 'M228 300 C 190 340, 140 370, 124 404', t2: 'M292 300 C 330 340, 380 370, 396 404',
      out: 'M300 236 C 360 190, 420 170, 420 130',
    };
    let h = '';
    for (const k in paths) h += '<path class="p" id="fp-' + k + '" d="' + paths[k] + '"/>';
    h += '<line class="cut" id="fcut" x1="150" y1="132" x2="226" y2="230"/><text class="ctext" id="fctext" x="120" y="196" transform="rotate(52 150 190)">NO TRANSFER</text>';
    for (const k in N) { const [x, y, t, s] = N[k]; h += '<g class="n" id="fn-' + k + '" transform="translate(' + x + ',' + y + ')"><rect x="-74" y="-34" width="148" height="68" rx="20"/><text text-anchor="middle" y="-1">' + t + '</text><text class="t2" text-anchor="middle" y="17">' + s + '</text></g>'; }
    h += '<g id="fpk"></g>';
    svg.innerHTML = h;
    const STEPS = [
      { nodes: ['priv'], paths: [], cut: false },
      { nodes: ['you', 'route', 'priv'], paths: ['dep', 'pay'], cut: true },
      { nodes: ['priv', 'phx', 'jup'], paths: ['t1', 't2'], cut: true },
      { nodes: ['priv', 'route'], paths: ['out'], cut: true },
    ];
    let step = -1;
    const pk = $('#fpk');
    const set = (i) => {
      if (i === step) return; step = i;
      const S = STEPS[i];
      $$('.n', svg).forEach((n) => n.classList.toggle('act', S.nodes.includes(n.id.slice(3))));
      $$('.p', svg).forEach((p) => p.classList.toggle('act', S.paths.includes(p.id.slice(3))));
      $('#fcut').classList.toggle('on', S.cut); $('#fctext').classList.toggle('on', S.cut);
      $$('#slist .st').forEach((s) => s.classList.toggle('on', +s.dataset.s === i));
      $('#stepNo').textContent = 'STEP 0' + (i + 1) + ' / 04';
      pk.innerHTML = '';
      S.paths.forEach((k) => { for (let j = 0; j < 3; j++) { const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', 4.5); c.setAttribute('class', 'pk'); c.dataset.p = k; c.dataset.o = j / 3; pk.appendChild(c); } });
    };
    set(0);
    // particles ride the active paths
    let running = false;
    const anim = (now) => {
      if (!running) return;
      $$('circle', pk).forEach((c) => {
        const p = $('#fp-' + c.dataset.p); if (!p) return;
        const L = p.getTotalLength(); const u = ((now / 1600 + +c.dataset.o) % 1);
        const q = p.getPointAtLength(u * L); c.setAttribute('cx', q.x); c.setAttribute('cy', q.y); c.setAttribute('opacity', Math.sin(u * Math.PI).toFixed(2));
      });
      requestAnimationFrame(anim);
    };
    vis($('#flow'), (v) => { if (v && !running && !A.reduce) { running = true; requestAnimationFrame(anim); } else if (!v) running = false; });
    // which step is in the middle of the screen
    const sts = $$('#slist .st');
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) set(+e.target.dataset.s); }), { rootMargin: '-48% 0px -48% 0px' });
    sts.forEach((s) => io.observe(s));
    sts.forEach((s) => s.addEventListener('click', () => set(+s.dataset.s)));
  });

  /* ---------- 04 predictions ---------- */
  safe('predict', () => {
    const track = $('#ptrack'), dot = $('#predDot'), st = $('#predState');
    track.innerHTML = Array.from({ length: 4 }, () => '<div class="pcard skel" aria-hidden="true"></div>').join('');
    const pct = (m) => (m && m.pricing && A.ok(m.pricing.buyYesPriceUsd) ? m.pricing.buyYesPriceUsd / 1e4 : null);
    const card = (ev) => {
      const md = ev.metadata || {};
      const open = (ev.markets || []).filter((m) => m.status === 'open' && m.pricing);
      open.sort((a, b) => (b.pricing.volume || 0) - (a.pricing.volume || 0));
      const top = open.slice(0, 2);
      if (!top.length) return '';
      const img = md.imageUrl ? '<img alt="" loading="lazy" src="' + A.img(md.imageUrl) + '">' : '<span class="ph"></span>';
      const lines = top.map((m) => {
        const p = pct(m);
        const label = top.length === 1 && open.length === 1 ? 'Yes' : m.title || 'Yes';
        return '<div class="ln"><div class="lt"><span>' + A.esc(label) + '</span><b>' + (A.ok(p) ? p.toFixed(0) + '%' : '—') + '</b></div><div class="bar"><i data-w="' + (A.ok(p) ? Math.max(2, Math.min(100, p)) : 0) + '"></i></div></div>';
      }).join('');
      const close = md.closeTime ? 'closes ' + A.date(md.closeTime) : '';
      const vol = A.ok(+ev.volumeUsd) && +ev.volumeUsd > 0 ? A.fmtBig(+ev.volumeUsd / 1e6) + ' volume' : ''; // Jupiter reports micro-USD
      return '<article class="pcard"><div class="top">' + img + '<div><h3>' + A.esc(md.title || 'Market') + '</h3><div class="meta">' + A.esc(ev.category || '') + (close ? ' · ' + close : '') + '</div></div></div><div class="pm">' + lines + '</div><div class="go"><span>' + A.esc(vol) + '</span><a href="/app.html#predict">Predict →</a></div></article>';
    };
    const load = () => A.api('/api/predict?a=events&filter=trending&n=12').then((j) => {
      const evs = (j.data || []).filter((e) => e && e.metadata);
      const html = evs.map(card).filter(Boolean).join('');
      if (!html) throw new Error('No open markets right now');
      track.innerHTML = html;
      dot.className = 'dot live'; st.textContent = 'Live from Jupiter · ' + evs.length + ' trending events';
      vis(track, (v) => { if (v) $$('.bar i', track).forEach((b, i) => setTimeout(() => (b.style.width = b.dataset.w + '%'), 120 + i * 60)); }, { threshold: 0.2 });
    }).catch((e) => {
      dot.className = 'dot off'; st.textContent = 'Jupiter markets did not load';
      track.innerHTML = '<div class="empty">The prediction feed didn\'t answer. <button type="button" class="sbtn" id="pRetry">Retry ↻</button></div>';
      $('#pRetry').onclick = () => { track.innerHTML = ''; load(); };
    });
    load();
    track.addEventListener('error', (e) => { const im = e.target; if (im && im.tagName === 'IMG') { const ph = document.createElement('span'); ph.className = 'ph'; im.replaceWith(ph); } }, true);
    // arrows, drag, autoplay
    const by = (d) => { const c = track.querySelector('.pcard'); track.scrollBy({ left: d * ((c ? c.offsetWidth : 340) + 18), behavior: A.reduce ? 'auto' : 'smooth' }); };
    $('#pPrev').onclick = () => by(-1); $('#pNext').onclick = () => by(1);
    let down = false, sx = 0, sl = 0, moved = false;
    track.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = track.scrollLeft; track.classList.add('drag'); });
    addEventListener('pointerup', () => { down = false; track.classList.remove('drag'); });
    track.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; track.scrollLeft = sl - dx; });
    track.addEventListener('click', (e) => { if (moved) { e.preventDefault(); moved = false; } }, true);
    if (!A.touch && !A.reduce) {
      track.addEventListener('mousemove', (e) => { const c = e.target.closest('.pcard'); if (!c || down) return; const r = c.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5; c.style.transform = 'perspective(900px) rotateY(' + (px * 9).toFixed(2) + 'deg) rotateX(' + (-py * 9).toFixed(2) + 'deg) translateY(-4px)'; });
      track.addEventListener('mouseout', (e) => { const c = e.target.closest('.pcard'); if (c && !c.contains(e.relatedTarget)) c.style.transform = ''; });
    }
    let hover = false, inV = false;
    track.addEventListener('mouseenter', () => (hover = true)); track.addEventListener('mouseleave', () => (hover = false));
    vis(track, (v) => (inV = v));
    if (!A.reduce) setInterval(() => {
      if (!inV || hover || document.hidden || down) return;
      if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 8) track.scrollTo({ left: 0, behavior: 'smooth' }); else by(1);
    }, 5200);
  });

  /* ---------- 05 the wallet maker ---------- */
  safe('maker', () => {
    const bytes = $('#bytes'), addrV = $('#addrV'), addrK = $('#addrK');
    const hex = () => ((Math.random() * 256) | 0).toString(16).padStart(2, '0');
    bytes.innerHTML = Array.from({ length: 64 }, () => '<span>' + hex() + '</span>').join('');
    const cells = $$('span', bytes);
    let idle = true;
    setInterval(() => { if (!idle || document.hidden || A.reduce) return; for (let k = 0; k < 6; k++) cells[(Math.random() * 64) | 0].textContent = hex(); }, 120);
    const cp = $('#cpBtn'), ex = $('#exBtn'), op = $('#opBtn'), sec = $('#secret'), secV = $('#secV'), note = $('#mkNote'), mk = $('#mkBtn');
    let cur = null;
    const show = (w, fresh) => {
      cur = w;
      const sk = A.b58.dec(w.sec);
      cells.forEach((c, i) => { c.textContent = sk[i].toString(16).padStart(2, '0'); c.classList.toggle('hot', i < 32); });
      addrV.classList.remove('wait');
      if (fresh) A.decrypt(addrV, w.pub, 1100); else addrV.textContent = w.pub;
      addrK.textContent = w.name + ' · saved in this browser';
      [cp, ex, op].forEach((b) => (b.hidden = false));
      mk.querySelector('.lab').textContent = 'Make another'; mk.querySelector('.lab').dataset.t = 'Make another';
      sec.hidden = true; secV.classList.remove('no');
      const n = A.wallets.list().length;
      note.textContent = n + (n === 1 ? ' private wallet' : ' private wallets') + ' in this browser.';
    };
    const ws = A.wallets.list(); if (ws.length) show(ws[ws.length - 1], false);
    mk.addEventListener('click', () => {
      if (typeof nacl === 'undefined') { A.toast('The key library did not load', 'err'); return; }
      idle = false; mk.disabled = true;
      cells.forEach((c) => c.classList.remove('hot'));
      addrV.classList.add('wait'); addrV.textContent = 'Drawing 32 random bytes…';
      const t0 = performance.now();
      const spin = (now) => {
        const p = (now - t0) / 900;
        cells.forEach((c, i) => { if (Math.random() < 0.5) c.textContent = hex(); c.classList.toggle('hot', ((i + ((now / 40) | 0)) % 9) === 0); });
        if (p < 1 && !A.reduce) requestAnimationFrame(spin);
        else {
          const w = A.wallets.create();
          show(w, true); mk.disabled = false; idle = true;
          A.say('Private wallet created: ' + w.pub);
        }
      };
      requestAnimationFrame(spin);
    });
    cp.onclick = () => cur && A.copy(cur.pub, 'Address copied');
    ex.onclick = () => { if (!cur) return; sec.hidden = false; secV.textContent = cur.sec; secV.classList.remove('no'); };
    secV.onclick = () => { secV.classList.toggle('no'); if (secV.classList.contains('no')) A.copy(cur.sec, 'Key copied — keep it secret'); };
  });

  /* ---------- the headline keeps getting redacted ---------- */
  safe('redact', () => {
    if (A.reduce) return;
    setInterval(() => {
      if (document.hidden || !heroOn) return;
      const ws = $$('.hero h1 .w>span:not(.tint)'); const w = ws[(Math.random() * ws.length) | 0]; if (!w) return;
      w.classList.add('rd'); setTimeout(() => w.classList.remove('rd'), 110 + Math.random() * 150);
    }, 2300);
  });

})();
