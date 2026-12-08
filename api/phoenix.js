// Phoenix perps market data (public, read-only), trimmed and cached.
const { send, up, query, wrap } = require('./_lib');
const BASE = 'https://perp-api.phoenix.trade';
const TF = ['1m', '5m', '15m', '1h', '4h', '1d'];
module.exports = wrap(async (req, res) => {
  const q = query(req);
  const a = q.a || 'markets';
  if (a === 'markets') {
    const r = await up(BASE + '/exchange/markets');
    if (!r.ok || !Array.isArray(r.json)) return send(res, 502, { error: 'Phoenix did not return its markets' });
    const out = r.json.filter((m) => m && m.symbol && m.marketStatus === 'active').map((m) => ({
      symbol: m.symbol,
      marketStatus: m.marketStatus,
      metadata: { name: m.metadata && m.metadata.name, assetClass: m.metadata && m.metadata.assetClass, logoUri: m.metadata && m.metadata.logoUri, description: m.metadata && m.metadata.description },
      leverageTiers: (m.leverageTiers || []).slice(0, 1).map((t) => ({ maxLeverage: t.maxLeverage })),
      takerFee: m.takerFee, makerFee: m.makerFee, fundingIntervalSeconds: m.fundingIntervalSeconds, isolatedOnly: m.isolatedOnly,
    }));
    return send(res, 200, out, 'public, s-maxage=60, stale-while-revalidate=300');
  }
  if (a === 'candles') {
    const s = String(q.s || '').slice(0, 16);
    if (!/^[A-Za-z0-9]{1,16}$/.test(s)) return send(res, 400, { error: 'Pick a market symbol' });
    const tf = TF.includes(q.tf) ? q.tf : '1h';
    const n = Math.max(2, Math.min(500, parseInt(q.n || '24', 10) || 24));
    const r = await up(BASE + '/candles?symbol=' + encodeURIComponent(s) + '&timeframe=' + tf + '&limit=' + n);
    if (!r.ok || !Array.isArray(r.json)) return send(res, 502, { error: 'Phoenix did not return candles for ' + s });
    const out = r.json.map((c) => ({ time: c.time, open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volumeQuote }));
    return send(res, 200, out, 'public, s-maxage=' + (tf === '1m' ? 20 : 120) + ', stale-while-revalidate=600');
  }
  return send(res, 400, { error: 'Unknown action' });
});
