# Analytical conventions

Historical growth = sum(initial amount × adjusted price / first adjusted price). Weights drift through time. This is a hypothetical dividend-adjusted, buy-and-hold backtest, not historical account performance.

Current-allocation risk uses the fixed input weights applied to each historical daily asset return. This differs intentionally from the drifting historical performance series. One-day loss = −initial total × current-weight scenario return.

Annualised volatility uses sample standard deviation × sqrt(252). CAGR uses elapsed calendar years / 365.25. Sharpe uses a user-provided effective annual risk-free rate converted to daily, then mean daily excess return / sample standard deviation × sqrt(252). Zero volatility produces no Sharpe value. Drawdown includes the initial capital.

Historical VaR uses linearly interpolated loss quantiles. Expected Shortfall sorts losses descending and averages the worst (1-confidence) probability mass with a fractionally weighted boundary observation. Estimates retain negative values when the loss quantile implies a gain. Normal parametric VaR = capital × (z × daily sigma − daily mean); normal ES = capital × (sigma × normal density(z) / (1-confidence) − mean).

Monte Carlo estimates the mean vector and sample covariance matrix of daily log price ratios. Cholesky factorisation generates correlated normal log returns, with a 1e-14 diagonal variance floor for numerical singularity. Values compound separately per asset. Historical drift is uncertain. The seed determines reproducibility. Monte Carlo VaR/ES use only simulated first-day losses to match the other one-day estimates. Terminal probability of loss is conditional on this model.

Stress tests are simultaneous direct arithmetic shocks applied to initial input amounts, with no secondary or nonlinear effects. Sector preset labels are user-controlled. ETF constituent exposures are excluded.

At least 60 shared price points are required; more history is preferable, especially at 99% confidence. Tail sample sizes below 20 produce a warning. All downloaded series, including the benchmark, must share dates. No missing-value imputation is performed. Positive adjusted prices are required for stocks/ETFs; the Nifty benchmark uses price-index closes. Benchmarks are not total-return matched. Staleness over five calendar days is flagged.

Excluded: fees, taxes, liquidity, transaction cash flows, real-time execution, survivorship correction, fat-tailed/heteroskedastic return models, FX exposure and ETF look-through. The platform provides educational analytics rather than investment recommendations.

Return contribution is each holding’s ending value minus its initial investment, divided by the portfolio’s initial total for percentage points. Contributions sum to the cumulative buy-and-hold return before rounding. Concentration groups initial weights by the entered sector labels, with no ETF look-through.

The data-quality panel counts returned quote rows with invalid dates or missing, nonfinite or nonpositive prices. Duplicate valid dates keep the last valid returned quote. The alignment count measures valid dates removed because another series lacks a valid price on that date.
