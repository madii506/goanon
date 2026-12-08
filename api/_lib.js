// shared helpers for anon's serverless proxies. Nothing here logs wallets or IPs.
const UA = 'anon/1.0 (+privacy proxy)';
const B58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
exports.isAddr = (s) => typeof s === 'string' && B58.test(s);
exports.send = (res, code, obj, cache) => {
  res.statusCode = code;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', cache || 'no-store');
  res.end(JSON.stringify(obj));
};
exports.body = async (req) => {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch (e) { return {}; } }
  const chunks = [];
  for await (const c of req) { chunks.push(c); if (chunks.reduce((a, b) => a + b.length, 0) > 2e6) break; }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch (e) { return {}; }
};
exports.query = (req) => {
  if (req.query) return req.query;
  const u = new URL(req.url, 'http://x');
  return Object.fromEntries(u.searchParams);
};
exports.up = async (url, opts = {}, ms = 12000) => {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { ...opts, signal: ctl.signal, headers: { 'user-agent': UA, accept: 'application/json', ...(opts.headers || {}) } });
    const txt = await r.text();
    let json;
    try { json = JSON.parse(txt); } catch (e) { json = { error: txt.slice(0, 240) || 'Empty reply' }; }
    return { status: r.status, ok: r.ok, json };
  } catch (e) {
    return { status: 504, ok: false, json: { error: e.name === 'AbortError' ? 'The upstream service timed out' : 'The upstream service did not answer' } };
  } finally { clearTimeout(t); }
};
exports.wrap = (fn) => async (req, res) => {
  try { await fn(req, res); } catch (e) { exports.send(res, 500, { error: 'Something broke on our side. Try again.' }); }
};
