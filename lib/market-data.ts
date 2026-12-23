type Quote = { date: Date; value?: number | null };

export function cleanPriceSeries(quotes: Quote[]) {
  const prices = new Map<string, number>();
  let invalid = 0;
  let duplicates = 0;
  for (const { date, value } of quotes) {
    if (!Number.isFinite(date.getTime()) || value == null || !Number.isFinite(value) || value <= 0) {
      invalid++;
      continue;
    }
    const day = date.toISOString().slice(0, 10);
    if (prices.has(day)) duplicates++;
    prices.set(day, value);
  }
  return { prices, invalid, duplicates };
}

export function alignPriceSeries(
  series: Record<string, Record<'invalid' | 'duplicates', number> & { prices: Map<string, number> }>,
  minimum = 60
) {
  const entries = Object.entries(series);
  for (const [symbol, { prices }] of entries) {
    if (prices.size < minimum) throw Error(`${symbol}: fewer than ${minimum} valid daily prices.`);
  }
  const dates = [...(entries[0]?.[1].prices.keys() ?? [])]
    .filter(date => entries.every(([, { prices }]) => prices.has(date)))
    .sort();
  if (dates.length < minimum) throw Error(`Fewer than ${minimum} shared daily prices. Try a longer period or different holdings.`);
  return {
    dates,
    prices: Object.fromEntries(entries.map(([symbol, { prices }]) => [
      symbol, dates.map(date => prices.get(date)!)
    ])),
    coverage: entries.map(([symbol, { prices, invalid, duplicates }]) => ({
      symbol,
      invalid,
      duplicates,
      valid: prices.size,
      excluded: prices.size - dates.length
    }))
  };
}
