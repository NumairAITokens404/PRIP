import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyze,tail,simulate,stress,validate,normalTail,allocationBreakdown,Holding,Market} from '../lib/finance';
const h:Holding[]=[{symbol:'AAA.NS',name:'A',sector:'Other',amount:100},{symbol:'BBB.NS',name:'B',sector:'Other',amount:100}];
const m:Market={dates:['2020-01-01','2020-07-01','2021-01-01'],prices:{'AAA.NS':[100,200,100],'BBB.NS':[100,100,100]},latest:{},warnings:[],fetchedAt:''};
test('buy and hold allows weights to drift; drawdown includes initial value',()=>{const r=analyze(h,m,.06);assert.deepEqual(r.values,[200,300,200]);assert.ok(Math.abs(r.maxDD+1/3)<1e-12);assert.deepEqual(r.current,[.5,-.25])});
test('historical tail includes fractional probability mass',()=>{const t=tail([1,2,3,4],.625);assert.equal(t.es,(4+1.5)/1.5);assert.equal(t.var,2.875)});
test('zero-volatility Sharpe is undefined',()=>{assert.equal(analyze([h[1]],m,.06).sharpe,null)});
test('shock accounting matches original proposal examples',()=>{const holdings=[{...h[0],amount:200000},{...h[1],amount:800000}];assert.equal(stress(holdings,{'AAA.NS':-.15}),-30000);assert.equal(stress(holdings,{'AAA.NS':-.1,'BBB.NS':-.1}),-100000)});
test('simulation is seeded and starts at allocation total',()=>{const a=simulate(h,m,10,100,42);assert.deepEqual(a,simulate(h,m,10,100,42));assert.equal(a.bands[0].p50,200);assert.equal(a.oneDay.length,100);assert.ok(a.terminal.every(v=>v>0))});
test('validation rejects duplicate symbols and non-positive allocations',()=>{assert.throws(()=>validate([h[0],h[0]]));assert.throws(()=>validate([{...h[0],amount:0}]))});

test('buy-and-hold volatility and Sharpe use portfolio returns and sample deviation', () => {
  // 200 → 300 → 200 gives returns 1/2 and −1/3, mean 1/12 and sample variance 25/72.
  const result = analyze(h, m, 0);
  const dailySd = Math.sqrt(25 / 72);
  assert.ok(Math.abs(result.vol - dailySd * Math.sqrt(252)) < 1e-12);
  assert.ok(Math.abs(result.sharpe! - (1 / 12) / dailySd * Math.sqrt(252)) < 1e-12);
});

test('normal one-day risk matches reference 95% standard-normal tail values', () => {
  const estimates = normalTail(1000, .001, .01, .95);
  assert.ok(Math.abs(estimates.var - 15.4485363) < 1e-6);
  assert.ok(Math.abs(estimates.es - 19.6271281) < 1e-6);
  assert.deepEqual(normalTail(1000, .01, 0, .99), { var: -10, es: -10 });
});

test('contribution reconciles to ending value and sector weights aggregate by label', () => {
  const portfolio = [
    { ...h[0], amount: 200, sector: 'IT' },
    { ...h[1], sector: 'IT' },
    { ...h[0], symbol: 'CCC.NS', amount: 100, sector: 'Energy' }
  ];
  const market = {
    ...m,
    prices: { 'AAA.NS': [100, 130, 150], 'BBB.NS': [100, 75, 50], 'CCC.NS': [100, 100, 100] }
  };
  const result = allocationBreakdown(portfolio, market);
  assert.equal(result.largest.symbol, 'AAA.NS');
  assert.equal(result.topThreeWeight, 1);
  assert.deepEqual(result.sectors, [{ name: 'IT', weight: .75 }, { name: 'Energy', weight: .25 }]);
  assert.deepEqual(result.positions.map(position => position.change), [100, -50, 0]);
  assert.equal(result.positions.reduce((sum, position) => sum + position.contribution, 0), .125);
  const performance = analyze(portfolio, market, 0);
  assert.equal(performance.values.at(-1)! / performance.total - 1, .125);
});
