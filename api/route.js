// NEAR Intents 1Click: fund a private wallet so no transfer runs from you to it.
const { send, up, query, body, isAddr, wrap } = require('./_lib');
const BASE = 'https://1click.chaindefuser.com/v0';
const JWT = process.env.ONECLICK_JWT || '';
const H = JWT ? { authorization: 'Bearer ' + JWT } : {};
const ASSET = { SOL: 'nep141:sol.omft.near', USDC: 'nep141:sol-5ce3bf3a31af18be40ba30f721101b4341690186.omft.near' };
const MAXI = { SOL: 1000e9, USDC: 200000e6 };
module.exports = wrap(async (req, res) => {
  const q = query(req);
  const a = q.a || '';
  if (a === 'status') {
    if (!isAddr(q.deposit)) return send(res, 400, { error: 'Bad deposit address' });
    const r = await up(BASE + '/status?depositAddress=' + q.deposit, { headers: H });
    return send(res, r.ok ? 200 : 502, r.ok ? { status: r.json.status, updatedAt: r.json.updatedAt, swapDetails: r.json.swapDetails ? { amountOutFormatted: r.json.swapDetails.amountOutFormatted, destinationChainTxHashes: r.json.swapDetails.destinationChainTxHashes, originChainTxHashes: r.json.swapDetails.originChainTxHashes, refundedAmountFormatted: r.json.swapDetails.refundedAmountFormatted } : null } : { error: 'Status did not load' });
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST' });
  const b = await body(req);
  if (a === 'quote') {
    const from = ASSET[b.from] ? b.from : 'SOL', to = ASSET[b.to] ? b.to : 'SOL';
    const amt = String(b.amount || '');
    if (!/^\d{4,15}$/.test(amt)) return send(res, 400, { error: 'Enter an amount' });
    if (Number(amt) > MAXI[from]) return send(res, 400, { error: 'That is above this site\'s cap for one route' });
    if (!isAddr(b.recipient)) return send(res, 400, { error: 'Bad recipient address' });
    if (!isAddr(b.refundTo)) return send(res, 400, { error: 'Add the address refunds should go back to' });
    if (b.recipient === b.refundTo) return send(res, 400, { error: 'The recipient and the refund address are the same wallet. That defeats the route.' });
    const reqBody = {
      dry: !!b.dry, swapType: 'EXACT_INPUT', slippageTolerance: 100,
      originAsset: ASSET[from], depositType: 'ORIGIN_CHAIN', destinationAsset: ASSET[to], amount: amt,
      refundTo: b.refundTo, refundType: 'ORIGIN_CHAIN', recipient: b.recipient, recipientType: 'DESTINATION_CHAIN',
      deadline: new Date(Date.now() + 2 * 3600e3).toISOString(),
    };
    const r = await up(BASE + '/quote', { method: 'POST', headers: { ...H, 'content-type': 'application/json' }, body: JSON.stringify(reqBody) }, 20000);
    if (!r.ok || !r.json || !r.json.quote) return send(res, r.status === 400 ? 400 : 502, { error: (r.json && (r.json.message || r.json.error)) || 'The route service did not quote' });
    const qq = r.json.quote;
    return send(res, 200, {
      from, to, dry: !!b.dry, signature: r.json.signature, timestamp: r.json.timestamp,
      quote: { depositAddress: qq.depositAddress || null, amountIn: qq.amountIn, amountInFormatted: qq.amountInFormatted, amountOut: qq.amountOut, amountOutFormatted: qq.amountOutFormatted, minAmountOut: qq.minAmountOut, amountInUsd: qq.amountInUsd, amountOutUsd: qq.amountOutUsd, timeEstimate: qq.timeEstimate, deadline: qq.deadline || reqBody.deadline },
    });
  }
  if (a === 'submit') {
    if (!isAddr(b.depositAddress) || !/^[1-9A-HJ-NP-Za-km-z]{60,100}$/.test(String(b.txHash || ''))) return send(res, 400, { error: 'Bad deposit or transaction' });
    const r = await up(BASE + '/deposit/submit', { method: 'POST', headers: { ...H, 'content-type': 'application/json' }, body: JSON.stringify({ txHash: b.txHash, depositAddress: b.depositAddress }) });
    return send(res, r.ok ? 200 : 502, r.ok ? { ok: true } : { error: 'Submit did not go through (the route still sees the deposit on its own)' });
  }
  return send(res, 400, { error: 'Unknown action' });
});
