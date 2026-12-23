import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alignPriceSeries, cleanPriceSeries } from '../lib/market-data';

const quote = (day: string, value?: number) => ({ date: new Date(day), value });

test('price cleanup rejects invalid quotes, counts duplicates and aligns dates without filling gaps', () => {
  const holding = cleanPriceSeries([
    quote('2024-01-03', 12),
    quote('2024-01-01', 10),
    quote('2024-01-02', 0),
    quote('2024-01-03', 13),
    quote('2024-01-04'),
    quote('bad date', 21),
    quote('2024-01-05', -1)
  ]);
  const benchmark = cleanPriceSeries([
    quote('2024-01-01', 200),
    quote('2024-01-02', 205),
    quote('2024-01-03', 207)
  ]);
  const aligned = alignPriceSeries({ holding, benchmark }, 2);
  assert.deepEqual(aligned.dates, ['2024-01-01', '2024-01-03']);
  assert.deepEqual(aligned.prices, { holding: [10, 13], benchmark: [200, 207] });
  assert.deepEqual(aligned.coverage, [
    { symbol: 'holding', invalid: 4, duplicates: 1, valid: 2, excluded: 0 },
    { symbol: 'benchmark', invalid: 0, duplicates: 0, valid: 3, excluded: 1 }
  ]);
});

test('disjoint data and sparse series report different failures', () => {
  const a = cleanPriceSeries([quote('2024-01-01', 1), quote('2024-01-02', 2)]);
  const b = cleanPriceSeries([quote('2024-02-01', 1), quote('2024-02-02', 2)]);
  assert.throws(() => alignPriceSeries({ a, b }, 2), /shared daily prices/);
  assert.throws(() => alignPriceSeries({ a }, 3), /a: fewer than 3 valid daily prices/);
});
