'use client';
import {useState,useEffect} from 'react';
import Image from 'next/image';
import {LayoutDashboard,Wallet,ShieldCheck,GitBranch,BookOpen,ArrowUpRight,Plus,Trash2} from 'lucide-react';
import {ResponsiveContainer,AreaChart,Area,XAxis,YAxis,CartesianGrid,Tooltip,LineChart,Line,PieChart,Pie,Cell,BarChart,Bar} from 'recharts';
import AnalysisBreakdown from './AnalysisBreakdown';
import FoldSend from './FoldSend';
import HoldButton from './HoldButton';
import AnimatedSelect from './AnimatedSelect';
import ParticleRays from './ParticleRays';
import BranchedMenu, { type BranchedMenuItem } from './BranchedMenu';
import {Holding,Market,initial,analyze,tail,simulate,stress,validate,normalTail,allocationBreakdown} from '@/lib/finance';
const colors=['#ffac90','#82b5ee','#c3a1ed','#f0bd7e','#6cceba','#e98d9b'];
const introductions: Record<string, string> = {
  Overview: 'Track the value of your holdings against the Nifty 50 and see how far they fell from their peak.',
  Portfolio: 'Set an investment amount for each holding to define the allocation you want to study.',
  'Risk analytics': 'Compare estimates of a one-day loss and see which assets move together.',
  Scenarios: 'Apply a shock to your holdings or simulate a range of possible outcomes.',
  Methodology: 'Review the data, assumptions and calculations behind each result.'
};
const money=(x:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(x);
const pct=(x:number)=>`${(x*100).toFixed(2)}%`;
const menuItems: BranchedMenuItem[] = [
  { label: 'Workspace', children: [
    { value: 'Overview', label: 'Overview', icon: <LayoutDashboard size={16}/> },
    { value: 'Portfolio', label: 'Portfolio', icon: <Wallet size={16}/> }
  ] },
  { label: 'Analytics', children: [
    { value: 'Risk analytics', label: 'Risk analytics', icon: <ShieldCheck size={16}/> },
    { value: 'Scenarios', label: 'Scenarios', icon: <GitBranch size={16}/> }
  ] },
  { label: 'Resources', children: [
    { value: 'Methodology', label: 'Methodology', icon: <BookOpen size={16}/> }
  ] }
];
function Metric({label,value,note}:{label:string;value:string;note:string}){return <div className="card"><div className="metric-label">{label}</div><div className="metric-value">{value}</div><span className="small">{note}</span></div>}
export default function Home(){const [tab,setTab]=useState('Overview'),[holdings,setHoldings]=useState<Holding[]>(initial),[market,setMarket]=useState<Market|null>(null),[analyzed,setAnalyzed]=useState<Holding[]>(initial),[busy,setBusy]=useState(false),[error,setError]=useState(''),[years,setYears]=useState(5),[rf,setRf]=useState(.06),[confidence,setConfidence]=useState<.95 | .99>(.95),[sim,setSim]=useState<ReturnType<typeof simulate>|null>(null),[days,setDays]=useState(252),[paths,setPaths]=useState(2000),[seed,setSeed]=useState(42),[shocks,setShocks]=useState<Record<string,number>>({}),[name,setName]=useState('My portfolio'),[saved,setSaved]=useState<Record<string,Holding[]>>({}),[message,setMessage]=useState('');
useEffect(()=>{try{setSaved(JSON.parse(localStorage.getItem('prip-portfolios')||'{}'))}catch{setMessage('Saved portfolios could not be read.')}},[]);
const result=market?analyze(analyzed,market,rf):null;
function changeTab(nextTab: string) {
  if (nextTab === tab) return;
  setTab(nextTab);
  window.scrollTo(0, 0);
}
function reportActionError(error: unknown) {
  setError(error instanceof Error ? error.message : 'The action failed. Try again.');
}
async function load() {
  setBusy(true);
  setError('');
  try {
    validate(holdings);
    const response = await fetch('/api/market', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbols: holdings.map(holding => holding.symbol), years })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not load market data.');
    setMarket(data);
    setAnalyzed(holdings.map(holding => ({ ...holding })));
    setSim(null);
    setShocks({});
    changeTab('Overview');
  } finally {
    setBusy(false);
  }
}
function save() {
  setError('');
  validate(holdings);
  const portfolioName = name.trim();
  if (!portfolioName || portfolioName === '__proto__') throw new Error('Enter a portfolio name.');
  const next = { ...saved, [portfolioName]: holdings };
  localStorage.setItem('prip-portfolios', JSON.stringify(next));
  setSaved(next);
  setMessage('Portfolio saved in this browser.');
}
function edit(i:number,key:keyof Holding,value:string|number){setHoldings(h=>h.map((x,j)=>j===i?{...x,[key]:value}:x))}
async function runSimulation() {
  if (!market) throw new Error('Run analysis before generating scenarios.');
  setBusy(true);
  setError('');
  try {
    await new Promise<void>(resolve => setTimeout(resolve, 30));
    setSim(simulate(analyzed, market, days, paths, seed));
  } finally {
    setBusy(false);
  }
}
const total=holdings.reduce((s,x)=>s+(Number.isFinite(x.amount)?x.amount:0),0);
const chart=market&&result?market.dates.map((date,i)=>({date,Portfolio:result.values[i],Nifty:result.total*market.prices['^NSEI'][i]/market.prices['^NSEI'][0],drawdown:result.dd[i]*100})):[];
const historical=result?tail(result.losses,confidence):null;
const param=result?normalTail(result.total,result.mu,result.sd,confidence):null;
const breakdown=market?allocationBreakdown(analyzed,market):null;
const exportReport=()=>{const blob=new Blob([JSON.stringify({holdings:analyzed,market,metrics:result,breakdown,riskFreeRate:rf,confidence,historical,parametric:param},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='prip-analysis.json';a.click();URL.revokeObjectURL(url)};
return <div className="shell">
<div className="workspace-rays" aria-hidden="true">
  <ParticleRays color="#ff4d3d" particleColor="#ff9270" originX={0.66} angle={0} spread={1} particleCount={16500} sparkle={1} rippleStrength={1} intro intensity={1.4}/>
</div>
<aside className="sidebar"><div className="brand">
  <Image className="brand-mark" src="/prip-logo.png" alt="" width={42} height={42} unoptimized />
  <span className="brand-wordmark">PRIP<span className="brand-caption">Portfolio intelligence</span></span>
</div><BranchedMenu items={menuItems} defaultOpen={[0,1,2]} activeValue={tab} onSelect={changeTab} color="#fff1eb" accentColor="#ffac90" lineColor="#3f3f46" width={240} rowHeight={36} indent={28} trunk={8} radius={10} lineWidth={1.5} fontSize={13} drawDuration={400} foldDuration={300}/></aside><main className="main">
<header className="topbar"><span className="portfolio-context" title={name.trim() || 'My portfolio'}>{name.trim() || 'My portfolio'}</span><div className="controls">{market&&<FoldSend secondary onAction={exportReport} onError={reportActionError} label="Export analysis" pendingLabel="Preparing export" successLabel="Download started" failureLabel="Export failed"/>}</div></header><div className="intro"><div><h1>{tab==='Overview'?'Portfolio overview':tab}</h1><p className="muted">{introductions[tab]}</p></div><div className="controls"><AnimatedSelect label="History period" value={years} onChange={setYears} options={[1, 3, 5, 10].map(value => ({ value, label: `${value} year history` }))}/><FoldSend disabled={busy} onAction={load} onError={reportActionError} label="Run analysis" pendingLabel="Fetching prices" successLabel="Analysis ready" failureLabel="Analysis failed"/></div></div>{error&&<div role="alert" className="notice error">{error}</div>}{message&&<div role="status" className="notice">{message}</div>}
{tab==='Portfolio'?<><div className="card section"><h2>Build your allocation</h2><p className="muted">Investment amounts define a hypothetical allocation. Prices come from Yahoo Finance when you run analysis.</p><div className="table-scroll"><table><thead><tr><th>NSE symbol</th><th>Name</th><th>Sector</th><th>Investment (₹)</th><th>Weight</th><th/></tr></thead><tbody>{holdings.map((h,i)=><tr key={i}><td><input aria-label={`Symbol ${i+1}`} value={h.symbol} onChange={e=>edit(i,'symbol',e.target.value.toUpperCase())}/></td><td><input aria-label={`Name ${i+1}`} value={h.name} onChange={e=>edit(i,'name',e.target.value)}/></td><td><AnimatedSelect label={`Sector for holding ${i + 1}`} value={h.sector} onChange={value=>edit(i, 'sector', value)} options={['Energy', 'Banking', 'IT', 'ETF', 'Other'].map(value => ({ value, label: value }))}/></td><td><input aria-label={`Investment ${i+1}`} type="number" min="1" value={h.amount} onChange={e=>edit(i,'amount',+e.target.value)}/></td><td>{total?pct(h.amount/total):'—'}</td><td><HoldButton
  key={`${i}:${h.symbol}:${h.name}:${h.amount}:${h.sector}`}
  className="portfolio-delete"
  icon={<Trash2 size={14} aria-hidden="true"/>}
  doneLabel="Deleted"
  backgroundColor="#27272a"
  fillColor="#dc3745"
  textColor="#f5f5f5"
  fillTextColor="#ffffff"
  size="sm"
  radius={14}
  fillDirection="right"
  holdTime={2000}
  releaseTime={200}
  pressScale={0.97}
  wave
  waveAmplitude={6}
  glow
  resetAfter={1200}
  onHold={()=>{
    setHoldings(current=>current.filter((_,index)=>index!==i));
    setMessage(`${h.name || h.symbol || 'Holding'} removed from the allocation.`);
  }}
>
  Hold to delete <span className="hold-button__sr">{h.name || h.symbol || `holding ${i + 1}`}</span>
</HoldButton></td></tr>)}</tbody></table></div><div className="controls" style={{marginTop:20}}><button disabled={holdings.length>=20} onClick={()=>setHoldings(h=>[...h,{symbol:'',name:'New asset',sector:'Other',amount:100000}])}><Plus size={14}/> Add asset</button><strong>Total allocation: {money(total)}</strong></div></div><div className="card"><h2>Your saved portfolios</h2><p className="muted">Stored locally in this browser. No account or cloud database required.</p><div className="controls"><input aria-label="Portfolio name" style={{width:200}} value={name} onChange={e=>setName(e.target.value)}/><FoldSend secondary onAction={save} onError={reportActionError} label="Save portfolio" pendingLabel="Saving portfolio" successLabel="Portfolio saved" failureLabel="Save failed"/>{Object.keys(saved).map(n=><FoldSend key={n} secondary onAction={()=>{setHoldings(saved[n]);setName(n);setMessage('Portfolio loaded. Run analysis to refresh results.')}} onError={reportActionError} label={`Load ${n}`} pendingLabel="Loading portfolio" successLabel="Portfolio loaded" failureLabel="Could not load portfolio"/>)}</div></div></>:tab==='Methodology'?<div className="card method"><h2>What the numbers mean</h2><h3>Historical performance</h3><p>Each investment is made at the first shared date, then held without rebalancing. Adjusted closing-price ratios approximate dividend-reinvested growth. This is a hypothetical backtest, not actual account performance. Current holdings selected today introduce survivorship and selection bias.</p><h3>Risk and tail losses</h3><p>Current input weights are applied to aligned historical daily returns. Positive VaR and Expected Shortfall values represent losses in INR. VaR is an interpolated loss quantile; Expected Shortfall averages the worst tail, weighting a fractional boundary observation. Losses can exceed either estimate. Parametric estimates assume normally distributed daily returns.</p><h3>Annualisation</h3><p>Volatility uses sample standard deviation and 252 trading days. CAGR uses elapsed calendar years. Sharpe subtracts the daily equivalent of the selected effective annual risk-free rate. Zero-volatility Sharpe is undefined. Risk-free rate is a user assumption, not a live sourced rate.</p><h3>Simulation and stress</h3><p>Monte Carlo samples correlated normal log returns with historical means and covariance. Asset weights drift. Cholesky diagonals have a small numerical floor for singular matrices. Future regime changes, fat tails and liquidity are not modelled. The same seed reproduces outcomes. Sector labels are user-selected; ETF constituents are not analysed.</p><h3>Data and limitations</h3><p>Daily Yahoo Finance data is fetched server-side through an unofficial provider and cached in memory for one hour. Only positive adjusted stock/ETF prices are accepted; missing dates are excluded across all assets and the benchmark. Nifty 50 (^NSEI) is a price benchmark, not a total-return index. Recent closing quotes are raw closes. No fabricated prices, automatic substitutes, taxes, costs or transaction cash flows are included.</p><p>For research and education. Historical results and model scenarios do not guarantee future results. Check data licensing before commercial use. See <a href="https://github.com/gadicc/yahoo-finance2">provider documentation</a>.</p></div>:!market||!result?<div className="controls">
  <span className="small">{holdings.length} {holdings.length === 1 ? 'holding' : 'holdings'} · {money(total)} allocated</span>
  {tab !== 'Overview' && <button onClick={()=>changeTab('Portfolio')}>Edit portfolio</button>}
</div>:<>
<section className="section">
  <p className="small">Yahoo Finance · {market.dates[0]} to {market.dates.at(-1)} · {market.dates.length - 1} shared daily returns · Retrieved {new Date(market.fetchedAt).toLocaleString()}</p>
  <p className="muted">{tab === 'Overview'
    ? 'Historical buy-and-hold backtest. Holding weights drift with prices over the observed period.'
    : tab === 'Risk analytics'
      ? 'One-day loss estimates use the initial allocation weights throughout. Sharpe describes the drifting buy-and-hold portfolio.'
      : 'Hypothetical shocks apply directly to the initial allocation. Monte Carlo models possible outcomes using the same starting allocation.'}</p>
  <details className="notice">
    <summary>Data quality and benchmark assumptions</summary>
    {market.warnings.map(warning => <p key={warning}>{warning}</p>)}
    {market.coverage && <div className="table-scroll"><table>
      <thead><tr><th scope="col">Symbol</th><th scope="col">Valid dates</th><th scope="col">Outside shared dates</th><th scope="col">Invalid or missing quotes</th><th scope="col">Duplicate dates</th></tr></thead>
      <tbody>{market.coverage.map(row => <tr key={row.symbol}>
        <th scope="row">{row.symbol}</th><td>{row.valid}</td><td>{row.excluded}</td><td>{row.invalid}</td><td>{row.duplicates}</td>
      </tr>)}</tbody>
    </table></div>}
    <p>Only dates present for every holding and the benchmark enter the analysis. Missing prices are never filled.</p>
  </details>
</section>
{tab==='Overview'&&<><div className="grid four"><Metric label="Hypothetical ending value" value={money(result.values.at(-1)!)} note={`Initial investment ${money(result.total)}`}/><Metric label="Annualised growth · CAGR" value={pct(result.cagr)} note="Buy-and-hold · adjusted prices"/><Metric label="Annualised volatility" value={pct(result.vol)} note="How much daily returns fluctuate"/><Metric label="Maximum drawdown" value={pct(result.maxDD)} note="Largest historical peak-to-trough fall"/></div><div className="grid two"><div className="card"><h2>Portfolio performance</h2><span className="small">Growth of your initial allocation vs. Nifty 50 price index</span><div className="chart"><ResponsiveContainer><AreaChart data={chart}><defs><linearGradient id="growth" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffac90" stopOpacity={.25}/><stop offset="100%" stopColor="#ffac90" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#463535" vertical={false}/><XAxis dataKey="date" minTickGap={60} tickFormatter={v=>v.slice(0,7)}/><YAxis width={62} tickFormatter={v=>`${(v/100000).toFixed(0)}L`}/><Tooltip formatter={v=>money(Number(v))}/><Area dataKey="Nifty" stroke="#82b5ee" fill="transparent" strokeWidth={1.5}/><Area dataKey="Portfolio" stroke="#ffac90" fill="url(#growth)" strokeWidth={2}/></AreaChart></ResponsiveContainer></div><div className="legend"><span><i className="color" style={{background:colors[0]}}/>Your portfolio</span><span><i className="color" style={{background:colors[1]}}/>Nifty 50 · price only</span></div></div><div className="card"><h2>Initial allocation</h2><span className="small">Where your capital is allocated</span><div className="chart" style={{height:220}}><ResponsiveContainer><PieChart><Pie data={analyzed} dataKey="amount" nameKey="name" innerRadius={65} outerRadius={90} paddingAngle={4} stroke="none">{analyzed.map((h,i)=><Cell key={h.symbol} fill={colors[i%colors.length]}/>)}</Pie><Tooltip formatter={v=>money(Number(v))}/></PieChart></ResponsiveContainer></div>{analyzed.map((h,i)=><div key={h.symbol} style={{display:'flex',justifyContent:'space-between',margin:'12px 0'}}><span><i className="color" style={{background:colors[i%colors.length]}}/>{h.name}</span><span>{pct(result.w[i])}</span></div>)}</div></div><div className="grid equal"><div className="card"><h2>Drawdown history</h2><div className="chart" style={{height:180}}><ResponsiveContainer><AreaChart data={chart}><XAxis dataKey="date" minTickGap={80} tickFormatter={v=>v.slice(0,7)}/><YAxis tickFormatter={v=>`${v}%`}/><Tooltip formatter={v=>`${Number(v).toFixed(2)}%`}/><Area dataKey="drawdown" stroke="#e98d9b" fill="#e98d9b22"/></AreaChart></ResponsiveContainer></div></div><div className="card"><h2>Risk at a glance</h2><p className="muted">At {pct(confidence)} confidence, historical one-day VaR is <strong style={{color:'#fff1eb'}}>{money(historical!.var)}</strong>. The average loss in the worst {pct(1-confidence)} of observed scenarios is <strong style={{color:'#fff1eb'}}>{money(historical!.es)}</strong>.</p><p className="small">These are estimates for the allocation you entered, not loss limits.</p><button onClick={()=>changeTab('Risk analytics')}>Explore risk analytics <ArrowUpRight size={13}/></button></div></div></>}
{tab === 'Overview' && breakdown && <AnalysisBreakdown breakdown={breakdown}/>}
{tab==='Risk analytics'&&<><div className="analysis-fields section"><div className="select-field"><span>Confidence</span><AnimatedSelect label="Confidence" value={confidence} onChange={setConfidence} options={[{ value: .95, label: '95%' }, { value: .99, label: '99%' }]}/></div><label>Annual risk-free rate (%) <input type="number" min="0" max="30" value={rf*100} onChange={e=>setRf(Math.max(0,Math.min(30,+e.target.value))/100)}/></label></div><div className="grid four"><Metric label="Sharpe ratio" value={result.sharpe?.toFixed(2)??'Undefined'} note="Historical excess return per unit of risk"/><Metric label="Historical VaR · one day" value={money(historical!.var)} note={`${pct(confidence)} confidence · current weights`}/><Metric label="Expected Shortfall · one day" value={money(historical!.es)} note="Average loss in the historical tail"/><Metric label="Normal parametric VaR" value={money(param!.var)} note="Assumes normal daily returns"/></div>{result.current.length*(1-confidence)<20&&<div className="notice">Only {(result.current.length*(1-confidence)).toFixed(1)} observations contribute to this historical tail. Extreme-loss estimates have substantial sampling uncertainty.</div>}<div className="grid equal"><div className="card table-scroll"><h2>Asset correlations</h2><p className="small">+1: move together · 0: little linear relationship · −1: move oppositely</p><table className="heat"><thead><tr><th/>{analyzed.map(h=><th key={h.symbol}>{h.name}</th>)}</tr></thead><tbody>{result.correlation.map((row,i)=><tr key={i}><th>{analyzed[i].name}</th>{row.map((v,j)=><td key={j} style={{background:`rgba(255,150,117,${Math.abs(v)*.35})`}}>{v.toFixed(2)}</td>)}</tr>)}</tbody></table></div><div className="card"><h2>Model comparison · one-day INR losses</h2><table><thead><tr><th>Method</th><th>VaR</th><th>Expected shortfall</th></tr></thead><tbody><tr><td>Historical</td><td>{money(historical!.var)}</td><td>{money(historical!.es)}</td></tr><tr><td>Normal parametric</td><td>{money(param!.var)}</td><td>{money(param!.es)}</td></tr><tr><td>Monte Carlo</td><td>{sim?money(tail(sim.oneDay,confidence).var):'Run simulation'}</td><td>{sim?money(tail(sim.oneDay,confidence).es):'Run simulation'}</td></tr></tbody></table><p className="muted">Different assumptions produce different estimates. Agreement does not prove accuracy. All methods can underestimate extreme losses.</p></div></div></>}
{tab==='Scenarios'&&<>
  <div className="scenario-layout">
    <section className="scenario-section" aria-labelledby="stress-heading">
      <h2 id="stress-heading">Stress-test your allocation</h2>
      <p className="muted">Apply a preset or enter a percentage change for each holding.</p>
      <div className="controls scenario-presets">
        {[-10,-20].map(change => (
          <button key={change} onClick={()=>setShocks(Object.fromEntries(analyzed.map(holding=>[holding.symbol,change/100])))}>
            All assets {change}%
          </button>
        ))}
        <button onClick={()=>setShocks(Object.fromEntries(analyzed.map(holding=>[holding.symbol,holding.sector==='Banking'?-.15:0])))}>
          Banking −15%
        </button>
        <button onClick={()=>setShocks(Object.fromEntries(analyzed.map(holding=>[holding.symbol,holding.sector==='IT'?-.2:0])))}>
          IT −20%
        </button>
      </div>
      <div className="shock-list">
        <div className="shock-row shock-header" aria-hidden="true"><span>Holding</span><span>Shock (%)</span></div>
        {analyzed.map(holding => (
          <div className="shock-row" key={holding.symbol}>
            <span>{holding.name}</span>
            <input aria-label={`Shock (%) for ${holding.name}`} type="number" min="-100" max="500"
              value={(shocks[holding.symbol]??0)*100}
              onChange={event=>setShocks(current=>({...current,[holding.symbol]:Math.max(-100,Math.min(500,+event.target.value))/100}))}/>
          </div>
        ))}
      </div>
      <div className="metric-value" style={{color:stress(analyzed,shocks)<0?'#f49291':'#ffac90'}}>
        {money(stress(analyzed,shocks))} <span className="small">({pct(stress(analyzed,shocks)/result.total)})</span>
      </div>
      <span className="small">Post-shock allocation: {money(result.total+stress(analyzed,shocks))}. ETF sector exposure excluded.</span>
    </section>
    <section className="scenario-section" aria-labelledby="simulation-heading">
      <h2 id="simulation-heading">Monte Carlo simulation</h2>
      <p className="muted">Simulate possible outcomes using historical price movements.</p>
      <div className="analysis-fields">
        <div className="select-field">
          <span>Trading days</span>
          <AnimatedSelect label="Trading days" value={days} onChange={value=>{setDays(value);setSim(null)}} options={[21, 63, 126, 252].map(value => ({ value, label: String(value) }))}/>
        </div>
        <div className="select-field">
          <span>Paths</span>
          <AnimatedSelect label="Paths" value={paths} onChange={value=>{setPaths(value);setSim(null)}} options={[1000, 2000, 5000].map(value => ({ value, label: value.toLocaleString('en-IN') }))}/>
        </div>
        <label>Random seed
          <input type="number" value={seed} onChange={e=>{setSeed(+e.target.value);setSim(null)}}/>
        </label>
      </div>
      <FoldSend disabled={busy} onAction={runSimulation} onError={reportActionError} label="Generate scenarios" pendingLabel="Simulating" successLabel="Scenarios ready" failureLabel="Simulation failed"/>
      <p className="small">Daily lognormal model · historical drift · buy-and-hold · correlated asset returns</p>
      {sim&&<div className="notice">Median ending value: {money(sim.bands.at(-1)!.p50)}<br/>Model probability of loss: {pct(sim.terminal.filter(v=>v<result.total).length/sim.terminal.length)}</div>}
    </section>
  </div>
{sim&&<><div className="card section"><h2>Simulated portfolio outcomes</h2><p className="small">5th, 50th and 95th percentiles across simulated paths. These are not guarantees.</p><div className="chart"><ResponsiveContainer><LineChart data={sim.bands}><CartesianGrid stroke="#463535" vertical={false}/><XAxis dataKey="day"/><YAxis width={70} tickFormatter={v=>`${(v/100000).toFixed(1)}L`}/><Tooltip formatter={v=>money(Number(v))}/><Line dataKey="p95" name="95th percentile" stroke="#82b5ee" dot={false}/><Line dataKey="p50" name="Median" stroke="#ffac90" dot={false} strokeWidth={2}/><Line dataKey="p05" name="5th percentile" stroke="#e98d9b" dot={false}/></LineChart></ResponsiveContainer></div></div><div className="card"><h2>Ending-value distribution</h2><div className="chart"><ResponsiveContainer><BarChart data={(()=>{const min=Math.min(...sim.terminal),max=Math.max(...sim.terminal),step=(max-min)/24||1;return Array.from({length:24},(_,i)=>({value:money(min+(i+.5)*step),count:sim.terminal.filter(v=>Math.min(23,Math.floor((v-min)/step))===i).length}))})()}><XAxis dataKey="value" interval={5}/><YAxis/><Tooltip/><Bar dataKey="count" fill="#ffac90" radius={[3,3,0,0]}/></BarChart></ResponsiveContainer></div></div></>}</>}
</>}
<footer className="footer">Research and education. Historical data and statistical models cannot guarantee future performance.</footer></main></div>
}
