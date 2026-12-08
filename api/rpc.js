// Solana JSON-RPC through our server, read and send only. The node sees this server, not you.
const { send, up, body, wrap } = require('./_lib');
const NODES = [process.env.RPC_URL, 'https://solana-rpc.publicnode.com', 'https://api.mainnet-beta.solana.com'].filter(Boolean);
const OK = new Set(['getBalance', 'getLatestBlockhash', 'sendTransaction', 'getSignatureStatuses', 'getTokenAccountsByOwner', 'getAccountInfo', 'simulateTransaction', 'getMinimumBalanceForRentExemption', 'getSignaturesForAddress', 'getFeeForMessage']);
module.exports = wrap(async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST' });
  const b = await body(req);
  if (!b || !OK.has(b.method) || !Array.isArray(b.params || [])) return send(res, 400, { error: 'That call is not allowed here' });
  const payload = JSON.stringify({ jsonrpc: '2.0', id: 1, method: b.method, params: b.params || [] });
  let last = null;
  for (const n of NODES) {
    const r = await up(n, { method: 'POST', headers: { 'content-type': 'application/json' }, body: payload }, b.method === 'sendTransaction' ? 20000 : 10000);
    if (r.ok && r.json && ('result' in r.json || 'error' in r.json)) return send(res, 200, r.json);
    last = r;
  }
  return send(res, 502, { error: 'No Solana node answered', detail: last && last.status });
});
