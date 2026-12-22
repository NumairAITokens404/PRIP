# Portfolio Risk & Intelligence Platform

A portfolio analytics research application for NSE equities and ETFs, built with Next.js and TypeScript. Explore historical performance, asset correlations, Value at Risk, Expected Shortfall, simulated portfolio paths, and custom stress scenarios in one dashboard.

Daily historical prices come from Yahoo Finance through a server-only `yahoo-finance2` adapter. Download failures surface as errors; the app has no synthetic market-data fallback.

## Run locally

Requires Node.js 22.13+ and npm.

```sh
git clone https://github.com/NumairAITokens404/PRIP.git
cd PRIP
npm install
npm run dev
```

Open http://localhost:3000 and select **Run analysis**. The prefilled ₹10 lakh proposal allocation is editable under Portfolio. Internet access is required for market downloads. Portfolio definitions persist in browser localStorage; downloaded data is cached in server memory for an hour. This is a local research application, not an authenticated multi-user service.

```sh
npm test
npm run typecheck
npm run build
npm start
```

## Implemented

- Editable stocks/ETF allocation, automatic weights, named local saved portfolios.
- 1/3/5/10-year real historical data with strict common-date alignment.
- Buy-and-hold historical growth, daily returns (export), CAGR, volatility, Sharpe, maximum drawdown and Nifty comparison.
- Correlation heatmap, historical/normal-parametric/Monte Carlo VaR and Expected Shortfall at 95% and 99%.
- Seeded correlated asset-level lognormal Monte Carlo, terminal distribution and percentile paths.
- Market-wide direct shocks, Banking/IT sector presets, custom asset shocks.
- JSON analysis export with price data, metrics, source timestamp and warnings.
- Responsive dark dashboard, explicit loading/failure states, methodology and data notes.

## Boundaries / remaining work

Input amounts define a hypothetical allocation, not actual dated transactions. Raw latest closes are exported; adjusted prices are used only for return analysis. Nifty (^NSEI) is a price index, not a dividend-reinvested benchmark. Sector labels are entered by the user and ETFs have no constituent look-through. Missing dates are removed, never filled. No transaction ledger, brokerage integration, intraday quotes, cloud accounts, SQLite, fees or taxes. GARCH, optimisation, rolling metrics, AI explanations and historical crisis replay remain future features, as proposed.

Yahoo is an unofficial public source: coverage, corporate-action quality, rate limits and availability are not guaranteed. A data error is surfaced rather than replaced. Review data licensing for commercial deployment. Do not expose this unauthed prototype as a production service without request throttling, operational monitoring, durable storage and access controls.

## Structure

- `app/page.tsx`: client dashboard and local portfolio management
- `app/api/market/route.ts`: validated server-side market-data fetch and cache
- `lib/finance.ts`: UI-independent analytical engine
- `tests/finance.test.ts`: fixed hand-calculated examples and reproducibility tests
- `docs/methodology.md`: analytical conventions

## Methodology

See [the methodology guide](docs/methodology.md) for analytical conventions and assumptions. Historical results and Monte Carlo outputs describe modelled scenarios and do not guarantee future returns.
