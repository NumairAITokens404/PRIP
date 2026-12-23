import type { allocationBreakdown } from '@/lib/finance';

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 2, signDisplay: 'exceptZero'
});
const percent = (value: number) => `${(value * 100).toFixed(2)}%`;

export default function AnalysisBreakdown({ breakdown }: { breakdown: ReturnType<typeof allocationBreakdown> }) {
  const { positions, largest, topThreeWeight, sectors } = breakdown;
  const ranked = [...positions].sort((a, b) => b.change - a.change);
  return (
    <div className="grid equal">
      <section className="card table-scroll">
        <h2>Return contribution</h2>
        <p className="small">Each holding’s gain or loss over the full buy-and-hold period. Percentage points add up to the portfolio’s cumulative return before rounding.</p>
        <table>
          <thead><tr><th scope="col">Holding</th><th scope="col">Gain / loss</th><th scope="col">Contribution</th></tr></thead>
          <tbody>{ranked.map(position => (
            <tr key={position.symbol}>
              <th scope="row">{position.name || position.symbol}</th>
              <td>{currency.format(position.change)}</td>
              <td>{(position.contribution * 100).toFixed(2)} pp</td>
            </tr>
          ))}</tbody>
        </table>
      </section>
      <section className="card table-scroll">
        <h2>Allocation concentration</h2>
        <p>Largest holding <strong>{largest.name || largest.symbol} · {percent(largest.weight)}</strong></p>
        <p>Largest {Math.min(3, positions.length)} combined <strong>{percent(topThreeWeight)}</strong></p>
        <table>
          <thead><tr><th scope="col">Sector</th><th scope="col">Initial weight</th></tr></thead>
          <tbody>{sectors.map(sector => (
            <tr key={sector.name}><th scope="row">{sector.name}</th><td>{percent(sector.weight)}</td></tr>
          ))}</tbody>
        </table>
        <p className="small">Uses your sector labels and initial weights. ETF holdings are grouped by their assigned label.</p>
      </section>
    </div>
  );
}
