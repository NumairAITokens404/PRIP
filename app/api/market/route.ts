import { NextResponse } from 'next/server';
import YahooFinance from 'yahoo-finance2';
import { alignPriceSeries, cleanPriceSeries } from '@/lib/market-data';

export const runtime = 'nodejs';

const yahoo = new YahooFinance({ suppressNotices: ['yahooSurvey'] });
const cache = new Map<string, { at: number; data: unknown }>();

export async function POST(req: Request) {
  try {
    const { symbols, years: requestedYears } = await req.json();
    const years = Number(requestedYears);
    if (!Array.isArray(symbols) || symbols.length < 1 || symbols.length > 20 ||
        symbols.some(symbol => typeof symbol !== 'string' || !/^[A-Z0-9&.-]+\.NS$/.test(symbol)) ||
        ![1, 3, 5, 10].includes(years)) {
      return NextResponse.json({ error: 'Invalid NSE symbols or history period.' }, { status: 400 });
    }

    const key = JSON.stringify([[...symbols].sort(), years]);
    const cached = cache.get(key);
    if (cached && Date.now() - cached.at < 3_600_000) return NextResponse.json(cached.data);

    const start = new Date();
    start.setFullYear(start.getFullYear() - years);
    const series: Record<string, ReturnType<typeof cleanPriceSeries>> = {};
    const latest: Record<string, number> = {};
    for (const symbol of new Set<string>([...symbols, '^NSEI'])) {
      const data = await yahoo.chart(symbol, { period1: start, interval: '1d' });
      if (data.meta.currency !== 'INR') throw Error(`${symbol}: expected INR market data.`);
      series[symbol] = cleanPriceSeries(data.quotes.map(quote => ({
        date: quote.date,
        value: symbol === '^NSEI' ? quote.close : quote.adjclose
      })));
      const close = data.quotes.findLast(quote => quote.close != null && Number.isFinite(quote.close) && quote.close > 0)?.close;
      if (close != null) latest[symbol] = close;
    }

    const aligned = alignPriceSeries(series);
    const warnings: string[] = [];
    if (Date.now() - Date.parse(aligned.dates.at(-1)!) > 5 * 86_400_000) {
      warnings.push('Latest common price is over five calendar days old.');
    }
    warnings.push('Nifty 50 uses price-index closes and excludes dividends. Holdings use adjusted prices.');
    const result = { ...aligned, latest, warnings, fetchedAt: new Date().toISOString() };

    if (cache.size >= 30) cache.clear();
    cache.set(key, { at: Date.now(), data: result });
    return NextResponse.json(result);
  } catch (error) {
    console.error('Market data request failed:', error);
    const message = error instanceof Error ? error.message : 'Please try again.';
    return NextResponse.json({ error: `Market data unavailable. ${message}` }, { status: 502 });
  }
}
