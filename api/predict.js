// Jupiter prediction markets through our server: Jupiter sees this server, not the visitor.
// Buy orders follow Jupiter's own region rule (no US, South Korea or Australia).
const { send, up, query, body, isAddr, wrap } = require('./_lib');
const KEY = process.env.JUP_API_KEY || '';
const BASE = KEY ? 'https://api.jup.ag/prediction/v1' : 'https://lite-api.jup.ag/prediction/v1';
const H = KEY ? { 'x-api-key': KEY } : {};
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const BLOCKED = ['US', 'KR', 'AU'];
const trimMarket = (m) => ({ marketId: m.marketId, title: m.title, status: m.status, result: m.result, closeTime: m.closeTime, pricing: m.pricing, outcomes: m.outcomes, rulesPrimary: m.rulesPrimary });
const trimEvent = (e, max) => {
  const ms = (e.markets || []).slice().sort((a, b) => (a.status === 'open' ? 0 : 1) - (b.status === 'open' ? 0 : 1) || ((b.pricing && b.pricing.volume) || 0) - ((a.pricing && a.pricing.volume) || 0));
  return {
    eventId: e.eventId, category: e.category, subcategory: e.subcategory, isLive: e.isLive, volumeUsd: e.volumeUsd, volume24hr: e.volume24hr,
    metadata: { title: e.metadata && e.metadata.title, imageUrl: e.metadata && e.metadata.imageUrl, closeTime: e.metadata && e.metadata.closeTime },
    marketCount: ms.length, markets: ms.slice(0, max).map(trimMarket),
  };
};
module.exports = wrap(async (req, res) => {
  const q = query(req);
  const a = q.a || 'events';
  const country = String(req.headers['x-vercel-ip-country'] || '').toUpperCase();
  if (a === 'events') {
    const filter = ['trending', 'live', 'new', 'upcoming'].includes(q.filter) ? q.filter : 'trending';
    const cat = ['crypto', 'sports', 'politics', 'esports', 'culture', 'economics', 'tech'].includes(q.category) ? '&category=' + q.category : '';
    const n = Math.max(1, Math.min(30, parseInt(q.n || '12', 10) || 12));
    const r = await up(BASE + '/events?filter=' + filter + cat + '&includeMarkets=true&start=0&end=' + n, { headers: H });
    if (!r.ok || !r.json || !Array.isArray(r.json.data)) return send(res, 502, { error: (r.json && r.json.error) || 'Jupiter did not return events' });
    return send(res, 200, { data: r.json.data.map((e) => trimEvent(e, 6)), region: BLOCKED.includes(country) ? 'blocked' : 'ok' }, 'public, s-maxage=30, stale-while-revalidate=120');
  }
  if (a === 'search') {
    const s = String(q.q || '').slice(0, 80);
    if (s.length < 2) return send(res, 400, { error: 'Type at least two letters' });
    const r = await up(BASE + '/events/search?query=' + encodeURIComponent(s) + '&limit=20', { headers: H });
    if (!r.ok) return send(res, 502, { error: 'Search did not answer' });
    const list = Array.isArray(r.json.data) ? r.json.data : Array.isArray(r.json) ? r.json : [];
    return send(res, 200, { data: list.map((e) => trimEvent(e, 6)) }, 'public, s-maxage=30');
  }
  if (a === 'event') {
    const id = String(q.id || '');
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return send(res, 400, { error: 'Bad event id' });
    const r = await up(BASE + '/events/' + encodeURIComponent(id) + '?includeMarkets=true', { headers: H });
    if (!r.ok || !r.json) return send(res, 502, { error: 'Jupiter did not return that event' });
    const e = r.json.data || r.json;
    let full = e;
    if (!e.markets) {
      const m = await up(BASE + '/events/' + encodeURIComponent(id) + '/markets?start=0&end=60', { headers: H });
      full = { ...e, markets: (m.json && m.json.data) || [] };
    }
    return send(res, 200, trimEvent(full, 60), 'public, s-maxage=15');
  }
  if (a === 'positions') {
    if (!isAddr(q.owner)) return send(res, 400, { error: 'Bad wallet address' });
    const r = await up(BASE + '/positions?ownerPubkey=' + q.owner, { headers: H });
    if (!r.ok) return send(res, 502, { error: (r.json && (r.json.error || r.json.message)) || 'Positions did not load' });
    return send(res, 200, r.json);
  }
  if (a === 'status') {
    if (!isAddr(q.pk)) return send(res, 400, { error: 'Bad order id' });
    const r = await up(BASE + '/orders/status/' + q.pk, { headers: H });
    return send(res, r.ok ? 200 : 502, r.json);
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST' });
  const b = await body(req);
  if (a === 'order') {
    if (BLOCKED.includes(country)) return send(res, 451, { error: 'Jupiter does not take prediction orders from the US, South Korea or Australia.' });
    if (!isAddr(b.ownerPubkey)) return send(res, 400, { error: 'Bad wallet address' });
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(String(b.marketId || ''))) return send(res, 400, { error: 'Bad market id' });
    const amt = parseInt(b.depositAmount, 10);
    if (!(amt >= 5000000)) return send(res, 400, { error: 'The minimum order is $5' });
    if (amt > 10000000000) return send(res, 400, { error: 'That is above this site\'s $10,000 cap per order' });
    const r = await up(BASE + '/orders', { method: 'POST', headers: { ...H, 'content-type': 'application/json' }, body: JSON.stringify({ ownerPubkey: b.ownerPubkey, marketId: b.marketId, isYes: !!b.isYes, isBuy: true, depositAmount: String(amt), depositMint: USDC }) }, 20000);
    if (!r.ok) return send(res, r.status === 400 ? 400 : 502, { error: (r.json && (r.json.message || r.json.error)) || 'Jupiter refused the order' });
    return send(res, 200, { transaction: r.json.transaction, order: r.json.order, txMeta: r.json.txMeta });
  }
  if (a === 'sell' || a === 'claim') {
    if (!isAddr(b.ownerPubkey) || !isAddr(b.positionPubkey)) return send(res, 400, { error: 'Bad wallet or position' });
    const url = BASE + '/positions/' + b.positionPubkey + (a === 'claim' ? '/claim' : '');
    const r = await up(url, { method: a === 'claim' ? 'POST' : 'DELETE', headers: { ...H, 'content-type': 'application/json' }, body: JSON.stringify({ ownerPubkey: b.ownerPubkey }) }, 20000);
    if (!r.ok) return send(res, 502, { error: (r.json && (r.json.message || r.json.error)) || 'Jupiter refused that' });
    return send(res, 200, { transaction: r.json.transaction, txMeta: r.json.txMeta });
  }
  return send(res, 400, { error: 'Unknown action' });
});
