import type { alignPriceSeries } from './market-data';

export type Holding={symbol:string;name:string;sector:string;amount:number};
export type Market={dates:string[]; prices:Record<string,number[]>; latest:Record<string,number>; fetchedAt:string;warnings:string[];coverage?:ReturnType<typeof alignPriceSeries>['coverage']};
export const initial:Holding[]=[{symbol:'RELIANCE.NS',name:'Reliance',sector:'Energy',amount:200000},{symbol:'HDFCBANK.NS',name:'HDFC Bank',sector:'Banking',amount:200000},{symbol:'INFY.NS',name:'Infosys',sector:'IT',amount:150000},{symbol:'TCS.NS',name:'TCS',sector:'IT',amount:150000},{symbol:'NIFTYBEES.NS',name:'Nifty 50 ETF',sector:'ETF',amount:300000}];
export const mean=(a:number[])=>a.reduce((s,x)=>s+x,0)/a.length;
export function variance(values: number[]) {
  const average = mean(values);
  return values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1);
}
export const quantile=(a:number[],q:number)=>{const b=[...a].sort((x,y)=>x-y),i=(b.length-1)*q,l=Math.floor(i);return b[l]+(b[Math.ceil(i)]-b[l])*(i-l)};
export function tail(loss:number[],confidence:number){if(loss.length<2||!loss.every(Number.isFinite)||!Number.isFinite(confidence)||confidence<=0||confidence>=1)throw Error('Invalid loss sample or confidence');const sorted=[...loss].sort((a,b)=>b-a),n=loss.length*(1-confidence),whole=Math.floor(n),fraction=n-whole;return {var:quantile(loss,confidence),es:(sorted.slice(0,whole).reduce((s,x)=>s+x,0)+(fraction>0?fraction*sorted[whole]:0))/n}}
export function validate(h:Holding[]){if(!h.length||h.length>20)throw Error('Enter between 1 and 20 holdings.');if(new Set(h.map(x=>x.symbol)).size!==h.length)throw Error('Each symbol must appear only once.');for(const x of h)if(!/^[A-Z0-9&.-]+\.NS$/.test(x.symbol)||!Number.isFinite(x.amount)||x.amount<=0)throw Error('Use NSE symbols ending in .NS and positive investment amounts.');}
export function analyze(h:Holding[],m:Market,rf:number){validate(h);const total=h.reduce((s,x)=>s+x.amount,0),w=h.map(x=>x.amount/total);const asset=h.map(x=>m.prices[x.symbol].slice(1).map((p,t)=>p/m.prices[x.symbol][t]-1));const current=asset[0].map((_,t)=>asset.reduce((s,a,i)=>s+w[i]*a[t],0));const values=m.dates.map((_,t)=>h.reduce((s,x)=>s+x.amount*m.prices[x.symbol][t]/m.prices[x.symbol][0],0));const returns=values.slice(1).map((v,t)=>v/values[t]-1);let peak=values[0];const dd=values.map(v=>{peak=Math.max(peak,v);return v/peak-1});const years=(Date.parse(m.dates.at(-1)!)-Date.parse(m.dates[0]))/(365.25*86400000);const vol=Math.sqrt(variance(returns));const excess=returns.map(r=>r-((1+rf)**(1/252)-1));const correlation=asset.map(a=>asset.map(b=>{const cov=a.reduce((s,x,t)=>s+(x-mean(a))*(b[t]-mean(b)),0)/(a.length-1),den=Math.sqrt(variance(a)*variance(b));return den>1e-15?cov/den:0}));return {total,w,asset,current,values,dd,correlation,cagr:(values.at(-1)!/total)**(1/years)-1,vol:vol*Math.sqrt(252),sharpe:vol>1e-12?mean(excess)/vol*Math.sqrt(252):null,maxDD:Math.min(...dd),losses:current.map(r=>-total*r),mu:mean(current),sd:Math.sqrt(variance(current))};}
export function rng(seed:number){let a=seed>>>0;return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
export function normal(random:()=>number){return Math.sqrt(-2*Math.log(Math.max(random(),1e-12)))*Math.cos(2*Math.PI*random())}
export function simulate(h:Holding[],m:Market,days:number,paths:number,seed:number){const random=rng(seed),logs=h.map(x=>m.prices[x.symbol].slice(1).map((p,t)=>Math.log(p/m.prices[x.symbol][t]))),mus=logs.map(mean),n=h.length;const cov=logs.map((a,i)=>logs.map((b,j)=>a.reduce((s,x,t)=>s+(x-mus[i])*(b[t]-mus[j]),0)/(a.length-1)));const L=Array.from({length:n},()=>Array(n).fill(0));for(let i=0;i<n;i++)for(let j=0;j<=i;j++){const sum=L[i].slice(0,j).reduce((s,v,k)=>s+v*L[j][k],0);L[i][j]=i===j?Math.sqrt(Math.max(cov[i][i]-sum,1e-14)):(cov[i][j]-sum)/L[j][j]}
const totals=Array.from({length:days+1},()=>[] as number[]),oneDay:number[]=[];const total=h.reduce((s,x)=>s+x.amount,0);for(let p=0;p<paths;p++){const values=h.map(x=>x.amount);totals[0].push(total);for(let d=1;d<=days;d++){const z=h.map(()=>normal(random));for(let i=0;i<n;i++)values[i]*=Math.exp(mus[i]+L[i].reduce((s,v,j)=>s+v*z[j],0));const v=values.reduce((s,x)=>s+x,0);totals[d].push(v);if(d===1)oneDay.push(total-v)}}return {bands:totals.map((v,day)=>({day,p05:quantile(v,.05),p50:quantile(v,.5),p95:quantile(v,.95)})),terminal:totals[days],oneDay};}
export function stress(h:Holding[],shocks:Record<string,number>){return h.reduce((s,x)=>s+x.amount*(shocks[x.symbol]??0),0)}

export function normalTail(total: number, dailyMean: number, dailySd: number, confidence: .95 | .99) {
  const z = confidence === .95 ? 1.644853626951 : 2.326347874041;
  const density = Math.exp(-(z ** 2) / 2) / Math.sqrt(2 * Math.PI);
  return {
    var: total * (z * dailySd - dailyMean),
    es: total * (dailySd * density / (1 - confidence) - dailyMean)
  };
}

export function allocationBreakdown(holdings: Holding[], market: Market) {
  const total = holdings.reduce((sum, holding) => sum + holding.amount, 0);
  const sectors = new Map<string, number>();
  const positions = holdings.map(({symbol, name, sector, amount}) => {
    const prices = market.prices[symbol];
    const change = amount * (prices.at(-1)! / prices[0] - 1);
    const weight = amount / total;
    const label = sector.trim() || 'Other';
    sectors.set(label, (sectors.get(label) ?? 0) + amount);
    return { symbol, name, weight, change, contribution: change / total };
  }).sort((a, b) => b.weight - a.weight);
  return {
    positions,
    largest: positions[0],
    topThreeWeight: positions.slice(0, 3).reduce((sum, position) => sum + position.weight, 0),
    sectors: [...sectors].map(([name, amount]) => ({ name, weight: amount / total }))
      .sort((a, b) => b.weight - a.weight)
  };
}
