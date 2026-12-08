// SOL <-> USDC inside a private wallet, via Jupiter's public swap API. The wallet signs in the browser.
const { send, up, query, body, isAddr, wrap } = require('./_lib');
const BASE = 'https://lite-api.jup.ag/swap/v1';
const MINTS = { SOL: 'So11111111111111111111111111111111111111112', USDC: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' };
module.exports = wrap(async (req, res) => {
  const q = query(req);
  if (q.a === 'quote') {
    const i = MINTS[q.in], o = MINTS[q.out];
    if (!i || !o || i === o) return send(res, 400, { error: 'Pick SOL or USDC on each side' });
    if (!/^\d{3,15}$/.test(String(q.amount || ''))) return send(res, 400, { error: 'Enter an amount' });
    const r = await up(BASE + '/quote?inputMint=' + i + '&outputMint=' + o + '&amount=' + q.amount + '&slippageBps=50&restrictIntermediateTokens=true');
    if (!r.ok || !r.json || !r.json.outAmount) return send(res, 502, { error: (r.json && (r.json.error || r.json.message)) || 'Jupiter had no route' });
    return send(res, 200, r.json);
  }
  if (q.a === 'build' && req.method === 'POST') {
    const b = await body(req);
    if (!isAddr(b.userPublicKey) || !b.quoteResponse) return send(res, 400, { error: 'Missing wallet or quote' });
    const qr = b.quoteResponse;
    if (!Object.values(MINTS).includes(qr.inputMint) || !Object.values(MINTS).includes(qr.outputMint)) return send(res, 400, { error: 'Only SOL and USDC here' });
    const r = await up(BASE + '/swap', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ quoteResponse: qr, userPublicKey: b.userPublicKey, wrapAndUnwrapSol: true, dynamicComputeUnitLimit: true, prioritizationFeeLamports: 'auto' }) }, 20000);
    if (!r.ok || !r.json || !r.json.swapTransaction) return send(res, 502, { error: (r.json && (r.json.error || r.json.message)) || 'Jupiter could not build the swap' });
    return send(res, 200, { transaction: r.json.swapTransaction, lastValidBlockHeight: r.json.lastValidBlockHeight });
  }
  return send(res, 400, { error: 'Unknown action' });
});
