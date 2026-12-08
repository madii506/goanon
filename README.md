# anon

Privacy. Perps. Predictions. Trade from a private wallet. Built on Solana and Phoenix.

Static site + Vercel functions in `api/` that proxy public services (Phoenix market data, Jupiter prediction markets and swaps, NEAR Intents 1Click routes, Solana RPC), so those services see this server instead of the visitor. Private keys are generated and used only in the visitor's browser.

Optional env vars: `RPC_URL`, `JUP_API_KEY`, `ONECLICK_JWT`.
