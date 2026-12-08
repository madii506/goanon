/* anon — the app. Keys are made, kept and used in this browser only. */
(function () {
  'use strict';
  const { $, $$, esc } = A;
  const safe = (name, fn) => { try { fn(); } catch (e) { console.warn('[anon]', name, e); } };
  const msg = (el, html, kind) => { el.className = 'msg ' + (kind || ''); el.innerHTML = html; };
  const link = (sig, label) => '<a href="' + A.solscan(sig) + '" target="_blank" rel="noopener noreferrer">' + (label || 'View on Solscan') + ' ↗</a>';
  const toUnits = (s, d) => {
    s = String(s || '').trim().replace(',', '.');
    if (!/^\d*(\.\d*)?$/.test(s) || s === '' || s === '.') return null;
    const parts = s.split('.'); const i = parts[0] || '0'; const f = ((parts[1] || '') + '0'.repeat(d)).slice(0, d);
    const v = BigInt(i) * 10n ** BigInt(d) + BigInt(f || '0');
    return v > 0n ? v.toString() : null;
  };
  const fromUnits = (u, d, dp) => (Number(u) / Math.pow(10, d)).toLocaleString('en-US', { maximumFractionDigits: dp == null ? Math.min(d, 6) : dp });

  safe('chrome', () => {
    $('.hsym').outerHTML = A.symbol(); $('.msym').outerHTML = A.symbol();
    A.chrome(); A.ext.init();
  });

  /* ================= wallets ================= */
  const SELK = 'anon:sel';
  let sel = A.store.get(SELK, null);
  const bal = {};
  const cur = () => A.wallets.get(sel);
  const need = (el) => { const w = cur(); if (!w) { msg(el, 'Make a private wallet first, up in <a href="#wallets">Wallets</a>.', 'err'); return null; } return w; };

  const renderSel = () => {
    const ws = A.wallets.list();
    if (!ws.some((w) => w.pub === sel)) sel = ws.length ? ws[ws.length - 1].pub : null;
    A.store.set(SELK, sel);
    $('#selW').innerHTML = ws.length ? ws.map((w) => '<option value="' + w.pub + '"' + (w.pub === sel ? ' selected' : '') + '>' + esc(w.name) + ' · ' + A.short(w.pub) + '</option>').join('') : '<option value="">No private wallet yet</option>';
    renderCards();
  };
  const refreshBal = async (pub) => {
    const w = pub ? A.wallets.get(pub) : cur();
    if (!w) { $('#bSol').textContent = '—'; $('#bUsdc').textContent = '—'; return; }
    if (w.pub === sel) { $('#bSol').textContent = '…'; $('#bUsdc').textContent = '…'; }
    try {
      const b = await A.balances(w.pub); bal[w.pub] = b;
      if (w.pub === sel) { $('#bSol').textContent = b.sol.toFixed(4); $('#bUsdc').textContent = b.usdc == null ? '—' : b.usdc.toFixed(2); }
      renderCards();
      return b;
    } catch (e) {
      if (w.pub === sel) { $('#bSol').textContent = '—'; $('#bUsdc').textContent = '—'; }
      A.toast('Balances did not load: ' + e.message, 'err');
      return null;
    }
  };
  const renderCards = () => {
    const ws = A.wallets.list();
    const box = $('#wCards');
    if (!ws.length) { box.innerHTML = '<div class="hint">No private wallet in this browser yet.</div>'; return; }
    box.innerHTML = ws.slice().reverse().map((w) => {
      const b = bal[w.pub];
      return '<article class="wcard' + (w.pub === sel ? ' sel' : '') + '" data-pub="' + w.pub + '">' +
        '<div class="nm"><b class="wn">' + esc(w.name) + '</b>' + (w.pub === sel ? '<span class="tag">in use</span>' : '') + '</div>' +
        '<div class="ad">' + w.pub + '</div>' +
        '<div class="bl"><div><span>SOL</span>' + (b ? b.sol.toFixed(4) : '—') + '</div><div><span>USDC</span>' + (b && b.usdc != null ? b.usdc.toFixed(2) : '—') + '</div><div><span>Made</span>' + A.date(w.at) + '</div></div>' +
        '<div class="acts">' + (w.pub === sel ? '' : '<button type="button" class="mini" data-a="use">Use</button>') +
        '<button type="button" class="mini" data-a="copy">Copy address</button><button type="button" class="mini" data-a="bal">Balances</button><button type="button" class="mini" data-a="export">Export key</button><button type="button" class="mini" data-a="rename">Rename</button><a class="mini" style="display:inline-flex;align-items:center" href="' + A.solscanAcct(w.pub) + '" target="_blank" rel="noopener noreferrer">Solscan ↗</a><button type="button" class="mini warn" data-a="remove">Remove</button></div>' +
        '<div class="secret xk" hidden></div></article>';
    }).join('');
  };
  safe('wallets', () => {
    renderSel(); refreshBal();
    $('#selW').addEventListener('change', (e) => { sel = e.target.value; A.store.set(SELK, sel); renderCards(); refreshBal(); loadPositions(); });
    $('#bRef').onclick = () => refreshBal();
    $('#wNew').onclick = () => {
      if (typeof nacl === 'undefined') return A.toast('The key library did not load', 'err');
      const w = A.wallets.create(); sel = w.pub; renderSel(); refreshBal(); A.toast('Private wallet made: ' + A.short(w.pub)); A.say('Private wallet made');
    };
    $('#wImpT').onclick = () => { const p = $('#wImp'); p.hidden = !p.hidden; if (!p.hidden) $('#wImpK').focus(); };
    $('#wImpGo').onclick = () => {
      try { const w = A.wallets.import($('#wImpK').value); $('#wImpK').value = ''; sel = w.pub; renderSel(); refreshBal(); msg($('#wImpMsg'), 'Imported ' + A.short(w.pub) + '.', 'ok'); }
      catch (e) { msg($('#wImpMsg'), esc(e.message || 'That key did not import'), 'err'); }
    };
    $('#wCards').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-a]'); if (!b) return;
      const card = b.closest('.wcard'); const pub = card.dataset.pub; const w = A.wallets.get(pub); if (!w) return;
      const a = b.dataset.a;
      if (a === 'use') { sel = pub; A.store.set(SELK, sel); renderSel(); refreshBal(); loadPositions(); }
      if (a === 'copy') A.copy(pub, 'Address copied');
      if (a === 'bal') refreshBal(pub);
      if (a === 'export') {
        const x = card.querySelector('.xk'); x.hidden = !x.hidden;
        x.innerHTML = 'Anyone with this key controls the wallet. Tap the key to copy it.<div class="blur" style="margin-top:8px">' + esc(w.sec) + '</div>';
        x.querySelector('.blur').onclick = (ev) => { ev.currentTarget.classList.add('no'); A.copy(w.sec, 'Key copied, keep it secret'); };
      }
      if (a === 'rename') {
        const nm = card.querySelector('.wn');
        nm.outerHTML = '<input class="inp wn-in" value="' + esc(w.name) + '" maxlength="32" aria-label="Wallet name" style="min-height:40px;font-size:14px">';
        const inp = card.querySelector('.wn-in'); inp.focus(); inp.select();
        const done = () => { const v = inp.value.trim(); if (v) A.wallets.rename(pub, v); renderSel(); };
        inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') done(); if (ev.key === 'Escape') renderSel(); });
        inp.addEventListener('blur', done);
      }
      if (a === 'remove') {
        if (b.dataset.armed) { A.wallets.remove(pub); delete bal[pub]; if (sel === pub) sel = null; renderSel(); refreshBal(); A.toast('Removed from this browser'); return; }
        b.dataset.armed = '1'; b.textContent = 'Tap again: the key is deleted from this browser';
        setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = 'Remove'; } }, 4500);
      }
    });
    document.addEventListener('anon:wallets', () => { renderSel(); });
  });

  /* ================= routes (NEAR Intents 1Click) ================= */
  const RK = 'anon:routes';
  const routes = { list: () => A.store.get(RK, []), save: (l) => A.store.set(RK, l.slice(0, 30)) };
  const STEPS = ['Waiting for the deposit', 'The route saw the deposit', 'A solver is paying out', 'Arrived'];
  const stageOf = (s) => ({ PENDING_DEPOSIT: 0, KNOWN_DEPOSIT_TX: 1, PROCESSING: 2, SUCCESS: 4 })[s];
  const drawTrack = (el, status) => {
    const k = stageOf(status);
    el.hidden = false;
    el.innerHTML = STEPS.map((t, i) => '<div class="tr' + (k != null && i < k ? ' on' : '') + (k === i ? ' now' : '') + '"><i></i><span>' + t + '</span></div>').join('');
  };
  const polls = {};
  const pollRoute = (dep, trackEl, msgEl, after) => {
    if (polls[dep]) return;
    polls[dep] = true;
    const tick = async () => {
      let s;
      try { s = await A.api('/api/route?a=status&deposit=' + dep); } catch (e) { setTimeout(tick, 7000); return; }
      const l = routes.list(); const r = l.find((x) => x.dep === dep); if (r) { r.status = s.status; routes.save(l); renderRoutes(); }
      if (trackEl) drawTrack(trackEl, s.status);
      if (s.status === 'SUCCESS') {
        const h = s.swapDetails && s.swapDetails.destinationChainTxHashes && s.swapDetails.destinationChainTxHashes[0];
        if (msgEl) msg(msgEl, 'Arrived' + (s.swapDetails && s.swapDetails.amountOutFormatted ? ': ' + esc(s.swapDetails.amountOutFormatted) : '') + '. ' + (h && h.hash ? link(h.hash, 'Payout transaction') : ''), 'ok');
        delete polls[dep]; if (after) after(); return;
      }
      if (s.status === 'REFUNDED') { if (msgEl) msg(msgEl, 'The route refunded the deposit to the refund address.', 'err'); delete polls[dep]; return; }
      if (s.status === 'FAILED') { if (msgEl) msg(msgEl, 'The route failed. Check its status again in a few minutes, refunds go to the refund address.', 'err'); delete polls[dep]; return; }
      if (s.status === 'INCOMPLETE_DEPOSIT') { if (msgEl) msg(msgEl, 'The deposit was smaller than quoted. The route will refund it.', 'err'); }
      setTimeout(tick, 5000);
    };
    tick();
  };
  const renderRoutes = () => {
    const l = routes.list();
    $('#fRoutes').innerHTML = l.length ? l.map((r) => '<div class="rt"><span>' + (r.kind === 'exit' ? 'Out · ' : 'In · ') + '<b>' + esc(r.amountIn) + ' SOL</b> → ' + esc(r.out) + ' ' + esc(r.to) + '</span><span>' + A.short(r.recipient) + ' · ' + A.date(r.at) + '</span><span><b>' + esc((r.status || 'PENDING_DEPOSIT').replace(/_/g, ' ').toLowerCase()) + '</b></span></div>').join('') : '<div class="hint">None yet.</div>';
  };
  const quoteRows = (q, to) => {
    const cost = A.ok(+q.amountInUsd) && A.ok(+q.amountOutUsd) ? +q.amountInUsd - +q.amountOutUsd : null;
    const pct = cost != null && +q.amountInUsd > 0 ? (cost / +q.amountInUsd) * 100 : null;
    return '<div><span>You send</span><b>' + esc(q.amountInFormatted) + ' SOL' + (q.amountInUsd ? ' · $' + (+q.amountInUsd).toFixed(2) : '') + '</b></div>' +
      '<div><span>Arrives</span><b>' + esc(q.amountOutFormatted) + ' ' + to + (q.amountOutUsd ? ' · $' + (+q.amountOutUsd).toFixed(2) : '') + '</b></div>' +
      '<div><span>At least</span><b>' + fromUnits(q.minAmountOut, to === 'USDC' ? 6 : 9) + ' ' + to + '</b></div>' +
      '<div><span>Route cost</span><b>' + (cost != null ? '$' + cost.toFixed(2) + (pct != null ? ' · ' + pct.toFixed(2) + '%' : '') : '—') + '</b></div>' +
      '<div><span>Time after the deposit lands</span><b>' + (q.timeEstimate ? '~' + q.timeEstimate + 's' : '—') + '</b></div>';
  };

  /* ---------- fund ---------- */
  safe('fund', () => {
    let to = 'SOL', ext = null, dryQ = null, live = null;
    renderRoutes();
    routes.list().forEach((r) => { if (r.status && !['SUCCESS', 'REFUNDED', 'FAILED'].includes(r.status)) pollRoute(r.dep, null, null); });
    $('#fTo').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; to = b.dataset.v; $$('#fTo button').forEach((x) => x.classList.toggle('on', x === b)); dryQ = null; $('#fGo').hidden = true; });
    const drawExt = () => {
      const box = $('#fExt');
      if (!A.ext.list.length) { box.innerHTML = '<span class="hint" style="margin:0">No browser wallet found. You can send from any wallet or exchange instead.</span>'; return; }
      box.innerHTML = A.ext.list.map((w, i) => '<button type="button" class="btn sm" data-i="' + i + '">' + (w.icon ? '<img alt="" src="' + esc(w.icon) + '" width="18" height="18" style="border-radius:5px">' : '') + (ext && ext.w === w ? 'Connected · ' + A.short(ext.acc.address) : 'Connect ' + esc(w.name)) + '</button>').join('');
    };
    drawExt(); document.addEventListener('anon:ext', drawExt); setTimeout(drawExt, 900);
    $('#fExt').addEventListener('click', async (e) => {
      const b = e.target.closest('button[data-i]'); if (!b) return;
      const w = A.ext.list[+b.dataset.i];
      try { const acc = await A.ext.connect(w); ext = { w, acc }; $('#fRef').value = acc.address; drawExt(); }
      catch (err) { msg($('#fMsg'), 'The wallet did not connect: ' + esc(err.message || ''), 'err'); }
    });
    const body = (dry) => {
      const w = cur(); const amount = toUnits($('#fAmt').value, 9); const refundTo = $('#fRef').value.trim();
      if (!w) throw new Error('Make a private wallet first.');
      if (!amount) throw new Error('Enter how much SOL to send.');
      if (!A.isAddr(refundTo)) throw new Error('Add your main wallet address for refunds, or connect it.');
      if (refundTo === w.pub) throw new Error('The refund address is the private wallet itself. Use your main wallet.');
      return { dry, amount, from: 'SOL', to, recipient: w.pub, refundTo };
    };
    $('#fQuote').onclick = async () => {
      const m = $('#fMsg'); $('#fDep').hidden = true; $('#fTrack').hidden = true;
      let b; try { b = body(true); } catch (e) { return msg(m, esc(e.message), 'err'); }
      msg(m, 'Asking NEAR Intents for a quote…'); $('#fQuote').disabled = true;
      try { dryQ = await A.api('/api/route?a=quote', { method: 'POST', body: b }); $('#fQ').innerHTML = quoteRows(dryQ.quote, to); $('#fGo').hidden = false; msg(m, 'Quote ready. Opening the route gives you a one-time deposit address.'); }
      catch (e) { msg(m, esc(e.message), 'err'); $('#fGo').hidden = true; }
      $('#fQuote').disabled = false;
    };
    $('#fGo').onclick = async () => {
      const m = $('#fMsg'); let b; try { b = body(false); } catch (e) { return msg(m, esc(e.message), 'err'); }
      $('#fGo').disabled = true; msg(m, 'Opening the route…');
      try {
        live = await A.api('/api/route?a=quote', { method: 'POST', body: b });
        const q = live.quote; if (!q.depositAddress) throw new Error('The route gave no deposit address');
        $('#fQ').innerHTML = quoteRows(q, to);
        const l = routes.list(); l.unshift({ kind: 'in', dep: q.depositAddress, amountIn: q.amountInFormatted, out: q.amountOutFormatted, to, recipient: b.recipient, at: Date.now(), status: 'PENDING_DEPOSIT' }); routes.save(l); renderRoutes();
        const d = $('#fDep'); d.hidden = false;
        d.innerHTML = '<div class="dep"><div class="k">Send exactly ' + esc(q.amountInFormatted) + ' SOL to this one-time address</div><div class="v">' + q.depositAddress + '</div>' +
          '<div class="row" style="margin-top:12px"><button type="button" class="mini" id="fCpA">Copy address</button><button type="button" class="mini" id="fCpN">Copy amount</button>' +
          (ext ? '<button type="button" class="btn sm pri" id="fPay">Pay with ' + esc(ext.w.name) + '</button>' : '') + '</div>' +
          '<p class="hint">' + (ext ? 'Or send' : 'Send') + ' it from any wallet or exchange. Quote valid until ' + new Date(q.deadline).toLocaleTimeString() + '.</p></div>';
        $('#fCpA').onclick = () => A.copy(q.depositAddress, 'Deposit address copied');
        $('#fCpN').onclick = () => A.copy(String(q.amountInFormatted), 'Amount copied');
        const pay = $('#fPay');
        if (pay) pay.onclick = async () => {
          pay.disabled = true; msg(m, 'Approve the payment in ' + esc(ext.w.name) + '…');
          try {
            const sig = await A.ext.pay(ext.w, ext.acc, q.depositAddress, b.amount);
            msg(m, 'Deposit sent. ' + link(sig));
            A.api('/api/route?a=submit', { method: 'POST', body: { txHash: sig, depositAddress: q.depositAddress } }).catch(() => {});
          } catch (e) { msg(m, 'Payment not sent: ' + esc(e.message || ''), 'err'); pay.disabled = false; }
        };
        drawTrack($('#fTrack'), 'PENDING_DEPOSIT');
        pollRoute(q.depositAddress, $('#fTrack'), m, () => refreshBal(b.recipient));
        $('#fGo').hidden = true;
        msg(m, 'Route open. Waiting for your deposit.');
      } catch (e) { msg(m, esc(e.message), 'err'); }
      $('#fGo').disabled = false;
    };
  });

  /* ---------- swap ---------- */
  safe('swap', () => {
    let dir = 'SOL-USDC', q = null;
    $('#sDir').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; dir = b.dataset.v; $$('#sDir button').forEach((x) => x.classList.toggle('on', x === b)); $('#sAmtL').textContent = 'Amount (' + dir.split('-')[0] + ')'; q = null; $('#sGo').hidden = true; });
    $('#sQuote').onclick = async () => {
      const m = $('#sMsg'); const [i, o] = dir.split('-'); const amt = toUnits($('#sAmt').value, i === 'SOL' ? 9 : 6);
      if (!amt) return msg(m, 'Enter an amount.', 'err');
      msg(m, 'Asking Jupiter…');
      try {
        q = await A.api('/api/swap?a=quote&in=' + i + '&out=' + o + '&amount=' + amt);
        const label = q.routePlan && q.routePlan[0] && q.routePlan[0].swapInfo ? q.routePlan.map((r) => r.swapInfo.label).join(' → ') : '—';
        $('#sQ').innerHTML = '<div><span>You swap</span><b>' + fromUnits(q.inAmount, i === 'SOL' ? 9 : 6) + ' ' + i + '</b></div><div><span>You get about</span><b>' + fromUnits(q.outAmount, o === 'SOL' ? 9 : 6) + ' ' + o + '</b></div><div><span>At least</span><b>' + fromUnits(q.otherAmountThreshold, o === 'SOL' ? 9 : 6) + ' ' + o + '</b></div><div><span>Price impact</span><b>' + (A.ok(+q.priceImpactPct) ? (+q.priceImpactPct * 100).toFixed(3) + '%' : '—') + '</b></div><div><span>Route</span><b>' + esc(label) + '</b></div>';
        $('#sGo').hidden = false; msg(m, '');
      } catch (e) { msg(m, esc(e.message), 'err'); $('#sGo').hidden = true; }
    };
    $('#sGo').onclick = async () => {
      const m = $('#sMsg'); const w = need(m); if (!w || !q) return;
      $('#sGo').disabled = true; msg(m, 'Building the swap…');
      try {
        const r = await A.api('/api/swap?a=build', { method: 'POST', body: { quoteResponse: q, userPublicKey: w.pub } });
        msg(m, 'Signing in this browser and sending…');
        const sig = await A.tx.signAndSend(w, r.transaction);
        msg(m, 'Sent. Confirming… ' + link(sig));
        await A.tx.confirm(sig);
        msg(m, 'Swapped. ' + link(sig), 'ok'); $('#sGo').hidden = true; refreshBal(w.pub);
      } catch (e) { msg(m, esc(e.message), 'err'); }
      $('#sGo').disabled = false;
    };
  });

  /* ---------- predictions ---------- */
  let loadPositions = () => {};
  safe('predict', () => {
    let f = 'trending', c = '', evs = [], pick = null;
    const pct = (v) => (A.ok(v) ? Math.round(v / 1e4) + '¢' : '—');
    const load = async () => {
      const box = $('#pEv'); box.innerHTML = '<div class="hint">Loading markets…</div>';
      try {
        const j = await A.api('/api/predict?a=events&filter=' + f + (c ? '&category=' + c : '') + '&n=24');
        evs = (j.data || []).filter((e) => e.markets && e.markets.some((m) => m.status === 'open'));
        if (j.region === 'blocked') msg($('#pMsg'), 'Jupiter doesn\'t take prediction orders from your region. You can browse, but buying is off here.', 'err');
        box.innerHTML = evs.length ? evs.map((e, i) => '<button type="button" class="eitem" data-i="' + i + '">' + (e.metadata.imageUrl ? '<img alt="" loading="lazy" src="' + A.img(e.metadata.imageUrl) + '">' : '<span class="ph"></span>') + '<span><b>' + esc(e.metadata.title) + '</b><small>' + esc(e.category || '') + ' · ' + e.marketCount + (e.marketCount === 1 ? ' market' : ' markets') + (e.metadata.closeTime ? ' · closes ' + A.date(e.metadata.closeTime) : '') + '</small></span></button>').join('') : '<div class="hint">No open markets in this filter right now.</div>';
      } catch (e) { box.innerHTML = '<div class="hint">Markets did not load (' + esc(e.message) + '). <button type="button" class="sbtn" id="pRe">Retry ↻</button></div>'; $('#pRe').onclick = load; }
    };
    $('#pEv').addEventListener('error', (e) => { const im = e.target; if (im.tagName === 'IMG') { const s = document.createElement('span'); s.className = 'ph'; im.replaceWith(s); } }, true);
    $('#pF').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.f) { f = b.dataset.f; $$('#pF button[data-f]').forEach((x) => x.classList.toggle('on', x === b)); }
      if (b.dataset.c) { c = c === b.dataset.c ? '' : b.dataset.c; $$('#pF button[data-c]').forEach((x) => x.classList.toggle('on', x.dataset.c === c)); }
      load();
    });
    const drawMarkets = (ev) => {
      $('#pTitle').textContent = ev.metadata.title;
      const ms = ev.markets.filter((m) => m.status === 'open');
      $('#pMk').innerHTML = ms.map((m, i) => '<div class="mitem" data-i="' + i + '"><span>' + esc(ms.length === 1 ? 'Yes / No' : m.title || 'Market') + '</span><button type="button" class="yn y" data-s="y">Yes ' + pct(m.pricing && m.pricing.buyYesPriceUsd) + '</button><button type="button" class="yn n" data-s="n">No ' + pct(m.pricing && m.pricing.buyNoPriceUsd) + '</button></div>').join('') || '<div class="hint">No open market in this event.</div>';
      $('#pMk').onclick = (e) => {
        const b = e.target.closest('.yn'); if (!b) return;
        const row = b.closest('.mitem'); const m = ms[+row.dataset.i];
        pick = { m, isYes: b.dataset.s === 'y', ev };
        $$('#pMk .mitem').forEach((x) => x.classList.toggle('on', x === row)); $$('#pMk .yn').forEach((x) => x.classList.toggle('on', x === b));
        const bt = $('#pBuy'); bt.disabled = false; bt.textContent = 'Buy ' + (pick.isYes ? 'YES' : 'NO') + ' · ' + (ms.length === 1 ? ev.metadata.title : m.title);
      };
      pick = null; const bt = $('#pBuy'); bt.disabled = true; bt.textContent = 'Pick a market and a side';
    };
    $('#pEv').addEventListener('click', async (e) => {
      const it = e.target.closest('.eitem'); if (!it) return;
      $$('#pEv .eitem').forEach((x) => x.classList.toggle('on', x === it));
      let ev = evs[+it.dataset.i]; drawMarkets(ev);
      if (ev.marketCount > ev.markets.length) { try { const full = await A.api('/api/predict?a=event&id=' + encodeURIComponent(ev.eventId)); if (full && full.markets) { ev = full; drawMarkets(ev); } } catch (x) {} }
      if (innerWidth < 900) $('#pBox').scrollIntoView({ behavior: A.reduce ? 'auto' : 'smooth', block: 'start' });
    });
    $('#pBuy').onclick = async () => {
      const m = $('#pMsg'); const w = need(m); if (!w || !pick) return;
      const amt = toUnits($('#pAmt').value || '5', 6);
      if (!amt || Number(amt) < 5e6) return msg(m, 'The minimum order is $5.', 'err');
      const b = bal[w.pub];
      if (b && b.usdc != null && b.usdc * 1e6 < Number(amt)) return msg(m, 'This wallet holds ' + b.usdc.toFixed(2) + ' USDC. Fund it or swap SOL to USDC first.', 'err');
      if (b && b.sol < 0.004) return msg(m, 'Keep at least 0.004 SOL in the wallet for fees and accounts.', 'err');
      $('#pBuy').disabled = true; msg(m, 'Asking Jupiter for the order…');
      try {
        const r = await A.api('/api/predict?a=order', { method: 'POST', body: { ownerPubkey: w.pub, marketId: pick.m.marketId, isYes: pick.isYes, depositAmount: amt } });
        msg(m, 'Signing in this browser and sending…');
        const sig = await A.tx.signAndSend(w, r.transaction);
        msg(m, 'Order sent. Confirming… ' + link(sig));
        await A.tx.confirm(sig);
        let st = 'created';
        if (r.order && r.order.orderPubkey) for (let k = 0; k < 6; k++) { await A.sleep(2500); try { const s = await A.api('/api/predict?a=status&pk=' + r.order.orderPubkey); st = (s && (s.status || (s.data && s.data.status))) || st; if (/filled|failed/i.test(st)) break; } catch (x) {} }
        msg(m, 'Order ' + esc(String(st)) + '. ' + link(sig), /failed/i.test(st) ? 'err' : 'ok');
        refreshBal(w.pub); loadPositions();
      } catch (e) { msg(m, esc(e.message), 'err'); }
      $('#pBuy').disabled = false;
    };
    const usd = (v) => { const n = Number(v); if (!A.ok(n)) return '—'; return '$' + (Number.isInteger(n) && Math.abs(n) >= 1000 ? n / 1e6 : n).toFixed(2); };
    loadPositions = async () => {
      const box = $('#pPos'); const w = cur();
      if (!w) { box.innerHTML = '<div class="hint">Pick a private wallet to see its positions.</div>'; return; }
      box.innerHTML = '<div class="hint">Loading positions…</div>';
      try {
        const j = await A.api('/api/predict?a=positions&owner=' + w.pub);
        const list = Array.isArray(j) ? j : j.data || j.positions || [];
        if (!list.length) { box.innerHTML = '<div class="hint">No prediction positions in this wallet.</div>'; return; }
        box.innerHTML = list.map((p, i) => {
          const title = p.marketTitle || (p.market && p.market.title) || p.eventTitle || (p.event && p.event.title) || p.marketId || 'Position';
          return '<div class="rt"><span><b>' + esc(title) + '</b> · ' + (p.isYes ? 'YES' : 'NO') + ' · ' + esc(String(p.contractsDecimal || p.contracts || '—')) + ' contracts</span><span>value ' + usd(p.valueUsd) + ' · cost ' + usd(p.totalCostUsd) + '</span><span>' +
            (p.claimable ? '<button type="button" class="mini" data-a="claim" data-i="' + i + '">Claim</button>' : '<button type="button" class="mini" data-a="sell" data-i="' + i + '">Sell</button>') + '</span></div>';
        }).join('');
        box.onclick = async (e) => {
          const b = e.target.closest('button[data-a]'); if (!b) return;
          const p = list[+b.dataset.i]; const pm = $('#pMsg'); b.disabled = true;
          try {
            msg(pm, (b.dataset.a === 'claim' ? 'Building the claim…' : 'Building the sale…'));
            const r = await A.api('/api/predict?a=' + b.dataset.a, { method: 'POST', body: { ownerPubkey: w.pub, positionPubkey: p.positionPubkey || p.pubkey } });
            const sig = await A.tx.signAndSend(w, r.transaction);
            msg(pm, 'Sent. Confirming… ' + link(sig)); await A.tx.confirm(sig);
            msg(pm, (b.dataset.a === 'claim' ? 'Claimed. ' : 'Sold. ') + link(sig), 'ok'); refreshBal(w.pub); loadPositions();
          } catch (x) { msg(pm, esc(x.message), 'err'); b.disabled = false; }
        };
      } catch (e) { box.innerHTML = '<div class="hint">Positions did not load (' + esc(e.message) + ').</div>'; }
    };
    load(); loadPositions();
  });

  /* ---------- perps ---------- */
  safe('perps', () => {
    let cls = 'all', q = '', symSel = null, tf = '1h';
    const klass = (m) => (m.metadata && m.metadata.assetClass) || 'fx';
    const rows = () => {
      const ms = Object.values(A.phx.meta);
      const vol = (s) => (A.phx.data[s] ? A.phx.data[s].dayVolumeUsd || 0 : 0);
      return ms.filter((m) => (cls === 'all' || klass(m) === cls) && (!q || (m.symbol + ' ' + ((m.metadata && m.metadata.name) || '')).toLowerCase().includes(q))).sort((a, b) => vol(b.symbol) - vol(a.symbol));
    };
    const draw = () => {
      const list = rows(); const box = $('#xRows');
      if (!Object.keys(A.phx.meta).length) return;
      box.innerHTML = list.length ? list.map((m) => '<div class="brow click' + (m.symbol === symSel ? ' on' : '') + '" role="row" tabindex="0" data-s="' + esc(m.symbol) + '" style="grid-template-columns:minmax(0,1.4fr) 1fr .8fr .9fr"><span class="sym">' + (m.metadata && m.metadata.logoUri ? '<img alt="" loading="lazy" src="' + A.img(m.metadata.logoUri) + '">' : '<span class="ph"></span>') + '<span><b>' + esc(m.symbol) + '</b><small>' + esc((m.metadata && m.metadata.name) || '') + '</small></span></span><span class="px">—</span><span class="chg">—</span><span class="fund">—</span></div>').join('') : '<div class="empty">No market matches.</div>';
      paint(true);
    };
    const paint = (first) => {
      $$('#xRows .brow').forEach((r) => {
        const s = A.phx.data[r.dataset.s]; if (!s) return;
        const px = r.querySelector('.px'); const nv = A.fmtPx(s.markPrice);
        if (px.textContent !== nv) { if (!first && s._prev != null) { px.classList.remove('fu', 'fd'); void px.offsetWidth; px.classList.add(s.markPrice >= s._prev ? 'fu' : 'fd'); } px.textContent = nv; }
        const c = A.phx.change(s); const ch = r.querySelector('.chg'); ch.textContent = A.fmtPct(c); ch.className = 'chg ' + (c > 0 ? 'up' : c < 0 ? 'down' : '');
        const fz = s.annualizedFundingRate; const fe = r.querySelector('.fund'); fe.textContent = A.ok(fz) ? (fz > 0 ? '+' : '') + fz.toFixed(1) + '%' : '—';
      });
      detail();
    };
    const detail = () => {
      if (!symSel) return;
      const s = A.phx.data[symSel], m = A.phx.meta[symSel];
      $('#xSym').textContent = symSel + (m && m.metadata && m.metadata.name ? ' · ' + m.metadata.name : '');
      if (s) {
        $('#xPx').textContent = A.fmtPx(s.markPrice);
        const c = A.phx.change(s); $('#xCh').textContent = A.fmtPct(c); $('#xCh').className = c > 0 ? 'up' : c < 0 ? 'down' : '';
        $('#xF').textContent = A.ok(s.annualizedFundingRate) ? s.annualizedFundingRate.toFixed(2) + '%' : '—';
        $('#xOi').textContent = A.fmtBig(s.openInterest * s.markPrice);
        $('#xV').textContent = A.fmtBig(s.dayVolumeUsd);
      }
      const lev = A.phx.maxLev(symSel); $('#xL').textContent = lev ? lev + '×' : '—';
      $('#xFee').textContent = m && A.ok(m.takerFee) ? (m.takerFee * 100).toFixed(3) + '%' : '—';
    };
    const chart = async () => {
      if (!symSel) return;
      const cv = $('#xChart'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
      g.clearRect(0, 0, W, H);
      g.fillStyle = '#6a6383'; g.font = '500 24px GeistMono, monospace'; g.fillText('Loading ' + symSel + '…', 24, 48);
      let cs;
      try { cs = await A.api('/api/phoenix?a=candles&s=' + encodeURIComponent(symSel) + '&tf=' + tf + '&n=72'); } catch (e) { g.clearRect(0, 0, W, H); g.fillText('No candles from Phoenix right now.', 24, 48); return; }
      cs = cs.filter((c) => A.ok(c.high) && A.ok(c.low));
      g.clearRect(0, 0, W, H);
      if (cs.length < 2) { g.fillText('Not enough history yet.', 24, 48); return; }
      const hi = Math.max(...cs.map((c) => c.high)), lo = Math.min(...cs.map((c) => c.low)), pad = 28;
      const y = (v) => pad + (1 - (v - lo) / (hi - lo || 1)) * (H - pad * 2);
      const bw = (W - pad * 2) / cs.length;
      g.strokeStyle = 'rgba(195,181,255,.08)'; g.lineWidth = 1;
      for (let k = 0; k <= 4; k++) { const yy = pad + (k / 4) * (H - pad * 2); g.beginPath(); g.moveTo(pad, yy); g.lineTo(W - pad, yy); g.stroke(); }
      g.fillStyle = '#6a6383'; g.font = '500 20px GeistMono, monospace';
      g.fillText(A.fmtPx(hi), W - pad - 130, pad - 6); g.fillText(A.fmtPx(lo), W - pad - 130, H - 8);
      cs.forEach((c, i) => {
        const up = c.close >= c.open, x = pad + i * bw + bw / 2;
        g.strokeStyle = g.fillStyle = up ? '#7fe3bd' : '#ff8ea4';
        g.lineWidth = 2; g.beginPath(); g.moveTo(x, y(c.high)); g.lineTo(x, y(c.low)); g.stroke();
        const top = y(Math.max(c.open, c.close)), h = Math.max(2, Math.abs(y(c.open) - y(c.close)));
        g.fillRect(x - bw * 0.32, top, bw * 0.64, h);
      });
    };
    const pickSym = (s) => { symSel = s; $$('#xRows .brow').forEach((r) => r.classList.toggle('on', r.dataset.s === s)); detail(); chart(); };
    $('#xRows').addEventListener('click', (e) => { const r = e.target.closest('.brow'); if (r) { pickSym(r.dataset.s); if (innerWidth < 900) $('#xDet').scrollIntoView({ behavior: A.reduce ? 'auto' : 'smooth' }); } });
    $('#xRows').addEventListener('keydown', (e) => { if (e.key === 'Enter') { const r = e.target.closest('.brow'); if (r) pickSym(r.dataset.s); } });
    $('#xT').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; cls = b.dataset.c; $$('#xT button').forEach((x) => x.classList.toggle('on', x === b)); draw(); });
    $('#xS').addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); draw(); });
    $('#xTf').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; tf = b.dataset.tf; $$('#xTf button').forEach((x) => x.classList.toggle('on', x === b)); chart(); });
    $('#xEx').onclick = () => {
      const m = $('#xMsg'); const w = need(m); if (!w) return;
      m.className = 'msg'; m.innerHTML = '<div class="secret">Anyone with this key controls ' + esc(w.name) + '. Tap to copy.<div class="blur" style="margin-top:8px">' + esc(w.sec) + '</div></div>';
      m.querySelector('.blur').onclick = (ev) => { ev.currentTarget.classList.add('no'); A.copy(w.sec, 'Key copied, keep it secret'); };
    };
    let t = 0;
    A.phx.on((list) => { if (!list) { if (A.phx.status === 'offline' && !Object.keys(A.phx.data).length) $('#xRows').innerHTML = '<div class="empty">Phoenix stream offline — retrying…</div>'; return; } const n = Date.now(); if (n - t > 1000) { t = n; if (!$('#xRows .brow')) draw(); else paint(); } });
    A.phx.open();
    A.phx.markets().then(() => { draw(); if (!symSel) pickSym(A.phx.meta.SOL ? 'SOL' : Object.keys(A.phx.meta)[0]); }).catch(() => { $('#xRows').innerHTML = '<div class="empty">Phoenix markets did not load. Reload to retry.</div>'; });
  });

  /* ---------- exit ---------- */
  safe('exit', () => {
    let live = null;
    $('#eMax').onclick = async () => {
      const w = cur(); if (!w) return msg($('#eMsg'), 'Make a private wallet first.', 'err');
      const b = bal[w.pub] || (await refreshBal(w.pub)); if (!b) return;
      const keep = 0.002; const v = Math.max(0, b.sol - keep);
      $('#eAmt').value = v > 0 ? (Math.floor(v * 1e6) / 1e6).toString() : '';
      if (!(v > 0)) msg($('#eMsg'), 'Not enough SOL to route out (keep ~0.002 for the fee).', 'err');
    };
    const body = (dry) => {
      const w = cur(); const amount = toUnits($('#eAmt').value, 9); const to = $('#eTo').value.trim();
      if (!w) throw new Error('Make a private wallet first.');
      if (!amount) throw new Error('Enter how much SOL to send.');
      if (!A.isAddr(to)) throw new Error('Add the address to send to.');
      if (to === w.pub) throw new Error('That is this private wallet.');
      return { dry, amount, from: 'SOL', to: 'SOL', recipient: to, refundTo: w.pub };
    };
    $('#eQuote').onclick = async () => {
      const m = $('#eMsg'); let b; try { b = body(true); } catch (e) { return msg(m, esc(e.message), 'err'); }
      msg(m, 'Asking NEAR Intents for a quote…');
      try { const r = await A.api('/api/route?a=quote', { method: 'POST', body: b }); $('#eQ').innerHTML = quoteRows(r.quote, 'SOL'); $('#eGo').hidden = false; msg(m, ''); }
      catch (e) { msg(m, esc(e.message), 'err'); $('#eGo').hidden = true; }
    };
    $('#eGo').onclick = async () => {
      const m = $('#eMsg'); let b; try { b = body(false); } catch (e) { return msg(m, esc(e.message), 'err'); }
      const w = cur(); const bl = bal[w.pub];
      if (bl && bl.lamports < Number(b.amount) + 10000) return msg(m, 'This wallet holds ' + bl.sol.toFixed(4) + ' SOL, which is not enough for that plus the fee.', 'err');
      $('#eGo').disabled = true; msg(m, 'Opening the route…');
      try {
        live = await A.api('/api/route?a=quote', { method: 'POST', body: b });
        const q = live.quote; if (!q.depositAddress) throw new Error('The route gave no deposit address');
        $('#eQ').innerHTML = quoteRows(q, 'SOL');
        const l = routes.list(); l.unshift({ kind: 'exit', dep: q.depositAddress, amountIn: q.amountInFormatted, out: q.amountOutFormatted, to: 'SOL', recipient: b.recipient, at: Date.now(), status: 'PENDING_DEPOSIT' }); routes.save(l); renderRoutes();
        msg(m, 'Signing the deposit in this browser…');
        const sig = await A.tx.transfer(w, q.depositAddress, b.amount);
        msg(m, 'Deposit sent. ' + link(sig));
        A.api('/api/route?a=submit', { method: 'POST', body: { txHash: sig, depositAddress: q.depositAddress } }).catch(() => {});
        drawTrack($('#eTrack'), 'PENDING_DEPOSIT');
        pollRoute(q.depositAddress, $('#eTrack'), m, () => refreshBal(w.pub));
        $('#eGo').hidden = true;
      } catch (e) { msg(m, esc(e.message), 'err'); }
      $('#eGo').disabled = false;
    };
  });
})();
