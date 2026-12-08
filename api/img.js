// Image proxy for market logos and event pictures, so those hosts never see the visitor.
const { query, wrap } = require('./_lib');
const ALLOW = [/(^|\.)phoenixcdn\.trade$/, /(^|\.)amazonaws\.com$/, /(^|\.)polymarket\.com$/, /(^|\.)jup\.ag$/, /(^|\.)cloudfront\.net$/, /(^|\.)googleusercontent\.com$/, /(^|\.)googleapis\.com$/, /(^|\.)imgix\.net$/, /(^|\.)kalshi\.com$/, /(^|\.)ipfs\.io$/, /(^|\.)arweave\.net$/];
module.exports = wrap(async (req, res) => {
  const q = query(req);
  let u;
  try { u = new URL(String(q.u || '')); } catch (e) { res.statusCode = 400; return res.end('bad url'); }
  if (u.protocol !== 'https:' || !ALLOW.some((r) => r.test(u.hostname))) { res.statusCode = 403; return res.end('host not allowed'); }
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await fetch(u.href, { signal: ctl.signal, headers: { 'user-agent': 'anon/1.0', accept: 'image/*' } });
    const ct = r.headers.get('content-type') || '';
    if (!r.ok || !/^image\//.test(ct)) { res.statusCode = 404; return res.end('no image'); }
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 3e6) { res.statusCode = 413; return res.end('too big'); }
    res.statusCode = 200;
    res.setHeader('content-type', ct);
    res.setHeader('cache-control', 'public, max-age=86400, s-maxage=604800, immutable');
    res.setHeader('x-content-type-options', 'nosniff');
    if (/svg/.test(ct)) res.setHeader('content-security-policy', "default-src 'none'; style-src 'unsafe-inline'");
    return res.end(buf);
  } catch (e) { res.statusCode = 504; return res.end('timeout'); } finally { clearTimeout(t); }
});
